"""Chapterly Stage 5: Flask + MySQL for a local database-class demonstration."""

import os
import base64
import hashlib
import re
import secrets
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path

import mysql.connector
from flask import Flask, jsonify, request, send_from_directory

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024
WEBSITE = Path(__file__).resolve().parent.parent / "website"


def connect_db():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "chapterly_bookstore_student"),
        connection_timeout=5,
    )


def close_db(db, cursor):
    if cursor is not None:
        cursor.close()
    if db is not None:
        db.close()


def error_response(message, status=400):
    return jsonify({"error": message}), status


def validate_product(data):
    """Basic validation for the new and edited product forms."""
    if not isinstance(data, dict):
        return None, "Send a product as JSON."
    title = data.get("title")
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 150:
        return None, "Title must be 1–150 characters."
    author = data.get("author", "")
    description = data.get("description", "")
    isbn = data.get("isbn", "")
    if any(not isinstance(v, str) for v in (author, description, isbn)):
        return None, "Author, description and ISBN must be text."
    if len(author) > 100 or len(description) > 255:
        return None, "Author or description is too long."
    isbn = isbn.strip()
    if isbn and (len(isbn) != 13 or not isbn.isdigit()):
        return None, "ISBN must be 13 digits, or left blank."
    category_id = data.get("category_id")
    stock = data.get("quantity_in_stock")
    if type(category_id) is not int or category_id <= 0:
        return None, "Select a valid category."
    if type(stock) is not int or not 0 <= stock <= 100000:
        return None, "Stock must be a whole number from 0 to 100000."
    try:
        price = Decimal(str(data.get("price")))
    except (InvalidOperation, ValueError, TypeError):
        return None, "Enter a valid price."
    if not price.is_finite() or not 0 <= price <= Decimal("999999.99"):
        return None, "Price must be between 0 and 999999.99."
    if price.as_tuple().exponent < -2:
        return None, "Price can have at most two decimal places."
    return {
        "title": title.strip(), "author": author.strip() or None,
        "isbn": isbn or None, "price": price,
        "quantity_in_stock": stock, "description": description.strip(),
        "category_id": category_id,
    }, None


@app.get("/api/products")
def get_products():
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT p.product_id, p.title, p.author, p.isbn, p.price,
                   p.quantity_in_stock, p.description, p.category_id,
                   c.category_name
            FROM product AS p
            JOIN category AS c ON p.category_id = c.category_id
            ORDER BY p.product_id
        """)
        products = cursor.fetchall()
        for product in products:
            product["price"] = str(product["price"])
        return jsonify({"products": products})
    except mysql.connector.Error:
        app.logger.exception("Could not load products")
        return error_response("Could not load products from MySQL.", 500)
    finally:
        close_db(db, cursor)


@app.get("/api/products/<int:product_id>")
def get_product(product_id):
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT product_id, title, author, isbn, price,
                   quantity_in_stock, description, category_id
            FROM product WHERE product_id = %s
        """, (product_id,))
        product = cursor.fetchone()
        if product is None:
            return error_response("Product not found.", 404)
        product["price"] = str(product["price"])
        return jsonify(product)
    except mysql.connector.Error:
        app.logger.exception("Could not load product")
        return error_response("Could not load product.", 500)
    finally:
        close_db(db, cursor)


@app.get("/api/categories")
def get_categories():
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT category_id, category_name FROM category ORDER BY category_id")
        return jsonify({"categories": cursor.fetchall()})
    except mysql.connector.Error:
        app.logger.exception("Could not load categories")
        return error_response("Could not load categories.", 500)
    finally:
        close_db(db, cursor)


@app.post("/api/products")
def create_product():
    product, problem = validate_product(request.get_json(silent=True))
    if problem:
        return error_response(problem)
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor()
        cursor.execute("""
            INSERT INTO product
                (title, author, isbn, price, quantity_in_stock, description, category_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, tuple(product.values()))
        product_id = cursor.lastrowid
        db.commit()
        return jsonify({"message": "Product created.", "product_id": product_id}), 201
    except mysql.connector.IntegrityError:
        if db: db.rollback()
        return error_response("Category not found or ISBN is already used.", 409)
    except mysql.connector.Error:
        if db: db.rollback()
        app.logger.exception("Could not create product")
        return error_response("Could not create product.", 500)
    finally:
        close_db(db, cursor)


@app.put("/api/products/<int:product_id>")
def update_product(product_id):
    product, problem = validate_product(request.get_json(silent=True))
    if problem:
        return error_response(problem)
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor()
        cursor.execute("""
            UPDATE product
            SET title = %s, author = %s, isbn = %s, price = %s,
                quantity_in_stock = %s, description = %s, category_id = %s
            WHERE product_id = %s
        """, tuple(product.values()) + (product_id,))
        if cursor.rowcount == 0:
            # MySQL can report 0 for an UPDATE when the values were unchanged.
            cursor.execute("SELECT product_id FROM product WHERE product_id = %s", (product_id,))
            if cursor.fetchone() is None:
                db.rollback()
                return error_response("Product not found.", 404)
        db.commit()
        return jsonify({"message": "Product updated.", "product_id": product_id})
    except mysql.connector.IntegrityError:
        if db: db.rollback()
        return error_response("Category not found or ISBN is already used.", 409)
    except mysql.connector.Error:
        if db: db.rollback()
        app.logger.exception("Could not update product")
        return error_response("Could not update product.", 500)
    finally:
        close_db(db, cursor)


@app.delete("/api/products/<int:product_id>")
def delete_product(product_id):
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM product WHERE product_id = %s", (product_id,))
        if cursor.rowcount == 0:
            db.rollback()
            return error_response("Product not found.", 404)
        db.commit()
        return jsonify({"message": "Product deleted."})
    except mysql.connector.IntegrityError:
        if db: db.rollback()
        return error_response("This product is used in a cart, wishlist or order. Try deleting a new test product instead.", 409)
    except mysql.connector.Error:
        if db: db.rollback()
        app.logger.exception("Could not delete product")
        return error_response("Could not delete product.", 500)
    finally:
        close_db(db, cursor)


@app.get("/api/customers")
def get_customers():
    """Sample customer list used only by the local demo checkout screen."""
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT customer_id, first_name, last_name FROM customer ORDER BY customer_id")
        return jsonify({"customers": cursor.fetchall()})
    except mysql.connector.Error:
        app.logger.exception("Could not load customers")
        return error_response("Could not load demo customers.", 500)
    finally:
        close_db(db, cursor)


@app.post("/api/customers")
def register_demo_customer():
    """Create a demo customer. Password is hashed; login is NOT implemented."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response("Send customer details as JSON.")
    first_name = data.get("first_name", "")
    last_name = data.get("last_name", "")
    email = data.get("email", "")
    password = data.get("password", "")
    if not all(isinstance(x, str) for x in (first_name, last_name, email, password)):
        return error_response("Enter valid text in every field.")
    first_name, last_name, email = first_name.strip(), last_name.strip(), email.strip().lower()
    if not 1 <= len(first_name) <= 50 or not 1 <= len(last_name) <= 50:
        return error_response("First and last names must be 1–50 characters.")
    if not 5 <= len(email) <= 100 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return error_response("Enter an email in a valid format.")
    if not 8 <= len(password) <= 72:
        return error_response("Demo password must have 8–72 characters.")
    # Fits the beginner schema's VARCHAR(100) password_hash column.
    # Never store the raw password in SQL.
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 600000)
    encoded_salt = base64.urlsafe_b64encode(salt).decode("ascii").rstrip("=")
    encoded_digest = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    password_hash = "pbkdf2$600000$" + encoded_salt + "$" + encoded_digest
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor()
        cursor.execute("""
            INSERT INTO customer (first_name, last_name, email, password_hash, date_created)
            VALUES (%s, %s, %s, %s, CURDATE())
        """, (first_name, last_name, email, password_hash))
        customer_id = cursor.lastrowid
        db.commit()
        return jsonify({"message": "Demo customer registered.", "customer_id": customer_id}), 201
    except mysql.connector.IntegrityError:
        if db: db.rollback()
        return error_response("That email is already in the sample database.", 409)
    except mysql.connector.Error:
        if db: db.rollback()
        app.logger.exception("Could not register demo customer")
        return error_response("Could not save the demo customer.", 500)
    finally:
        close_db(db, cursor)


@app.post("/api/orders")
def create_order():
    """Create a demo order and update stock in one database transaction."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response("Send an order as JSON.")
    customer_id = data.get("customer_id")
    address = data.get("shipping_address")
    items = data.get("items")
    if type(customer_id) is not int or customer_id <= 0:
        return error_response("Select a customer.")
    if not isinstance(address, str) or not 1 <= len(address.strip()) <= 200:
        return error_response("Enter a shipping address (up to 200 characters).")
    if not isinstance(items, list) or not 1 <= len(items) <= 20:
        return error_response("The cart needs 1–20 different products.")
    ids = []
    for item in items:
        if not isinstance(item, dict) or type(item.get("product_id")) is not int or item["product_id"] <= 0:
            return error_response("Each product needs a valid product ID.")
        if type(item.get("quantity")) is not int or not 1 <= item["quantity"] <= 99:
            return error_response("Quantity must be between 1 and 99.")
        ids.append(item["product_id"])
    if len(ids) != len(set(ids)):
        return error_response("List each product only once.")
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT customer_id FROM customer WHERE customer_id = %s", (customer_id,))
        if cursor.fetchone() is None:
            db.rollback()
            return error_response("Customer not found.", 404)
        total = Decimal("0.00")
        details = []
        for item in sorted(items, key=lambda entry: entry["product_id"]):
            cursor.execute("""
                SELECT product_id, title, price, quantity_in_stock
                FROM product WHERE product_id = %s FOR UPDATE
            """, (item["product_id"],))
            product = cursor.fetchone()
            if product is None:
                db.rollback()
                return error_response("A product no longer exists.", 404)
            if product["quantity_in_stock"] < item["quantity"]:
                db.rollback()
                return error_response("Not enough stock for " + product["title"])
            price = Decimal(str(product["price"]))
            total += price * item["quantity"]
            details.append((item["product_id"], item["quantity"], price))
        confirmation = "CH-" + uuid.uuid4().hex[:12].upper()
        cursor.execute("""
            INSERT INTO orders (order_date, total, shipping_address, confirmation_number, customer_id)
            VALUES (CURDATE(), %s, %s, %s, %s)
        """, (total, address.strip(), confirmation, customer_id))
        order_id = cursor.lastrowid
        for product_id, quantity, price in details:
            cursor.execute("""
                INSERT INTO order_item (order_id, product_id, quantity, item_price)
                VALUES (%s, %s, %s, %s)
            """, (order_id, product_id, quantity, price))
            cursor.execute("""
                UPDATE product SET quantity_in_stock = quantity_in_stock - %s
                WHERE product_id = %s
            """, (quantity, product_id))
        db.commit()
        return jsonify({"message": "Demo order created.", "order_id": order_id,
                        "confirmation_number": confirmation, "total": str(total)}), 201
    except mysql.connector.Error:
        if db: db.rollback()
        app.logger.exception("Could not place order")
        return error_response("Could not save order. Check MySQL connection.", 500)
    finally:
        close_db(db, cursor)


@app.get("/api/orders")
def get_orders():
    """Read order history for a selected demo customer (no real authentication)."""
    customer_id = request.args.get("customer_id", type=int)
    if customer_id is None or customer_id <= 0:
        return error_response("Provide a customer_id in the URL.")
    db = cursor = None
    try:
        db = connect_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT order_id, order_date, total, confirmation_number, shipping_address
            FROM orders WHERE customer_id = %s ORDER BY order_id DESC
        """, (customer_id,))
        orders = cursor.fetchall()
        for order in orders:
            order["total"] = str(order["total"])
            order["order_date"] = str(order["order_date"])
            cursor.execute("""
                SELECT p.title, oi.quantity, oi.item_price
                FROM order_item AS oi
                JOIN product AS p ON oi.product_id = p.product_id
                WHERE oi.order_id = %s ORDER BY oi.order_item_id
            """, (order["order_id"],))
            order["items"] = cursor.fetchall()
            for item in order["items"]:
                item["item_price"] = str(item["item_price"])
        return jsonify({"orders": orders})
    except mysql.connector.Error:
        app.logger.exception("Could not load orders")
        return error_response("Could not load order history.", 500)
    finally:
        close_db(db, cursor)


@app.get("/")
def home():
    return send_from_directory(WEBSITE, "index.html")


@app.get("/<path:filename>")
def website_file(filename):
    return send_from_directory(WEBSITE, filename)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
