-- Roles for staff accounts. An admin creates roles and ticks what each one may use.
-- Admin accounts (users.role = 'ADMIN') keep full access and do not use a role.
-- Staff accounts (users.role = 'CASHIER') get their permissions from users.role_id.
CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  description VARCHAR(255) NULL,
  permissions JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

-- A "Cashier" role with exactly what cashiers could do before, so every existing
-- staff account keeps the same access after this update.
INSERT INTO roles (name, description, permissions)
VALUES (
  'Cashier',
  'Sales counter: new sale, sales history, returns, customers and viewing items.',
  JSON_ARRAY('sales.pos', 'sales.history', 'sales.returns', 'customers.manage', 'items.view')
);

ALTER TABLE users
  ADD COLUMN role_id INT UNSIGNED NULL AFTER role,
  ADD CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id);

UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'Cashier') WHERE role = 'CASHIER';
