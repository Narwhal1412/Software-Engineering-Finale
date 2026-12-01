ALTER TABLE orders
  MODIFY COLUMN payment_method ENUM('cod','bank','wallet','qr') NOT NULL;
