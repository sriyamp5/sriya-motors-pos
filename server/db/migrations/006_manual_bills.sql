-- Manual bills: bills typed by hand for goods that are not (yet) items in the system.
-- Kept completely apart from sales: no stock, no buying price, no profit, and they do
-- not appear in sales history, the dashboard, day end or the sales reports.
CREATE TABLE IF NOT EXISTS manual_bills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_no VARCHAR(20) NULL,
  client_ref VARCHAR(40) NULL,
  customer_name VARCHAR(150) NULL,
  customer_phone VARCHAR(20) NULL,
  vehicle_no VARCHAR(20) NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  item_discount_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  bill_discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL,
  payment_method ENUM('CASH','CARD') NOT NULL,
  amount_tendered DECIMAL(12,2) NOT NULL DEFAULT 0,
  change_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  card_reference VARCHAR(40) NULL,
  notes VARCHAR(255) NULL,
  status ENUM('ACTIVE','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  cancel_reason VARCHAR(255) NULL,
  cancelled_by INT UNSIGNED NULL,
  cancelled_at DATETIME NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_manual_bills_bill_no (bill_no),
  UNIQUE KEY uq_manual_bills_client_ref (client_ref),
  KEY ix_manual_bills_created_at (created_at),
  CONSTRAINT fk_manual_bills_created_by FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT fk_manual_bills_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manual_bill_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_id INT UNSIGNED NOT NULL,
  item_name VARCHAR(150) NOT NULL,
  part_number VARCHAR(60) NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  line_total DECIMAL(12,2) NOT NULL,
  KEY ix_manual_bill_items_bill (bill_id),
  CONSTRAINT fk_manual_bill_items_bill FOREIGN KEY (bill_id) REFERENCES manual_bills (id) ON DELETE CASCADE
) ENGINE=InnoDB;
