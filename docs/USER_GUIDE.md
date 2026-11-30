# User guide

For cashiers and admins at Sriya Motors.

> The same guide is inside the system: **User guide** in the menu (or the **?** button at the top), in English and Sinhala. Cashiers only see the cashier topics. To change that text, edit `client/src/features/help/guideContent.js` (both languages).

## Signing in

Enter your user name and password. The first time, you are asked to choose your own password. If you forget it, ask an admin to reset it.

After 5 wrong passwords the account is locked for 5 minutes.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| **F1** | New sale (from any screen) |
| **F2** | Jump to the search / scan box |
| **F9** | Charge (open payment) |
| **Enter** | Confirm payment / start next sale |
| **Esc** | Close a window |
| **F11** | Full screen |

## Making a sale

1. Click **New sale** (or press **F1**).
2. **Scan** each part with the barcode scanner. Scanning the same part again increases the quantity.
   - No barcode? Type the name, part number, brand or vehicle (for example "axio") in the search box and choose the item. You can also type the item code (SM00012) or part number and press Enter.
3. Change the **quantity**, **price** or **discount** on a line if needed.
   - A changed price shows **Price changed** with the system price crossed out. This is allowed and is recorded for the owner.
   - You cannot sell below the minimum price. If you see that message, ask an admin.
4. Optional: add a **bill discount** on the right.
5. Press **Charge** (**F9**). Check the bill with the customer.
6. Choose the payment:
   - **Cash**: type the cash received (or click **Exact** or a note amount). The change is shown in large figures.
   - **Card**: optionally enter the last 4 digits or approval code.
   - **Credit**: choose an existing customer or enter a name and phone number. The amount is added to their balance.
7. Press **Confirm** (or Enter). The receipt prints and stock is reduced.
8. Press **Enter** for the next customer.

The bill on screen is saved automatically. If the computer restarts in the middle of a bill, it is still there when you come back.

## Reprinting a receipt

**Sales history** → click the invoice → **Reprint**. Reprints are marked "REPRINT".

## Returns

1. **Returns** → type the invoice number from the receipt (for example `INV-000123`, or just `123`) → **Find invoice**.
2. Click **Return items**.
3. Enter the quantity for each returned part. Untick **Back to stock** if the part is damaged.
4. Choose the refund method and reason, then **Confirm return**.

The refund is calculated automatically, including any discounts on the original bill.

## Customers and credit

**Customers** lists customers and their balance due. Click the book icon to see the account and **Receive payment**.

## Admin tasks

| Task | Where |
| --- | --- |
| Add or edit items, set buying and selling prices, markup | Items → Add item / click an item |
| Record a delivery from a supplier | Receive stock → Receive stock |
| Correct stock after counting or damage | Stock adjustments → New adjustment |
| See an item's stock history | Items → clock icon |
| Sales, profit, price changes, staff, stock value | Reports |
| What to order, and from which supplier | Reports → Reorder list |
| Items that are not selling | Reports → Not selling |
| Print barcode labels for an item | Items → barcode icon on the row |
| Pay a supplier, see what is still owed | Receive stock → click a delivery; Reports → Supplier payments |
| Count cash at closing time | Day end |
| Add cashiers or admins, reset passwords, deactivate staff | Users |
| Who did what | Activity log |
| Shop details, printer, backups, updates | Settings |

### Markup

In the item form, enter the buying price, type a markup % (for example 50) and click **Apply**. Rs. 1,000 at 50% becomes Rs. 1,500. When receiving stock you can also enter a new selling price for each line.

### Discounts

**On a bill:** each line and the bill discount have a **%** / **Rs** switch.
- With **%**, type the percentage (for example 10). The amount is worked out and shown under the box, and it updates when the quantity or price changes.
- With **Rs**, type a fixed amount.

**Default discount for an item:** open the item and fill in **Discount %**. Leave it at 0 for no discount. When the item is added to a bill, the line starts with that discount, and the cashier can still change it. Items with a discount show a green **-10%** badge next to the price on the Items screen.

A cashier cannot sell below the buying price. A larger discount needs an admin, unless **Settings** allows it.

### Low stock

Each item has a **Low stock alert at** level. The red number next to **Items** in the menu and the **Needs restocking** list on the dashboard show items at or below that level. Use the stock filter on the Items screen to see them all.

**Reports → Reorder list** turns this into an order list. It groups the items by the supplier they were last bought from and suggests an order quantity: enough to reach twice the low stock level, or the last 30 days of sales if that is more. It also shows the estimated cost at the last buying price. Use **Export to Excel (CSV)** to send it to a supplier.

### Items that are not selling

**Reports → Not selling** lists items in stock that have had no sale in the last 30, 60, 90, 180 or 365 days. The items holding the most money come first. It shows the rack, the units in stock, the money held at buying price and the date of the last sale. Items added during the period are left out until the period has passed. Use it to decide what to discount, return to the supplier or stop ordering.

### Barcode labels

On the **Items** screen, click the **barcode icon** on an item's row. Type how many labels you need (or tap 1, 5, 10, 20, 50, 100, or **In stock**) and click **Print**. You can switch the item name, part number, selling price and shop name on or off; the last choice is remembered on that computer. With the item name off (useful for long names), the part number is printed large instead. The preview shows the label at twice its real size.

The barcode on the label is the item's own barcode if it has one, otherwise its item code (for example SM12194). The till already finds items by both, so a printed label scans straight away. Nothing has to be entered first.

Set the printer up once in **Settings → Printer → Barcode label printer**:

1. Choose the label printer.
2. Choose the label size written on the roll (most common: 38 × 25 mm).
3. Choose how many labels are side by side on the roll.
4. Click **Print a test label**.

In the online (browser) version, choose the label printer in the print dialog.

### Paying suppliers

Both fields are optional. When you receive stock you can enter:

- **Amount to pay supplier**: the supplier's invoice amount.
- **Paid now**: what you paid on delivery. The screen shows the balance left to pay.

To pay the balance later, open **Receive stock**, click the delivery and use **Record payment** (amount, date and a note such as a cheque number). A delivery can be paid in several parts. If the amount to pay was not entered when the stock was received, you can enter it with the first payment. The **Supplier payment** column shows **Due** with the balance, **Paid**, or **—** when no amount to pay was entered.

**Reports → Supplier payments** shows, per **week** or **month** in the chosen dates:

- **To pay**: the amount to pay on deliveries received in that period.
- **Paid**: the payments made in that period, counted on the day they were paid.

It also shows **Still to pay today** for each supplier and in total, over all dates. Deliveries without an amount to pay are not counted.

### Your stock at a glance

| Question | Where to look |
| --- | --- |
| What items do we have, and how many of each? | Items (stock column, filter by category or brand) |
| Where is each item kept? | Items → Rack column |
| What does each item cost? | Items → buying price (admins only) |
| How much profit does each item make? | Reports → Profit by item (choose the dates) |
| What needs to be ordered? | Reports → Reorder list |
| What is not selling? | Reports → Not selling |
| How much money is held in stock? | Reports → Stock value |
| How much have we paid suppliers, and how much is still owed? | Reports → Supplier payments |

## Updates

When an update has been downloaded, a green bar appears at the top: click **Restart and update** at a quiet moment (it takes about a minute), or simply close the POS at the end of the day and the update installs by itself.
