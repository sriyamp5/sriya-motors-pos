import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { calculateBillTotals, fromCents, lineNetTotal, percentOf, toCents } from '@shared/money.js';

/**
 * Bill being prepared at the till. It is saved in local storage after every
 * change so a refresh, a crash or a power cut does not lose a half-scanned bill.
 */

const STORAGE_KEY = 'sm-pos-cart';

/**
 * checkoutRef identifies one checkout of this exact bill. It is sent with the
 * sale and kept until the bill changes or is cleared, so if the connection
 * drops after the server saved the sale, trying again returns that same sale
 * instead of charging the customer twice.
 */
const EMPTY_CART = {
  lines: [],
  billDiscount: '',
  // 'percent': billDiscount is worked out from billDiscountPercent; 'amount': typed in rupees.
  billDiscountType: 'percent',
  billDiscountPercent: '',
  customer: { name: '', phone: '', vehicleNo: '', id: null },
  checkoutRef: null,
};

function newCheckoutRef() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Discounts can be typed as a percentage or as an amount. The amount ("discount",
 * "billDiscount") is what is sent to the server, so in percent mode it is worked
 * out again after every change of quantity, price or percentage.
 * Lines saved before percentages existed have no discountType and stay as amounts.
 */
function withLineDiscount(line) {
  if (line.discountType !== 'percent') return line;
  const gross = fromCents(toCents(line.unitPrice) * (Number(line.quantity) || 0));
  const amount = percentOf(gross, line.discountPercent);
  return { ...line, discount: amount > 0 ? String(amount) : '' };
}

function withBillDiscount(state) {
  if (state.billDiscountType !== 'percent') return state;
  const netCents = state.lines.reduce((sum, l) => sum + toCents(lineNetTotal(l.quantity, l.unitPrice, l.discount)), 0);
  const amount = percentOf(fromCents(netCents), state.billDiscountPercent);
  return { ...state, billDiscount: amount > 0 ? String(amount) : '' };
}

/** Any change to items or amounts makes it a different bill that needs a new reference. */
const withChangedBill = (state) =>
  withBillDiscount({ ...state, lines: state.lines.map(withLineDiscount), checkoutRef: null });

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.lines)) {
      // A bill saved before percentages existed keeps its bill discount as an amount.
      return { ...EMPTY_CART, billDiscountType: 'amount', ...saved };
    }
  } catch {
    // Ignore unreadable saved carts.
  }
  return EMPTY_CART;
}

const lineFromProduct = (product) => ({
  key: `${product.id}-${Date.now()}`,
  productId: product.id,
  name: product.name,
  partNumber: product.partNumber,
  itemCode: product.itemCode,
  brandName: product.brandName,
  unit: product.unit,
  rackLocation: product.rackLocation,
  stockQty: product.stockQty,
  listPrice: product.sellingPrice,
  // Present only for admins; cashiers never receive buying prices.
  unitCost: product.costPrice,
  unitPrice: String(product.sellingPrice),
  quantity: 1,
  // Starts with the item's own discount % (0 for most items); the cashier can change it.
  discountType: 'percent',
  discountPercent: Number(product.discountPercent) > 0 ? String(Number(product.discountPercent)) : '',
  discount: '',
});

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { product } = action;
      const existing = state.lines.find(
        (l) => l.productId === product.id && toCents(l.unitPrice) === toCents(product.sellingPrice),
      );
      if (existing) {
        return withChangedBill({
          ...state,
          lines: state.lines.map((l) =>
            l.key === existing.key ? { ...l, quantity: l.quantity + 1, stockQty: product.stockQty } : l,
          ),
        });
      }
      return withChangedBill({ ...state, lines: [...state.lines, lineFromProduct(product)] });
    }
    case 'update':
      return withChangedBill({
        ...state,
        lines: state.lines.map((l) => (l.key === action.key ? { ...l, ...action.patch } : l)),
      });
    case 'remove':
      return withChangedBill({ ...state, lines: state.lines.filter((l) => l.key !== action.key) });
    case 'setBillDiscount':
      // value: { type?, percent?, amount? } — only the given fields change.
      return withChangedBill({
        ...state,
        billDiscountType: action.value.type ?? state.billDiscountType ?? 'amount',
        billDiscountPercent: action.value.percent ?? state.billDiscountPercent ?? '',
        billDiscount: action.value.amount ?? state.billDiscount,
      });
    case 'setCheckoutRef':
      return { ...state, checkoutRef: action.value };
    case 'setCustomer':
      return { ...state, customer: { ...state.customer, ...action.patch } };
    case 'clear':
      return EMPTY_CART;
    default:
      return state;
  }
}

export function useCart() {
  const [cart, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage full or unavailable; the cart still works in memory.
    }
  }, [cart]);

  const totals = useMemo(
    () =>
      calculateBillTotals(
        cart.lines.map((l) => ({ quantity: l.quantity, unitPrice: l.unitPrice, discount: l.discount })),
        cart.billDiscount,
      ),
    [cart.lines, cart.billDiscount],
  );

  const itemCount = useMemo(() => cart.lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0), [cart.lines]);

  /** Client-side checks before checkout; the server validates again. */
  const problems = useMemo(() => {
    const list = [];
    for (const line of cart.lines) {
      const price = Number(line.unitPrice);
      if (line.unitPrice === '' || !Number.isFinite(price) || price < 0)
        list.push(`Enter a valid price for "${line.name}".`);
      if (!Number.isInteger(Number(line.quantity)) || Number(line.quantity) < 1)
        list.push(`Enter a valid quantity for "${line.name}".`);
      if (Number(line.quantity) > line.stockQty) list.push(`Only ${line.stockQty} of "${line.name}" in stock.`);
      if (lineNetTotal(line.quantity, line.unitPrice, line.discount) < 0)
        list.push(`Discount for "${line.name}" is too large.`);
    }
    if (totals.total < 0) list.push('The bill discount is larger than the bill.');
    return list;
  }, [cart.lines, totals.total]);

  /** Returns the checkout reference for the current bill, creating it on the first attempt. */
  const getCheckoutRef = useCallback(() => {
    if (cart.checkoutRef) return cart.checkoutRef;
    const value = newCheckoutRef();
    dispatch({ type: 'setCheckoutRef', value });
    return value;
  }, [cart.checkoutRef]);

  return {
    cart,
    totals,
    getCheckoutRef,
    itemCount,
    problems,
    addProduct: useCallback((product) => dispatch({ type: 'add', product }), []),
    updateLine: useCallback((key, patch) => dispatch({ type: 'update', key, patch }), []),
    removeLine: useCallback((key) => dispatch({ type: 'remove', key }), []),
    setBillDiscount: useCallback((value) => dispatch({ type: 'setBillDiscount', value }), []),
    setCustomer: useCallback((patch) => dispatch({ type: 'setCustomer', patch }), []),
    clear: useCallback(() => dispatch({ type: 'clear' }), []),
  };
}
