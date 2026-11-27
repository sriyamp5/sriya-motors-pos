import { formatMoney } from '@shared/money.js';
import { LABEL_SIZES } from '@shared/constants.js';
import { code128Svg, isEncodable } from '@shared/code128.js';

/**
 * Builds a self-contained HTML page of barcode labels for a thermal label
 * printer. Each printed page is one row of labels (1, 2 or 3 across), sized
 * exactly to the label roll, so it works with the printer driver's label size.
 *
 * The barcode is Code 128 of the item's own barcode when it has one, otherwise
 * of its item code (e.g. "SM12194"). The till already finds items by both, so
 * every label scans without any extra setup.
 */

const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

/** Gap between labels across the roll, in mm (standard for 2-up and 3-up rolls). */
const COLUMN_GAP_MM = 2;
/** Most thermal label printers print at 203 dpi = 8 dots per mm. */
const DOTS_PER_MM = 8;
/** Bars narrower than this (2 dots) are hard to scan. */
const MIN_GOOD_MODULE_MM = 0.25;

/** What a label shows unless the user changes it: only the barcode and the selling price. */
export const DEFAULT_LABEL_OPTIONS = Object.freeze({
  showName: false,
  showPartNumber: false,
  showPrice: true,
  showShopName: false,
});

/** The value that goes into the barcode for an item. */
export function labelBarcodeValue(product) {
  const own = String(product.barcode ?? '').trim();
  return own && isEncodable(own) ? own : product.itemCode;
}

export function labelSize(settings) {
  return LABEL_SIZES[settings?.labelSize] ?? LABEL_SIZES['38x25'];
}

/** Page size of one row of labels, in mm. */
export function labelPageSize(settings) {
  const { width, height } = labelSize(settings);
  const columns = Number(settings?.labelColumns) || 1;
  return { width: width * columns + COLUMN_GAP_MM * (columns - 1), height };
}

/**
 * Inner HTML of one label (also used for the on-screen preview).
 * @returns {{ html: string, barcodeOk: boolean }}
 */
export function buildLabel(product, settings, options = {}) {
  const { showShopName, showName, showPartNumber, showPrice } = { ...DEFAULT_LABEL_OPTIONS, ...options };
  const { width, height } = labelSize(settings);
  const small = height < 25;
  const value = labelBarcodeValue(product);
  const barcode = code128Svg(value, { maxWidthMm: width - 2, heightMm: 10, dotsPerMm: DOTS_PER_MM });

  const code = `<span class="code">${escapeHtml(value)}</span>`;
  const price = showPrice ? `<span class="price">${escapeHtml(formatMoney(product.sellingPrice))}</span>` : '';
  // A short item code fits next to the price; a long barcode number gets its own line so it is never cut off.
  const longCode = value.length > 9;
  // Without the item name, the part number becomes the main (large, bold) text line.
  const partMain = !showName;
  const showPart = showPartNumber && product.partNumber && (!small || partMain);
  const parts = [
    showShopName && !small && settings?.shopName ? `<div class="shop">${escapeHtml(settings.shopName)}</div>` : '',
    showName ? `<div class="name${small ? ' one' : ''}">${escapeHtml(product.name)}</div>` : '',
    showPart ? `<div class="part${partMain ? ' main' : ''}">${escapeHtml(product.partNumber)}</div>` : '',
    `<div class="bars">${barcode.svg}</div>`,
    longCode ? `<div class="foot under">${code}</div>` : '',
    longCode ? (price ? `<div class="foot">${price}</div>` : '') : `<div class="foot">${code}${price}</div>`,
  ];
  return { html: parts.join(''), barcodeOk: barcode.moduleMm >= MIN_GOOD_MODULE_MM };
}

/** CSS for a label; `scope` limits it to the preview on screen. */
export function labelCss(settings, scope = '') {
  const { width, height } = labelSize(settings);
  const s = scope ? `${scope} ` : '';
  return `
  ${s}.label { width: ${width}mm; height: ${height}mm; padding: 1mm 1.2mm; overflow: hidden; box-sizing: border-box;
    display: flex; flex-direction: column; font-family: Arial, 'Segoe UI', sans-serif; color: #000; background: #fff; }
  ${s}.label .shop { font-size: 5.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3pt;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; line-height: 1.25; }
  ${s}.label .name { font-size: ${height >= 30 ? 7.5 : 6.5}pt; font-weight: 700; line-height: 1.15; text-align: center;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  ${s}.label .name.one { -webkit-line-clamp: 1; }
  ${s}.label .part { font-size: 5.5pt; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    line-height: 1.25; }
  ${s}.label .part.main { font-size: ${width <= 30 ? 7 : height >= 30 ? 9.5 : 8.5}pt; font-weight: 800;
    letter-spacing: 0.3pt; line-height: 1.2; margin-top: 0.3mm; }
  ${s}.label .bars { flex: 1 1 auto; min-height: 4mm; display: flex; justify-content: center; margin: 0.4mm 0 0.2mm; }
  ${s}.label .bars svg { height: 100%; display: block; }
  ${s}.label .foot { display: flex; justify-content: space-between; align-items: baseline; gap: 1mm; line-height: 1.1; }
  ${s}.label .code { font-family: 'Consolas', 'Courier New', monospace; font-size: ${width <= 30 ? 5.5 : 6}pt;
    letter-spacing: 0.2pt; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  ${s}.label .price { font-size: ${width <= 30 ? 6.5 : height >= 30 ? 10 : 8.5}pt; font-weight: 800; white-space: nowrap;
    margin-left: auto; flex: none; }
  ${s}.label .foot .code:only-child, ${s}.label .foot .price:only-child { margin: 0 auto; }
  ${s}.label .shop, ${s}.label .name, ${s}.label .part, ${s}.label .foot { flex: none; }
  ${s}.label .foot.under .code { overflow: visible; letter-spacing: 0.6pt; }`;
}

/** Full printable page with `quantity` labels of the item. */
export function buildLabelsHtml(product, quantity, settings, options) {
  const columns = Number(settings?.labelColumns) || 1;
  const page = labelPageSize(settings);
  const label = `<div class="label">${buildLabel(product, settings, options).html}</div>`;
  const rows = [];
  for (let printed = 0; printed < quantity; printed += columns) {
    rows.push(`<div class="row">${label.repeat(Math.min(columns, quantity - printed))}</div>`);
  }

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Labels ${escapeHtml(product.itemCode)}</title>
<style>
  @page { size: ${page.width}mm ${page.height}mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  .row { width: ${page.width}mm; height: ${page.height}mm; display: flex; gap: ${COLUMN_GAP_MM}mm; overflow: hidden;
    break-after: page; page-break-after: always; }
  .row:last-child { break-after: auto; page-break-after: auto; }
  ${labelCss(settings)}
</style></head>
<body>${rows.join('')}</body></html>`;
}
