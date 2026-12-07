import { query, queryOne, transaction } from '../../db/database.js';
import { badRequest, conflict, notFound } from '../../core/errors.js';
import { recordAudit } from '../audit/auditService.js';
import { parsePermissionList } from '../../middleware/auth.js';
import { PERMISSION_LABELS, cleanPermissions } from '../../../shared/permissions.js';

/**
 * Roles for staff accounts. Each role is a name and a list of permissions the
 * admin ticked. Permissions are read on every request, so a change to a role
 * applies to its users straight away.
 */

const present = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  permissions: parsePermissionList(row.permissions),
  userCount: Number(row.user_count ?? 0),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const ROLE_SELECT = `
  SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id AND u.role = 'CASHIER') AS user_count
    FROM roles r`;

export async function listRoles() {
  return (await query(`${ROLE_SELECT} ORDER BY r.name`)).map(present);
}

export async function getRole(id) {
  const row = await queryOne(`${ROLE_SELECT} WHERE r.id = ?`, [id]);
  if (!row) throw notFound('Role');
  return present(row);
}

async function assertNameFree(name, exceptId = 0) {
  const existing = await queryOne('SELECT id FROM roles WHERE name = ? AND id <> ?', [name, exceptId]);
  if (existing) {
    throw conflict('A role with this name already exists.', { fields: { name: 'This name is already used' } });
  }
}

const describe = (permissions) =>
  permissions.length ? permissions.map((p) => PERMISSION_LABELS[p]).join(', ') : 'no access';

export async function createRole(actor, { name, description, permissions }) {
  await assertNameFree(name);
  const list = cleanPermissions(permissions);
  const result = await query('INSERT INTO roles (name, description, permissions) VALUES (?, ?, ?)', [
    name,
    description,
    JSON.stringify(list),
  ]);
  await recordAudit({
    userId: actor.id,
    action: 'ROLE_CREATED',
    entityType: 'role',
    entityId: result.insertId,
    summary: `Created role "${name}": ${describe(list)}`.slice(0, 255),
    details: { permissions: list },
  });
  return getRole(result.insertId);
}

export async function updateRole(actor, id, { name, description, permissions }) {
  const before = await getRole(id);
  await assertNameFree(name, id);
  const list = cleanPermissions(permissions);
  await query('UPDATE roles SET name = ?, description = ?, permissions = ? WHERE id = ?', [
    name,
    description,
    JSON.stringify(list),
    id,
  ]);
  const added = list.filter((p) => !before.permissions.includes(p)).map((p) => PERMISSION_LABELS[p]);
  const removed = before.permissions.filter((p) => !list.includes(p)).map((p) => PERMISSION_LABELS[p]);
  const changes = [
    before.name !== name ? `renamed from "${before.name}"` : null,
    added.length ? `added ${added.join(', ')}` : null,
    removed.length ? `removed ${removed.join(', ')}` : null,
  ].filter(Boolean);
  await recordAudit({
    userId: actor.id,
    action: 'ROLE_UPDATED',
    entityType: 'role',
    entityId: id,
    summary: `Updated role "${name}"${changes.length ? `: ${changes.join('; ')}` : ''}`.slice(0, 255),
    details: { before: before.permissions, after: list },
  });
  return getRole(id);
}

/** A role still given to someone cannot be deleted, so no account is left without access rules. */
export async function deleteRole(actor, id) {
  await transaction(async (tx) => {
    const role = await tx.queryOne('SELECT id, name FROM roles WHERE id = ? FOR UPDATE', [id]);
    if (!role) throw notFound('Role');
    const { users } = await tx.queryOne('SELECT COUNT(*) AS users FROM users WHERE role_id = ?', [id]);
    if (users > 0) {
      throw badRequest(`"${role.name}" is given to ${users} user(s). Move them to another role first, then delete it.`);
    }
    await tx.query('DELETE FROM roles WHERE id = ?', [id]);
    await recordAudit(
      {
        userId: actor.id,
        action: 'ROLE_DELETED',
        entityType: 'role',
        entityId: id,
        summary: `Deleted role "${role.name}"`,
      },
      tx,
    );
  });
}

/** The role must exist when a staff account is given it. */
export async function assertRoleExists(tx, roleId) {
  const role = await tx.queryOne('SELECT id, name FROM roles WHERE id = ?', [roleId]);
  if (!role) throw badRequest('Choose a role for this user.', { fields: { roleId: 'Choose a role' } });
  return role;
}
