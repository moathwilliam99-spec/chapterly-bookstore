-- CHAPTERLY BOOKSTORE: 5 BASIC SQL QUERIES

USE chapterly_bookstore_student;

-- QUERY 1: SELECT - Show all products and their categories.
SELECT product.product_id, product.title, product.price,
       category.category_name
FROM product
JOIN category ON product.category_id = category.category_id;

-- QUERY 2: SELECT - Search for books by an author's name.
SELECT product_id, title, author, price
FROM product
WHERE author LIKE '%Tolkien%';

-- The next three queries CHANGE the data.
-- Run them individually when you want to test INSERT, UPDATE, and DELETE.

-- QUERY 3: INSERT - Add a sample book to the store.
INSERT INTO product (title, author, isbn, price, quantity_in_stock,
                     description, category_id)
VALUES ('Example Book', 'Example Author', NULL, 9.99, 10,
        'Book added for the SQL assignment', 1);

-- QUERY 4: UPDATE - Change the stock quantity of The Hobbit.
UPDATE product
SET quantity_in_stock = 20
WHERE product_id = 2;

-- QUERY 5: DELETE - Remove one sample item from a wishlist.
-- Deleting a wishlist_item is safe because no other table depends on this row.
DELETE FROM wishlist_item
WHERE wishlist_item_id = 10;
