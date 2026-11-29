-- Default discount for an item, as a percentage of the selling price (0 = no discount).
-- When the item is added to a bill, the till starts the line with this discount;
-- the cashier can still change it. Existing items get 0, so nothing changes for them.
ALTER TABLE products
  ADD COLUMN discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0 AFTER selling_price;
