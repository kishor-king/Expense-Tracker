const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const getExpenses = () => request("/expenses");

export const addExpense = (expense) =>
  request("/expenses", { method: "POST", body: JSON.stringify(expense) });

export const deleteExpense = (id) =>
  request(`/expenses/${id}`, { method: "DELETE" });

export const getBudget = () => request("/budget");

export const setBudget = (amount) =>
  request("/budget", { method: "PUT", body: JSON.stringify({ amount }) });
