import { query, queryOne, transaction } from '../../db/database.js';
import { badRequest, conflict, notFound } from '../../core/errors.js';
import { camelize, camelizeAll, documentNumber, likeContains, offsetOf } from '../../core/sql.js';
import { recordAudit } from '../audit/auditService.js';
import { PAYMENT_METHODS } from '../../../shared/constants.js';
import { calculateBillTotals, fromCents, toCents } from '../../../shared/money.js';

/**
 * Manual bills: bills typed by hand for goods that are not items in the system.
 *
 * They are kept apart from sales on purpose. Nothing here touches stock,
 * buying prices or the sales tables, so sales history, the dashboard, day end
 * and the profit reports are exactly the same with or without manual bills.
 */

const BILL_SELECT = `
  SELECT b.*, u.full_name AS cashier_name, cu.full_name AS cancelled_by_name
    FROM manual_bills b
    JOIN users u ON u.id = b.created_by
    LEFT JOIN users cu ON cu.id = b.cancelled_by`;

export async function getManualBill(id) {
  const bill = await queryOne(`${BILL_SELECT} WHERE b.id = ?`, [id]);
  if (!bill) throw notFound('Manual bill');
  const items = await query(
    `SELECT id, item_name, part_number, quantity, unit_price, discount, line_total
       FROM manual_bill_items WHERE bill_id = ? ORDER BY id`,
    [id],
  );
  const header = camelize(bill);
  delete header.clientRef;
  // Same field names as a sale, so the normal receipt layout can print it.
  return {
    ...header,
    invoiceNo: header.billNo,
    items: camelizeAll(items).map((i) => ({ ...i, productName: i.itemName })),
  };
}

async function findByClientRef(clientRef) {
  if (!clientRef) return null;
  return queryOne('SELECT id FROM manual_bills WHERE client_ref = ?', [clientRef]);
}

/** Saves a manual bill. A repeated request with the same reference returns the saved bill. */
export async function createManualBill(actor, data) {
  const previous = await findByClientRef(data.clientRef);
  if (previous) return getManualBill(previous.id);
  try {
    return await saveManualBill(actor, data);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY' && String(error.message).includes('uq_manual_bills_client_ref')) {
      const saved = await findByClientRef(data.clientRef);
      if (saved) return getManualBill(saved.id);
    }
    throw error;
  }
}

async function saveManualBill(actor, data) {
  const lines = data.items.map((item) => {
    const grossCents = toCents(item.unitPrice) * item.quantity;
    if (toCents(item.discount) > grossCents) {
      throw badRequest(`Discount for "${item.itemName}" is more than the line amount.`);
    }
    return { ...item, lineTotal: fromCents(grossCents - toCents(item.discount)) };
  });
  const totals = calculateBillTotals(lines, data.billDiscount);
  if (totals.billDiscount > totals.netBeforeBillDiscount) {
    throw badRequest('The bill discount is more than the bill amount.', {
      fields: { billDiscount: 'More than the bill amount' },
    });
  }

  let amountTendered = totals.total;
  let changeAmount = 0;
  if (data.paymentMethod === PAYMENT_METHODS.CASH) {
    amountTendered = data.amountTendered || totals.total;
    if (toCents(amountTendered) < toCents(totals.total)) {
      throw badRequest('The cash received is less than the bill total.', {
        fields: { amountTendered: 'Cash received is less than the total' },
      });
    }
    changeAmount = fromCents(toCents(amountTendered) - toCents(totals.total));
  }

  const billId = await transaction(async (tx) => {
    const result = await tx.query(
      `INSERT INTO manual_bills
         (client_ref, customer_name, customer_phone, vehicle_no, subtotal, item_discount_total, bill_discount,
          total_amount, payment_method, amount_tendered, change_amount, card_reference, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.clientRef ?? null,
        data.customerName,
        data.customerPhone,
        data.vehicleNo,
        totals.subtotal,
        totals.itemDiscountTotal,
        totals.billDiscount,
        totals.total,
        data.paymentMethod,
        amountTendered,
        changeAmount,
        data.paymentMethod === PAYMENT_METHODS.CARD ? data.cardReference : null,
        data.notes,
        actor.id,
      ],
    );
    const id = result.insertId;
    const billNo = documentNumber('MB', id);
    await tx.query('UPDATE manual_bills SET bill_no = ? WHERE id = ?', [billNo, id]);
    await tx.query(
      'INSERT INTO manual_bill_items (bill_id, item_name, part_number, quantity, unit_price, discount, line_total) VALUES ?',
      [lines.map((l) => [id, l.itemName, l.partNumber, l.quantity, l.unitPrice, l.discount, l.lineTotal])],
    );
    await recordAudit(
      {
        userId: actor.id,
        action: 'MANUAL_BILL_CREATED',
        entityType: 'manual_bill',
        entityId: id,
        summary: `Manual bill ${billNo} for Rs. ${totals.total.toFixed(2)} (${lines.length} line(s))`,
      },
      tx,
    );
    return id;
  });
  return getManualBill(billId);
}

/** Cancelled bills stay on record (with the reason) but are left out of the totals. */
export async function cancelManualBill(actor, id, { reason }) {
  await transaction(async (tx) => {
    const bill = await tx.queryOne('SELECT id, bill_no, status FROM manual_bills WHERE id = ? FOR UPDATE', [id]);
    if (!bill) throw notFound('Manual bill');
    if (bill.status === 'CANCELLED') throw conflict('This bill is already cancelled.');
    await tx.query(
      `UPDATE manual_bills SET status = 'CANCELLED', cancel_reason = ?, cancelled_by = ?, cancelled_at = NOW()
        WHERE id = ?`,
      [reason, actor.id, id],
    );
    await recordAudit(
      {
        userId: actor.id,
        action: 'MANUAL_BILL_CANCELLED',
        entityType: 'manual_bill',
        entityId: id,
        summary: `Cancelled manual bill ${bill.bill_no}: ${reason}`,
      },
      tx,
    );
  });
  return getManualBill(id);
}

function listWhere({ search, from, to, paymentMethod, status }) {
  const where = ['1 = 1'];
  const params = [];
  if (search) {
    const term = likeContains(search);
    where.push(`(b.bill_no LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ? OR b.vehicle_no LIKE ?
                 OR EXISTS (SELECT 1 FROM manual_bill_items i WHERE i.bill_id = b.id
                             AND (i.item_name LIKE ? OR i.part_number LIKE ?)))`);
    params.push(term, term, term, term, term, term);
  }
  if (from) {
    where.push('b.created_at >= ?');
    params.push(`${from} 00:00:00`);
  }
  if (to) {
    where.push('b.created_at <= ?');
    params.push(`${to} 23:59:59`);
  }
  if (paymentMethod) {
    where.push('b.payment_method = ?');
    params.push(paymentMethod);
  }
  if (status) {
    where.push('b.status = ?');
    params.push(status);
  }
  return { whereSql: where.join(' AND '), params };
}

export async function listManualBills(filters) {
  const { page, pageSize } = filters;
  const { whereSql, params } = listWhere(filters);
  const summary = await queryOne(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN b.status = 'ACTIVE' THEN 1 ELSE 0 END), 0) AS active_count,
            COALESCE(SUM(CASE WHEN b.status = 'ACTIVE' THEN b.total_amount ELSE 0 END), 0) AS total_amount
       FROM manual_bills b WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `SELECT b.id, b.bill_no, b.customer_name, b.customer_phone, b.vehicle_no, b.total_amount, b.payment_method,
            b.status, b.created_at, u.full_name AS cashier_name,
            (SELECT COALESCE(SUM(quantity), 0) FROM manual_bill_items i WHERE i.bill_id = b.id) AS item_count
       FROM manual_bills b JOIN users u ON u.id = b.created_by
      WHERE ${whereSql}
      ORDER BY b.id DESC
      LIMIT ? OFFSET ?`,
    [...params, pageSize, offsetOf(page, pageSize)],
  );
  return {
    items: camelizeAll(rows),
    total: summary.total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(summary.total / pageSize)),
    summary: { count: Number(summary.active_count), totalAmount: summary.total_amount },
  };
}

/**
 * Report for the "Manual bills" tab: totals, a row per day and the hand-typed
 * items sold, grouped by name. Cancelled bills are not counted.
 */
export async function getManualBillReport({ from, to }) {
  const range = [`${from} 00:00:00`, `${to} 23:59:59`];
  const days = await query(
    `SELECT DATE(created_at) AS day, COUNT(*) AS bill_count, SUM(subtotal) AS subtotal,
            SUM(item_discount_total + bill_discount) AS discounts, SUM(total_amount) AS total,
            SUM(CASE WHEN payment_method = 'CASH' THEN total_amount ELSE 0 END) AS cash,
            SUM(CASE WHEN payment_method = 'CARD' THEN total_amount ELSE 0 END) AS card
       FROM manual_bills
      WHERE status = 'ACTIVE' AND created_at BETWEEN ? AND ?
      GROUP BY DATE(created_at) ORDER BY day`,
    range,
  );
  const items = await query(
    `SELECT MIN(i.item_name) AS item_name, MIN(i.part_number) AS part_number, SUM(i.quantity) AS quantity,
            SUM(i.line_total) AS amount, COUNT(DISTINCT b.id) AS bill_count, MAX(b.created_at) AS last_sold
       FROM manual_bill_items i
       JOIN manual_bills b ON b.id = i.bill_id
      WHERE b.status = 'ACTIVE' AND b.created_at BETWEEN ? AND ?
      GROUP BY LOWER(TRIM(i.item_name))
      ORDER BY amount DESC
      LIMIT 500`,
    range,
  );
  const cancelled = await queryOne(
    `SELECT COUNT(*) AS bill_count, COALESCE(SUM(total_amount), 0) AS total
       FROM manual_bills WHERE status = 'CANCELLED' AND created_at BETWEEN ? AND ?`,
    range,
  );

  const dayRows = camelizeAll(days);
  const sum = (key) => fromCents(dayRows.reduce((acc, r) => acc + toCents(r[key]), 0));
  return {
    totals: {
      billCount: dayRows.reduce((acc, r) => acc + Number(r.billCount), 0),
      subtotal: sum('subtotal'),
      discounts: sum('discounts'),
      total: sum('total'),
      cash: sum('cash'),
      card: sum('card'),
      cancelledCount: Number(cancelled.bill_count),
      cancelledTotal: cancelled.total,
    },
    days: dayRows,
    items: camelizeAll(items).map((r, index) => ({ ...r, id: index + 1 })),
  };
}
