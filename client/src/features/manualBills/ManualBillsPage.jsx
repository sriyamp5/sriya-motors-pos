import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, FilePen, FilePlus2, Printer, Receipt, Wallet } from 'lucide-react';
import { useApi } from '@/hooks/useApi.js';
import { useDebounce } from '@/hooks/useCommon.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { useShopSettings } from '@/context/SettingsContext.jsx';
import { api } from '@/api/client.js';
import { daysAgoIso, formatDateTime, formatMoney, todayIso } from '@/lib/format.js';
import { buildReceiptHtml } from '@/lib/receipt.js';
import { printDocument } from '@/lib/printing.js';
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
  StatCard,
  TextInput,
} from '@/components/ui/index.js';

const RANGES = [
  { value: 'today', label: 'Today', from: () => todayIso() },
  { value: '7d', label: 'Last 7 days', from: () => daysAgoIso(6) },
  { value: '30d', label: 'Last 30 days', from: () => daysAgoIso(29) },
  { value: 'all', label: 'All dates', from: () => undefined },
];

export const ManualBillStatus = ({ status }) =>
  status === 'CANCELLED' ? <Badge tone="danger">Cancelled</Badge> : <Badge tone="success">Active</Badge>;

const PaymentLabel = ({ method }) => (
  <Badge tone={method === 'CARD' ? 'info' : 'default'}>{method === 'CARD' ? 'Card' : 'Cash'}</Badge>
);

/** One manual bill: lines, totals, reprint and (admins) cancel. */
function ManualBillModal({ billId, onClose, onChanged }) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { settings } = useShopSettings();
  const { data: bill, loading, error, reload } = useApi(`/manual-bills/${billId}`);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const reprint = async () => {
    const result = await printDocument(buildReceiptHtml(bill, settings, { reprint: true }), {
      printerName: settings.receiptPrinter,
      silent: settings.silentPrint,
    });
    if (result.success) toast.success('Bill sent to printer');
    else if (result.reason !== 'cancelled') toast.warning('Not printed', result.reason ?? 'Printer error');
  };

  const cancelBill = async () => {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      await api.post(`/manual-bills/${billId}/cancel`, { reason });
      toast.success('Bill cancelled', bill.billNo);
      setCancelling(false);
      reload();
      onChanged?.();
    } catch (err) {
      toast.fromError(err, 'Could not cancel');
    } finally {
      setBusy(false);
    }
  };

  const active = bill?.status === 'ACTIVE';

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size="lg"
      title={bill ? `Manual bill ${bill.billNo}` : 'Manual bill'}
      description={bill ? formatDateTime(bill.createdAt) : null}
      footer={
        bill &&
        (cancelling ? (
          <>
            <Button onClick={() => setCancelling(false)} disabled={busy}>
              Back
            </Button>
            <Button variant="danger" icon={Ban} onClick={cancelBill} loading={busy} disabled={!reason.trim()}>
              Cancel this bill
            </Button>
          </>
        ) : (
          <>
            {isAdmin && active && (
              <Button icon={Ban} onClick={() => setCancelling(true)}>
                Cancel bill
              </Button>
            )}
            <Button variant="primary" icon={Printer} onClick={reprint}>
              Reprint
            </Button>
          </>
        ))
      }
    >
      {loading && !bill && <Loader />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {bill && (
        <div className="stack">
          {cancelling && (
            <TextInput
              label="Why is this bill cancelled?"
              required
              autoFocus
              placeholder="e.g. Typed the wrong price"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              hint="The bill stays on record, marked cancelled, and is left out of the totals."
            />
          )}
          <div className="grid-2">
            <dl className="dl">
              <dt>Status</dt>
              <dd>
                <ManualBillStatus status={bill.status} />
              </dd>
              <dt>Payment</dt>
              <dd className="row">
                <PaymentLabel method={bill.paymentMethod} />
                {bill.cardReference && <span className="small muted">{bill.cardReference}</span>}
              </dd>
              <dt>Made by</dt>
              <dd>{bill.cashierName}</dd>
              {bill.status === 'CANCELLED' && (
                <>
                  <dt>Cancelled</dt>
                  <dd>
                    {bill.cancelledByName} · {formatDateTime(bill.cancelledAt)}
                    <div className="small muted">{bill.cancelReason}</div>
                  </dd>
                </>
              )}
            </dl>
            <dl className="dl">
              <dt>Customer</dt>
              <dd>{bill.customerName || 'Walk-in'}</dd>
              {bill.customerPhone && (
                <>
                  <dt>Phone</dt>
                  <dd>{bill.customerPhone}</dd>
                </>
              )}
              {bill.vehicleNo && (
                <>
                  <dt>Vehicle</dt>
                  <dd>{bill.vehicleNo}</dd>
                </>
              )}
              {bill.notes && (
                <>
                  <dt>Note</dt>
                  <dd>{bill.notes}</dd>
                </>
              )}
            </dl>
          </div>

          <div className="card">
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Item (typed by hand)</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Discount</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="strong">{item.itemName}</div>
                      {item.partNumber && <div className="small muted">{item.partNumber}</div>}
                    </td>
                    <td className="text-right num">{item.quantity}</td>
                    <td className="text-right num">{formatMoney(item.unitPrice, false)}</td>
                    <td className="text-right num">{item.discount > 0 ? formatMoney(item.discount, false) : '—'}</td>
                    <td className="text-right num strong">{formatMoney(item.lineTotal, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="stack-sm" style={{ width: 280, marginLeft: 'auto' }}>
            <div className="total-row">
              <span>Subtotal</span>
              <span className="num">{formatMoney(bill.subtotal)}</span>
            </div>
            {bill.itemDiscountTotal > 0 && (
              <div className="total-row">
                <span>Item discounts</span>
                <span className="num">- {formatMoney(bill.itemDiscountTotal)}</span>
              </div>
            )}
            {bill.billDiscount > 0 && (
              <div className="total-row">
                <span>Bill discount</span>
                <span className="num">- {formatMoney(bill.billDiscount)}</span>
              </div>
            )}
            <div className="grand-total">
              <span>Total</span>
              <span className="num" style={{ fontSize: 22 }}>
                {formatMoney(bill.totalAmount)}
              </span>
            </div>
            {bill.paymentMethod === 'CASH' && (
              <div className="total-row small">
                <span>Cash {formatMoney(bill.amountTendered)}</span>
                <span>Change {formatMoney(bill.changeAmount)}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

/** List of manual bills, separate from Sales history. */
export function ManualBillsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [range, setRange] = useState('today');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const debouncedSearch = useDebounce(search);

  const from = RANGES.find((r) => r.value === range).from();
  const { data, loading, error, reload } = useApi('/manual-bills', {
    search: debouncedSearch,
    from: debouncedSearch ? undefined : from,
    to: debouncedSearch || !from ? undefined : todayIso(),
    status,
    page,
    pageSize: 25,
  });

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const columns = [
    { key: 'no', header: 'Bill no', render: (b) => <span className="mono strong">{b.billNo}</span> },
    { key: 'date', header: 'Date', render: (b) => <span className="nowrap">{formatDateTime(b.createdAt)}</span> },
    {
      key: 'customer',
      header: 'Customer',
      render: (b) =>
        b.customerName ? (
          <div>
            <div>{b.customerName}</div>
            <div className="small muted">{[b.customerPhone, b.vehicleNo].filter(Boolean).join(' · ')}</div>
          </div>
        ) : (
          <span className="muted">Walk-in{b.vehicleNo ? ` · ${b.vehicleNo}` : ''}</span>
        ),
    },
    { key: 'items', header: 'Items', align: 'right', render: (b) => <span className="num">{b.itemCount}</span> },
    { key: 'method', header: 'Payment', render: (b) => <PaymentLabel method={b.paymentMethod} /> },
    { key: 'status', header: 'Status', render: (b) => <ManualBillStatus status={b.status} /> },
    { key: 'by', header: 'Made by', render: (b) => <span className="small">{b.cashierName}</span> },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (b) => (
        <span className={`num strong ${b.status === 'CANCELLED' ? 'muted strike' : ''}`}>
          {formatMoney(b.totalAmount, false)}
        </span>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Manual bills"
        description="Bills typed by hand for goods not in the system. Kept apart from sales history, stock and profit."
        actions={
          <Button variant="primary" icon={FilePlus2} onClick={() => navigate('/manual-bills/new')}>
            New manual bill
          </Button>
        }
      />

      {data?.summary && (
        <div className="grid-2">
          <StatCard icon={Receipt} label="Manual bills" value={data.summary.count} sub="Cancelled bills not counted" />
          <StatCard
            icon={Wallet}
            tone="accent"
            label="Manual bill value"
            value={formatMoney(data.summary.totalAmount)}
          />
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={resetPage(setSearch)}
            placeholder="Bill no, customer, phone, vehicle, item name"
          />
          <select
            className="select"
            value={range}
            onChange={(e) => resetPage(setRange)(e.target.value)}
            disabled={Boolean(search)}
          >
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <select className="select" value={status} onChange={(e) => resetPage(setStatus)(e.target.value)}>
            <option value="">All bills</option>
            <option value="ACTIVE">Active</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <DataTable
          columns={columns}
          rows={data?.items}
          loading={loading}
          error={error}
          onRetry={reload}
          onRowClick={(b) => setSelected(b.id)}
          empty={
            <EmptyState
              icon={FilePen}
              title="No manual bills found"
              message="Use New manual bill to type a bill by hand."
            />
          }
        />
        {data && <Pagination {...data} onChange={setPage} />}
      </div>

      {selected && <ManualBillModal billId={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}
