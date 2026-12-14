-- CHAPTERLY BOOKSTORE DATABASE

CREATE DATABASE chapterly_bookstore_student;
USE chapterly_bookstore_student;

-- 1. CUSTOMER TABLE
CREATE TABLE customer (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    date_created DATE
);

-- 2. CATEGORY TABLE
CREATE TABLE category (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL,
    description VARCHAR(200)
);

-- 3. PRODUCT TABLE
CREATE TABLE product (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    author VARCHAR(100),
    isbn VARCHAR(13),
    price DECIMAL(8,2) NOT NULL,
    quantity_in_stock INT NOT NULL,
    description VARCHAR(255),
    category_id INT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES category(category_id)
);

-- 4. SHOPPING CART TABLE
CREATE TABLE shopping_cart (
    cart_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id)
);

-- 5. CART ITEM TABLE
CREATE TABLE cart_item (
    cart_item_id INT AUTO_INCREMENT PRIMARY KEY,
    cart_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    FOREIGN KEY (cart_id) REFERENCES shopping_cart(cart_id),
    FOREIGN KEY (product_id) REFERENCES product(product_id)
);

-- 6. WISHLIST TABLE
CREATE TABLE wishlist (
    wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id)
);

-- 7. WISHLIST ITEM TABLE
CREATE TABLE wishlist_item (
    wishlist_item_id INT AUTO_INCREMENT PRIMARY KEY,
    wishlist_id INT NOT NULL,
    product_id INT NOT NULL,
    date_added DATE,
    FOREIGN KEY (wishlist_id) REFERENCES wishlist(wishlist_id),
    FOREIGN KEY (product_id) REFERENCES product(product_id)
);

-- 8. ORDERS TABLE
CREATE TABLE orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_date DATE NOT NULL,
    total DECIMAL(8,2) NOT NULL,
    shipping_address VARCHAR(200),
    confirmation_number VARCHAR(30) UNIQUE,
    customer_id INT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id)
);

-- 9. ORDER ITEM TABLE
CREATE TABLE order_item (
    order_item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    item_price DECIMAL(8,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    FOREIGN KEY (product_id) REFERENCES product(product_id)
);

-- SAMPLE DATA: 10 ROWS PER TABLE
-- Password values below are sample placeholders, NOT real password hashes.

INSERT INTO customer (customer_id, first_name, last_name, email, password_hash, date_created) VALUES
(1, 'Olivia', 'Reed', 'olivia@example.com', 'sample_hash_01', '2026-09-01'),
(2, 'Liam', 'Parker', 'liam@example.com', 'sample_hash_02', '2026-09-02'),
(3, 'Emma', 'Brooks', 'emma@example.com', 'sample_hash_03', '2026-09-03'),
(4, 'Noah', 'Foster', 'noah@example.com', 'sample_hash_04', '2026-09-04'),
(5, 'Ava', 'Kim', 'ava@example.com', 'sample_hash_05', '2026-09-05'),
(6, 'Ethan', 'Scott', 'ethan@example.com', 'sample_hash_06', '2026-09-06'),
(7, 'Sophia', 'Rivera', 'sophia@example.com', 'sample_hash_07', '2026-09-07'),
(8, 'Mason', 'Hill', 'mason@example.com', 'sample_hash_08', '2026-09-08'),
(9, 'Isabella', 'Ward', 'isabella@example.com', 'sample_hash_09', '2026-09-09'),
(10, 'Lucas', 'Price', 'lucas@example.com', 'sample_hash_10', '2026-09-10');

INSERT INTO category (category_id, category_name, description) VALUES
(1, 'Fiction', 'Fiction novels'),
(2, 'Fantasy', 'Fantasy stories'),
(3, 'Mystery', 'Mystery novels'),
(4, 'Nonfiction', 'Informational books'),
(5, 'Science Fiction', 'Futuristic stories'),
(6, 'Classics', 'Classic literature'),
(7, 'Comics', 'Comic books'),
(8, 'Trading Cards', 'Collectible cards'),
(9, 'Biography', 'Life stories'),
(10, 'History', 'Historical books');

INSERT INTO product (product_id, title, author, isbn, price, quantity_in_stock, description, category_id) VALUES
(1, 'The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 15.99, 20, 'A classic American novel', 1),
(2, 'The Hobbit', 'J. R. R. Tolkien', '9780547928227', 17.99, 15, 'A fantasy adventure', 2),
(3, 'And Then There Were None', 'Agatha Christie', '9780062073488', 10.99, 25, 'A mystery novel', 3),
(4, 'Atomic Habits', 'James Clear', '9780735211292', 23.99, 18, 'A book about building habits', 4),
(5, '1984', 'George Orwell', '9780451524935', 12.99, 20, 'A dystopian novel', 5),
(6, 'Dune', 'Frank Herbert', '9780441172719', 18.99, 12, 'A science fiction adventure', 5),
(7, 'Pride and Prejudice', 'Jane Austen', '9780141439518', 11.99, 15, 'A classic romance novel', 6),
(8, 'Sapiens', 'Yuval Noah Harari', '9780062316097', 16.99, 10, 'A book about human history', 10),
(9, 'Chapterly Comics Issue 1', 'Chapterly Studio', NULL, 7.99, 30, 'Sample comic for the project', 7),
(10, 'Trading Card Pack', NULL, NULL, 9.99, 40, 'Sample trading card pack', 8);

INSERT INTO shopping_cart (cart_id, customer_id) VALUES
(1, 1), (2, 2), (3, 3), (4, 4), (5, 5),
(6, 6), (7, 7), (8, 8), (9, 9), (10, 10);

INSERT INTO cart_item (cart_item_id, cart_id, product_id, quantity) VALUES
(1, 1, 2, 1), (2, 2, 4, 2), (3, 3, 1, 1), (4, 4, 5, 1), (5, 5, 10, 3),
(6, 6, 6, 1), (7, 7, 9, 2), (8, 8, 3, 1), (9, 9, 7, 2), (10, 10, 8, 1);

INSERT INTO wishlist (wishlist_id, customer_id) VALUES
(1, 1), (2, 2), (3, 3), (4, 4), (5, 5),
(6, 6), (7, 7), (8, 8), (9, 9), (10, 10);

INSERT INTO wishlist_item (wishlist_item_id, wishlist_id, product_id, date_added) VALUES
(1, 1, 4, '2026-10-01'), (2, 2, 1, '2026-10-02'),
(3, 3, 6, '2026-10-03'), (4, 4, 2, '2026-10-04'),
(5, 5, 7, '2026-10-05'), (6, 6, 9, '2026-10-06'),
(7, 7, 10, '2026-10-07'), (8, 8, 8, '2026-10-08'),
(9, 9, 3, '2026-10-09'), (10, 10, 5, '2026-10-10');

-- Each sample order below has one order item.
-- The order total matches that item's quantity multiplied by price.
INSERT INTO orders (order_id, order_date, total, shipping_address, confirmation_number, customer_id) VALUES
(1, '2026-10-15', 15.99, '100 Example St', 'CH1001', 1),
(2, '2026-10-16', 35.98, '101 Example St', 'CH1002', 2),
(3, '2026-10-17', 10.99, '102 Example St', 'CH1003', 3),
(4, '2026-10-18', 12.99, '103 Example St', 'CH1004', 4),
(5, '2026-10-19', 18.99, '104 Example St', 'CH1005', 5),
(6, '2026-10-20', 23.98, '105 Example St', 'CH1006', 6),
(7, '2026-10-21', 9.99, '106 Example St', 'CH1007', 7),
(8, '2026-10-22', 23.99, '107 Example St', 'CH1008', 8),
(9, '2026-10-23', 7.99, '108 Example St', 'CH1009', 9),
(10, '2026-10-24', 16.99, '109 Example St', 'CH1010', 10);

INSERT INTO order_item (order_item_id, order_id, product_id, quantity, item_price) VALUES
(1, 1, 1, 1, 15.99), (2, 2, 2, 2, 17.99),
(3, 3, 3, 1, 10.99), (4, 4, 5, 1, 12.99),
(5, 5, 6, 1, 18.99), (6, 6, 7, 2, 11.99),
(7, 7, 10, 1, 9.99), (8, 8, 4, 1, 23.99),
(9, 9, 9, 1, 7.99), (10, 10, 8, 1, 16.99);

-- SIMPLE CHECKS: View the saved data
SELECT * FROM customer;
SELECT * FROM category;
SELECT * FROM product;
SELECT * FROM shopping_cart;
SELECT * FROM cart_item;
SELECT * FROM wishlist;
SELECT * FROM wishlist_item;
SELECT * FROM orders;
SELECT * FROM order_item;
