import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, CheckCircle2, CreditCard, FilePlus2, Plus, Printer, Trash2 } from 'lucide-react';
import { createManualBillSchema, toFieldErrors } from '@shared/schemas/index.js';
import { calculateBillTotals, fromCents, toCents } from '@shared/money.js';
import { api } from '@/api/client.js';
import { useToast } from '@/context/ToastContext.jsx';
import { useShopSettings } from '@/context/SettingsContext.jsx';
import { formatMoney } from '@/lib/format.js';
import { buildReceiptHtml } from '@/lib/receipt.js';
import { printDocument } from '@/lib/printing.js';
import { Alert, Button, Card, PageHeader, Segmented, TextInput } from '@/components/ui/index.js';

const numeric = (value) => value.replace(/[^\d.]/g, '');

let lineKey = 0;
const emptyLine = () => ({
  key: (lineKey += 1),
  itemName: '',
  partNumber: '',
  quantity: '1',
  unitPrice: '',
  discount: '',
});

const newRef = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const EMPTY_HEADER = {
  customerName: '',
  customerPhone: '',
  vehicleNo: '',
  notes: '',
  billDiscount: '',
  paymentMethod: 'CASH',
  amountTendered: '',
  cardReference: '',
};

/** A line the user has not started is left off the bill. */
const isBlank = (l) => !l.itemName.trim() && !l.partNumber.trim() && !l.unitPrice && !l.discount;

/**
 * Manual bill: every line is typed by hand (name, price, discount). For goods that
 * are not items in the system yet. Saved on its own (MB-000001), never as a sale,
 * so stock, sales history and profit reports are not affected.
 */
export function NewManualBillPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = useShopSettings();
  const [header, setHeader] = useState(EMPTY_HEADER);
  const [lines, setLines] = useState(() => [emptyLine()]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  // One reference per bill: pressing Save twice, or a retry after a network drop, never makes two bills.
  const billRef = useRef(newRef());
  const firstNameRef = useRef(null);
  const formRef = useRef(null);

  // The value is read straight away: by the time a state updater runs, React may have reset the box.
  const setField = (field, value) => setHeader((h) => ({ ...h, [field]: value }));
  const set = (field) => (e) => setField(field, e.target.value);
  const setMoney = (field) => (e) => setField(field, numeric(e.target.value));
  const updateLine = (index, patch) => setLines((list) => list.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  const filled = lines.filter((l) => !isBlank(l));
  const totals = calculateBillTotals(
    filled.map((l) => ({ quantity: Number(l.quantity) || 0, unitPrice: l.unitPrice, discount: l.discount })),
    header.billDiscount,
  );
  const tendered = header.amountTendered === '' ? totals.total : Number(header.amountTendered);
  const changeCents = toCents(tendered) - toCents(totals.total);

  /** Moves to the item name box of a line (adding a new line after the last one). */
  const focusLine = (index) => {
    setLines((list) => (index >= list.length ? [...list, emptyLine()] : list));
    setTimeout(() => formRef.current?.querySelector(`[data-line="${index}"]`)?.focus(), 0);
  };

  const print = async (bill, reprint = false) => {
    const result = await printDocument(buildReceiptHtml(bill, settings, { reprint }), {
      printerName: settings.receiptPrinter,
      silent: settings.silentPrint,
    });
    if (!result.success && result.reason !== 'cancelled') {
      toast.warning(
        'Bill not printed',
        `${result.reason ?? 'Printer error'}. It is saved — reprint it from Manual bills.`,
      );
    }
  };

  const save = async () => {
    if (saving) return;
    const payload = {
      ...header,
      clientRef: billRef.current,
      amountTendered: header.paymentMethod === 'CASH' ? header.amountTendered : '',
      cardReference: header.paymentMethod === 'CARD' ? header.cardReference : '',
      items: filled.map(({ itemName, partNumber, quantity, unitPrice, discount }) => ({
        itemName,
        partNumber,
        quantity,
        unitPrice,
        discount: discount || 0,
      })),
    };
    const parsed = createManualBillSchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error);
      // Line numbers in errors follow the filled lines; map them back to the rows on screen.
      const mapped = {};
      for (const [key, message] of Object.entries(fieldErrors)) {
        const match = key.match(/^items\.(\d+)\.(.+)$/);
        mapped[match ? `items.${lines.indexOf(filled[Number(match[1])])}.${match[2]}` : key] = message;
      }
      setErrors(mapped);
      toast.warning('Please check the bill', Object.values(fieldErrors)[0]);
      return;
    }
    if (header.paymentMethod === 'CASH' && changeCents < 0) {
      setErrors({ amountTendered: 'Cash received is less than the total' });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const bill = await api.post('/manual-bills', parsed.data);
      setSaved(bill);
      toast.success('Manual bill saved', `${bill.billNo} · ${formatMoney(bill.totalAmount)}`);
      await print(bill);
    } catch (error) {
      toast.fromError(error, 'Could not save the bill');
      if (error.fields) setErrors(error.fields);
    } finally {
      setSaving(false);
    }
  };

  const startNew = () => {
    billRef.current = newRef();
    setHeader(EMPTY_HEADER);
    setLines([emptyLine()]);
    setErrors({});
    setSaved(null);
    setTimeout(() => firstNameRef.current?.focus(), 0);
  };

  const lineError = (index, field) => errors[`items.${index}.${field}`];

  if (saved) {
    return (
      <div className="page">
        <PageHeader title="Manual bill" description="Bill typed by hand. Kept apart from normal sales." />
        <Card>
          <div className="stack text-center" style={{ alignItems: 'center', padding: '24px 0' }}>
            <CheckCircle2 size={48} className="text-success" />
            <h2 style={{ margin: 0 }}>
              Bill <span className="mono">{saved.billNo}</span> saved
            </h2>
            <div className="muted">
              Total <strong className="num">{formatMoney(saved.totalAmount)}</strong>
              {saved.paymentMethod === 'CASH' && Number(saved.changeAmount) > 0 && (
                <>
                  {' '}
                  · Change <strong className="num">{formatMoney(saved.changeAmount)}</strong>
                </>
              )}
            </div>
            <div className="row">
              <Button icon={Printer} onClick={() => print(saved, true)}>
                Reprint
              </Button>
              <Button variant="primary" icon={FilePlus2} onClick={startNew} autoFocus>
                New manual bill
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="page" ref={formRef}>
      <PageHeader
        title="New manual bill"
        description="Type each item, its price and any discount by hand. Not linked to stock, sales history or profit."
        actions={
          <>
            <Button icon={ArrowLeft} onClick={() => navigate('/manual-bills')}>
              Manual bills
            </Button>
            <Button variant="primary" icon={Printer} onClick={save} loading={saving} disabled={!filled.length}>
              Save & print · {formatMoney(totals.total)}
            </Button>
          </>
        }
      />

      <Card title="Customer (optional)">
        <div className="grid-3">
          <TextInput
            label="Customer name"
            value={header.customerName}
            onChange={set('customerName')}
            error={errors.customerName}
          />
          <TextInput
            label="Phone"
            inputMode="tel"
            value={header.customerPhone}
            onChange={set('customerPhone')}
            error={errors.customerPhone}
          />
          <TextInput
            label="Vehicle number"
            value={header.vehicleNo}
            onChange={set('vehicleNo')}
            error={errors.vehicleNo}
          />
        </div>
      </Card>

      <div className="card">
        <div className="table-wrap">
          <table className="table manual-bill-lines">
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>Item name</th>
                <th style={{ width: 150 }}>Part number</th>
                <th style={{ width: 90 }}>Qty</th>
                <th style={{ width: 140 }}>Price (Rs.)</th>
                <th style={{ width: 130 }}>Discount (Rs.)</th>
                <th className="text-right" style={{ width: 130 }}>
                  Amount
                </th>
                <th style={{ width: 44 }} />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const grossCents = toCents(line.unitPrice) * (Number(line.quantity) || 0);
                const nextOnEnter = (e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  focusLine(index + 1);
                };
                return (
                  <tr key={line.key}>
                    <td className="muted">{index + 1}</td>
                    <td>
                      <input
                        ref={index === 0 ? firstNameRef : undefined}
                        data-line={index}
                        className="input"
                        placeholder="e.g. Head lamp - Hiace"
                        value={line.itemName}
                        autoFocus={index === 0}
                        onChange={(e) => updateLine(index, { itemName: e.target.value })}
                        aria-invalid={Boolean(lineError(index, 'itemName'))}
                      />
                      {lineError(index, 'itemName') && (
                        <div className="field-error">{lineError(index, 'itemName')}</div>
                      )}
                    </td>
                    <td>
                      <input
                        className="input"
                        placeholder="Optional"
                        value={line.partNumber}
                        onChange={(e) => updateLine(index, { partNumber: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        className="input input-num"
                        inputMode="numeric"
                        value={line.quantity}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateLine(index, { quantity: e.target.value.replace(/\D/g, '') })}
                        aria-invalid={Boolean(lineError(index, 'quantity'))}
                      />
                      {lineError(index, 'quantity') && (
                        <div className="field-error">{lineError(index, 'quantity')}</div>
                      )}
                    </td>
                    <td>
                      <input
                        className="input input-num"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={line.unitPrice}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateLine(index, { unitPrice: numeric(e.target.value) })}
                        onKeyDown={nextOnEnter}
                        aria-invalid={Boolean(lineError(index, 'unitPrice'))}
                      />
                      {lineError(index, 'unitPrice') && (
                        <div className="field-error">{lineError(index, 'unitPrice')}</div>
                      )}
                    </td>
                    <td>
                      <input
                        className="input input-num"
                        inputMode="decimal"
                        placeholder="0"
                        value={line.discount}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateLine(index, { discount: numeric(e.target.value) })}
                        onKeyDown={nextOnEnter}
                        aria-invalid={Boolean(lineError(index, 'discount'))}
                      />
                      {lineError(index, 'discount') && (
                        <div className="field-error">{lineError(index, 'discount')}</div>
                      )}
                    </td>
                    <td className="text-right num strong">
                      {formatMoney(fromCents(grossCents - toCents(line.discount)), false)}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        icon={Trash2}
                        aria-label="Remove line"
                        disabled={lines.length === 1}
                        onClick={() => setLines((list) => list.filter((_, i) => i !== index))}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="card-footer row-between">
          <Button size="sm" variant="soft" icon={Plus} onClick={() => focusLine(lines.length)}>
            Add line
          </Button>
          <span className="small muted">Press Enter in the price or discount box to go to the next line.</span>
        </div>
      </div>
      {errors.items && <Alert tone="danger">{errors.items}</Alert>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <Card title="Payment">
          <div className="stack">
            <Segmented
              value={header.paymentMethod}
              onChange={(paymentMethod) => setHeader((h) => ({ ...h, paymentMethod }))}
              options={[
                { value: 'CASH', label: 'Cash', icon: Banknote },
                { value: 'CARD', label: 'Card', icon: CreditCard },
              ]}
            />
            {header.paymentMethod === 'CASH' ? (
              <TextInput
                label="Cash received"
                inputMode="decimal"
                placeholder={totals.total > 0 ? totals.total.toFixed(2) : '0.00'}
                value={header.amountTendered}
                onChange={setMoney('amountTendered')}
                error={errors.amountTendered}
                hint={changeCents >= 0 ? `Change ${formatMoney(fromCents(changeCents))}` : 'Less than the total'}
              />
            ) : (
              <TextInput
                label="Card reference"
                placeholder="Optional, e.g. last 4 digits"
                value={header.cardReference}
                onChange={set('cardReference')}
                error={errors.cardReference}
              />
            )}
            <TextInput
              label="Note"
              placeholder="Optional"
              value={header.notes}
              onChange={set('notes')}
              error={errors.notes}
            />
          </div>
        </Card>

        <Card title="Total">
          <div className="stack-sm">
            <div className="total-row">
              <span>Subtotal</span>
              <span className="num">{formatMoney(totals.subtotal)}</span>
            </div>
            {totals.itemDiscountTotal > 0 && (
              <div className="total-row">
                <span>Item discounts</span>
                <span className="num">- {formatMoney(totals.itemDiscountTotal)}</span>
              </div>
            )}
            <TextInput
              label="Bill discount (Rs.)"
              inputMode="decimal"
              placeholder="0"
              value={header.billDiscount}
              onChange={setMoney('billDiscount')}
              error={errors.billDiscount}
            />
            <div className="grand-total">
              <span>Total</span>
              <span className="num" style={{ fontSize: 22 }}>
                {formatMoney(totals.total)}
              </span>
            </div>
            <Button variant="primary" icon={Printer} onClick={save} loading={saving} disabled={!filled.length}>
              Save & print
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
