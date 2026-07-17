const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, default: 1000, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Budget", budgetSchema);
