/** Unit tests for the Code 128 encoder used for barcode labels. Run with: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeCode128, code128Modules, code128Svg, isEncodable } from '../../shared/code128.js';

// Expected symbol values, cross-checked against the JsBarcode library.
const VECTORS = {
  SM12194: [104, 51, 45, 17, 99, 21, 94, 22, 106],
  SM00001: [104, 51, 45, 16, 99, 0, 1, 77, 106],
  12345678901231: [105, 12, 34, 56, 78, 90, 12, 31, 65, 106],
  A: [104, 33, 34, 106],
  12: [105, 12, 14, 106],
  AB12CD3456: [104, 33, 34, 17, 18, 35, 36, 99, 34, 56, 25, 106],
};

test('encodes item codes and numbers like a standard Code 128 encoder', () => {
  for (const [text, expected] of Object.entries(VECTORS)) {
    assert.deepEqual(encodeCode128(text), expected, text);
  }
});

test('check digit and module widths are valid', () => {
  for (const text of ['SM12194', '4792081000123', 'HAI-1061 (48830M67L00)', '27M1001/22011M84311']) {
    const codes = encodeCode128(text);
    const data = codes.slice(0, -2);
    const check = data.reduce((sum, v, i) => sum + v * (i === 0 ? 1 : i), 0) % 103;
    assert.equal(codes.at(-2), check, `check digit of ${text}`);
    // Every symbol is 11 modules wide, the stop symbol 13.
    const modules = code128Modules(text);
    assert.equal(
      modules.reduce((a, b) => a + b, 0),
      (codes.length - 1) * 11 + 13,
    );
  }
});

test('rejects text a barcode cannot hold', () => {
  assert.equal(isEncodable(''), false);
  assert.equal(isEncodable('ÄBC'), false);
  assert.equal(isEncodable('SM12194'), true);
  assert.throws(() => encodeCode128('😀'));
});

test('SVG uses whole printer dots per bar and fits the label', () => {
  const { svg, widthMm, moduleMm } = code128Svg('SM12194', { maxWidthMm: 36, heightMm: 10, dotsPerMm: 8 });
  assert.ok(widthMm <= 36);
  assert.equal(moduleMm, 0.25, '2 dots per bar at 203 dpi');
  assert.match(svg, /^<svg [^>]*width="[\d.]+mm"/);
  assert.match(svg, /<path d="M10 0h2v1h-2z/, 'starts after the quiet zone with the 2-module start bar');
});
