const express = require("express");
const router = express.Router();
const Expense = require("../models/Expense");

// GET /api/expenses - list all expenses, newest first
router.get("/", async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

// POST /api/expenses - create a new expense
router.post("/", async (req, res) => {
  try {
    const { amount, category, note, date } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "A positive amount is required" });
    }
    const expense = await Expense.create({
      amount,
      category,
      note,
      date: date || new Date().toISOString().slice(0, 10),
    });
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: "Failed to create expense" });
  }
});

// DELETE /api/expenses/:id - remove an expense
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Expense.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Expense not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete expense" });
  }
});

module.exports = router;
