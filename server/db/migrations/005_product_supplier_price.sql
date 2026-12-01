-- Supplier price and supplier discount for each item.
--   supplier_price             the price on the supplier's list (before their discount)
--   supplier_discount_percent  the discount the supplier gives, as a percentage (0 = none)
--   cost_price (buying price)  = supplier_price less the discount; still what profit is based on
-- Existing items: supplier price = their current buying price and no discount, so no
-- buying price, selling price or report changes.
ALTER TABLE products
  ADD COLUMN supplier_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER cost_price,
  ADD COLUMN supplier_discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0 AFTER supplier_price;

UPDATE products SET supplier_price = cost_price, supplier_discount_percent = 0;
