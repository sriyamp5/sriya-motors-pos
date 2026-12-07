import { Router } from 'express';
import { z } from 'zod';
import { parse, parseId } from '../../core/validation.js';
import { requirePermission, requireRole } from '../../middleware/auth.js';
import { PERMISSIONS } from '../../../shared/permissions.js';
import { ROLES } from '../../../shared/constants.js';
import {
  listQuerySchema,
  booleanFlag,
  createProductSchema,
  updateProductSchema,
  stockAdjustmentSchema,
} from '../../../shared/schemas/index.js';
import * as productService from './productService.js';

const optionalPositiveInt = z.coerce.number().int().positive().optional();

const productListQuery = listQuerySchema.extend({
  categoryId: optionalPositiveInt,
  brandId: optionalPositiveInt,
  makeId: optionalPositiveInt,
  vehicleModelId: optionalPositiveInt,
  stock: z.enum(['low', 'out', 'available', 'reorder']).optional(),
  sort: z.enum(['name', 'newest', 'stockAsc', 'priceAsc', 'priceDesc']).optional(),
});

const adminOnly = requireRole(ROLES.ADMIN);
const canManageItems = requirePermission(PERMISSIONS.ITEMS_MANAGE);
const canAdjustStock = requirePermission(PERMISSIONS.STOCK_ADJUST);

export const productRoutes = Router();

productRoutes.get('/', async (req, res) => {
  res.json(await productService.listProducts(parse(productListQuery, req.query), req.user));
});

productRoutes.get('/lookup/:code', async (req, res) => {
  const code = String(req.params.code ?? '').trim();
  res.json(await productService.findByCode(code, req.user));
});

productRoutes.get('/:id', async (req, res) => {
  res.json(await productService.getProduct(parseId(req.params.id), req.user));
});

productRoutes.get('/:id/movements', canManageItems, async (req, res) => {
  res.json(await productService.listMovements(parseId(req.params.id), parse(listQuerySchema, req.query)));
});

productRoutes.post('/', canManageItems, async (req, res) => {
  res.status(201).json(await productService.createProduct(req.user, parse(createProductSchema, req.body)));
});

productRoutes.put('/:id', canManageItems, async (req, res) => {
  res.json(await productService.updateProduct(req.user, parseId(req.params.id), parse(updateProductSchema, req.body)));
});

productRoutes.patch('/:id/active', canManageItems, async (req, res) => {
  const { isActive } = parse(z.object({ isActive: booleanFlag }), req.body);
  res.json(await productService.setProductActive(req.user, parseId(req.params.id), isActive));
});

productRoutes.delete('/:id', adminOnly, async (req, res) => {
  await productService.deleteProduct(req.user, parseId(req.params.id));
  res.status(204).end();
});

export const stockRoutes = Router();

stockRoutes.get('/adjustments', canAdjustStock, async (req, res) => {
  res.json(await productService.listAdjustments(parse(listQuerySchema, req.query)));
});

stockRoutes.post('/adjustments', canAdjustStock, async (req, res) => {
  res.status(201).json(await productService.adjustStock(req.user, parse(stockAdjustmentSchema, req.body)));
});
