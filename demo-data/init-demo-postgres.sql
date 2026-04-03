-- Demo PostgreSQL Database Initialization
-- Sample data for testing connectors

-- Create sample tables
CREATE SCHEMA IF NOT EXISTS public;

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  country VARCHAR(50),
  customer_lifetime_value DECIMAL(10,2),
  signup_date TIMESTAMP,
  last_purchase_date TIMESTAMP,
  is_active BOOLEAN,
  tier VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TIMESTAMP NOT NULL,
  total_amount DECIMAL(10,2),
  status VARCHAR(50),
  payment_method VARCHAR(50),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  price DECIMAL(10,2),
  stock_quantity INTEGER,
  supplier VARCHAR(255),
  rating DECIMAL(3,1)
);

-- Insert sample data
INSERT INTO customers (name, email, phone, country, customer_lifetime_value, signup_date, last_purchase_date, is_active, tier) VALUES
  ('John Smith', 'john.smith@example.com', '+1 555 1234567', 'US', 15420.50, '2023-03-15 08:22:14', '2024-03-28 14:15:33', true, 'gold'),
  ('Jane Doe', 'jane.doe@example.com', '+1 555 2345678', 'US', 8900.25, '2023-06-20 10:30:00', '2024-03-25 16:45:22', true, 'silver'),
  ('Bob Johnson', 'bob.johnson@example.com', '+1 555 3456789', 'CA', 12300.75, '2023-01-10 09:15:00', '2024-03-20 11:22:33', false, 'bronze'),
  ('Alice Williams', 'alice.w@example.com', '+1 555 4567890', 'US', 22100.00, '2022-11-05 12:00:00', '2024-03-29 14:00:00', true, 'platinum'),
  ('Charlie Brown', 'charlie.b@example.com', '+1 555 5678901', 'UK', 6500.50, '2023-09-12 14:20:10', '2024-02-15 09:30:00', true, 'silver');

INSERT INTO orders (customer_id, order_date, total_amount, status, payment_method) VALUES
  (1, '2024-03-25 10:30:00', 2450.99, 'shipped', 'credit_card'),
  (1, '2024-03-20 14:15:22', 1800.50, 'delivered', 'credit_card'),
  (2, '2024-03-26 09:45:33', 950.25, 'processing', 'debit_card'),
  (3, '2024-03-15 16:20:10', 3200.00, 'delivered', 'credit_card'),
  (4, '2024-03-29 11:00:00', 5600.75, 'shipped', 'credit_card');

INSERT INTO products (name, category, price, stock_quantity, supplier, rating) VALUES
  ('Laptop Pro A', 'Electronics', 1299.99, 45, 'Supplier A', 4.5),
  ('Wireless Mouse', 'Electronics', 29.99, 150, 'Supplier B', 4.2),
  ('USB-C Cable', 'Accessories', 14.99, 500, 'Supplier C', 4.8),
  ('Monitor Stand', 'Furniture', 89.99, 30, 'Supplier A', 3.9),
  ('Desk Lamp', 'Furniture', 49.99, 75, 'Supplier D', 4.1);

-- Create indexes
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_products_category ON products(category);
