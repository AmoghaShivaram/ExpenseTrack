const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const INDEX_HTML = path.join(PUBLIC_DIR, 'index.html');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'expenses.json');

app.use(express.json());
app.use(express.static(PUBLIC_DIR, { index: false }));

function readExpenses() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to read expenses file:', err);
    return [];
  }
}

function writeExpenses(expenses) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(expenses, null, 2), 'utf8');
}

function wantsHtml(req) {
  const accept = req.headers.accept || '';
  return req.method === 'GET' && accept.includes('text/html') && !accept.includes('application/json');
}

function filterAndSortExpenses(expenses, query = {}) {
  let result = expenses.slice();

  if (query.search && String(query.search).trim()) {
    const q = String(query.search).trim().toLowerCase();
    result = result.filter(
      (e) =>
        String(e.title || '').toLowerCase().includes(q) ||
        String(e.category || '').toLowerCase().includes(q) ||
        String(e.notes || '').toLowerCase().includes(q) ||
        String(e.paymentMethod || '').toLowerCase().includes(q)
    );
  }

  if (query.category && query.category !== 'all') {
    result = result.filter((e) => e.category === query.category);
  }

  if (query.paymentMethod && query.paymentMethod !== 'all') {
    result = result.filter((e) => (e.paymentMethod || 'Card') === query.paymentMethod);
  }

  if (query.from) {
    const fromTime = new Date(query.from).getTime();
    if (!Number.isNaN(fromTime)) {
      result = result.filter((e) => new Date(e.date || e.createdAt).getTime() >= fromTime);
    }
  }

  if (query.to) {
    const toDate = new Date(query.to);
    toDate.setHours(23, 59, 59, 999);
    const toTime = toDate.getTime();
    if (!Number.isNaN(toTime)) {
      result = result.filter((e) => new Date(e.date || e.createdAt).getTime() <= toTime);
    }
  }

  const sort = query.sort || 'date_desc';
  result.sort((a, b) => {
    const dateA = new Date(a.date || a.createdAt || 0).getTime();
    const dateB = new Date(b.date || b.createdAt || 0).getTime();
    const amtA = Number(a.amount || 0);
    const amtB = Number(b.amount || 0);

    switch (sort) {
      case 'date_asc':
        return dateA - dateB;
      case 'amount_desc':
        return amtB - amtA;
      case 'amount_asc':
        return amtA - amtB;
      case 'date_desc':
      default:
        return dateB - dateA;
    }
  });

  return result;
}

function buildSummary(expenses) {
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const count = expenses.length;
  const average = count > 0 ? totalExpenses / count : 0;
  const highest = count > 0 ? Math.max(...expenses.map((e) => Number(e.amount || 0))) : 0;

  const categoryMap = {};
  const paymentMap = {};
  const monthlyMap = {};

  for (const e of expenses) {
    const amount = Number(e.amount || 0);
    const cat = e.category || 'Other';
    const pm = e.paymentMethod || 'Card';
    const d = new Date(e.date || e.createdAt || Date.now());
    const monthKey = Number.isNaN(d.getTime())
      ? 'Unknown'
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    if (!categoryMap[cat]) categoryMap[cat] = { category: cat, total: 0, count: 0 };
    categoryMap[cat].total += amount;
    categoryMap[cat].count += 1;

    if (!paymentMap[pm]) paymentMap[pm] = { paymentMethod: pm, total: 0, count: 0 };
    paymentMap[pm].total += amount;
    paymentMap[pm].count += 1;

    if (!monthlyMap[monthKey]) monthlyMap[monthKey] = { month: monthKey, total: 0, count: 0 };
    monthlyMap[monthKey].total += amount;
    monthlyMap[monthKey].count += 1;
  }

  const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.total - a.total);
  const paymentBreakdown = Object.values(paymentMap).sort((a, b) => b.total - a.total);
  const monthlyTrend = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));

  return {
    totalExpenses,
    count,
    average,
    highest,
    topCategory: categoryBreakdown[0] || null,
    categoryBreakdown,
    paymentBreakdown,
    monthlyTrend
  };
}

function validateExpensePayload(body, isPartial = false) {
  const errors = [];
  const data = {};

  if (!isPartial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) errors.push('Title is required');
    else data.title = title;
  }

  if (!isPartial || body.amount !== undefined) {
    const amount = Number(body.amount);
    if (Number.isNaN(amount) || amount <= 0) errors.push('Amount must be a positive number');
    else data.amount = Math.round(amount * 100) / 100;
  }

  if (!isPartial || body.category !== undefined) {
    const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Personal';
    data.category = category;
  }

  if (!isPartial || body.paymentMethod !== undefined) {
    const pm = typeof body.paymentMethod === 'string' && body.paymentMethod.trim() ? body.paymentMethod.trim() : 'Card';
    data.paymentMethod = pm;
  }

  if (!isPartial || body.date !== undefined) {
    if (body.date) {
      const parsed = new Date(body.date);
      if (Number.isNaN(parsed.getTime())) errors.push('Invalid date format');
      else data.date = parsed.toISOString();
    } else if (!isPartial) {
      data.date = new Date().toISOString();
    }
  }

  if (!isPartial || body.notes !== undefined) {
    data.notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  }

  return { errors, data };
}

// Home route
app.get('/', (req, res) => {
  if (wantsHtml(req)) {
    return res.sendFile(INDEX_HTML);
  }
  return res.json({
    message: 'Welcome to ExpenseTrack API',
    endpoints: [
      'GET /expenses',
      'POST /expenses',
      'PUT /expenses/:id',
      'DELETE /expenses/:id',
      'GET /total',
      'GET /health'
    ]
  });
});

// Health route
const handleHealth = (_req, res) => {
  const expenses = readExpenses();
  res.json({
    status: 'ok',
    service: 'ExpenseTrack',
    storage: 'json-file',
    recordCount: expenses.length,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
};
app.get('/health', handleHealth);
app.get('/api/health', handleHealth);

// Get all expenses (HTML page for browser navigation, JSON for API clients)
app.get('/expenses', (req, res) => {
  if (wantsHtml(req)) {
    return res.sendFile(INDEX_HTML);
  }
  const expenses = filterAndSortExpenses(readExpenses(), req.query);
  return res.json(expenses);
});

app.get('/api/expenses', (req, res) => {
  const expenses = filterAndSortExpenses(readExpenses(), req.query);
  return res.json(expenses);
});

// Summary & Total routes
const handleSummary = (req, res) => {
  const expenses = filterAndSortExpenses(readExpenses(), req.query);
  return res.json(buildSummary(expenses));
};
app.get('/api/expenses/summary', handleSummary);
app.get('/expenses/summary', handleSummary);

app.get('/total', (req, res) => {
  if (wantsHtml(req)) {
    return res.sendFile(INDEX_HTML);
  }
  return res.json(buildSummary(readExpenses()));
});
app.get('/api/total', (_req, res) => {
  return res.json(buildSummary(readExpenses()));
});

// Get single expense
const handleGetOne = (req, res) => {
  const expenses = readExpenses();
  const expense = expenses.find((e) => String(e.id) === String(req.params.id));
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found' });
  }
  return res.json(expense);
};
app.get('/expenses/:id', handleGetOne);
app.get('/api/expenses/:id', handleGetOne);

// Add an expense (always returns JSON)
const handleCreate = (req, res) => {
  const { errors, data } = validateExpensePayload(req.body || {}, false);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(', '), errors });
  }

  const now = new Date().toISOString();
  const expenses = readExpenses();
  const expense = {
    id: Date.now(),
    ...data,
    createdAt: now,
    updatedAt: now
  };

  expenses.push(expense);
  writeExpenses(expenses);
  return res.status(201).json(expense);
};
app.post('/expenses', handleCreate);
app.post('/api/expenses', handleCreate);

// Update an expense (always returns JSON)
const handleUpdate = (req, res) => {
  const { errors, data } = validateExpensePayload(req.body || {}, true);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(', '), errors });
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: 'No valid fields provided for update' });
  }

  const expenses = readExpenses();
  const index = expenses.findIndex((e) => String(e.id) === String(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  expenses[index] = {
    ...expenses[index],
    ...data,
    updatedAt: new Date().toISOString()
  };

  writeExpenses(expenses);
  return res.json(expenses[index]);
};
app.put('/expenses/:id', handleUpdate);
app.patch('/expenses/:id', handleUpdate);
app.put('/api/expenses/:id', handleUpdate);
app.patch('/api/expenses/:id', handleUpdate);

// Delete an expense (always returns JSON)
const handleDelete = (req, res) => {
  const expenses = readExpenses();
  const index = expenses.findIndex((e) => String(e.id) === String(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const [removed] = expenses.splice(index, 1);
  writeExpenses(expenses);
  return res.json({
    message: 'Expense deleted successfully',
    id: removed.id,
    deleted: removed
  });
};
app.delete('/expenses/:id', handleDelete);
app.delete('/api/expenses/:id', handleDelete);

// Frontend SPA routes (/add, /analytics, /status, etc.)
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  if (wantsHtml(req)) {
    return res.sendFile(INDEX_HTML);
  }
  return next();
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ExpenseTrack running on port ${PORT}`);
});
