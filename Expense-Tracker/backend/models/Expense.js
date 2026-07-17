const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ["food", "transport", "shopping", "bills", "fun", "other"],
      default: "other",
    },
    note: { type: String, default: "", trim: true },
    date: { type: String, required: true }, // stored as YYYY-MM-DD
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
