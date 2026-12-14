# Chapterly Bookstore

Full-stack online bookstore web application built with Python, Flask, MySQL, HTML5, CSS3, and vanilla JavaScript.

## Project Overview

Chapterly is a database-driven storefront and inventory management application supporting catalog browsing, category filtering, keyword search (title, author, ISBN), client-side shopping cart management, transactional order checkout, demo customer registration, order history lookup, and admin product CRUD operations.

## Tech Stack

- Backend: Python 3, Flask, `mysql-connector-python`
- Database: MySQL (`chapterly_bookstore_student`)
- Frontend: HTML5, CSS3, vanilla JavaScript (7 pages served by Flask)

## Project Structure

```text
chapterly-bookstore/
├── api/
│   ├── app.py              # Flask REST API and static frontend server
│   └── requirements.txt    # Python dependencies (Flask, mysql-connector-python)
├── database/
│   ├── ChapterlyBookstoreSQLREFERENCE.sql  # 9-table 3NF schema + sample data
│   └── BasicQueriesREFERENCE.sql           # Reference SELECT/INSERT/UPDATE/DELETE queries
├── website/
│   ├── index.html          # Storefront home page
│   ├── popular.html        # Full catalog, search, and category filters
│   ├── cart.html           # Shopping cart view
│   ├── checkout.html       # Demo checkout form
│   ├── orders.html         # Customer order history lookup
│   ├── register.html       # Demo customer registration
│   ├── admin.html          # Admin product management (create, edit, delete)
│   ├── css/                # Stylesheets
│   ├── js/                 # Storefront and admin client scripts
│   └── assets/covers/      # Fallback SVG book covers
├── .env.example
└── .gitignore
```

## Database Schema Summary

The `chapterly_bookstore_student` schema is normalized across 9 tables:

- `customer` (`customer_id`, `first_name`, `last_name`, `email`, `password_hash`, `date_created`)
- `category` (`category_id`, `category_name`, `description`)
- `product` (`product_id`, `title`, `author`, `isbn`, `price`, `quantity_in_stock`, `description`, `category_id`)
- `shopping_cart` (`cart_id`, `customer_id`)
- `cart_item` (`cart_item_id`, `cart_id`, `product_id`, `quantity`)
- `wishlist` (`wishlist_id`, `customer_id`)
- `wishlist_item` (`wishlist_item_id`, `wishlist_id`, `product_id`, `date_added`)
- `orders` (`order_id`, `order_date`, `total`, `shipping_address`, `confirmation_number`, `customer_id`)
- `order_item` (`order_item_id`, `order_id`, `product_id`, `quantity`, `item_price`)

## Key API Endpoints

- `GET /api/products` - List all products joined with category names
- `GET /api/products/<product_id>` - Retrieve a single product
- `POST /api/products` - Create a new product with input validation
- `PUT /api/products/<product_id>` - Update an existing product
- `DELETE /api/products/<product_id>` - Delete a product (blocked by foreign key constraints if referenced in orders/carts/wishlists)
- `GET /api/categories` - List all categories
- `GET /api/customers` - List demo customers
- `POST /api/customers` - Register a demo customer using salted PBKDF2-HMAC-SHA256 password hashing
- `POST /api/orders` - Create an order inside a transaction using `SELECT ... FOR UPDATE` row locking and decrement stock
- `GET /api/orders?customer_id=<id>` - Retrieve order history with line items

## Key Technical Features

- Parameterized SQL queries (`%s` placeholders) across all database operations to prevent SQL injection.
- Transactional checkout with `SELECT ... FOR UPDATE` row-level locking to prevent negative stock.
- Salted PBKDF2-HMAC-SHA256 password hashing (600,000 iterations) for demo customer registration.
- Graceful frontend fallback preview when the Flask API is offline.

## Local Setup

1. Load the schema and sample data into MySQL:

```bash
mysql -u root -p < database/ChapterlyBookstoreSQLREFERENCE.sql
```

2. Create a Python virtual environment and install dependencies:

```bash
cd api
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

3. Set database environment variables (see `.env.example`):

On macOS / Linux:

```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_USER=root
export DB_PASSWORD="your_mysql_password"
export DB_NAME=chapterly_bookstore_student
```

On Windows PowerShell:

```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_USER="root"
$env:DB_PASSWORD="your_mysql_password"
$env:DB_NAME="chapterly_bookstore_student"
```

4. Start the Flask server and open `http://127.0.0.1:5000/`:

```bash
python3 app.py
```
