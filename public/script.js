const ROUTES = {
  '/': 'overview',
  '/expenses': 'expenses',
  '/add': 'add',
  '/total': 'total',
  '/analytics': 'total',
  '/status': 'status'
};

let allExpenses = [];
let summaryData = null;
let healthData = null;
let deleteTargetId = null;

// Navigation helpers
function navigateTo(route, push = true) {
  const pageId = ROUTES[route] || 'overview';
  if (push && window.location.pathname !== route) {
    window.history.pushState({}, '', route);
  }

  document.querySelectorAll('.page').forEach((p) => {
    p.classList.toggle('active', p.id === `page-${pageId}`);
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === pageId);
  });
}

document.addEventListener('click', (e) => {
  const routeBtn = e.target.closest('[data-route]');
  if (routeBtn) {
    navigateTo(routeBtn.dataset.route, true);
  }
});

window.addEventListener('popstate', () => {
  navigateTo(window.location.pathname, false);
});

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function showToast(message, isError = false) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

async function loadAllData() {
  const statusPill = document.getElementById('api-status');
  const statusText = document.getElementById('api-status-text');

  try {
    const [expenses, summary, health] = await Promise.all([
      apiRequest('/api/expenses?sort=date_desc'),
      apiRequest('/api/total'),
      apiRequest('/api/health')
    ]);

    allExpenses = expenses;
    summaryData = summary;
    healthData = health;

    statusPill.classList.remove('error');
    statusText.textContent = 'Connected';

    renderOverview();
    renderLedger();
    renderAnalytics();
    renderStatus();
  } catch (err) {
    statusPill.classList.add('error');
    statusText.textContent = 'Disconnected';
    showToast(err.message || 'Unable to reach ExpenseTrack API', true);
  }
}

function renderBarChart(containerId, monthlyTrend) {
  const el = document.getElementById(containerId);
  if (!monthlyTrend || monthlyTrend.length === 0) {
    el.innerHTML = '<p class="muted">No monthly data available.</p>';
    return;
  }

  const max = Math.max(...monthlyTrend.map((m) => m.total), 1);
  el.innerHTML = monthlyTrend
    .map((m) => {
      const pct = Math.max(8, Math.round((m.total / max) * 100));
      return `
        <div class="bar-col">
          <span class="bar-amt">${formatMoney(m.total)}</span>
          <div class="bar-track">
            <div class="bar-fill" style="height: ${pct}%"></div>
          </div>
          <span class="bar-label">${escapeHtml(m.month)}</span>
        </div>
      `;
    })
    .join('');
}

function renderProgressList(containerId, items, labelKey, total) {
  const el = document.getElementById(containerId);
  if (!items || items.length === 0) {
    el.innerHTML = '<p class="muted">No breakdown data available.</p>';
    return;
  }

  const denom = total > 0 ? total : 1;
  el.innerHTML = items
    .map((item) => {
      const pct = Math.round((item.total / denom) * 100);
      return `
        <div class="progress-row">
          <div class="progress-meta">
            <span><strong>${escapeHtml(item[labelKey])}</strong> (${item.count})</span>
            <span>${formatMoney(item.total)} · ${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderOverview() {
  if (!summaryData) return;

  document.getElementById('ov-total').textContent = formatMoney(summaryData.totalExpenses);
  document.getElementById('ov-count').textContent = summaryData.count;
  document.getElementById('ov-avg').textContent = formatMoney(summaryData.average);

  if (summaryData.topCategory) {
    document.getElementById('ov-top-cat').textContent = summaryData.topCategory.category;
    document.getElementById('ov-top-cat-amt').textContent = formatMoney(summaryData.topCategory.total);
  } else {
    document.getElementById('ov-top-cat').textContent = '—';
    document.getElementById('ov-top-cat-amt').textContent = '₹0.00';
  }

  renderBarChart('ov-monthly-chart', summaryData.monthlyTrend);
  renderProgressList(
    'ov-category-chart',
    summaryData.categoryBreakdown.slice(0, 5),
    'category',
    summaryData.totalExpenses
  );

  const recentEl = document.getElementById('ov-recent-list');
  const recent = allExpenses.slice(0, 5);
  if (recent.length === 0) {
    recentEl.innerHTML = '<p class="muted">No expenses yet. Click "+ Add Expense" to create one.</p>';
    return;
  }

  recentEl.innerHTML = recent
    .map(
      (exp) => `
      <div class="expense-row-card">
        <div>
          <div class="expense-title">${escapeHtml(exp.title)}</div>
          <div class="expense-sub">
            <span class="badge">${escapeHtml(exp.category)}</span>
            <span>${escapeHtml(exp.paymentMethod || 'Card')}</span>
            <span>${formatDate(exp.date || exp.createdAt)}</span>
          </div>
        </div>
        <div class="topbar-actions">
          <strong>${formatMoney(exp.amount)}</strong>
          <button class="btn btn-secondary btn-sm" type="button" onclick="openEditModal('${exp.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" type="button" onclick="openDeleteModal('${exp.id}')">Delete</button>
        </div>
      </div>
    `
    )
    .join('');
}

function getFilteredExpenses() {
  const search = document.getElementById('filter-search').value.trim().toLowerCase();
  const category = document.getElementById('filter-category').value;
  const payment = document.getElementById('filter-payment').value;
  const sort = document.getElementById('filter-sort').value;

  const list = allExpenses.filter((exp) => {
    if (category !== 'all' && exp.category !== category) return false;
    if (payment !== 'all' && (exp.paymentMethod || 'Card') !== payment) return false;
    if (search) {
      const hay = `${exp.title} ${exp.category} ${exp.notes || ''} ${exp.paymentMethod || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    const dA = new Date(a.date || a.createdAt || 0).getTime();
    const dB = new Date(b.date || b.createdAt || 0).getTime();
    if (sort === 'date_asc') return dA - dB;
    if (sort === 'amount_desc') return Number(b.amount) - Number(a.amount);
    if (sort === 'amount_asc') return Number(a.amount) - Number(b.amount);
    return dB - dA;
  });

  return list;
}

function renderLedger() {
  const filtered = getFilteredExpenses();
  const tbody = document.getElementById('ledger-tbody');
  const emptyEl = document.getElementById('ledger-empty');
  const countLabel = document.getElementById('ledger-count-label');

  countLabel.textContent = `Showing ${filtered.length} of ${allExpenses.length} expenses`;

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  tbody.innerHTML = filtered
    .map(
      (exp) => `
      <tr>
        <td>
          <div class="expense-title">${escapeHtml(exp.title)}</div>
          ${exp.notes ? `<div class="notes-text">${escapeHtml(exp.notes)}</div>` : ''}
        </td>
        <td><span class="badge">${escapeHtml(exp.category)}</span></td>
        <td>${escapeHtml(exp.paymentMethod || 'Card')}</td>
        <td>${formatDate(exp.date || exp.createdAt)}</td>
        <td class="num">${formatMoney(exp.amount)}</td>
        <td class="actions-col">
          <button class="btn btn-secondary btn-sm" type="button" onclick="openEditModal('${exp.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" type="button" onclick="openDeleteModal('${exp.id}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join('');
}

function renderAnalytics() {
  if (!summaryData) return;

  document.getElementById('an-total').textContent = formatMoney(summaryData.totalExpenses);
  document.getElementById('an-highest').textContent = formatMoney(summaryData.highest);
  document.getElementById('an-avg').textContent = formatMoney(summaryData.average);
  document.getElementById('an-cats').textContent = summaryData.categoryBreakdown.length;

  renderProgressList('an-category-list', summaryData.categoryBreakdown, 'category', summaryData.totalExpenses);
  renderProgressList('an-payment-list', summaryData.paymentBreakdown, 'paymentMethod', summaryData.totalExpenses);
  renderBarChart('an-monthly-chart', summaryData.monthlyTrend);
}

function renderStatus() {
  if (!healthData) return;

  document.getElementById('st-status').textContent = String(healthData.status || 'ok').toUpperCase();
  document.getElementById('st-service').textContent = healthData.service || 'ExpenseTrack';
  document.getElementById('st-storage').textContent = healthData.storage || 'json-file';
  document.getElementById('st-records').textContent = healthData.recordCount ?? allExpenses.length;
  document.getElementById('st-uptime').textContent = `${healthData.uptimeSeconds ?? 0}s`;
  document.getElementById('st-timestamp').textContent = formatDate(healthData.timestamp);
}

// Add Expense form
document.getElementById('add-expense-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('add-title').value.trim(),
    amount: Number(document.getElementById('add-amount').value),
    category: document.getElementById('add-category').value,
    paymentMethod: document.getElementById('add-payment').value,
    date: document.getElementById('add-date').value || new Date().toISOString(),
    notes: document.getElementById('add-notes').value.trim()
  };

  try {
    const created = await apiRequest('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    e.target.reset();
    showToast(`Added "${created.title}" (${formatMoney(created.amount)})`);
    await loadAllData();
    navigateTo('/expenses', true);
  } catch (err) {
    showToast(err.message, true);
  }
});

// Quick presets
document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('add-title').value = btn.dataset.title;
    document.getElementById('add-amount').value = btn.dataset.amount;
    document.getElementById('add-category').value = btn.dataset.category;
    document.getElementById('add-payment').value = btn.dataset.payment;
    document.getElementById('add-date').value = new Date().toISOString().slice(0, 10);
  });
});

// Filters
['filter-search', 'filter-category', 'filter-payment', 'filter-sort'].forEach((id) => {
  document.getElementById(id).addEventListener('input', renderLedger);
  document.getElementById(id).addEventListener('change', renderLedger);
});

document.getElementById('clear-filters-btn').addEventListener('click', () => {
  document.getElementById('filter-search').value = '';
  document.getElementById('filter-category').value = 'all';
  document.getElementById('filter-payment').value = 'all';
  document.getElementById('filter-sort').value = 'date_desc';
  renderLedger();
});

// Export JSON
document.getElementById('export-csv-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(allExpenses, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'expenses.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported expenses.json');
});

// Edit Modal
function openEditModal(id) {
  const exp = allExpenses.find((e) => String(e.id) === String(id));
  if (!exp) return;

  document.getElementById('edit-id').value = exp.id;
  document.getElementById('edit-title').value = exp.title || '';
  document.getElementById('edit-amount').value = exp.amount ?? '';
  document.getElementById('edit-category').value = exp.category || 'Personal';
  document.getElementById('edit-payment').value = exp.paymentMethod || 'Card';
  document.getElementById('edit-date').value = exp.date ? String(exp.date).slice(0, 10) : '';
  document.getElementById('edit-notes').value = exp.notes || '';
  document.getElementById('edit-modal').classList.remove('hidden');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
}

document.getElementById('edit-close-btn').addEventListener('click', closeEditModal);
document.getElementById('edit-cancel-btn').addEventListener('click', closeEditModal);

document.getElementById('edit-expense-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  const payload = {
    title: document.getElementById('edit-title').value.trim(),
    amount: Number(document.getElementById('edit-amount').value),
    category: document.getElementById('edit-category').value,
    paymentMethod: document.getElementById('edit-payment').value,
    date: document.getElementById('edit-date').value || undefined,
    notes: document.getElementById('edit-notes').value.trim()
  };

  try {
    const updated = await apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    closeEditModal();
    showToast(`Updated "${updated.title}"`);
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Delete Modal
function openDeleteModal(id) {
  const exp = allExpenses.find((e) => String(e.id) === String(id));
  if (!exp) return;

  deleteTargetId = exp.id;
  document.getElementById('delete-modal-desc').textContent = `Delete "${exp.title}" (${formatMoney(exp.amount)})?`;
  document.getElementById('delete-modal').classList.remove('hidden');
}

function closeDeleteModal() {
  deleteTargetId = null;
  document.getElementById('delete-modal').classList.add('hidden');
}

document.getElementById('delete-cancel-btn').addEventListener('click', closeDeleteModal);
document.getElementById('delete-confirm-btn').addEventListener('click', async () => {
  if (!deleteTargetId) return;
  try {
    await apiRequest(`/api/expenses/${encodeURIComponent(deleteTargetId)}`, {
      method: 'DELETE'
    });
    closeDeleteModal();
    showToast('Expense deleted successfully');
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Refresh & Status buttons
document.getElementById('global-refresh-btn').addEventListener('click', () => {
  loadAllData();
  showToast('Data refreshed');
});
document.getElementById('analytics-refresh-btn').addEventListener('click', () => {
  loadAllData();
  showToast('Analytics recalculated');
});
document.getElementById('status-check-btn').addEventListener('click', () => {
  loadAllData();
  showToast('Health check complete');
});

document.getElementById('test-sample-btn').addEventListener('click', async () => {
  try {
    const created = await apiRequest('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Sample Test Expense',
        amount: 49.99,
        category: 'Software',
        paymentMethod: 'Card',
        notes: 'Created from System Status page'
      })
    });
    showToast(`Created "${created.title}"`);
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Expose modal handlers for inline buttons
window.openEditModal = openEditModal;
window.openDeleteModal = openDeleteModal;

// Init
navigateTo(window.location.pathname, false);
loadAllData();
