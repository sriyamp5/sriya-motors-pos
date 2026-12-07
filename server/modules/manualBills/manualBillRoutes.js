import { Router } from 'express';
import { z } from 'zod';
import { parse, parseId } from '../../core/validation.js';
import { requirePermission, requireRole } from '../../middleware/auth.js';
import { PERMISSIONS } from '../../../shared/permissions.js';
import { PAYMENT_METHODS, ROLES } from '../../../shared/constants.js';
import {
  cancelManualBillSchema,
  createManualBillSchema,
  isoDate,
  listQuerySchema,
} from '../../../shared/schemas/index.js';
import * as service from './manualBillService.js';

const dateParam = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional();

const listQuery = listQuerySchema.extend({
  from: dateParam,
  to: dateParam,
  paymentMethod: z.enum([PAYMENT_METHODS.CASH, PAYMENT_METHODS.CARD]).optional(),
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
});

const rangeSchema = z
  .object({ from: isoDate('From date'), to: isoDate('To date') })
  .refine((r) => r.from <= r.to, { path: ['to'], message: 'To date must be after from date' });

const adminOnly = requireRole(ROLES.ADMIN);

/** Bills typed by hand. Making and reprinting need the Manual bills permission; only admins cancel or see the report. */
export const manualBillRoutes = Router();
const canUse = requirePermission(PERMISSIONS.MANUAL_BILLS);

manualBillRoutes.get('/', canUse, async (req, res) => {
  res.json(await service.listManualBills(parse(listQuery, req.query)));
});

manualBillRoutes.get('/report', adminOnly, async (req, res) => {
  res.json(await service.getManualBillReport(parse(rangeSchema, req.query)));
});

manualBillRoutes.get('/:id', canUse, async (req, res) => {
  res.json(await service.getManualBill(parseId(req.params.id)));
});

manualBillRoutes.post('/', canUse, async (req, res) => {
  res.status(201).json(await service.createManualBill(req.user, parse(createManualBillSchema, req.body)));
});

manualBillRoutes.post('/:id/cancel', adminOnly, async (req, res) => {
  res.json(await service.cancelManualBill(req.user, parseId(req.params.id), parse(cancelManualBillSchema, req.body)));
});
