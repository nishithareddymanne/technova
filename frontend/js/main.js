/**
 * main.js — Home / Product Listing page logic
 */

'use strict';

let currentPage = 1;
let currentCategory = '';
let currentSearch = '';
let currentSort = '';
let totalProducts = 0;
let LIMIT = 12;

async function loadCategories() {
  const { ok, data } = await GET('/categories');
  if (!ok) return;

  const grid = document.getElementById('categories-grid');
  if (!grid) return;

  grid.innerHTML = data.map(cat => `
    <div class="category-card ${currentCategory === cat.slug ? 'active' : ''}"
         role="button" tabindex="0"
         id="cat-${cat.slug}"
         data-slug="${cat.slug}"
         onclick="filterByCategory('${cat.slug}')"
         onkeydown="if(event.key==='Enter')filterByCategory('${cat.slug}')">
      <span class="category-icon" aria-hidden="true">${cat.icon}</span>
      <div class="category-name">${cat.name}</div>
      <div class="category-count">${cat.product_count} items</div>
    </div>
  `).join('');
}

async function loadProducts(page = 1) {
  currentPage = page;
  const grid = document.getElementById('products-grid');
  const paginationEl = document.getElementById('pagination');
  if (!grid) return;

  grid.innerHTML = skeletonCards(LIMIT);

  let qs = `?page=${page}&limit=${LIMIT}`;
  if (currentCategory) qs += `&category=${currentCategory}`;
  if (currentSearch)   qs += `&search=${encodeURIComponent(currentSearch)}`;
  if (currentSort)     qs += `&sort=${currentSort}`;

  const { ok, data } = await GET('/products', qs);
  if (!ok) { grid.innerHTML = '<p style="color:var(--red);padding:20px">Failed to load products.</p>'; return; }

  totalProducts = data.total;
  const products = data.products;

  // Update product count
  const countEl = document.getElementById('product-count');
  if (countEl) {
    countEl.textContent = `${totalProducts} product${totalProducts !== 1 ? 's' : ''}${currentCategory ? ' in this category' : ''}${currentSearch ? ` for "${currentSearch}"` : ''}`;
  }

  if (!products.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your filters or search terms</p>
        <button class="btn btn-primary" onclick="clearFilters()">Clear Filters</button>
      </div>`;
    if (paginationEl) paginationEl.innerHTML = '';
    return;
  }

  grid.innerHTML = products.map(renderProductCard).join('');
  grid.addEventListener('click', handleAddToCart, { once: false });

  // Pagination
  if (paginationEl) renderPagination(paginationEl, data.total, page, LIMIT);
}

function renderPagination(el, total, page, limit) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) { el.innerHTML = ''; return; }

  let html = `<button class="page-btn" ${page===1?'disabled':''} onclick="loadProducts(${page-1})" aria-label="Previous page">‹</button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || (i >= page-1 && i <= page+1)) {
      html += `<button class="page-btn ${i===page?'active':''}" onclick="loadProducts(${i})" aria-label="Page ${i}">${i}</button>`;
    } else if (i === page-2 || i === page+2) {
      html += `<span style="color:var(--text-muted);padding:0 4px">…</span>`;
    }
  }
  html += `<button class="page-btn" ${page===pages?'disabled':''} onclick="loadProducts(${page+1})" aria-label="Next page">›</button>`;
  el.innerHTML = html;
}

function filterByCategory(slug) {
  currentCategory = currentCategory === slug ? '' : slug;
  currentPage = 1;
  updateURL();
  loadProducts(1);
  // Update active state
  document.querySelectorAll('.category-card').forEach(el => {
    el.classList.toggle('active', el.dataset.slug === currentCategory);
  });
  // Scroll to products
  document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function clearFilters() {
  currentCategory = '';
  currentSearch = '';
  currentSort = '';
  document.getElementById('sort-select').value = '';
  document.querySelectorAll('.category-card').forEach(el => el.classList.remove('active'));
  updateURL();
  loadProducts(1);
}

function updateURL() {
  const params = new URLSearchParams();
  if (currentCategory) params.set('category', currentCategory);
  if (currentSearch) params.set('search', currentSearch);
  if (currentSort) params.set('sort', currentSort);
  if (currentPage > 1) params.set('page', currentPage);
  const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
  history.replaceState({}, '', newUrl);
}

function initFromURL() {
  const params = new URLSearchParams(window.location.search);
  currentCategory = params.get('category') || '';
  currentSearch = params.get('search') || '';
  currentSort = params.get('sort') || '';
  currentPage = parseInt(params.get('page')) || 1;

  const sortSel = document.getElementById('sort-select');
  if (sortSel) sortSel.value = currentSort;
  const searchInput = document.getElementById('nav-search-input');
  if (searchInput && currentSearch) searchInput.value = currentSearch;
}

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  initNav('index');
  document.getElementById('footer-placeholder').innerHTML = renderFooter();

  initFromURL();
  await loadCategories();
  await loadProducts(currentPage);

  // Sort change
  document.getElementById('sort-select')?.addEventListener('change', e => {
    currentSort = e.target.value;
    currentPage = 1;
    updateURL();
    loadProducts(1);
  });

  // Search (from nav input)
  document.getElementById('nav-search-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      currentSearch = e.target.value.trim();
      currentPage = 1;
      updateURL();
      loadProducts(1);
    }
  });

  // Page-level search bar
  document.getElementById('search-btn')?.addEventListener('click', () => {
    const val = document.getElementById('hero-search').value.trim();
    if (val) {
      currentSearch = val;
      currentPage = 1;
      updateURL();
      loadProducts(1);
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  });
  document.getElementById('hero-search')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('search-btn').click();
  });

  // Global add to cart delegation
  document.getElementById('products-grid')?.addEventListener('click', handleAddToCart);
});

window.filterByCategory = filterByCategory;
window.clearFilters = clearFilters;
window.loadProducts = loadProducts;
