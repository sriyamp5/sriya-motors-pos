/**
 * Code 128 barcode encoder (no dependencies).
 *
 * Code 128 is read by every common barcode scanner and can hold letters and
 * digits, so it is used for the shop's own item labels (e.g. "SM12194").
 * Runs of digits are packed two per symbol (code set C) to keep labels short.
 *
 * The result is plain SVG markup, because labels are printed from a page that
 * runs without JavaScript in the desktop app.
 */

// Bar/space widths for symbol values 0..106 (106 = stop, which has 7 elements).
const PATTERNS = [
  '212222',
  '222122',
  '222221',
  '121223',
  '121322',
  '131222',
  '122213',
  '122312',
  '132212',
  '221213',
  '221312',
  '231212',
  '112232',
  '122132',
  '122231',
  '113222',
  '123122',
  '123221',
  '223211',
  '221132',
  '221231',
  '213212',
  '223112',
  '312131',
  '311222',
  '321122',
  '321221',
  '312212',
  '322112',
  '322211',
  '212123',
  '212321',
  '232121',
  '111323',
  '131123',
  '131321',
  '112313',
  '132113',
  '132311',
  '211313',
  '231113',
  '231311',
  '112133',
  '112331',
  '132131',
  '113123',
  '113321',
  '133121',
  '313121',
  '211331',
  '231131',
  '213113',
  '213311',
  '213131',
  '311123',
  '311321',
  '331121',
  '312113',
  '312311',
  '332111',
  '314111',
  '221411',
  '431111',
  '111224',
  '111422',
  '121124',
  '121421',
  '141122',
  '141221',
  '112214',
  '112412',
  '122114',
  '122411',
  '142112',
  '142211',
  '241211',
  '221114',
  '413111',
  '241112',
  '134111',
  '111242',
  '121142',
  '121241',
  '114212',
  '124112',
  '124211',
  '411212',
  '421112',
  '421211',
  '212141',
  '214121',
  '412121',
  '111143',
  '111341',
  '131141',
  '114113',
  '114311',
  '411113',
  '411311',
  '113141',
  '114131',
  '311141',
  '411131',
  '211412',
  '211214',
  '211232',
  '2331112',
];

const START_B = 104;
const START_C = 105;
const CODE_B = 100; // switch to set B (from set C)
const CODE_C = 99; // switch to set C (from set B)
const STOP = 106;

/** Quiet zone (empty space) needed on each side, in modules. */
export const QUIET_ZONE_MODULES = 10;

/** True when the text can be put in a Code 128 barcode (printable ASCII). */
export const isEncodable = (text) => typeof text === 'string' && /^[\x20-\x7e]{1,80}$/.test(text);

const digitRunAt = (text, i) => {
  let n = 0;
  while (i + n < text.length && text[i + n] >= '0' && text[i + n] <= '9') n += 1;
  return n;
};

/** Symbol values for the text, including start, check digit and stop. */
export function encodeCode128(text) {
  if (!isEncodable(text)) throw new Error('A barcode can only contain letters, digits and common symbols.');

  const codes = [];
  let set = null;
  let i = 0;
  while (i < text.length) {
    const run = digitRunAt(text, i);
    // Set C pays off for an even run of 4+ digits, or 2+ digits that are the whole text.
    // For an odd run the first digit goes in set B, so "SM12194" becomes S M 1 | 21 94.
    const useC =
      (run >= 4 && (run % 2 === 0 || set === null)) || (set === null && run === text.length && run % 2 === 0);
    if (useC) {
      const pairs = Math.floor(run / 2);
      if (set === null) codes.push(START_C);
      else if (set !== 'C') codes.push(CODE_C);
      set = 'C';
      for (let p = 0; p < pairs; p += 1) {
        codes.push(Number(text.slice(i, i + 2)));
        i += 2;
      }
    } else {
      if (set === null) codes.push(START_B);
      else if (set !== 'B') codes.push(CODE_B);
      set = 'B';
      codes.push(text.charCodeAt(i) - 32);
      i += 1;
    }
  }

  const check = codes.reduce((sum, value, index) => sum + value * (index === 0 ? 1 : index), 0) % 103;
  return [...codes, check, STOP];
}

/** Bar/space module widths for the text, e.g. "211214..." as numbers. */
export function code128Modules(text) {
  return encodeCode128(text)
    .map((value) => PATTERNS[value])
    .join('')
    .split('')
    .map(Number);
}

/**
 * SVG markup for the barcode, sized in millimetres.
 * The module (narrowest bar) width is chosen to fit `maxWidthMm`, rounded down
 * to whole printer dots so every bar prints with the same width.
 */
export function code128Svg(text, { maxWidthMm, heightMm, dotsPerMm = 8 } = {}) {
  const modules = code128Modules(text);
  const totalModules = modules.reduce((a, b) => a + b, 0) + QUIET_ZONE_MODULES * 2;
  const dotsPerModule = Math.max(1, Math.floor((maxWidthMm * dotsPerMm) / totalModules));
  const moduleMm = dotsPerModule / dotsPerMm;
  const widthMm = totalModules * moduleMm;

  let x = QUIET_ZONE_MODULES;
  let path = '';
  modules.forEach((width, index) => {
    // Even positions are bars, odd positions are spaces.
    if (index % 2 === 0) path += `M${x} 0h${width}v1h-${width}z`;
    x += width;
  });

  return {
    widthMm,
    moduleMm,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" ` +
      `viewBox="0 0 ${totalModules} 1" preserveAspectRatio="none" shape-rendering="crispEdges">` +
      `<path d="${path}" fill="#000"/></svg>`,
  };
}
