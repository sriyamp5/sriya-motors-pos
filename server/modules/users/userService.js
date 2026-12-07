import bcrypt from 'bcryptjs';
import { query, queryOne, transaction } from '../../db/database.js';
import { notFound, badRequest } from '../../core/errors.js';
import { camelize, likeContains, offsetOf, paginated } from '../../core/sql.js';
import { recordAudit } from '../audit/auditService.js';
import { ROLES } from '../../../shared/constants.js';
import { assertRoleExists } from './roleService.js';

const USER_COLUMNS = `u.id, u.full_name, u.username, u.role, u.role_id, r.name AS role_name, u.is_active,
  u.must_change_password, u.last_login_at, u.created_at, u.updated_at`;
const USER_FROM = 'users u LEFT JOIN roles r ON r.id = u.role_id';

export async function listUsers({ search, page, pageSize, includeInactive }) {
  const where = [includeInactive ? '1 = 1' : 'u.is_active = 1'];
  const params = [];
  if (search) {
    where.push('(u.full_name LIKE ? OR u.username LIKE ?)');
    params.push(likeContains(search), likeContains(search));
  }
  const whereSql = where.join(' AND ');
  const { total } = await queryOne(`SELECT COUNT(*) AS total FROM users u WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT ${USER_COLUMNS} FROM ${USER_FROM} WHERE ${whereSql} ORDER BY u.is_active DESC, u.full_name LIMIT ? OFFSET ?`,
    [...params, pageSize, offsetOf(page, pageSize)],
  );
  return paginated(rows, total, page, pageSize);
}

export async function getUser(id) {
  const row = await queryOne(`SELECT ${USER_COLUMNS} FROM ${USER_FROM} WHERE u.id = ?`, [id]);
  if (!row) throw notFound('User');
  return camelize(row);
}

export async function createUser(actor, { fullName, username, role, roleId, password }) {
  const roleName = role === ROLES.ADMIN ? 'admin' : (await assertRoleExists({ queryOne }, roleId)).name;
  const hash = await bcrypt.hash(password, 10);
  // New users choose their own password on first sign-in.
  const result = await query(
    `INSERT INTO users (full_name, username, password_hash, role, role_id, must_change_password)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [fullName, username, hash, role, roleId],
  );
  await recordAudit({
    userId: actor.id,
    action: 'USER_CREATED',
    entityType: 'user',
    entityId: result.insertId,
    summary: `Created ${roleName} account "${username}"`,
  });
  return getUser(result.insertId);
}

/**
 * Prevents changes that would leave the shop without an active admin or lock
 * the current admin out of their own account.
 */
async function assertAdminSafety(tx, actor, target, { role, isActive }) {
  const losesAdmin = target.role === ROLES.ADMIN && (role !== ROLES.ADMIN || !isActive);
  if (!losesAdmin) return;

  if (target.id === actor.id) {
    throw badRequest('You cannot remove your own admin access or deactivate your own account.');
  }
  const { activeAdmins } = await tx.queryOne(
    `SELECT COUNT(*) AS activeAdmins FROM users WHERE role = 'ADMIN' AND is_active = 1 FOR UPDATE`,
  );
  if (activeAdmins <= 1) {
    throw badRequest('At least one active admin account is required.');
  }
}

export async function updateUser(actor, id, { fullName, role, roleId, isActive }) {
  await transaction(async (tx) => {
    const target = await tx.queryOne(
      'SELECT id, username, role, role_id, is_active FROM users WHERE id = ? FOR UPDATE',
      [id],
    );
    if (!target) throw notFound('User');
    await assertAdminSafety(tx, actor, target, { role, isActive });
    const newRole = role === ROLES.ADMIN ? null : await assertRoleExists(tx, roleId);

    const sessionInvalidated = target.role !== role || (target.is_active && !isActive);
    await tx.query(
      `UPDATE users SET full_name = ?, role = ?, role_id = ?, is_active = ?,
              token_version = token_version + ? WHERE id = ?`,
      [fullName, role, roleId, isActive, sessionInvalidated ? 1 : 0, id],
    );

    const changes = [];
    if (target.role !== role) changes.push(`account type ${target.role} → ${role}`);
    if (newRole && target.role_id !== roleId) changes.push(`role → ${newRole.name}`);
    if (Boolean(target.is_active) !== isActive) changes.push(isActive ? 'activated' : 'deactivated');
    await recordAudit(
      {
        userId: actor.id,
        action: 'USER_UPDATED',
        entityType: 'user',
        entityId: id,
        summary: `Updated user "${target.username}"${changes.length ? ` (${changes.join(', ')})` : ''}`,
      },
      tx,
    );
  });
  return getUser(id);
}

export async function resetPassword(actor, id, { newPassword }) {
  const target = await queryOne('SELECT id, username FROM users WHERE id = ?', [id]);
  if (!target) throw notFound('User');

  const hash = await bcrypt.hash(newPassword, 10);
  await query(
    `UPDATE users SET password_hash = ?, must_change_password = ?, token_version = token_version + 1 WHERE id = ?`,
    [hash, target.id === actor.id ? 0 : 1, id],
  );
  await recordAudit({
    userId: actor.id,
    action: 'PASSWORD_RESET',
    entityType: 'user',
    entityId: id,
    summary: `Reset password for "${target.username}"`,
  });
}
