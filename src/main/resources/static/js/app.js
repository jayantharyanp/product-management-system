'use strict';

/* ==========================================================
 * Product Management System - Vanilla JS frontend (fetch API)
 * Base URL: /api/v1/products
 * ========================================================== */
const API_BASE = (location.protocol === 'file:' ? 'http://localhost:8080' : '') + '/api/v1/products';

let allProducts = [];                 // full list from the server (stats, categories, stock bar scale)
let currentList = [];                 // list being shown (all products or a report result)
let currentLabel = 'All products';
let sortState = { key: 'productId', dir: 'asc' };
let productModal, deleteModal;
let pendingDeleteId = null;

/* ---------------------------- helpers ---------------------------- */

const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const moneyShort = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Small toast notification (replaces inline alerts). */
function showAlert(message, type = 'success', autoHideMs = 3500) {
    const icons = { success: 'check-circle-fill', danger: 'x-circle-fill', info: 'info-circle-fill', warning: 'exclamation-triangle-fill' };
    const el = document.createElement('div');
    el.className = 'toast align-items-center';
    el.setAttribute('role', 'alert');
    el.innerHTML = `<div class="d-flex align-items-center">
            <div class="toast-body d-flex align-items-center gap-2">
                <i class="bi bi-${icons[type] || icons.info} text-${type}"></i><span>${escapeHtml(message)}</span>
            </div>
            <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>`;
    $('toastArea').appendChild(el);
    const toast = new bootstrap.Toast(el, { autohide: autoHideMs > 0, delay: autoHideMs });
    el.addEventListener('hidden.bs.toast', () => el.remove());
    toast.show();
}

/** fetch() wrapper: handles 204, parses JSON errors, throws Error with server message + field errors. */
async function apiRequest(url, options = {}) {
    let response;
    try {
        response = await fetch(url, {
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            ...options
        });
    } catch (networkError) {
        const err = new Error('Cannot reach the server. Is the Spring Boot application running?');
        err.status = 0;
        throw err;
    }
    if (response.status === 204) { return null; }

    let data = null;
    const text = await response.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }

    if (!response.ok) {
        const err = new Error((data && data.message) || `Request failed (HTTP ${response.status})`);
        err.status = response.status;
        err.fieldErrors = (data && data.fieldErrors) || null;
        throw err;
    }
    return data;
}

/* ---------------------------- rendering ---------------------------- */

function stockState(p) {
    if (p.quantity === 0) { return 'out'; }
    return p.lowStock ? 'low' : 'in';
}

function statusBadge(p) {
    const s = stockState(p);
    const text = { in: 'In Stock', low: 'Low Stock', out: 'Out of Stock' }[s];
    return `<span class="badge-status st-${s}">${text}</span>`;
}

function categoryPill(name) {
    let h = 0;
    for (const ch of name) { h = (h * 31 + ch.charCodeAt(0)) % 360; }
    return `<span class="cat-pill" style="--h:${h}">${escapeHtml(name)}</span>`;
}

function stockCell(p) {
    const max = Math.max(1, ...allProducts.map((x) => x.quantity));
    const pct = Math.min(100, Math.round((p.quantity / max) * 100));
    return `<div class="stock-wrap">
                <span class="stock-num">${escapeHtml(p.quantity)}</span>
                <div class="stock-bar"><span class="bar-${stockState(p)}" style="width:${pct}%"></span></div>
            </div>`;
}

/** Applies search / category / status filters and sorting to the current list. */
function getVisibleList() {
    const q = $('searchInput').value.trim().toLowerCase();
    const cat = $('categorySelect').value;
    const status = $('statusSelect').value;

    let list = currentList.filter((p) =>
        (!q || p.productName.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) &&
        (!cat || p.category === cat) &&
        (!status || stockState(p) === status));

    const { key, dir } = sortState;
    list = [...list].sort((a, b) => {
        const x = a[key], y = b[key];
        const r = typeof x === 'string' ? x.localeCompare(y) : x - y;
        return dir === 'asc' ? r : -r;
    });
    return list;
}

function renderTable() {
    const body = $('productTableBody');
    const list = getVisibleList();
    $('viewLabel').textContent = currentLabel;
    $('countLabel').textContent = `${list.length} of ${currentList.length} shown`;

    // sort indicators
    document.querySelectorAll('th.sortable').forEach((th) => {
        const active = th.dataset.sort === sortState.key;
        th.classList.toggle('sorted', active);
        th.querySelector('.bi').className = 'bi' + (active ? (sortState.dir === 'asc' ? ' bi-caret-up-fill' : ' bi-caret-down-fill') : '');
    });

    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="7" class="state-cell"><i class="bi bi-inbox"></i>No products found.</td></tr>`;
        return;
    }

    body.innerHTML = list.map((p) => `
        <tr>
            <td class="id-cell">#${escapeHtml(p.productId)}</td>
            <td class="name-cell">${escapeHtml(p.productName)}</td>
            <td>${categoryPill(p.category)}</td>
            <td class="price-cell text-end">${money.format(p.price)}</td>
            <td>${stockCell(p)}</td>
            <td>${statusBadge(p)}</td>
            <td class="actions">
                <button type="button" class="act-btn" title="Edit" aria-label="Edit ${escapeHtml(p.productName)}" data-action="edit" data-id="${p.productId}"><i class="bi bi-pencil-square"></i></button>
                <button type="button" class="act-btn danger" title="Delete" aria-label="Delete ${escapeHtml(p.productName)}" data-action="delete" data-id="${p.productId}"><i class="bi bi-trash3"></i></button>
            </td>
        </tr>`).join('');
}

function renderStats() {
    $('statTotal').textContent = allProducts.length;
    $('statUnits').textContent = allProducts.reduce((s, p) => s + p.quantity, 0).toLocaleString('en-IN');
    $('statLow').textContent = allProducts.filter((p) => p.lowStock).length;
    $('statValue').textContent = moneyShort.format(allProducts.reduce((s, p) => s + p.price * p.quantity, 0));
}

function renderCategories() {
    const cats = [...new Set(allProducts.map((p) => p.category))].sort((a, b) => a.localeCompare(b));
    $('categoryList').innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');

    const select = $('categorySelect');
    const keep = select.value;
    select.innerHTML = '<option value="">All categories</option>' +
        cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    select.value = cats.includes(keep) ? keep : '';
}

/* ---------------------------- data loading ---------------------------- */

async function loadProducts(showTable = true) {
    try {
        allProducts = await apiRequest(API_BASE);
        renderStats();
        renderCategories();
        if (showTable) {
            currentList = allProducts;
            currentLabel = 'All products';
            renderTable();
        }
    } catch (err) {
        $('productTableBody').innerHTML =
            `<tr><td colspan="7" class="state-cell text-danger"><i class="bi bi-wifi-off"></i>Failed to load products.</td></tr>`;
        showAlert(err.message, 'danger', 0);
    }
}

/* ---------------------------- add / edit ---------------------------- */

const FIELD_IDS = ['productName', 'category', 'price', 'quantity'];

function clearFormErrors() {
    $('formError').classList.add('d-none');
    $('formError').textContent = '';
    FIELD_IDS.forEach((id) => $(id).classList.remove('is-invalid'));
}

function openAddModal() {
    clearFormErrors();
    $('productForm').reset();
    $('productId').value = '';
    $('productModalTitle').textContent = 'Add Product';
    productModal.show();
}

function openEditModal(id) {
    const p = allProducts.find((x) => x.productId === id);
    if (!p) {
        showAlert('Product not found in the current list. Refreshing...', 'warning');
        loadProducts();
        return;
    }
    clearFormErrors();
    $('productId').value = p.productId;
    $('productName').value = p.productName;
    $('category').value = p.category;
    $('price').value = p.price;
    $('quantity').value = p.quantity;
    $('productModalTitle').textContent = `Edit Product #${p.productId}`;
    productModal.show();
}

/** Client-side validation mirroring the server rules. */
function validateProductForm() {
    clearFormErrors();
    let ok = true;

    const name = $('productName').value.trim();
    if (name.length === 0 || name.length > 100) { $('productName').classList.add('is-invalid'); ok = false; }

    const category = $('category').value.trim();
    if (category.length === 0 || category.length > 50) { $('category').classList.add('is-invalid'); ok = false; }

    const price = Number($('price').value);
    if ($('price').value === '' || !(price > 0) || !/^\d{1,8}(\.\d{1,2})?$/.test($('price').value)) {
        $('priceFb').textContent = 'Price must be greater than 0.00 (max 8 digits, 2 decimals).';
        $('price').classList.add('is-invalid');
        ok = false;
    }

    const qtyRaw = $('quantity').value;
    if (qtyRaw === '' || !Number.isInteger(Number(qtyRaw)) || Number(qtyRaw) < 0) {
        $('quantity').classList.add('is-invalid');
        ok = false;
    }
    return ok;
}

async function saveProduct(event) {
    event.preventDefault();
    if (!validateProductForm()) { return; }

    const id = $('productId').value;
    const payload = {
        productName: $('productName').value.trim(),
        category: $('category').value.trim(),
        price: Number($('price').value),
        quantity: parseInt($('quantity').value, 10)
    };

    const saveBtn = $('saveBtn');
    saveBtn.disabled = true;
    try {
        if (id) {
            await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
            showAlert('Product updated successfully.');
        } else {
            await apiRequest(API_BASE, { method: 'POST', body: JSON.stringify(payload) });
            showAlert('Product added successfully.');
        }
        productModal.hide();
        await loadProducts();
    } catch (err) {
        if (err.fieldErrors) {
            Object.entries(err.fieldErrors).forEach(([field, msg]) => {
                const input = $(field);
                if (input) {
                    input.classList.add('is-invalid');
                    const fb = $(`${field}Fb`);
                    if (fb) { fb.textContent = msg; }
                }
            });
        }
        const box = $('formError');
        box.textContent = err.message;
        box.classList.remove('d-none');
    } finally {
        saveBtn.disabled = false;
    }
}

/* ---------------------------- delete ---------------------------- */

function openDeleteModal(id) {
    const p = allProducts.find((x) => x.productId === id);
    pendingDeleteId = id;
    $('deleteName').textContent = p ? p.productName : `#${id}`;
    deleteModal.show();
}

async function confirmDelete() {
    if (pendingDeleteId === null) { return; }
    const btn = $('confirmDeleteBtn');
    btn.disabled = true;
    try {
        await apiRequest(`${API_BASE}/${encodeURIComponent(pendingDeleteId)}`, { method: 'DELETE' });
        showAlert('Product deleted successfully.');
        deleteModal.hide();
        pendingDeleteId = null;
        await loadProducts();
    } catch (err) {
        deleteModal.hide();
        showAlert(err.message, 'danger');
        await loadProducts();
    } finally {
        btn.disabled = false;
    }
}

/* ---------------------------- reports ---------------------------- */

async function runReport(path, params, label) {
    const query = new URLSearchParams(params).toString();
    try {
        const list = await apiRequest(`${API_BASE}/reports/${path}?${query}`);
        currentList = list;
        currentLabel = label;
        renderTable();
        showAlert(`${list.length} product(s) found.`, 'info', 2500);
    } catch (err) {
        showAlert(err.message, 'danger');
    }
}

function submitReportForm(form, inputId, handler) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $(inputId);
        if (!input.checkValidity() || input.value.trim() === '') {
            input.classList.add('is-invalid');
            return;
        }
        input.classList.remove('is-invalid');
        handler(input.value.trim());
    });
}

/* ---------------------------- theme ---------------------------- */

function applyTheme(theme) {
    document.documentElement.setAttribute('data-bs-theme', theme);
    $('themeIcon').className = 'bi ' + (theme === 'dark' ? 'bi-sun' : 'bi-moon-stars');
    try { localStorage.setItem('pms-theme', theme); } catch (e) { /* ignore */ }
}

/* ---------------------------- init ---------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    productModal = new bootstrap.Modal($('productModal'));
    deleteModal = new bootstrap.Modal($('deleteModal'));

    applyTheme(document.documentElement.getAttribute('data-bs-theme') || 'light');
    $('themeBtn').addEventListener('click', () =>
        applyTheme(document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark'));

    $('addBtn').addEventListener('click', openAddModal);
    $('productForm').addEventListener('submit', saveProduct);
    $('confirmDeleteBtn').addEventListener('click', confirmDelete);

    $('showAllBtn').addEventListener('click', () => {
        ['minPrice', 'categoryFilter', 'searchInput', 'categorySelect', 'statusSelect'].forEach((id) => { $(id).value = ''; });
        $('topLimit').value = 5;
        sortState = { key: 'productId', dir: 'asc' };
        loadProducts();
    });

    // live filters (client side)
    ['searchInput', 'categorySelect', 'statusSelect'].forEach((id) =>
        $(id).addEventListener('input', renderTable));

    // column sorting
    document.querySelectorAll('th.sortable').forEach((th) => th.addEventListener('click', () => {
        const key = th.dataset.sort;
        sortState = { key, dir: sortState.key === key && sortState.dir === 'asc' ? 'desc' : 'asc' };
        renderTable();
    }));

    // Edit / Delete buttons (event delegation)
    $('productTableBody').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) { return; }
        const id = Number(btn.dataset.id);
        if (btn.dataset.action === 'edit') { openEditModal(id); }
        if (btn.dataset.action === 'delete') { openDeleteModal(id); }
    });

    submitReportForm($('priceReportForm'), 'minPrice', (v) => runReport('price', { minPrice: v }, `Price ≥ ₹${v}`));
    submitReportForm($('categoryReportForm'), 'categoryFilter', (v) => runReport('category', { category: v }, `Category: ${v}`));
    submitReportForm($('topStockForm'), 'topLimit', (v) => runReport('top-stock', { limit: v }, `Top ${v} by stock`));

    loadProducts();
});
