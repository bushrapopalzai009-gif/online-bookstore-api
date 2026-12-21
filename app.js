const API = '/api/books';
let state = { page: 1, limit: 9, author: '', genre: '', totalPages: 1, editId: null };

const grid       = document.getElementById('booksGrid');
const statTotal  = document.getElementById('statTotal');
const statIn     = document.getElementById('statInStock');
const statOut    = document.getElementById('statOutStock');
const pagEl      = document.getElementById('pagination');
const overlay    = document.getElementById('overlay');
const modalTitle = document.getElementById('modalTitle');
const form       = document.getElementById('bookForm');
const toastEl    = document.getElementById('toast');

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
  toastEl.textContent = msg;
  toastEl.className = `toast toast-${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(book = null) {
  state.editId = book ? book._id : null;
  modalTitle.textContent   = book ? 'Edit Book' : 'Add New Book';
  form.title.value         = book?.title ?? '';
  form.author.value        = book?.author ?? '';
  form.genre.value         = book?.genre ?? '';
  form.price.value         = book?.price ?? '';
  form.publishedDate.value = book?.publishedDate ? book.publishedDate.slice(0, 10) : '';
  form.inStock.value       = book ? String(book.inStock) : 'true';
  overlay.classList.add('open');
}

function closeModal() { overlay.classList.remove('open'); }

overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

// ── API helper ────────────────────────────────────────────────────────────────
async function apiFetch(url, opts = {}) {
  const res  = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

// ── Load books ────────────────────────────────────────────────────────────────
async function loadBooks() {
  grid.innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';
  const params = new URLSearchParams({ page: state.page, limit: state.limit });
  if (state.author) params.set('author', state.author);
  if (state.genre)  params.set('genre',  state.genre);

  try {
    const { data, pagination } = await apiFetch(`${API}?${params}`);
    state.totalPages = pagination.pages || 1;

    statTotal.textContent = pagination.total;
    statIn.textContent    = data.filter(b => b.inStock).length;
    statOut.textContent   = data.filter(b => !b.inStock).length;

    renderGrid(data);
    renderPagination(pagination);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><p>${err.message}</p></div>`;
  }
}

// ── Render grid ───────────────────────────────────────────────────────────────
function renderGrid(books) {
  if (!books.length) {
    grid.innerHTML = '<div class="empty-state"><div class="icon">📚</div><p>No books found.</p></div>';
    return;
  }
  grid.innerHTML = books.map(b => `
    <div class="book-card">
      <div class="book-title">${esc(b.title)}</div>
      <div class="book-author">by ${esc(b.author)}</div>
      <div class="book-meta">
        ${b.genre ? `<span class="badge badge-genre">${esc(b.genre)}</span>` : ''}
        <span class="badge ${b.inStock ? 'badge-in' : 'badge-out'}">${b.inStock ? 'In Stock' : 'Out of Stock'}</span>
      </div>
      <div class="book-price">$${Number(b.price).toFixed(2)}</div>
      ${b.publishedDate ? `<div class="book-date">📅 ${new Date(b.publishedDate).toLocaleDateString()}</div>` : ''}
      <div class="card-actions">
        <button class="btn btn-amber" onclick="editBook('${b._id}')">✏️ Edit</button>
        <button class="btn btn-red"   onclick="deleteBook('${b._id}', '${esc(b.title)}')">🗑️ Delete</button>
      </div>
    </div>`).join('');
}

// ── Render pagination ─────────────────────────────────────────────────────────
function renderPagination({ page, pages, total, limit }) {
  if (pages <= 1) { pagEl.innerHTML = ''; return; }
  const start = (page - 1) * limit + 1;
  const end   = Math.min(page * limit, total);
  let html = `<button class="pg-btn" onclick="goPage(${page - 1})" ${page === 1 ? 'disabled' : ''}>‹ Prev</button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) {
      html += `<button class="pg-btn ${i === page ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - page) === 2) {
      html += `<span class="pg-info">…</span>`;
    }
  }
  html += `<button class="pg-btn" onclick="goPage(${page + 1})" ${page === pages ? 'disabled' : ''}>Next ›</button>
           <span class="pg-info">${start}–${end} of ${total}</span>`;
  pagEl.innerHTML = html;
}

function goPage(p) {
  if (p < 1 || p > state.totalPages) return;
  state.page = p;
  loadBooks();
}

// ── Search ────────────────────────────────────────────────────────────────────
function search() {
  state.author = document.getElementById('searchAuthor').value.trim();
  state.genre  = document.getElementById('searchGenre').value.trim();
  state.page   = 1;
  loadBooks();
}

function clearSearch() {
  document.getElementById('searchAuthor').value = '';
  document.getElementById('searchGenre').value  = '';
  state.author = ''; state.genre = ''; state.page = 1;
  loadBooks();
}

// ── Form submit ───────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    title:         form.title.value.trim(),
    author:        form.author.value.trim(),
    genre:         form.genre.value.trim() || undefined,
    price:         parseFloat(form.price.value),
    publishedDate: form.publishedDate.value || undefined,
    inStock:       form.inStock.value === 'true'
  };
  try {
    if (state.editId) {
      await apiFetch(`${API}/${state.editId}`, { method: 'PUT', body: JSON.stringify(body) });
      showToast('Book updated!');
    } else {
      await apiFetch(API, { method: 'POST', body: JSON.stringify(body) });
      showToast('Book added!');
    }
    closeModal();
    loadBooks();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ── Edit / Delete ─────────────────────────────────────────────────────────────
async function editBook(id) {
  try {
    const { data } = await apiFetch(`${API}/${id}`);
    openModal(data);
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteBook(id, title) {
  if (!confirm(`Delete "${title}"?`)) return;
  try {
    await apiFetch(`${API}/${id}`, { method: 'DELETE' });
    showToast('Book deleted.');
    loadBooks();
  } catch (err) { showToast(err.message, 'error'); }
}

// ── Escape HTML ───────────────────────────────────────────────────────────────
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g,
    c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

// ── Init ──────────────────────────────────────────────────────────────────────
loadBooks();
