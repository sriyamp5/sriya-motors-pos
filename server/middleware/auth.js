import jwt from 'jsonwebtoken';
import { getConfig } from '../config/appConfig.js';
import { queryOne } from '../db/database.js';
import { unauthorized, forbidden, AppError } from '../core/errors.js';
import { ROLES } from '../../shared/constants.js';
import { cleanPermissions, hasAnyPermission } from '../../shared/permissions.js';

const TOKEN_TTL = '14h';

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, tv: user.token_version }, getConfig().jwtSecret, {
    expiresIn: TOKEN_TTL,
  });
}

/** JSON columns may arrive parsed or as text, depending on the driver settings. */
export function parsePermissionList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return cleanPermissions(value);
  try {
    return cleanPermissions(JSON.parse(value));
  } catch {
    return [];
  }
}

/**
 * The signed-in user with their role name and permissions. Admins have every
 * permission; staff have what their role allows (nothing if they have no role).
 */
export async function loadSessionUser(id) {
  const row = await queryOne(
    `SELECT u.id, u.full_name, u.username, u.role, u.role_id, u.is_active, u.must_change_password,
            u.token_version, r.name AS role_name, r.permissions
       FROM users u LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?`,
    [id],
  );
  if (!row) return null;
  const admin = row.role === ROLES.ADMIN;
  return {
    row,
    session: {
      id: row.id,
      fullName: row.full_name,
      username: row.username,
      role: row.role,
      roleId: admin ? null : row.role_id,
      roleName: admin ? 'Admin' : (row.role_name ?? 'No role'),
      permissions: admin ? [] : parsePermissionList(row.permissions),
      mustChangePassword: Boolean(row.must_change_password),
    },
  };
}

/**
 * Verifies the bearer token and loads the current user record, so that a
 * deactivated user, a role change or a password reset takes effect on the
 * very next request.
 */
export async function authenticate(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, getConfig().jwtSecret);
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }

  const loaded = await loadSessionUser(payload.sub);
  if (!loaded || !loaded.row.is_active || loaded.row.token_version !== payload.tv) {
    throw unauthorized('Your session is no longer valid. Please sign in again.');
  }

  req.user = loaded.session;
  next();
}

/** Blocks everything except changing the password until a forced change is done. */
export function requirePasswordChanged(req, _res, next) {
  if (req.user?.mustChangePassword) {
    throw new AppError(403, 'PASSWORD_CHANGE_REQUIRED', 'Please change your password to continue.');
  }
  next();
}

export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.role)) throw forbidden();
    next();
  };

/** Allows admins, and staff whose role has at least one of the given permissions. */
export const requirePermission =
  (...permissions) =>
  (req, _res, next) => {
    if (!hasAnyPermission(req.user, permissions)) {
      throw forbidden('You do not have access to this. Please ask an admin.');
    }
    next();
  };
