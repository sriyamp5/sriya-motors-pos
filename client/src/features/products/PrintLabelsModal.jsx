import { useMemo, useState } from 'react';
import { Barcode, Minus, Plus, Printer } from 'lucide-react';
import { LABEL_SIZES, MAX_LABELS_PER_PRINT } from '@shared/constants.js';
import { useShopSettings } from '@/context/SettingsContext.jsx';
import { useToast } from '@/context/ToastContext.jsx';
import { buildLabel, buildLabelsHtml, labelBarcodeValue, labelCss, labelPageSize, labelSize } from '@/lib/labels.js';
import { printDocument } from '@/lib/printing.js';
import { Alert, Button, Modal, Switch } from '@/components/ui/index.js';

const QUICK_COUNTS = [1, 5, 10, 20, 50, 100];
const PREVIEW_SCOPE = '.label-preview';

/** What to show on the label; the last choice is remembered on this computer. */
const OPTIONS_KEY = 'sriya.labelOptions';
const DEFAULT_OPTIONS = { showName: true, showPartNumber: true, showPrice: true, showShopName: true };

function loadOptions() {
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? '{}');
    return Object.fromEntries(
      Object.entries(DEFAULT_OPTIONS).map(([key, value]) => [
        key,
        typeof saved[key] === 'boolean' ? saved[key] : value,
      ]),
    );
  } catch {
    return DEFAULT_OPTIONS;
  }
}

function saveOptions(options) {
  try {
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // Not saved (e.g. private window); the defaults are used next time.
  }
}

/**
 * Prints barcode labels for one item: choose how many, see a preview of the
 * label, and send it to the label printer set up in Settings → Printer.
 */
export function PrintLabelsModal({ product, onClose }) {
  const { settings } = useShopSettings();
  const toast = useToast();
  const [count, setCount] = useState('1');
  const [options, setOptionsState] = useState(loadOptions);
  const [printing, setPrinting] = useState(false);
  const setOptions = (next) => {
    setOptionsState(next);
    saveOptions(next);
  };

  const quantity = Number(count) || 0;
  const valid = quantity >= 1 && quantity <= MAX_LABELS_PER_PRINT;
  const label = useMemo(() => buildLabel(product, settings, options), [product, settings, options]);
  const size = labelSize(settings);
  const columns = Number(settings.labelColumns) || 1;
  const usesOwnBarcode = labelBarcodeValue(product) !== product.itemCode;
  // Shown on screen at twice the real size so it is easy to read.
  const previewScale = size.width > 50 ? 1.6 : 2;

  const setQuantity = (value) => setCount(String(Math.max(1, Math.min(MAX_LABELS_PER_PRINT, value))));

  const print = async () => {
    if (!valid) return;
    setPrinting(true);
    const result = await printDocument(buildLabelsHtml(product, quantity, settings, options), {
      printerName: settings.labelPrinter,
      silent: settings.labelSilentPrint,
      pageSizeMm: labelPageSize(settings),
    });
    setPrinting(false);
    if (result.success) {
      toast.success(`${quantity} label${quantity === 1 ? '' : 's'} sent to the printer`, product.name);
      onClose();
    } else if (result.reason !== 'cancelled') {
      toast.error('Printing failed', result.reason ?? 'Check the label printer is on and connected.');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      busy={printing}
      title="Print barcode labels"
      description={`${product.itemCode} · ${product.name}`}
      footer={
        <>
          <Button onClick={onClose} disabled={printing}>
            Cancel
          </Button>
          <Button variant="primary" icon={Printer} onClick={print} loading={printing} disabled={!valid}>
            {valid ? `Print ${quantity} label${quantity === 1 ? '' : 's'}` : 'Print'}
          </Button>
        </>
      }
    >
      <div className="print-labels">
        <div className="print-labels-preview">
          <div className="small muted">Preview (twice the real size)</div>
          <div className="label-stage">
            <style>{labelCss(settings, PREVIEW_SCOPE)}</style>
            <div
              className="label-preview"
              style={{ width: `${size.width * previewScale}mm`, height: `${size.height * previewScale}mm` }}
            >
              <div
                className="label"
                style={{ transform: `scale(${previewScale})`, transformOrigin: 'top left' }}
                dangerouslySetInnerHTML={{ __html: label.html }}
              />
            </div>
          </div>
          <div className="small muted text-center">
            {LABEL_SIZES[settings.labelSize]?.label ?? '38 × 25 mm'} · {columns} across ·{' '}
            {settings.labelPrinter || 'Windows default printer'}
          </div>
        </div>

        <div className="stack">
          <div>
            <label className="field-label" htmlFor="label-count">
              How many labels?
            </label>
            <div className="label-count">
              <Button
                variant="ghost"
                iconOnly
                icon={Minus}
                aria-label="One less"
                onClick={() => setQuantity(quantity - 1)}
                disabled={quantity <= 1}
              />
              <input
                id="label-count"
                className="input label-count-input"
                inputMode="numeric"
                value={count}
                data-autofocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 3))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') print();
                }}
              />
              <Button
                variant="ghost"
                iconOnly
                icon={Plus}
                aria-label="One more"
                onClick={() => setQuantity(quantity + 1)}
                disabled={quantity >= MAX_LABELS_PER_PRINT}
              />
            </div>
            <div className="label-quick">
              {QUICK_COUNTS.map((n) => (
                <button key={n} type="button" className={quantity === n ? 'active' : ''} onClick={() => setQuantity(n)}>
                  {n}
                </button>
              ))}
              {product.stockQty > 0 && product.stockQty <= MAX_LABELS_PER_PRINT && (
                <button
                  type="button"
                  className={quantity === product.stockQty ? 'active' : ''}
                  onClick={() => setQuantity(product.stockQty)}
                  title="One label for each unit in stock"
                >
                  In stock ({product.stockQty})
                </button>
              )}
            </div>
            {!valid && count !== '' && (
              <div className="field-error">Enter a number from 1 to {MAX_LABELS_PER_PRINT}.</div>
            )}
          </div>

          <div className="stack-sm">
            <Switch
              checked={options.showName}
              onChange={(v) => setOptions({ ...options, showName: v })}
              label="Item name"
              description="Turn off for long names; the part number is then shown large instead."
            />
            <Switch
              checked={options.showPartNumber}
              onChange={(v) => setOptions({ ...options, showPartNumber: v })}
              label="Part number"
            />
            <Switch
              checked={options.showPrice}
              onChange={(v) => setOptions({ ...options, showPrice: v })}
              label="Selling price"
            />
            <Switch
              checked={options.showShopName}
              onChange={(v) => setOptions({ ...options, showShopName: v })}
              label="Shop name"
            />
          </div>

          <div className="label-barcode-info small">
            <Barcode size={15} className="muted" />
            <span>
              Barcode <strong className="mono">{labelBarcodeValue(product)}</strong>{' '}
              <span className="muted">
                ({usesOwnBarcode ? "the item's barcode" : 'the item code'}) — scans at the till.
              </span>
            </span>
          </div>
          {!label.barcodeOk && (
            <Alert tone="warning">
              This barcode is long for a {size.width} mm label and may be hard to scan. Choose a wider label size in
              Settings → Printer, or clear the item&apos;s barcode so the shorter item code is used.
            </Alert>
          )}
        </div>
      </div>
    </Modal>
  );
}
