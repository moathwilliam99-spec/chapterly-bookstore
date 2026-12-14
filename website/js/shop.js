// Chapterly Stage 5: browser cart and REST API calls

const page = document.body.dataset.page;
const cartKey = 'chapterly_stage5_cart';
const money = (value) => '$' + Number(value).toFixed(2);
const byId = (id) => document.getElementById(id);

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = String(value);
  return node;
}

async function getJSON(url, options = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error('Cannot reach the Flask API. Start app.py and open http://127.0.0.1:5000/.');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').');
  return result;
}

function readCart() {
  try {
    const data = JSON.parse(localStorage.getItem(cartKey) || '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(x => Number.isInteger(x.product_id) && x.product_id > 0 && Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 99);
  } catch { return []; }
}

function writeCart(items) {
  localStorage.setItem(cartKey, JSON.stringify(items));
  const count = byId('cart-count');
  if (count) count.textContent = ' (' + items.reduce((a, b) => a + b.quantity, 0) + ')';
}

function addToCart(product) {
  const items = readCart();
  const found = items.find(x => x.product_id === product.product_id);
  if (found) {
    if (found.quantity >= Math.min(99, product.quantity_in_stock)) {
      alert('Maximum available stock reached.');
      return;
    }
    found.quantity++;
  } else {
    if (product.quantity_in_stock < 1) return;
    items.push({product_id: product.product_id, quantity: 1});
  }
  writeCart(items);
  const notice = byId('api-message');
  if (notice) notice.textContent = product.title + ' added to cart.';
}

function coverFor(id) {
  const covers = {
    1: 'assets/covers/gatsby-fallback.svg',
    2: 'assets/covers/hobbit-fallback.svg',
    3: 'assets/covers/christie-fallback.svg',
    4: 'assets/covers/atomic-fallback.svg'
  };
  return covers[id] || 'assets/covers/generic.svg';
}

function bookCard(product) {
  const card = element('article', 'book-card');
  card.id = 'book-' + product.product_id;
  const cover = element('div', 'cover-button');
  const frame = element('span', 'cover-frame');
  const image = element('img');
  image.src = coverFor(product.product_id);
  image.alt = 'Illustrated book cover for ' + product.title;
  image.width = 300; image.height = 450; image.loading = 'lazy';
  frame.append(image); cover.append(frame);
  cover.append(element('span', 'book-badge', product.quantity_in_stock > 0 ? 'In stock' : 'Out of stock'));
  card.append(cover);

  const details = element('div', 'book-details');
  details.append(element('span', 'book-category', product.category_name));
  details.append(element('h3', 'title-button', product.title));
  details.append(element('p', 'book-author', product.author ? 'by ' + product.author : 'Chapterly collection'));
  if (product.isbn) details.append(element('p', 'book-edition', 'ISBN ' + product.isbn));
  if (page === 'catalog' && product.description) details.append(element('p', 'book-description', product.description));
  const bottom = element('div', 'book-bottom');
  bottom.append(element('strong', '', money(product.price)));
  bottom.append(element('span', 'stock-label', product.quantity_in_stock + ' available'));
  details.append(bottom);
  const button = element('button', 'button button-dark add-cart-button', product.quantity_in_stock > 0 ? 'Add to cart' : 'Out of stock');
  button.type = 'button';
  button.disabled = product.quantity_in_stock <= 0;
  button.addEventListener('click', () => addToCart(product));
  details.append(button);
  card.append(details);
  return card;
}

function showNotice(id, message) {
  const notice = byId(id);
  if (notice) notice.textContent = message;
}

async function loadCatalog() {
  const grid = byId(page === 'home' ? 'featured-grid' : 'catalog-grid');
  // Homepage searches arrive here as popular.html?search=some+book.
  if (page === 'catalog') {
    const searchFromHome = new URLSearchParams(window.location.search).get('search');
    if (searchFromHome) byId('search-books').value = searchFromHome;
  }
  try {
    const result = await getJSON('/api/products');
    const products = result.products;
    const categories = [...new Set(products.map(p => p.category_name))].sort();
    if (page === 'catalog') {
      const categorySelect = byId('filter-category');
      for (const category of categories) {
        const option = element('option', '', category);
        option.value = category;
        categorySelect.append(option);
      }
      // Automatically choose the category linked from the homepage.
      const requestedCategory = new URLSearchParams(window.location.search).get('category');
      if (requestedCategory && categories.includes(requestedCategory)) {
        categorySelect.value = requestedCategory;
      }
      const render = () => {
        const term = byId('search-books').value.trim().toLowerCase();
        const category = categorySelect.value;
        const sort = byId('sort-books').value;
        let shown = products.filter(p =>
          (!term || (p.title + ' ' + (p.author || '') + ' ' + (p.isbn || '')).toLowerCase().includes(term)) &&
          (!category || p.category_name === category)
        );
        if (sort === 'title') shown.sort((a, b) => a.title.localeCompare(b.title));
        if (sort === 'price') shown.sort((a, b) => Number(a.price) - Number(b.price));
        if (sort === 'id') shown.sort((a, b) => a.product_id - b.product_id);
        grid.replaceChildren(...shown.map(bookCard));
        if (!shown.length) grid.append(element('p', 'api-notice', 'No products match your search.'));
        byId('catalog-count').textContent = shown.length + ' product(s)';
      };
      byId('search-books').addEventListener('input', render);
      categorySelect.addEventListener('change', render);
      byId('sort-books').addEventListener('change', render);
      render();
    } else {
      const featured = products.filter(p => [1, 2, 3, 4].includes(p.product_id));
      grid.replaceChildren(...(featured.length ? featured : products.slice(0, 4)).map(bookCard));
    }
    showNotice('api-message', 'Live product data loaded from your MySQL database.');
  } catch (error) {
    // Keep the four original book cards available when the API is offline.
    if (page === 'catalog') {
      const categorySelect = byId('filter-category');
      const cards = Array.from(grid.querySelectorAll('.book-card'));
      const categories = [...new Set(cards.map(card => card.querySelector('.book-category').textContent.trim()))];
      for (const category of categories) {
        const option = element('option', '', category);
        option.value = category;
        categorySelect.append(option);
      }
      const requestedCategory = new URLSearchParams(window.location.search).get('category');
      if (requestedCategory && categories.includes(requestedCategory)) {
        categorySelect.value = requestedCategory;
      }
      const renderFallback = () => {
        const category = categorySelect.value;
        const term = byId('search-books').value.trim().toLowerCase();
        let shown = 0;
        cards.forEach(card => {
          const cardCategory = card.querySelector('.book-category').textContent.trim();
          const match = (!category || cardCategory === category) &&
            (!term || card.textContent.toLowerCase().includes(term));
          card.style.display = match ? '' : 'none';
          if (match) shown++;
        });
        byId('catalog-count').textContent = shown + ' preview book(s)';
      };
      categorySelect.addEventListener('change', renderFallback);
      byId('search-books').addEventListener('input', renderFallback);
      renderFallback();
    }
    showNotice('api-message', error.message + ' Showing the static preview books instead.');
  }
}

async function loadCartProducts() {
  const {products} = await getJSON('/api/products');
  return {products, items: readCart()};
}

async function renderCart() {
  const container = byId('cart-list');
  try {
    const {products, items} = await loadCartProducts();
    const productMap = new Map(products.map(p => [p.product_id, p]));
    container.replaceChildren();
    let subtotal = 0;
    for (const item of items) {
      const product = productMap.get(item.product_id);
      const row = element('div', 'cart-row');
      if (!product) {
        row.append(element('div', '', 'Product #' + item.product_id + ' is no longer available.'));
      } else {
        const info = element('div');
        info.append(element('strong', '', product.title));
        info.append(element('p', 'help-text', money(product.price) + ' each · ' + product.quantity_in_stock + ' in stock'));
        row.append(info);
        const input = element('input', 'qty-input');
        input.type = 'number'; input.min = '1'; input.max = String(Math.min(99, Math.max(1, product.quantity_in_stock)));
        input.value = item.quantity; input.setAttribute('aria-label', 'Quantity for ' + product.title);
        input.addEventListener('change', () => {
          const quantity = Number(input.value);
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            showNotice('cart-message', 'Quantity must be between 1 and 99.'); renderCart(); return;
          }
          const current = readCart();
          const entry = current.find(x => x.product_id === item.product_id);
          if (entry) entry.quantity = quantity;
          writeCart(current); renderCart();
        });
        row.append(input);
        row.append(element('strong', '', money(Number(product.price) * item.quantity)));
        subtotal += Number(product.price) * item.quantity;
      }
      const remove = element('button', 'button button-outline', 'Remove');
      remove.type = 'button';
      remove.addEventListener('click', () => {
        writeCart(readCart().filter(x => x.product_id !== item.product_id));
        renderCart();
      });
      row.append(remove); container.append(row);
    }
    if (!items.length) container.append(element('p', 'api-notice', 'Your cart is empty. Visit Popular Books to add a product.'));
    byId('cart-subtotal').textContent = money(subtotal);
    if (items.some(x => !productMap.has(x.product_id))) showNotice('cart-message', 'Remove unavailable products before checkout.');
  } catch (error) { container.replaceChildren(element('p', 'api-notice', error.message)); }
}

async function populateCustomers(selectId) {
  const select = byId(selectId);
  const {customers} = await getJSON('/api/customers');
  select.replaceChildren(element('option', '', 'Select a demo customer'));
  select.firstChild.value = '';
  for (const customer of customers) {
    const option = element('option', '', customer.customer_id + ' · ' + customer.first_name + ' ' + customer.last_name);
    option.value = customer.customer_id;
    select.append(option);
  }
  return customers;
}

async function checkoutPage() {
  try {
    await populateCustomers('customer-id');
    const {products, items} = await loadCartProducts();
    const productMap = new Map(products.map(p => [p.product_id, p]));
    const summary = byId('checkout-items');
    summary.replaceChildren();
    let total = 0;
    for (const item of items) {
      const product = productMap.get(item.product_id);
      const row = element('p', 'checkout-line');
      if (product) {
        const amount = Number(product.price) * item.quantity;
        total += amount;
        row.textContent = product.title + ' × ' + item.quantity + ' — ' + money(amount);
      } else row.textContent = 'Unavailable product #' + item.product_id + ' (remove from cart)';
      summary.append(row);
    }
    if (!items.length) summary.append(element('p', '', 'Your cart is empty.'));
    byId('checkout-total').textContent = money(total);
  } catch (error) { showNotice('checkout-message', error.message); }
  byId('checkout-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const items = readCart();
    if (!items.length) return showNotice('checkout-message', 'Add a product to your cart first.');
    const button = event.target.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await getJSON('/api/orders', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customer_id: Number(byId('customer-id').value),
          shipping_address: byId('shipping-address').value,
          items
        })
      });
      writeCart([]);
      showNotice('checkout-message', 'Order saved! Confirmation ' + result.confirmation_number + ' · Total ' + money(result.total) + '. You can review it on the Orders page.');
      byId('checkout-items').textContent = 'Order completed (demo).';
      byId('checkout-total').textContent = '$0.00';
    } catch (error) { showNotice('checkout-message', error.message); }
    finally { button.disabled = false; }
  });
}

async function ordersPage() {
  try { await populateCustomers('orders-customer'); }
  catch (error) { showNotice('orders-message', error.message); return; }
  byId('orders-customer').addEventListener('change', async (event) => {
    const container = byId('orders-list');
    container.replaceChildren();
    const customerId = Number(event.target.value);
    if (!customerId) return;
    try {
      const {orders} = await getJSON('/api/orders?customer_id=' + customerId);
      showNotice('orders-message', orders.length + ' order(s) found.');
      for (const order of orders) {
        const card = element('article', 'form-panel');
        card.append(element('h2', '', 'Order #' + order.order_id));
        card.append(element('p', 'help-text', 'Confirmation: ' + order.confirmation_number + ' · ' + order.order_date));
        for (const item of order.items) {
          card.append(element('p', '', item.title + ' × ' + item.quantity + ' — ' + money(item.item_price)));
        }
        card.append(element('strong', '', 'Total: ' + money(order.total)));
        container.append(card);
      }
    } catch (error) { showNotice('orders-message', error.message); }
  });
}

writeCart(readCart());
if (page === 'home' || page === 'catalog') loadCatalog();
if (page === 'cart') renderCart();
if (page === 'checkout') checkoutPage();
if (page === 'orders') ordersPage();

async function registerPage() {
  byId('register-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.target.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await getJSON('/api/customers', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          first_name: byId('register-first').value,
          last_name: byId('register-last').value,
          email: byId('register-email').value,
          password: byId('register-password').value
        })
      });
      showNotice('register-message', 'Created demo customer #' + result.customer_id + '. You can select this ID at demo checkout. No login is available.');
      byId('register-password').value = '';
    } catch (error) { showNotice('register-message', error.message); }
    finally { button.disabled = false; }
  });
}
if (page === 'register') registerPage();
