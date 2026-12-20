const API = '/api/books';
let state = { page: 1, limit: 9, author: '', genre: '', totalPages: 1, editId: null };

// ── DOM refs ──────────────────────────────────────────────────────────────────
const grid        = document.getElementById('booksGrid');
const totalEl     = document.getElementById('statTotal');
const inStockEl   = document.getElementById('statInStock');
const paginationEl= document.getElementById('pagination');
const modal       = document.getElementById('bookModal');
const modalTitle  = document.getElementById('modalTitle');
const form        = document.getElementById('bookForm');
const toast       = document.getElementById('toast');

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(book = null) {
  state.editId = book ? book._id : null;
  modalTitle.textContent = book ? 'Edit Book' : 'Add New Book';
  form.title.value        = book?.title        ?? '';
  form.author.value       = book?.author       ?? '';
  form.genre.value        = book?.genre        ?? '';
  form.price.value        = book?.price        ?? '';
  form.publishedDate.value= book?.publishedDate ? book.publishedDate.slice(0,10) : '';
  form.inStock.value      = book ? String(book.inStock) : 'true';
  modal.classList.add('active');
}

function closeModal() { modal.classList.remove('active'); }

// ── Fetch helpers ─────────────────────────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

// ── Load books ────────────────────────────────────────────────────────────────
async function loadBooks() {
  grid.innerHTML = '<div class="spinner"></div>';
  const params = new URLSearchParams({
    page: state.page, limit: state.limit,
    ...(state.author && { author: state.author }),
    ...(state.genre  && { genre:  state.genre  })
  });
  try {
    const { data, pagination } = await apiFetch(`${API}?${params}`);
    state.totalPages = pagination.pages || 1;
    renderStats(pagination.total, data);
    renderGrid(data);
    renderPagination(pagination);
  } catch (e) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

// ── Render stats ──────────────────────────────────────────────────────────────
function renderStats(total, books) {
  totalEl.textContent   = total;
  inStockEl.textContent = books.filter(b => b.inStock).length;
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
        <span class="badge ${b.inStock ? 'badge-stock-in' : 'badge-stock-out'}">${b.inStock ? 'In Stock' : 'Out of Stock'}</span>
      </div>
      <div class="book-price">$${Number(b.price).toFixed(2)}</div>
      ${b.publishedDate ? `<div class="book-date">📅 ${new Date(b.publishedDate).toLocaleDateString()}</div>` : ''}
      <div class="card-actions">
        <button class="btn-edit btn-sm" onclick="editBook('${b._id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="deleteBook('${b._id}', '${esc(b.title)}')">🗑️ Delete</button>
      </div>
    </div>`).join('');
}

// ── Render pagination ─────────────────────────────────────────────────────────
function renderPagination({ page, pages, total, limit }) {
  if (pages <= 1) { paginationEl.innerHTML = ''; return; }
  const start = (page - 1) * limit + 1;
  const end   = Math.min(page * limit, total);
  let html = `
    <button onclick="changePage(${page - 1})" ${page === 1 ? 'disabled' : ''}>‹ Prev</button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) {
      html += `<button class="${i === page ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    } else if (Math.abs(i - page) === 2) {
      html += `<span style="color:var(--muted)">…</span>`;
    }
  }
  html += `
    <button onclick="changePage(${page + 1})" ${page === pages ? 'disabled' : ''}>Next ›</button>
    <span class="page-info">${start}–${end} of ${total}</span>`;
  paginationEl.innerHTML = html;
}

function changePage(p) {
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

// ── CRUD ──────────────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    title:         form.title.value.trim(),
    author:        form.author.value.trim(),
    genre:         form.genre.value.trim(),
    price:         parseFloat(form.price.value),
    publishedDate: form.publishedDate.value || undefined,
    inStock:       form.inStock.value === 'true'
  };
  try {
    if (state.editId) {
      await apiFetch(`${API}/${state.editId}`, { method: 'PUT', body: JSON.stringify(body) });
      showToast('Book updated successfully!');
    } else {
      await apiFetch(API, { method: 'POST', body: JSON.stringify(body) });
      showToast('Book added successfully!');
    }
    closeModal();
    loadBooks();
  } catch (e) {
    showToast(e.message, 'error');
  }
});

async function editBook(id) {
  try {
    const { data } = await apiFetch(`${API}/${id}`);
    openModal(data);
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteBook(id, title) {
  if (!confirm(`Delete "${title}"?`)) return;
  try {
    await apiFetch(`${API}/${id}`, { method: 'DELETE' });
    showToast('Book deleted.');
    loadBooks();
  } catch (e) { showToast(e.message, 'error'); }
}

// ── Utility ───────────────────────────────────────────────────────────────────
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

// ── Init ──────────────────────────────────────────────────────────────────────
loadBooks();
