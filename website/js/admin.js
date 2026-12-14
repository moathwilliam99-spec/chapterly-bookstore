// Product CRUD.
const get = (id) => document.getElementById(id);
let products = [];

async function api(path, options = {}) {
  let response;
  try { response = await fetch(path, options); }
  catch { throw new Error('Start the Flask API with py app.py first.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Database request failed.');
  return data;
}
function tell(message) { get('admin-message').textContent = message; }
function node(tag, text) { const e = document.createElement(tag); if (text !== undefined) e.textContent = String(text); return e; }
function money(value) { return '$' + Number(value).toFixed(2); }

async function loadCategories() {
  const {categories} = await api('/api/categories');
  const field = get('product-category');
  field.replaceChildren();
  for (const c of categories) {
    const option = node('option', c.category_name);
    option.value = c.category_id;
    field.append(option);
  }
}

async function loadProducts() {
  const result = await api('/api/products');
  products = result.products;
  get('admin-count').textContent = products.length + ' products';
  const tbody = get('product-rows');
  tbody.replaceChildren();
  for (const p of products) {
    const tr = node('tr');
    tr.append(node('td', p.product_id));
    tr.append(node('td', p.title));
    tr.append(node('td', money(p.price)));
    tr.append(node('td', p.quantity_in_stock));
    const td = node('td');
    const edit = node('button', 'Edit');
    edit.type = 'button'; edit.className = 'table-action';
    edit.addEventListener('click', () => editProduct(p.product_id));
    const del = node('button', 'Delete');
    del.type = 'button'; del.className = 'table-action danger-action';
    del.addEventListener('click', () => deleteProduct(p.product_id));
    td.append(edit, document.createTextNode(' '), del);
    tr.append(td); tbody.append(tr);
  }
}

function clearForm() {
  get('product-form').reset();
  get('edit-product-id').value = '';
  get('form-title').textContent = 'Add a product';
  get('save-product').textContent = 'Save product';
}

function editProduct(id) {
  const p = products.find(x => x.product_id === id);
  if (!p) return;
  get('edit-product-id').value = id;
  get('product-title').value = p.title;
  get('product-author').value = p.author || '';
  get('product-price').value = p.price;
  get('product-stock').value = p.quantity_in_stock;
  get('product-isbn').value = p.isbn || '';
  get('product-description').value = p.description || '';
  get('product-category').value = p.category_id;
  get('form-title').textContent = 'Edit product #' + id;
  get('save-product').textContent = 'Update product';
  get('product-form').scrollIntoView({behavior: 'smooth', block: 'start'});
}

async function deleteProduct(id) {
  if (!confirm('Delete product #' + id + '? This changes your MySQL database.')) return;
  try {
    await api('/api/products/' + id, {method: 'DELETE'});
    tell('Product #' + id + ' deleted.');
    await loadProducts(); clearForm();
  } catch (error) { tell(error.message); }
}

get('product-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = get('edit-product-id').value;
  const payload = {
    title: get('product-title').value,
    author: get('product-author').value,
    price: get('product-price').value,
    quantity_in_stock: Number(get('product-stock').value),
    category_id: Number(get('product-category').value),
    isbn: get('product-isbn').value,
    description: get('product-description').value
  };
  const button = get('save-product'); button.disabled = true;
  try {
    const result = await api(id ? '/api/products/' + id : '/api/products', {
      method: id ? 'PUT' : 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    tell(result.message);
    clearForm(); await loadProducts();
  } catch (error) { tell(error.message); }
  finally { button.disabled = false; }
});
get('cancel-edit').addEventListener('click', () => {clearForm();tell('Form cleared.');});

(async () => {
  try { await loadCategories(); await loadProducts(); }
  catch (error) {tell(error.message); get('product-rows').replaceChildren(node('tr', 'API/database unavailable.'));}
})();
