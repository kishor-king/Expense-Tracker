const express = require("express");
const router = express.Router();
const Budget = require("../models/Budget");

// Ensures a single budget document always exists and returns it
async function getOrCreateBudget() {
  let budget = await Budget.findOne();
  if (!budget) {
    budget = await Budget.create({ amount: 1000 });
  }
  return budget;
}

// GET /api/budget - fetch the current budget
router.get("/", async (req, res) => {
  try {
    const budget = await getOrCreateBudget();
    res.json(budget);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch budget" });
  }
});

// PUT /api/budget - update the budget amount
router.put("/", async (req, res) => {
  try {
    const { amount } = req.body;
    if (amount === undefined || amount < 0) {
      return res.status(400).json({ error: "A non-negative amount is required" });
    }
    const budget = await getOrCreateBudget();
    budget.amount = amount;
    await budget.save();
    res.json(budget);
  } catch (err) {
    res.status(500).json({ error: "Failed to update budget" });
  }
});

module.exports = router;
