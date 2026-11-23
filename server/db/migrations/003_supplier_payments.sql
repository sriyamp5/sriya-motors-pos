-- Optional supplier payment tracking for goods received notes (GRN).
--
-- payable_amount: what the shop has to pay the supplier for this delivery
--                 (NULL when not entered; the GRN then has no balance).
-- paid_amount:    total paid so far; kept equal to the sum of supplier_payments.
--
-- Each payment is its own row with its own date, so reports can show what was
-- paid in a week or month even when a delivery is paid off in parts.
ALTER TABLE purchases
  ADD COLUMN payable_amount DECIMAL(12,2) NULL AFTER total_amount,
  ADD COLUMN paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER payable_amount;

CREATE TABLE IF NOT EXISTS supplier_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  purchase_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NOT NULL,
  note VARCHAR(255) NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_supplier_payments_date (payment_date),
  KEY ix_supplier_payments_supplier (supplier_id),
  CONSTRAINT fk_supplier_payments_purchase FOREIGN KEY (purchase_id) REFERENCES purchases (id) ON DELETE CASCADE,
  CONSTRAINT fk_supplier_payments_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT fk_supplier_payments_created_by FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;
