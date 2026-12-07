import { z } from 'zod';
import {
  ROLES,
  PAYMENT_METHODS,
  REFUND_METHODS,
  PART_TYPES,
  UNITS,
  VEHICLE_TYPES,
  PASSWORD_MIN_LENGTH,
  LABEL_SIZES,
  MAX_DISCOUNT_PERCENT,
} from '../constants.js';
import {
  requiredText,
  optionalText,
  requiredInteger,
  optionalInteger,
  optionalNumber,
  requiredId,
  optionalId,
  money,
  phoneNumber,
  optionalEmail,
  booleanFlag,
  isoDate,
} from './common.js';
import { priceAfterPercent } from '../money.js';
import { ALL_PERMISSIONS } from '../permissions.js';

export * from './common.js';

/* ---------------------------------------------------------------- Auth --- */

const password = (label = 'Password') =>
  z
    .string({ error: `${label} is required` })
    .min(PASSWORD_MIN_LENGTH, `${label} must be at least ${PASSWORD_MIN_LENGTH} characters`)
    .max(72, `${label} must be at most 72 characters`);

const username = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
  z
    .string({ error: 'Username is required' })
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-z0-9._-]+$/, 'Username can contain only letters, numbers, dot, dash and underscore'),
);

export const loginSchema = z.object({
  username,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: 'Current password is required' }).min(1, 'Current password is required'),
    newPassword: password('New password'),
    confirmPassword: z.string({ error: 'Please confirm the new password' }),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current password',
  });

/* --------------------------------------------------------------- Users --- */

const role = z.enum(Object.values(ROLES), { error: 'Select a valid account type' });

/** Staff accounts need a role; admins never have one (they have full access). */
const withRoleRule = (schema) =>
  schema
    .refine((d) => d.role !== ROLES.CASHIER || d.roleId !== null, {
      path: ['roleId'],
      message: 'Choose a role for this user',
    })
    .transform((d) => ({ ...d, roleId: d.role === ROLES.ADMIN ? null : d.roleId }));

export const createUserSchema = withRoleRule(
  z
    .object({
      fullName: requiredText('Full name', 100),
      username,
      role,
      roleId: optionalId('Role').default(null),
      password: password(),
      confirmPassword: z.string({ error: 'Please confirm the password' }),
    })
    .refine((d) => d.password === d.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Passwords do not match',
    }),
);

export const updateUserSchema = withRoleRule(
  z.object({
    fullName: requiredText('Full name', 100),
    role,
    roleId: optionalId('Role').default(null),
    isActive: booleanFlag,
  }),
);

export const roleSchema = z.object({
  name: requiredText('Role name', 60),
  description: optionalText('Description', 255),
  permissions: z
    .array(z.enum(ALL_PERMISSIONS, { error: 'Unknown permission' }))
    .max(ALL_PERMISSIONS.length)
    .default([]),
});

export const resetPasswordSchema = z
  .object({
    newPassword: password('New password'),
    confirmPassword: z.string({ error: 'Please confirm the password' }),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

/* --------------------------------------------------------- Master data --- */

export const categorySchema = z.object({
  name: requiredText('Category name', 100),
  description: optionalText('Description', 255),
});

export const brandSchema = z.object({
  name: requiredText('Brand name', 100),
  country: optionalText('Country', 60),
});

export const vehicleMakeSchema = z.object({
  name: requiredText('Make name', 60),
});

export const vehicleModelSchema = z.object({
  makeId: requiredId('Vehicle make'),
  name: requiredText('Model name', 80),
  vehicleType: z.enum(Object.values(VEHICLE_TYPES), { error: 'Select a vehicle type' }),
});

export const supplierSchema = z.object({
  name: requiredText('Supplier name', 150),
  contactPerson: optionalText('Contact person', 100),
  phone: phoneNumber('Phone'),
  email: optionalEmail(),
  address: optionalText('Address', 255),
  notes: optionalText('Notes', 500),
});

export const customerSchema = z.object({
  name: requiredText('Customer name', 150),
  phone: phoneNumber('Phone'),
  address: optionalText('Address', 255),
  vehicleNo: optionalText('Vehicle number', 20),
  notes: optionalText('Notes', 500),
});

/* ------------------------------------------------------------ Products --- */

const fitmentSchema = z
  .object({
    vehicleModelId: requiredId('Vehicle model'),
    yearFrom: optionalInteger('Year from', { min: 1950, max: 2100 }),
    yearTo: optionalInteger('Year to', { min: 1950, max: 2100 }),
  })
  .refine((f) => f.yearFrom === null || f.yearTo === null || f.yearTo >= f.yearFrom, {
    path: ['yearTo'],
    message: 'Year to must be the same or after year from',
  });

const productFields = {
  name: requiredText('Item name', 150),
  partNumber: optionalText('Part number', 60),
  barcode: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() || null : (v ?? null)),
    z
      .string()
      .max(64, 'Barcode must be at most 64 characters')
      .regex(/^[\x21-\x7E]+$/, 'Barcode contains invalid characters')
      .nullable(),
  ),
  categoryId: requiredId('Category'),
  brandId: optionalId('Brand'),
  partType: z.enum(Object.values(PART_TYPES), { error: 'Select a part type' }),
  unit: z.enum(Object.values(UNITS), { error: 'Select a unit' }),
  costPrice: money('Buying price'),
  // Supplier's list price and their discount. Blank supplier price = same as the buying price.
  supplierPrice: optionalNumber('Supplier price')
    .refine(
      (v) => v === null || Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
      'Supplier price can have at most 2 decimal places',
    )
    .default(null),
  supplierDiscountPercent: optionalNumber('Supplier discount %', { min: 0, max: 100 })
    .refine(
      (v) => v === null || Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
      'Supplier discount % can have at most 2 decimals',
    )
    .transform((v) => v ?? 0),
  sellingPrice: money('Selling price', { min: 0.01 }),
  // Default discount applied when the item is added to a bill (blank = 0).
  discountPercent: optionalNumber('Discount %', { min: 0, max: MAX_DISCOUNT_PERCENT })
    .refine(
      (v) => v === null || Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
      'Discount % can have at most 2 decimals',
    )
    .transform((v) => v ?? 0),
  reorderLevel: requiredInteger('Low stock level', { min: 0, max: 100000 }),
  rackLocation: optionalText('Rack location', 50),
  warrantyMonths: optionalInteger('Warranty', { min: 0, max: 120 }),
  description: optionalText('Description', 1000),
  fitments: z.array(fitmentSchema).max(50, 'Too many vehicle fitments').default([]),
};

/**
 * The buying price always follows from the supplier price and discount, so the
 * three values can never disagree. Without a supplier price (older screens, the
 * catalogue import) the buying price is taken as the supplier price with no discount.
 */
const withSupplierPricing = (data) => {
  if (data.supplierPrice === null) {
    return { ...data, supplierPrice: data.costPrice, supplierDiscountPercent: 0 };
  }
  return { ...data, costPrice: priceAfterPercent(data.supplierPrice, data.supplierDiscountPercent) };
};

export const createProductSchema = z
  .object({
    ...productFields,
    openingStock: requiredInteger('Opening stock', { min: 0, max: 1_000_000 }),
  })
  .transform(withSupplierPricing);

export const updateProductSchema = z
  .object({
    ...productFields,
    isActive: booleanFlag.default(true),
  })
  .transform(withSupplierPricing);

export const stockAdjustmentSchema = z.object({
  productId: requiredId('Item'),
  quantityChange: requiredInteger('Quantity change', { min: -1_000_000, max: 1_000_000 }).refine(
    (v) => v !== 0,
    'Quantity change cannot be zero',
  ),
  reason: requiredText('Reason', 60),
  note: optionalText('Note', 255),
});

/* ----------------------------------------------------------- Purchases --- */

/** Optional rupee amount (blank becomes NULL) with at most two decimals. */
const optionalMoney = (label) =>
  optionalNumber(label).refine(
    (v) => v === null || Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
    `${label} can have at most 2 decimal places`,
  );

export const createPurchaseSchema = z
  .object({
    supplierId: requiredId('Supplier'),
    supplierInvoiceNo: optionalText('Supplier invoice number', 60),
    purchaseDate: isoDate('Received date'),
    notes: optionalText('Notes', 500),
    // Supplier payment tracking (both optional).
    payableAmount: optionalMoney('Amount to pay').default(null),
    paidAmount: optionalMoney('Paid now').default(null),
    items: z
      .array(
        z.object({
          productId: requiredId('Item'),
          quantity: requiredInteger('Quantity', { min: 1, max: 1_000_000 }),
          unitCost: money('Buying price'),
          sellingPrice: z.preprocess(
            (v) => (v === '' || v === undefined ? null : v === null ? null : Number(v)),
            z.number().min(0.01, 'Selling price must be greater than 0').nullable(),
          ),
        }),
      )
      .min(1, 'Add at least one item'),
  })
  .refine((d) => d.paidAmount === null || d.payableAmount === null || d.paidAmount <= d.payableAmount, {
    path: ['paidAmount'],
    message: 'Paid now cannot be more than the amount to pay',
  });

/** A later payment to the supplier for a goods received note. */
export const supplierPaymentSchema = z.object({
  amount: money('Amount', { min: 0.01 }),
  paymentDate: isoDate('Payment date'),
  note: optionalText('Note', 255),
  // Only used when the GRN has no amount to pay yet.
  payableAmount: optionalMoney('Amount to pay').default(null),
});

/* --------------------------------------------------------------- Sales --- */

export const saleItemSchema = z.object({
  productId: requiredId('Item'),
  quantity: requiredInteger('Quantity', { min: 1, max: 100_000 }),
  unitPrice: money('Price', { min: 0 }),
  discount: money('Discount').default(0),
});

export const createSaleSchema = z
  .object({
    items: z.array(saleItemSchema).min(1, 'The bill has no items'),
    billDiscount: money('Bill discount').default(0),
    paymentMethod: z.enum(Object.values(PAYMENT_METHODS), { error: 'Select a payment method' }),
    amountTendered: money('Amount received').default(0),
    cardReference: optionalText('Card reference', 40),
    customerId: optionalId('Customer'),
    customerName: optionalText('Customer name', 150),
    customerPhone: phoneNumber('Customer phone'),
    vehicleNo: optionalText('Vehicle number', 20),
    notes: optionalText('Notes', 255),
    // Set once per checkout by the till so a retried request cannot create a second sale.
    clientRef: z
      .string()
      .regex(/^[A-Za-z0-9-]{8,40}$/, 'Invalid checkout reference')
      .optional(),
  })
  .superRefine((sale, ctx) => {
    if (sale.paymentMethod === PAYMENT_METHODS.CREDIT && !sale.customerId) {
      if (!sale.customerName) {
        ctx.addIssue({ code: 'custom', path: ['customerName'], message: 'Customer name is required for credit sales' });
      }
      if (!sale.customerPhone) {
        ctx.addIssue({
          code: 'custom',
          path: ['customerPhone'],
          message: 'Customer phone is required for credit sales',
        });
      }
    }
  });

/* -------------------------------------------------------- Manual bills --- */

/**
 * A bill typed by hand for goods that are not items in the system. Every line
 * is free text; nothing is checked against stock and no buying price is kept.
 */
export const manualBillItemSchema = z
  .object({
    itemName: requiredText('Item name', 150),
    partNumber: optionalText('Part number', 60),
    quantity: requiredInteger('Quantity', { min: 1, max: 100_000 }),
    unitPrice: money('Price', { min: 0.01 }),
    discount: money('Discount').default(0),
  })
  .refine((l) => Math.round(l.discount * 100) <= Math.round(l.unitPrice * 100) * l.quantity, {
    path: ['discount'],
    message: 'Discount cannot be more than the line amount',
  });

export const createManualBillSchema = z.object({
  items: z.array(manualBillItemSchema).min(1, 'Add at least one item').max(100, 'Too many lines on one bill'),
  billDiscount: money('Bill discount').default(0),
  paymentMethod: z.enum([PAYMENT_METHODS.CASH, PAYMENT_METHODS.CARD], { error: 'Select cash or card' }),
  amountTendered: money('Amount received').default(0),
  cardReference: optionalText('Card reference', 40),
  customerName: optionalText('Customer name', 150),
  customerPhone: phoneNumber('Customer phone'),
  vehicleNo: optionalText('Vehicle number', 20),
  notes: optionalText('Notes', 255),
  clientRef: z
    .string()
    .regex(/^[A-Za-z0-9-]{8,40}$/, 'Invalid bill reference')
    .optional(),
});

export const cancelManualBillSchema = z.object({
  reason: requiredText('Reason', 255),
});

/* ------------------------------------------------------------- Returns --- */

export const createReturnSchema = z.object({
  saleId: requiredId('Invoice'),
  refundMethod: z.enum(Object.values(REFUND_METHODS), { error: 'Select a refund method' }),
  reason: requiredText('Reason', 255),
  items: z
    .array(
      z.object({
        saleItemId: requiredId('Invoice line'),
        quantity: requiredInteger('Return quantity', { min: 1, max: 100_000 }),
        restock: booleanFlag.default(true),
      }),
    )
    .min(1, 'Select at least one item to return'),
});

/* ------------------------------------------------- Customer settlement --- */

export const customerPaymentSchema = z.object({
  amount: money('Amount', { min: 0.01 }),
  method: z.enum([PAYMENT_METHODS.CASH, PAYMENT_METHODS.CARD], { error: 'Select a payment method' }),
  reference: optionalText('Reference', 60),
  note: optionalText('Note', 255),
});

/* ------------------------------------------------------- Cash closing --- */

export const cashClosingSchema = z.object({
  businessDate: isoDate('Date'),
  openingFloat: money('Opening cash'),
  countedCash: money('Counted cash'),
  notes: optionalText('Notes', 500),
});

/* ------------------------------------------------------------ Settings --- */

export const shopSettingsSchema = z.object({
  shopName: requiredText('Shop name', 100),
  shopAddress: optionalText('Address', 255),
  shopPhone: optionalText('Phone', 60),
  shopEmail: optionalEmail(),
  receiptFooter: optionalText('Receipt footer', 255),
  receiptPrinter: optionalText('Receipt printer', 150),
  silentPrint: booleanFlag,
  labelPrinter: optionalText('Label printer', 150),
  labelSize: z.enum(Object.keys(LABEL_SIZES), { error: 'Select a label size' }).default('38x25'),
  labelColumns: requiredInteger('Labels across', { min: 1, max: 3 }).default(1),
  labelSilentPrint: booleanFlag.default(false),
  allowBelowCostSale: booleanFlag,
  backupDir: optionalText('Backup folder', 500),
  backupKeepCount: requiredInteger('Backups to keep', { min: 3, max: 365 }),
});

export const databaseConfigSchema = z.object({
  host: requiredText('Host', 100),
  port: requiredInteger('Port', { min: 1, max: 65535 }),
  user: requiredText('User', 60),
  password: z.string().max(200).default(''),
  database: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : v),
    z
      .string({ error: 'Database name is required' })
      .regex(/^[A-Za-z0-9_]{1,64}$/, 'Database name can contain only letters, numbers and underscore'),
  ),
});
