/**
 * End-to-end API test of the main shop workflow against a throw-away
 * database ("<DB_NAME>_test"). Run with: npm test
 *
 * Requires a reachable MySQL server configured through .env.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mysql from 'mysql2/promise';

const TEST_DB = `${process.env.DB_NAME || 'sriya_pos'}_test`;
process.env.DB_NAME = TEST_DB;
process.env.SRIYA_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sriya-pos-test-'));
process.env.LOG_LEVEL = 'warn';

const { startServer } = await import('../index.js');

let server;
let baseUrl;
let adminToken;
let cashierToken;

async function api(method, url, { token, body } = {}) {
  const response = await fetch(`${baseUrl}/api${url}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function waitForDatabase() {
  for (let i = 0; i < 60; i += 1) {
    const { data } = await api('GET', '/system/status');
    if (data.database.status === 'ready') return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Database did not become ready');
}

before(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  await connection.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
  await connection.end();

  server = await startServer({ port: 4690 });
  baseUrl = `http://127.0.0.1:${server.port}`;
  await waitForDatabase();
});

after(async () => {
  await server?.close();
});

const today = () => new Date().toLocaleDateString('en-CA');

test('admin must change the seeded password before using the system', async () => {
  const login = await api('POST', '/auth/login', { body: { username: 'admin', password: 'admin123' } });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.mustChangePassword, true);

  const blocked = await api('GET', '/products', { token: login.data.token });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.data.error.code, 'PASSWORD_CHANGE_REQUIRED');

  const mismatch = await api('POST', '/auth/change-password', {
    token: login.data.token,
    body: { currentPassword: 'admin123', newPassword: 'secret99', confirmPassword: 'other' },
  });
  assert.equal(mismatch.status, 422);
  assert.ok(mismatch.data.error.details.fields.confirmPassword);

  const changed = await api('POST', '/auth/change-password', {
    token: login.data.token,
    body: { currentPassword: 'admin123', newPassword: 'secret99', confirmPassword: 'secret99' },
  });
  assert.equal(changed.status, 200);
  adminToken = changed.data.token;

  const oldToken = await api('GET', '/products', { token: login.data.token });
  assert.equal(oldToken.status, 401, 'old session is invalidated after password change');
});

let cashierRoleId;

test('admin creates a cashier who signs in and sets a password', async () => {
  // The built-in Cashier role has what cashiers could always do.
  const roles = await api('GET', '/roles', { token: adminToken });
  const cashierRole = roles.data.find((r) => r.name === 'Cashier');
  assert.deepEqual(cashierRole.permissions, [
    'sales.pos',
    'sales.history',
    'sales.returns',
    'customers.manage',
    'items.view',
  ]);
  cashierRoleId = cashierRole.id;

  const noRole = await api('POST', '/users', {
    token: adminToken,
    body: { fullName: 'No Role', username: 'norole', role: 'CASHIER', password: 'temp123', confirmPassword: 'temp123' },
  });
  assert.equal(noRole.status, 422, 'a staff account needs a role');

  const created = await api('POST', '/users', {
    token: adminToken,
    body: {
      fullName: 'Nimal Perera',
      username: 'nimal',
      role: 'CASHIER',
      roleId: cashierRoleId,
      password: 'temp123',
      confirmPassword: 'temp123',
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.roleName, 'Cashier');

  const duplicate = await api('POST', '/users', {
    token: adminToken,
    body: {
      fullName: 'Another',
      username: 'nimal',
      role: 'CASHIER',
      roleId: cashierRoleId,
      password: 'temp123',
      confirmPassword: 'temp123',
    },
  });
  assert.equal(duplicate.status, 409);

  const login = await api('POST', '/auth/login', { body: { username: 'nimal', password: 'temp123' } });
  const changed = await api('POST', '/auth/change-password', {
    token: login.data.token,
    body: { currentPassword: 'temp123', newPassword: 'nimal456', confirmPassword: 'nimal456' },
  });
  cashierToken = changed.data.token;

  const forbidden = await api('GET', '/users', { token: cashierToken });
  assert.equal(forbidden.status, 403);
});

test('the last admin cannot be demoted', async () => {
  const self = await api('PUT', '/users/1', {
    token: adminToken,
    body: { fullName: 'System Administrator', role: 'CASHIER', roleId: cashierRoleId, isActive: true },
  });
  assert.equal(self.status, 400);
});

let productId;
let supplierId;

test('an item can have a default discount percentage', async () => {
  const categories = await api('GET', '/categories/options', { token: adminToken });
  const body = {
    name: 'Discount Test Wiper',
    categoryId: categories.data[0].id,
    partType: 'AFTERMARKET',
    unit: 'PCS',
    costPrice: 800,
    sellingPrice: 1200,
    openingStock: 0,
    reorderLevel: 0,
  };
  const tooHigh = await api('POST', '/products', { token: adminToken, body: { ...body, discountPercent: 95 } });
  assert.equal(tooHigh.status, 422);
  assert.ok(tooHigh.data.error.details.fields.discountPercent);

  const created = await api('POST', '/products', { token: adminToken, body: { ...body, discountPercent: '12.5' } });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.discountPercent, 12.5);

  const cleared = await api('PUT', `/products/${created.data.id}`, {
    token: adminToken,
    body: { ...body, discountPercent: '', isActive: true },
  });
  assert.equal(cleared.status, 200, JSON.stringify(cleared.data));
  assert.equal(cleared.data.discountPercent, 0, 'blank means no discount');

  const asCashier = await api('GET', `/products/${created.data.id}`, { token: cashierToken });
  assert.equal(asCashier.data.discountPercent, 0, 'cashiers receive the discount to apply it at the till');
});

test('product creation validates input and hides cost from cashiers', async () => {
  const invalid = await api('POST', '/products', { token: adminToken, body: { name: '' } });
  assert.equal(invalid.status, 422);
  assert.ok(invalid.data.error.details.fields.name);

  const make = await api('GET', '/vehicle-makes/options', { token: adminToken });
  const toyota = make.data.find((m) => m.name === 'Toyota');
  const model = await api('POST', '/vehicle-models', {
    token: adminToken,
    body: { makeId: toyota.id, name: 'Axio', vehicleType: 'CAR' },
  });
  assert.equal(model.status, 201);

  const categories = await api('GET', '/categories/options', { token: adminToken });
  const filters = categories.data.find((c) => c.name === 'Filters');

  const created = await api('POST', '/products', {
    token: adminToken,
    body: {
      name: 'Oil Filter',
      partNumber: '90915-YZZE1',
      barcode: '4987654321012',
      categoryId: filters.id,
      brandId: '',
      partType: 'GENUINE',
      unit: 'PCS',
      costPrice: '1000',
      sellingPrice: '1500',
      openingStock: '10',
      reorderLevel: '3',
      rackLocation: 'A-01',
      warrantyMonths: '',
      description: '',
      fitments: [{ vehicleModelId: model.data.id, yearFrom: 2012, yearTo: 2020 }],
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  productId = created.data.id;
  assert.equal(created.data.stockQty, 10);
  assert.equal(created.data.markupPercent, 50);
  assert.equal(created.data.discountPercent, 0, 'items have no discount unless one is set');
  assert.match(created.data.itemCode, /^SM\d{5}$/);

  const asCashier = await api('GET', `/products/${productId}`, { token: cashierToken });
  assert.equal(asCashier.data.costPrice, undefined);

  const lookup = await api('GET', '/products/lookup/4987654321012', { token: cashierToken });
  assert.equal(lookup.data.product.id, productId);

  const byVehicle = await api('GET', '/products?search=axio', { token: cashierToken });
  assert.equal(byVehicle.data.total, 1);

  const cashierCreate = await api('POST', '/products', { token: cashierToken, body: {} });
  assert.equal(cashierCreate.status, 403);
});

test('goods received increase stock and update prices', async () => {
  const supplier = await api('POST', '/suppliers', {
    token: adminToken,
    body: { name: 'Lanka Auto Distributors', phone: '0112345678' },
  });
  assert.equal(supplier.status, 201, JSON.stringify(supplier.data));
  supplierId = supplier.data.id;

  const grn = await api('POST', '/purchases', {
    token: adminToken,
    body: {
      supplierId,
      purchaseDate: today(),
      items: [{ productId, quantity: 5, unitCost: 1100, sellingPrice: 1650 }],
    },
  });
  assert.equal(grn.status, 201, JSON.stringify(grn.data));
  assert.equal(grn.data.totalAmount, 5500);

  const product = await api('GET', `/products/${productId}`, { token: adminToken });
  assert.equal(product.data.stockQty, 15);
  assert.equal(product.data.costPrice, 1100);
  assert.equal(product.data.sellingPrice, 1650);
  assert.equal(grn.data.payableAmount, null, 'amount to pay is optional');
  assert.equal(grn.data.balance, null);
});

test('supplier price and supplier discount set the buying price', async () => {
  const categories = await api('GET', '/categories/options', { token: adminToken });
  const body = {
    name: 'Supplier Discount Test Pad',
    categoryId: categories.data[0].id,
    partType: 'AFTERMARKET',
    unit: 'PCS',
    costPrice: 1000,
    sellingPrice: 1300,
    openingStock: 0,
    reorderLevel: 0,
  };
  // Without a supplier price (older screens, import): supplier price = buying price, no discount.
  const plain = await api('POST', '/products', { token: adminToken, body });
  assert.equal(plain.status, 201, JSON.stringify(plain.data));
  assert.equal(plain.data.supplierPrice, 1000);
  assert.equal(plain.data.supplierDiscountPercent, 0);

  // 1000 less 20% = 800; the server works the buying price out itself.
  const updated = await api('PUT', `/products/${plain.data.id}`, {
    token: adminToken,
    body: { ...body, costPrice: 999, supplierPrice: 1000, supplierDiscountPercent: 20, isActive: true },
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.equal(updated.data.costPrice, 800);
  assert.equal(updated.data.supplierPrice, 1000);
  assert.equal(updated.data.supplierDiscountPercent, 20);
  assert.equal(updated.data.supplierDiscountAmount, 200);

  const asCashier = await api('GET', `/products/${plain.data.id}`, { token: cashierToken });
  assert.equal(asCashier.data.supplierPrice, undefined, 'cashiers do not see supplier prices');

  // Receiving at the same buying price keeps the supplier price and discount.
  const grn = (unitCost) =>
    api('POST', '/purchases', {
      token: adminToken,
      body: { supplierId, purchaseDate: today(), items: [{ productId: plain.data.id, quantity: 1, unitCost }] },
    });
  assert.equal((await grn(800)).status, 201);
  let product = await api('GET', `/products/${plain.data.id}`, { token: adminToken });
  assert.equal(product.data.supplierPrice, 1000);
  assert.equal(product.data.supplierDiscountPercent, 20);

  // A new buying price becomes the supplier price with no discount.
  assert.equal((await grn(850)).status, 201);
  product = await api('GET', `/products/${plain.data.id}`, { token: adminToken });
  assert.equal(product.data.costPrice, 850);
  assert.equal(product.data.supplierPrice, 850);
  assert.equal(product.data.supplierDiscountPercent, 0);
});

test('supplier payments: amount to pay, paid now, later payments and the report', async () => {
  // Its own item, so the stock counts checked by the other tests stay the same.
  const categories = await api('GET', '/categories/options', { token: adminToken });
  const item = await api('POST', '/products', {
    token: adminToken,
    body: {
      name: 'Supplier Payment Test Filter',
      categoryId: categories.data[0].id,
      partType: 'AFTERMARKET',
      unit: 'PCS',
      costPrice: 1000,
      sellingPrice: 1500,
      openingStock: 0,
      reorderLevel: 0,
    },
  });
  assert.equal(item.status, 201, JSON.stringify(item.data));
  const grnBody = (extra) => ({
    supplierId,
    purchaseDate: today(),
    items: [{ productId: item.data.id, quantity: 1, unitCost: 1100, sellingPrice: '' }],
    ...extra,
  });

  const tooMuch = await api('POST', '/purchases', {
    token: adminToken,
    body: grnBody({ payableAmount: 1000, paidAmount: 1500 }),
  });
  assert.equal(tooMuch.status, 422);
  assert.ok(tooMuch.data.error.details.fields.paidAmount);

  const grn = await api('POST', '/purchases', {
    token: adminToken,
    body: grnBody({ payableAmount: '1050', paidAmount: '400' }),
  });
  assert.equal(grn.status, 201, JSON.stringify(grn.data));
  assert.equal(grn.data.payableAmount, 1050);
  assert.equal(grn.data.paidAmount, 400);
  assert.equal(grn.data.balance, 650);
  assert.equal(grn.data.payments.length, 1);

  const over = await api('POST', `/purchases/${grn.data.id}/payments`, {
    token: adminToken,
    body: { amount: 700, paymentDate: today() },
  });
  assert.equal(over.status, 400, 'cannot pay more than the balance');

  const rest = await api('POST', `/purchases/${grn.data.id}/payments`, {
    token: adminToken,
    body: { amount: 650, paymentDate: today(), note: 'Cheque 123' },
  });
  assert.equal(rest.status, 201, JSON.stringify(rest.data));
  assert.equal(rest.data.balance, 0);
  assert.equal(rest.data.payments.length, 2);

  // A delivery saved without an amount to pay can get one with its first payment.
  const later = await api('POST', '/purchases', { token: adminToken, body: grnBody({}) });
  const set = await api('POST', `/purchases/${later.data.id}/payments`, {
    token: adminToken,
    body: { amount: 300, paymentDate: today(), payableAmount: 1100 },
  });
  assert.equal(set.status, 201, JSON.stringify(set.data));
  assert.equal(set.data.balance, 800);

  for (const groupBy of ['week', 'month']) {
    const report = await api('GET', `/reports/supplier-payments?from=${today()}&to=${today()}&groupBy=${groupBy}`, {
      token: adminToken,
    });
    assert.equal(report.status, 200, JSON.stringify(report.data));
    assert.equal(report.data.totals.toPay, 2150);
    assert.equal(report.data.totals.paid, 1350);
    assert.equal(report.data.totals.balanceNow, 800);
    assert.equal(report.data.rows.length, 1);
    const supplierRow = report.data.bySupplier.find((r) => r.id === supplierId);
    assert.equal(supplierRow.balance, 800);
    assert.equal(supplierRow.openCount, 1);
  }
  const cashier = await api('GET', `/reports/supplier-payments?from=${today()}&to=${today()}`, {
    token: cashierToken,
  });
  assert.equal(cashier.status, 403);
});

let saleId;

test('cashier sells with a changed price; it is recorded for the admin', async () => {
  const belowCost = await api('POST', '/sales', {
    token: cashierToken,
    body: { items: [{ productId, quantity: 1, unitPrice: 900 }], paymentMethod: 'CASH', amountTendered: 900 },
  });
  assert.equal(belowCost.status, 422);
  assert.equal(belowCost.data.error.code, 'PRICE_BELOW_MINIMUM');

  const tooMuch = await api('POST', '/sales', {
    token: cashierToken,
    body: { items: [{ productId, quantity: 999, unitPrice: 1700 }], paymentMethod: 'CASH' },
  });
  assert.equal(tooMuch.status, 409);

  const shortCash = await api('POST', '/sales', {
    token: cashierToken,
    body: { items: [{ productId, quantity: 2, unitPrice: 1700 }], paymentMethod: 'CASH', amountTendered: 100 },
  });
  assert.equal(shortCash.status, 400);

  const sale = await api('POST', '/sales', {
    token: cashierToken,
    body: {
      items: [{ productId, quantity: 2, unitPrice: 1700, discount: 0 }],
      billDiscount: 100,
      paymentMethod: 'CASH',
      amountTendered: 5000,
    },
  });
  assert.equal(sale.status, 201, JSON.stringify(sale.data));
  saleId = sale.data.id;
  assert.equal(sale.data.totalAmount, 3300);
  assert.equal(sale.data.changeAmount, 1700);
  assert.equal(sale.data.items[0].listPrice, 1650);
  assert.equal(sale.data.items[0].unitPrice, 1700);
  assert.equal(sale.data.items[0].priceOverridden, true);
  assert.equal(sale.data.totalCost, undefined, 'cashier does not see cost');

  const asAdmin = await api('GET', `/sales/${saleId}`, { token: adminToken });
  assert.equal(asAdmin.data.totalCost, 2200);
  assert.equal(asAdmin.data.grossProfit, 1100);

  const overrides = await api('GET', `/reports/price-overrides?from=${today()}&to=${today()}`, { token: adminToken });
  assert.equal(overrides.data.totals.count, 1);
  assert.equal(overrides.data.totals.net, 100);

  const cashierReport = await api('GET', `/reports/sales-summary?from=${today()}&to=${today()}`, {
    token: cashierToken,
  });
  assert.equal(cashierReport.status, 403);

  const product = await api('GET', `/products/${productId}`, { token: adminToken });
  assert.equal(product.data.stockQty, 13);
});

test('returns refund the paid share and restock', async () => {
  const sale = await api('GET', `/sales/${saleId}`, { token: cashierToken });
  const line = sale.data.items[0];

  const tooMany = await api('POST', '/returns', {
    token: cashierToken,
    body: {
      saleId,
      refundMethod: 'CASH',
      reason: 'Wrong part',
      items: [{ saleItemId: line.id, quantity: 3, restock: true }],
    },
  });
  assert.equal(tooMany.status, 422);

  const ret = await api('POST', '/returns', {
    token: cashierToken,
    body: {
      saleId,
      refundMethod: 'CASH',
      reason: 'Wrong part',
      items: [{ saleItemId: line.id, quantity: 1, restock: true }],
    },
  });
  assert.equal(ret.status, 201, JSON.stringify(ret.data));
  // Line 3400 less a 100 bill discount = 3300 for two units.
  assert.equal(ret.data.refundAmount, 1650);

  const after = await api('GET', `/sales/${saleId}`, { token: adminToken });
  assert.equal(after.data.status, 'PARTIALLY_RETURNED');

  const product = await api('GET', `/products/${productId}`, { token: adminToken });
  assert.equal(product.data.stockQty, 14);

  const summary = await api('GET', `/reports/sales-summary?from=${today()}&to=${today()}`, { token: adminToken });
  assert.equal(summary.data.totals.refunds, 1650);
  // Gross 1100, less (refund 1650 - cost back 1100) = 550.
  assert.equal(summary.data.totals.netProfit, 550);
});

test('credit sale creates a customer balance that can be settled', async () => {
  const missingCustomer = await api('POST', '/sales', {
    token: cashierToken,
    body: { items: [{ productId, quantity: 1, unitPrice: 1650 }], paymentMethod: 'CREDIT' },
  });
  assert.equal(missingCustomer.status, 422);

  const sale = await api('POST', '/sales', {
    token: cashierToken,
    body: {
      items: [{ productId, quantity: 1, unitPrice: 1650 }],
      paymentMethod: 'CREDIT',
      customerName: 'Kamal Garage',
      customerPhone: '0771234567',
    },
  });
  assert.equal(sale.status, 201, JSON.stringify(sale.data));

  const debtors = await api('GET', '/customers/debtors', { token: adminToken });
  assert.equal(debtors.data[0].creditBalance, 1650);

  const over = await api('POST', `/customers/${sale.data.customerId}/payments`, {
    token: cashierToken,
    body: { amount: 5000, method: 'CASH' },
  });
  assert.equal(over.status, 400);

  const paid = await api('POST', `/customers/${sale.data.customerId}/payments`, {
    token: cashierToken,
    body: { amount: 650, method: 'CASH' },
  });
  assert.equal(paid.status, 201);
  assert.equal(paid.data.balance, 1000);
});

test('day closing computes expected cash', async () => {
  const summary = await api('GET', `/cash-closings/summary?date=${today()}`, { token: adminToken });
  // Cash sale 3300 + collection 650 - cash refund 1650.
  assert.equal(summary.data.expectedCashExcludingFloat, 2300);

  const closed = await api('POST', '/cash-closings', {
    token: adminToken,
    body: { businessDate: today(), openingFloat: 5000, countedCash: 7250 },
  });
  assert.equal(closed.status, 201);
  assert.equal(closed.data.closing.difference, -50);

  const again = await api('POST', '/cash-closings', {
    token: adminToken,
    body: { businessDate: today(), openingFloat: 5000, countedCash: 7250 },
  });
  assert.equal(again.status, 409);
});

test('repeating a checkout with the same reference does not create a second sale', async () => {
  const body = {
    items: [{ productId, quantity: 1, unitPrice: 1650 }],
    paymentMethod: 'CASH',
    clientRef: 'till-retry-0001',
  };
  const first = await api('POST', '/sales', { token: cashierToken, body });
  assert.equal(first.status, 201, JSON.stringify(first.data));
  const stockAfterFirst = (await api('GET', `/products/${productId}`, { token: adminToken })).data.stockQty;

  // The same request again, as after a lost reply, and two copies at the same moment.
  const results = await Promise.all([
    api('POST', '/sales', { token: cashierToken, body }),
    api('POST', '/sales', { token: cashierToken, body }),
  ]);
  for (const again of results) {
    assert.equal(again.status, 201, JSON.stringify(again.data));
    assert.equal(again.data.invoiceNo, first.data.invoiceNo);
  }
  const stockNow = (await api('GET', `/products/${productId}`, { token: adminToken })).data.stockQty;
  assert.equal(stockNow, stockAfterFirst, 'stock is reduced only once');

  const badRef = await api('POST', '/sales', { token: cashierToken, body: { ...body, clientRef: 'x' } });
  assert.equal(badRef.status, 422);
});

test('reorder list and not-selling report are admin-only and consistent', async () => {
  // A new item with stock that has never been sold, set below its low stock level.
  const categories = await api('GET', '/categories/options', { token: adminToken });
  const created = await api('POST', '/products', {
    token: adminToken,
    body: {
      name: 'Slow Mover Test Bulb',
      categoryId: categories.data[0].id,
      partType: 'GENUINE',
      unit: 'PCS',
      costPrice: 200,
      sellingPrice: 300,
      openingStock: 2,
      reorderLevel: 5,
      rackLocation: 'Z-9',
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const slowId = created.data.id;

  const reorder = await api('GET', '/reports/reorder', { token: adminToken });
  assert.equal(reorder.status, 200);
  const line = reorder.data.items.find((r) => r.id === slowId);
  assert.ok(line, 'item below its low stock level is on the reorder list');
  assert.equal(line.suggestedQty, 8, 'brings stock up to twice the low stock level');
  assert.equal(line.estimatedCost, 1600);
  assert.equal(line.rackLocation, 'Z-9');

  const fresh = await api('GET', '/reports/non-moving?days=30', { token: adminToken });
  assert.equal(fresh.status, 200);
  assert.ok(!fresh.data.items.some((r) => r.id === slowId), 'an item added today is not yet "not selling"');

  // Pretend the item was added 40 days ago and has never sold since.
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: TEST_DB,
  });
  await db.query('UPDATE products SET created_at = NOW() - INTERVAL 40 DAY WHERE id = ?', [slowId]);
  await db.end();

  const idle = await api('GET', '/reports/non-moving?days=30', { token: adminToken });
  const slow = idle.data.items.find((r) => r.id === slowId);
  assert.ok(slow, 'never-sold item is listed');
  assert.equal(slow.lastSoldAt, null);
  assert.equal(slow.costValue, 400);
  assert.ok(!idle.data.items.some((r) => r.id === productId), 'an item sold today is not listed');

  const badDays = await api('GET', '/reports/non-moving?days=1', { token: adminToken });
  assert.equal(badDays.status, 422);
  assert.equal((await api('GET', '/reports/reorder', { token: cashierToken })).status, 403);
  assert.equal((await api('GET', '/reports/non-moving', { token: cashierToken })).status, 403);
});

test('manual bills are typed by hand and kept apart from sales', async () => {
  const range = `from=${today()}&to=${today()}`;
  const salesBefore = await api('GET', `/reports/sales-summary?${range}`, { token: adminToken });
  const historyBefore = await api('GET', `/sales?${range}`, { token: adminToken });
  const stockBefore = await api('GET', `/products/${productId}`, { token: adminToken });

  const body = {
    clientRef: 'manual-test-0001',
    customerName: 'Kamal',
    customerPhone: '0771234567',
    vehicleNo: 'CAB-1234',
    paymentMethod: 'CASH',
    amountTendered: 5000,
    billDiscount: 100,
    items: [
      { itemName: 'Head lamp (Hiace)', partNumber: 'HL-200', quantity: 2, unitPrice: 1500, discount: 200 },
      { itemName: 'Fitting charge', quantity: 1, unitPrice: 500 },
    ],
  };
  // Manual bills are not part of the Cashier role until the admin ticks them.
  const before = await api('POST', '/manual-bills', { token: cashierToken, body });
  assert.equal(before.status, 403);
  const cashierRole = (await api('GET', `/roles/${cashierRoleId}`, { token: adminToken })).data;
  const granted = await api('PUT', `/roles/${cashierRoleId}`, {
    token: adminToken,
    body: { name: cashierRole.name, permissions: [...cashierRole.permissions, 'manualBills.manage'] },
  });
  assert.equal(granted.status, 200, JSON.stringify(granted.data));

  const invalid = await api('POST', '/manual-bills', {
    token: cashierToken,
    body: { ...body, items: [{ itemName: '', quantity: 0, unitPrice: '' }] },
  });
  assert.equal(invalid.status, 422);

  // A cashier can make one: 3000 - 200 + 500 - 100 = 3200, change 1800.
  const bill = await api('POST', '/manual-bills', { token: cashierToken, body });
  assert.equal(bill.status, 201, JSON.stringify(bill.data));
  assert.match(bill.data.billNo, /^MB-\d{6}$/);
  assert.equal(bill.data.invoiceNo, bill.data.billNo, 'printable with the normal receipt');
  assert.equal(bill.data.totalAmount, 3200);
  assert.equal(bill.data.changeAmount, 1800);
  assert.equal(bill.data.items.length, 2);
  assert.equal(bill.data.items[0].lineTotal, 2800);

  const again = await api('POST', '/manual-bills', { token: cashierToken, body });
  assert.equal(again.data.id, bill.data.id, 'a repeated request does not create a second bill');

  // Sales, sales history and stock are not touched.
  const salesAfter = await api('GET', `/reports/sales-summary?${range}`, { token: adminToken });
  assert.deepEqual(salesAfter.data.totals, salesBefore.data.totals);
  const historyAfter = await api('GET', `/sales?${range}`, { token: adminToken });
  assert.equal(historyAfter.data.total, historyBefore.data.total);
  const stockAfter = await api('GET', `/products/${productId}`, { token: adminToken });
  assert.equal(stockAfter.data.stockQty, stockBefore.data.stockQty);

  const list = await api('GET', `/manual-bills?search=head%20lamp`, { token: cashierToken });
  assert.equal(list.data.total, 1);

  // The report is admin-only and has its own totals.
  assert.equal((await api('GET', `/manual-bills/report?${range}`, { token: cashierToken })).status, 403);
  let report = await api('GET', `/manual-bills/report?${range}`, { token: adminToken });
  assert.equal(report.status, 200, JSON.stringify(report.data));
  assert.equal(report.data.totals.billCount, 1);
  assert.equal(report.data.totals.total, 3200);
  assert.equal(report.data.totals.discounts, 300);
  assert.equal(report.data.items.length, 2);

  // Only an admin cancels; a cancelled bill leaves the totals.
  assert.equal(
    (await api('POST', `/manual-bills/${bill.data.id}/cancel`, { token: cashierToken, body: { reason: 'x' } })).status,
    403,
  );
  const cancelled = await api('POST', `/manual-bills/${bill.data.id}/cancel`, {
    token: adminToken,
    body: { reason: 'Typed wrong price' },
  });
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.data));
  assert.equal(cancelled.data.status, 'CANCELLED');
  report = await api('GET', `/manual-bills/report?${range}`, { token: adminToken });
  assert.equal(report.data.totals.billCount, 0);
  assert.equal(report.data.totals.cancelledCount, 1);
});

test('roles: the admin chooses what staff can use; admin-only areas stay closed', async () => {
  const categories = await api('GET', '/categories/options', { token: adminToken });
  const itemBody = {
    name: 'Role Test Bulb',
    categoryId: categories.data[0].id,
    partType: 'AFTERMARKET',
    unit: 'PCS',
    costPrice: 100,
    sellingPrice: 150,
    openingStock: 0,
    reorderLevel: 0,
  };

  // A store keeper role: add items and brands, but no selling.
  const invalid = await api('POST', '/roles', {
    token: adminToken,
    body: { name: 'Bad', permissions: ['reports.view'] },
  });
  assert.equal(invalid.status, 422, 'admin-only areas cannot be put in a role');

  const role = await api('POST', '/roles', {
    token: adminToken,
    body: { name: 'Store keeper', description: 'Items and stock', permissions: ['items.manage', 'brands.manage'] },
  });
  assert.equal(role.status, 201, JSON.stringify(role.data));
  const duplicate = await api('POST', '/roles', { token: adminToken, body: { name: 'Store keeper', permissions: [] } });
  assert.equal(duplicate.status, 409);

  const user = await api('POST', '/users', {
    token: adminToken,
    body: {
      fullName: 'Kasun',
      username: 'kasun',
      role: 'CASHIER',
      roleId: role.data.id,
      password: 'temp123',
      confirmPassword: 'temp123',
    },
  });
  assert.equal(user.status, 201, JSON.stringify(user.data));
  const first = await api('POST', '/auth/login', { body: { username: 'kasun', password: 'temp123' } });
  const changed = await api('POST', '/auth/change-password', {
    token: first.data.token,
    body: { currentPassword: 'temp123', newPassword: 'kasun456', confirmPassword: 'kasun456' },
  });
  const token = changed.data.token;
  assert.deepEqual(changed.data.user.permissions, ['items.manage', 'brands.manage']);
  assert.equal(changed.data.user.roleName, 'Store keeper');

  // Allowed: add an item (with buying price) and a brand.
  const item = await api('POST', '/products', { token, body: itemBody });
  assert.equal(item.status, 201, JSON.stringify(item.data));
  assert.equal(item.data.costPrice, 100, 'adding items shows buying prices');
  assert.equal((await api('POST', '/brands', { token, body: { name: 'Role Test Brand' } })).status, 201);

  // Not allowed: selling, categories, deleting, and every admin-only area.
  assert.equal((await api('POST', '/sales', { token, body: {} })).status, 403);
  assert.equal((await api('POST', '/categories', { token, body: { name: 'X' } })).status, 403);
  assert.equal((await api('DELETE', `/products/${item.data.id}`, { token })).status, 403);
  for (const url of [
    `/reports/sales-summary?from=${today()}&to=${today()}`,
    `/manual-bills/report?from=${today()}&to=${today()}`,
    '/settings',
    '/users',
    '/roles',
    '/audit-logs',
    '/backups',
    '/cash-closings',
  ]) {
    assert.equal((await api('GET', url, { token })).status, 403, url);
  }

  // A cashier (no item permissions) still does not see buying prices.
  const asCashier = await api('GET', `/products/${item.data.id}`, { token: cashierToken });
  assert.equal(asCashier.data.costPrice, undefined);
  assert.equal((await api('POST', '/products', { token: cashierToken, body: itemBody })).status, 403);

  // Changing the role applies on the next request, without signing in again.
  await api('PUT', `/roles/${role.data.id}`, {
    token: adminToken,
    body: { name: 'Store keeper', permissions: ['items.manage', 'brands.manage', 'sales.pos'] },
  });
  const me = await api('GET', '/auth/me', { token });
  assert.ok(me.data.user.permissions.includes('sales.pos'));

  // A role in use cannot be deleted; an unused one can.
  assert.equal((await api('DELETE', `/roles/${role.data.id}`, { token: adminToken })).status, 400);
  const spare = await api('POST', '/roles', { token: adminToken, body: { name: 'Spare', permissions: [] } });
  assert.equal((await api('DELETE', `/roles/${spare.data.id}`, { token: adminToken })).status, 204);
});

test('items with history cannot be deleted, only deactivated', async () => {
  const del = await api('DELETE', `/products/${productId}`, { token: adminToken });
  assert.equal(del.status, 409);
  const deactivated = await api('PATCH', `/products/${productId}/active`, {
    token: adminToken,
    body: { isActive: false },
  });
  assert.equal(deactivated.data.isActive, false);
  const lookup = await api('GET', '/products/lookup/4987654321012', { token: cashierToken });
  assert.equal(lookup.data.product, null);
});

test('backup and restore round-trip', async () => {
  const backup = await api('POST', '/backups', { token: adminToken });
  assert.equal(backup.status, 201, JSON.stringify(backup.data));

  await api('PATCH', `/products/${productId}/active`, { token: adminToken, body: { isActive: true } });

  const noConfirm = await api('POST', '/backups/restore', {
    token: adminToken,
    body: { fileName: backup.data.fileName },
  });
  assert.equal(noConfirm.status, 422);

  const restored = await api('POST', '/backups/restore', {
    token: adminToken,
    body: { fileName: backup.data.fileName, confirm: 'RESTORE' },
  });
  assert.equal(restored.status, 200, JSON.stringify(restored.data));
  await waitForDatabase();

  const product = await api('GET', `/products/${productId}`, { token: adminToken });
  assert.equal(product.data.isActive, false, 'state from the backup is back');
  const audit = await api('GET', '/audit-logs?search=PRICE_OVERRIDE', { token: adminToken });
  assert.ok(audit.data.total >= 1);

  const download = await fetch(`${baseUrl}/api/backups/${backup.data.fileName}/download`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(download.status, 200);
  assert.ok((await download.arrayBuffer()).byteLength > 100);
  const cashierDownload = await api('GET', `/backups/${backup.data.fileName}/download`, { token: cashierToken });
  assert.equal(cashierDownload.status, 403);
  const escape = await api('GET', `/backups/..%2F..%2Fconfig.json/download`, { token: adminToken });
  assert.equal(escape.status, 404);
});
