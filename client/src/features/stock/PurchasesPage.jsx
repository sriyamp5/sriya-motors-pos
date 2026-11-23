import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Truck, Wallet } from 'lucide-react';
import { supplierPaymentSchema, toFieldErrors } from '@shared/schemas/index.js';
import { api } from '@/api/client.js';
import { useApi } from '@/hooks/useApi.js';
import { useDebounce } from '@/hooks/useCommon.js';
import { useToast } from '@/context/ToastContext.jsx';
import { formatDate, formatDateTime, formatMoney, todayIso } from '@/lib/format.js';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Loader,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  TextInput,
} from '@/components/ui/index.js';

const numeric = (value) => value.replace(/[^\d.]/g, '');

/** Payment status of a delivery: not tracked, paid, or the balance still to pay. */
function PaymentBadge({ purchase }) {
  if (purchase.payableAmount === null || purchase.payableAmount === undefined) {
    return <span className="muted">—</span>;
  }
  if (purchase.balance > 0) return <Badge tone="warning">Due {formatMoney(purchase.balance, false)}</Badge>;
  return <Badge tone="success">Paid</Badge>;
}

/** Amount to pay, payments made so far, and a form to record a new payment. */
function SupplierPayments({ purchase, onSaved }) {
  const toast = useToast();
  const needsPayable = purchase.payableAmount === null || purchase.payableAmount === undefined;
  const [form, setForm] = useState({ amount: '', paymentDate: todayIso(), note: '', payableAmount: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const canPay = needsPayable || purchase.balance > 0;

  const save = async () => {
    const parsed = supplierPaymentSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await api.post(`/purchases/${purchase.id}/payments`, parsed.data);
      toast.success('Payment recorded', `${formatMoney(parsed.data.amount)} to ${purchase.supplierName}`);
      setForm({ amount: '', paymentDate: todayIso(), note: '', payableAmount: '' });
      onSaved();
    } catch (error) {
      toast.fromError(error, 'Could not save the payment');
      if (error.fields) setErrors(error.fields);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <strong>Supplier payment</strong>
        <PaymentBadge purchase={purchase} />
      </div>
      <div className="stack" style={{ padding: 16 }}>
        <div className="grid-3">
          <div>
            <div className="small muted">Amount to pay</div>
            <div className="num strong">{needsPayable ? 'Not entered' : formatMoney(purchase.payableAmount)}</div>
          </div>
          <div>
            <div className="small muted">Paid</div>
            <div className="num strong">{formatMoney(purchase.paidAmount)}</div>
          </div>
          <div>
            <div className="small muted">Balance</div>
            <div className={`num strong ${purchase.balance > 0 ? 'text-danger' : ''}`}>
              {needsPayable ? '—' : formatMoney(purchase.balance)}
            </div>
          </div>
        </div>
        {purchase.payments?.length > 0 && (
          <table className="table table-compact">
            <thead>
              <tr>
                <th>Paid on</th>
                <th>Note</th>
                <th>Recorded by</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {purchase.payments.map((p) => (
                <tr key={p.id}>
                  <td>{formatDate(p.paymentDate)}</td>
                  <td>{p.note ?? <span className="muted">—</span>}</td>
                  <td className="small">{p.createdByName}</td>
                  <td className="text-right num">{formatMoney(p.amount, false)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {canPay && (
          <div className="grid-4">
            {needsPayable && (
              <TextInput
                label="Amount to pay"
                inputMode="decimal"
                placeholder="Optional"
                value={form.payableAmount}
                onChange={(e) => setForm({ ...form, payableAmount: numeric(e.target.value) })}
                error={errors.payableAmount}
              />
            )}
            <TextInput
              label="Pay now"
              required
              inputMode="decimal"
              value={form.amount}
              placeholder={purchase.balance > 0 ? String(purchase.balance) : ''}
              onChange={(e) => setForm({ ...form, amount: numeric(e.target.value) })}
              error={errors.amount}
            />
            <TextInput
              label="Payment date"
              required
              type="date"
              max={todayIso()}
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              error={errors.paymentDate}
            />
            <TextInput
              label="Note"
              placeholder="Cash, cheque no…"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              error={errors.note}
            />
          </div>
        )}
        {canPay && (
          <div>
            <Button variant="primary" icon={Wallet} onClick={save} loading={saving}>
              Record payment
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function PurchaseDetailModal({ purchaseId, onClose, onChanged }) {
  const { data, loading, error, reload } = useApi(`/purchases/${purchaseId}`);
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={data ? `${data.grnNo} · ${data.supplierName}` : 'Goods received'}
      description={data ? `Received ${formatDate(data.purchaseDate)} · recorded by ${data.createdByName}` : null}
    >
      {loading && !data && <Loader />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className="stack">
          {data.supplierInvoiceNo && (
            <div>
              Supplier invoice: <strong>{data.supplierInvoiceNo}</strong>
            </div>
          )}
          <div className="card">
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Previous cost</th>
                  <th className="text-right">Buying price</th>
                  <th className="text-right">New selling</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="strong">{i.productName}</div>
                      <div className="small muted">{[i.itemCode, i.partNumber].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td className="text-right num">{i.quantity}</td>
                    <td className="text-right num muted">{formatMoney(i.previousCost, false)}</td>
                    <td className="text-right num">{formatMoney(i.unitCost, false)}</td>
                    <td className="text-right num">
                      {i.newSellingPrice ? formatMoney(i.newSellingPrice, false) : '—'}
                    </td>
                    <td className="text-right num strong">{formatMoney(i.lineTotal, false)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5} className="text-right">
                    Total
                  </td>
                  <td className="text-right num">{formatMoney(data.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {data.notes && <p className="text-2">{data.notes}</p>}
          <SupplierPayments
            purchase={data}
            onSaved={() => {
              reload();
              onChanged?.();
            }}
          />
        </div>
      )}
    </Modal>
  );
}

export function PurchasesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const debouncedSearch = useDebounce(search);
  const { data, loading, error, reload } = useApi('/purchases', { search: debouncedSearch, page, pageSize: 25 });

  const columns = [
    { key: 'grn', header: 'GRN', render: (p) => <span className="mono strong">{p.grnNo}</span> },
    { key: 'date', header: 'Received', render: (p) => formatDate(p.purchaseDate) },
    { key: 'supplier', header: 'Supplier', render: (p) => <span className="strong">{p.supplierName}</span> },
    {
      key: 'invoice',
      header: 'Supplier invoice',
      render: (p) => p.supplierInvoiceNo ?? <span className="muted">—</span>,
    },
    { key: 'items', header: 'Items', align: 'right', render: (p) => <span className="num">{p.itemCount}</span> },
    {
      key: 'by',
      header: 'Recorded',
      render: (p) => (
        <span className="small">
          {p.createdByName} · {formatDateTime(p.createdAt)}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (p) => <span className="num strong">{formatMoney(p.totalAmount, false)}</span>,
    },
    { key: 'payment', header: 'Supplier payment', render: (p) => <PaymentBadge purchase={p} /> },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Receive stock"
        description="Goods received from suppliers."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => navigate('/purchases/new')}>
            Receive stock
          </Button>
        }
      />
      <div className="card">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="GRN no, supplier, supplier invoice"
          />
        </div>
        <DataTable
          columns={columns}
          rows={data?.items}
          loading={loading}
          error={error}
          onRetry={reload}
          onRowClick={(p) => setSelected(p.id)}
          empty={
            <EmptyState
              icon={Truck}
              title="No deliveries recorded"
              action={
                <Button variant="primary" icon={Plus} onClick={() => navigate('/purchases/new')}>
                  Receive stock
                </Button>
              }
            />
          }
        />
        {data && <Pagination {...data} onChange={setPage} />}
      </div>
      {selected && <PurchaseDetailModal purchaseId={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}
