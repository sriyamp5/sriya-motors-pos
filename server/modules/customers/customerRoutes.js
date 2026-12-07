import { Router } from 'express';
import { parse, parseId } from '../../core/validation.js';
import { customerPaymentSchema } from '../../../shared/schemas/index.js';
import { customerBaseRoutes } from '../masterData/masterDataRoutes.js';
import * as accountService from './customerAccountService.js';
import { requirePermission } from '../../middleware/auth.js';
import { PERMISSIONS } from '../../../shared/permissions.js';

const canManage = requirePermission(PERMISSIONS.CUSTOMERS_MANAGE);

export const customerRoutes = Router();

// Specific paths are registered before the generic "/:id" routes.
customerRoutes.get('/debtors', canManage, async (_req, res) => {
  res.json(await accountService.listDebtors());
});

customerRoutes.get('/:id/statement', canManage, async (req, res) => {
  res.json(await accountService.getStatement(parseId(req.params.id)));
});

customerRoutes.post('/:id/payments', canManage, async (req, res) => {
  res
    .status(201)
    .json(
      await accountService.receivePayment(req.user, parseId(req.params.id), parse(customerPaymentSchema, req.body)),
    );
});

customerRoutes.use('/', customerBaseRoutes);
