import { BrowserWindow } from 'electron';
import log from 'electron-log/main.js';

/** Accepts only a sensible paper size from the page (10 mm to 300 mm each side). */
const validPageSize = (size) =>
  Boolean(size) && [size.width, size.height].every((v) => Number.isInteger(v) && v >= 10_000 && v <= 300_000);

/**
 * Prints an HTML document (a receipt or barcode labels) through a hidden window.
 * With `silent` the job goes straight to the selected printer without a
 * dialog, which is what a busy counter needs. Receipts take the paper size
 * from the printer driver (80 mm roll); labels pass their own `pageSize`.
 */
export async function printHtml({ html, printerName, silent, pageSize }) {
  const window = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, javascript: false },
  });

  try {
    await window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    return await new Promise((resolve) => {
      window.webContents.print(
        {
          silent: Boolean(silent),
          deviceName: printerName || undefined,
          printBackground: true,
          margins: { marginType: 'none' },
          // Barcode labels pass the label size ({ width, height } in microns); receipts leave it to the driver.
          ...(validPageSize(pageSize) ? { pageSize } : {}),
        },
        (success, failureReason) => {
          if (!success && failureReason !== 'cancelled') log.warn(`Printing failed: ${failureReason}`);
          resolve({ success, reason: success ? null : failureReason });
        },
      );
    });
  } catch (error) {
    log.error('Printing error', error);
    return { success: false, reason: error.message };
  } finally {
    // Give the spooler a moment to receive the job before the window is destroyed.
    setTimeout(() => window.destroy(), 1500);
  }
}
