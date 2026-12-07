import { Router } from 'express';
import { parse, parseId } from '../../core/validation.js';
import { roleSchema } from '../../../shared/schemas/index.js';
import * as roleService from './roleService.js';

/** Roles and what they may use. Mounted for admins only. */
export const roleRoutes = Router();

roleRoutes.get('/', async (_req, res) => {
  res.json(await roleService.listRoles());
});

roleRoutes.get('/:id', async (req, res) => {
  res.json(await roleService.getRole(parseId(req.params.id)));
});

roleRoutes.post('/', async (req, res) => {
  res.status(201).json(await roleService.createRole(req.user, parse(roleSchema, req.body)));
});

roleRoutes.put('/:id', async (req, res) => {
  res.json(await roleService.updateRole(req.user, parseId(req.params.id), parse(roleSchema, req.body)));
});

roleRoutes.delete('/:id', async (req, res) => {
  await roleService.deleteRole(req.user, parseId(req.params.id));
  res.status(204).end();
});
