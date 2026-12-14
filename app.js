
const express = require('express');
const app = express();

app.use(express.json());

let expenses = [
    { id: 1, title: "Food", amount: 250, category: "Personal" },
    { id: 2, title: "Travel", amount: 150, category: "Transport" }
];

// Home route
app.get('/', (req, res) => {
    res.send("Welcome to ExpenseTrack API");
});

// Get all expenses
app.get('/expenses', (req, res) => {
    res.json(expenses);
});

// Add an expense
app.post('/expenses', (req, res) => {
    const expense = {
        id: Date.now(),
        title: req.body.title,
        amount: req.body.amount,
        category: req.body.category
    };

    expenses.push(expense);
    res.status(201).json(expense);
});

// Delete an expense
app.delete('/expenses/:id', (req, res) => {
    expenses = expenses.filter(
        e => e.id !== Number(req.params.id)
    );

    res.send("Expense deleted successfully");
});

// Total expenses
app.get('/total', (req, res) => {
    const total = expenses.reduce(
        (sum, e) => sum + Number(e.amount), 0
    );

    res.json({ totalExpenses: total });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`ExpenseTrack running on port ${PORT}`);
});
