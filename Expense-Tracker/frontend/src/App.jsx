import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus,
  X,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  PartyPopper,
  MoreHorizontal,
  Home,
  BarChart3,
  Settings,
  Trash2,
} from "lucide-react";
import { getExpenses, addExpense as apiAddExpense, deleteExpense as apiDeleteExpense, getBudget, setBudget as apiSetBudget } from "./api";

// ---------------------------------------------------------------------------
// Design tokens ("Pocket Ledger" concept — cash-register / bank-ledger world)
// ---------------------------------------------------------------------------
const COLORS = {
  paper: "#ECE7D9",
  paperCard: "#FFFFFF",
  ink: "#1F3A2E",
  inkSoft: "#4B5A50",
  rust: "#C1440E",
  fern: "#4F7942",
  brass: "#B8925A",
  brassSoft: "#E4D3B8",
  line: "#D8D0BC",
};

const CATEGORIES = [
  { id: "food", label: "Food", icon: Utensils },
  { id: "transport", label: "Transport", icon: Car },
  { id: "shopping", label: "Shopping", icon: ShoppingBag },
  { id: "bills", label: "Bills", icon: Receipt },
  { id: "fun", label: "Fun", icon: PartyPopper },
  { id: "other", label: "Other", icon: MoreHorizontal },
];

const catMeta = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[5];
const fmt = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const todayISO = () => new Date().toISOString().slice(0, 10);
const monthKey = (iso) => iso.slice(0, 7);

const dateLabel = (iso) => {
  const d = new Date(iso + "T00:00:00");
  const today = todayISO();
  const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (iso === today) return "TODAY";
  if (iso === yest) return "YESTERDAY";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
};

function TearStrip() {
  const teeth = new Array(28).fill(0);
  return (
    <svg viewBox="0 0 280 10" width="100%" height="10" preserveAspectRatio="none">
      {teeth.map((_, i) => (
        <circle key={i} cx={5 + i * 10} cy="0" r="4.5" fill={COLORS.paper} />
      ))}
      <line x1="0" y1="5" x2="280" y2="5" stroke={COLORS.line} strokeWidth="1" strokeDasharray="2 3" />
    </svg>
  );
}

function StampBadge({ id }) {
  const meta = catMeta(id);
  const Icon = meta.icon;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        border: `1.5px solid ${COLORS.ink}`,
        color: COLORS.ink,
        borderRadius: 4,
        padding: "2px 6px",
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.06em",
        transform: "rotate(-1.5deg)",
        textTransform: "uppercase",
        fontFamily: "'IBM Plex Mono', monospace",
      }}
    >
      <Icon size={11} strokeWidth={2.5} />
      {meta.label}
    </span>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [budget, setBudgetState] = useState(1000);
  const [tab, setTab] = useState("home");
  const [showAdd, setShowAdd] = useState(false);
  const [apiError, setApiError] = useState("");

  const [form, setForm] = useState({ amount: "", category: "food", note: "", date: todayISO() });

  // ---- load from API ------------------------------------------------------
  useEffect(() => {
    (async () => {
      try {
        const [ex, b] = await Promise.all([getExpenses(), getBudget()]);
        setExpenses(ex);
        setBudgetState(b.amount);
      } catch (err) {
        setApiError(err.message || "Could not reach the server");
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const handleAddExpense = async () => {
    const amt = parseFloat(form.amount);
    if (!amt || amt <= 0) return;
    try {
      const created = await apiAddExpense({
        amount: amt,
        category: form.category,
        note: form.note.trim(),
        date: form.date,
      });
      setExpenses((prev) => [created, ...prev]);
      setForm({ amount: "", category: "food", note: "", date: todayISO() });
      setShowAdd(false);
    } catch (err) {
      setApiError(err.message || "Failed to add expense");
    }
  };

  const handleRemoveExpense = async (id) => {
    const prev = expenses;
    setExpenses((cur) => cur.filter((e) => e._id !== id)); // optimistic
    try {
      await apiDeleteExpense(id);
    } catch (err) {
      setExpenses(prev); // revert on failure
      setApiError(err.message || "Failed to delete expense");
    }
  };

  const handleUpdateBudget = useCallback(async (val) => {
    const v = Math.max(0, parseFloat(val) || 0);
    setBudgetState(v);
    try {
      await apiSetBudget(v);
    } catch (err) {
      setApiError(err.message || "Failed to save budget");
    }
  }, []);

  // ---- derived data ---------------------------------------------------------
  const thisMonth = monthKey(todayISO());
  const monthExpenses = useMemo(() => expenses.filter((e) => monthKey(e.date) === thisMonth), [expenses, thisMonth]);
  const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const remaining = budget - totalSpent;
  const pct = budget > 0 ? Math.min(100, (totalSpent / budget) * 100) : 0;
  const overBudget = remaining < 0;

  const grouped = useMemo(() => {
    const map = {};
    for (const e of expenses) {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    }
    return Object.entries(map).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [expenses]);

  const byCategory = useMemo(() => {
    const map = {};
    for (const e of monthExpenses) map[e.category] = (map[e.category] || 0) + e.amount;
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [monthExpenses]);

  const maxCat = byCategory.length ? byCategory[0][1] : 1;

  const fontDisplay = "'DM Serif Display', Georgia, serif";
  const fontMono = "'IBM Plex Mono', 'Courier New', monospace";
  const fontUI = "'Inter', system-ui, sans-serif";

  return (
    <div style={{ fontFamily: fontUI, background: "#D9D4C4", minHeight: "100vh", display: "flex", justifyContent: "center", padding: "20px 0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=IBM+Plex+Mono:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .lg-scroll::-webkit-scrollbar { width: 0px; }
        button { cursor: pointer; font-family: inherit; }
        input, select { font-family: inherit; }
      `}</style>

      <div style={{ width: 380, maxWidth: "100%", height: 700, background: COLORS.paper, borderRadius: 28, boxShadow: "0 20px 50px rgba(31,58,46,0.35)", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", border: `1px solid ${COLORS.line}` }}>
        <div style={{ background: COLORS.ink, color: COLORS.paper, padding: "22px 20px 16px" }}>
          <div style={{ fontFamily: fontMono, fontSize: 11, letterSpacing: "0.18em", opacity: 0.7, marginBottom: 6 }}>
            POCKET LEDGER · {new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" }).toUpperCase()}
          </div>

          {tab === "settings" ? (
            <div>
              <div style={{ fontFamily: fontDisplay, fontSize: 26, marginBottom: 10 }}>Monthly budget</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <span style={{ fontFamily: fontMono, fontSize: 22, color: COLORS.brass }}>$</span>
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => handleUpdateBudget(e.target.value)}
                  style={{ fontFamily: fontMono, fontSize: 34, fontWeight: 700, background: "transparent", border: "none", borderBottom: `2px solid ${COLORS.brass}`, color: "#fff", width: 160, outline: "none" }}
                />
              </div>
            </div>
          ) : (
            <>
              <div style={{ fontFamily: fontDisplay, fontSize: 15, opacity: 0.85, marginBottom: 2 }}>Spent this month</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontFamily: fontMono, fontSize: 38, fontWeight: 700, color: overBudget ? "#F0A583" : "#fff" }}>${fmt(totalSpent)}</span>
                <span style={{ fontFamily: fontMono, fontSize: 13, opacity: 0.7 }}>/ ${fmt(budget)}</span>
              </div>
              <div style={{ marginTop: 12, height: 8, borderRadius: 5, background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: overBudget ? COLORS.rust : COLORS.brass, transition: "width 0.3s ease" }} />
              </div>
              <div style={{ fontFamily: fontMono, fontSize: 11, marginTop: 6, color: overBudget ? "#F0A583" : "#C9E4B8", letterSpacing: "0.04em" }}>
                {overBudget ? `OVER BUDGET BY $${fmt(Math.abs(remaining))}` : `$${fmt(remaining)} REMAINING`}
              </div>
            </>
          )}
        </div>

        <div style={{ background: COLORS.ink }}>
          <TearStrip />
        </div>

        <div className="lg-scroll" style={{ flex: 1, overflowY: "auto", padding: "12px 16px 90px" }}>
          {!loaded ? (
            <div style={{ textAlign: "center", color: COLORS.inkSoft, fontFamily: fontMono, fontSize: 12, marginTop: 40 }}>LOADING LEDGER…</div>
          ) : apiError && expenses.length === 0 ? (
            <div style={{ textAlign: "center", color: COLORS.rust, fontFamily: fontMono, fontSize: 12, marginTop: 40, padding: "0 10px" }}>
              {apiError}. Is the backend running on the expected port?
            </div>
          ) : tab === "home" ? (
            expenses.length === 0 ? (
              <EmptyState onAdd={() => setShowAdd(true)} />
            ) : (
              grouped.map(([date, items]) => (
                <div key={date} style={{ marginBottom: 18 }}>
                  <div style={{ fontFamily: fontMono, fontSize: 10.5, letterSpacing: "0.12em", color: COLORS.inkSoft, marginBottom: 6, paddingLeft: 2 }}>
                    {dateLabel(date)}
                  </div>
                  <div style={{ background: COLORS.paperCard, borderRadius: 10, boxShadow: "0 1px 3px rgba(31,58,46,0.12)", overflow: "hidden" }}>
                    {items.map((e, idx) => (
                      <div key={e._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderTop: idx === 0 ? "none" : `1px dashed ${COLORS.line}` }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                          <StampBadge id={e.category} />
                          {e.note && <span style={{ fontSize: 12, color: COLORS.inkSoft, marginLeft: 2 }}>{e.note}</span>}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontFamily: fontMono, fontWeight: 700, fontSize: 15, color: COLORS.ink }}>${fmt(e.amount)}</span>
                          <button onClick={() => handleRemoveExpense(e._id)} aria-label="Delete expense" style={{ background: "none", border: "none", padding: 4, color: COLORS.rust, opacity: 0.6, display: "flex" }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )
          ) : tab === "stats" ? (
            <div>
              <div style={{ fontFamily: fontDisplay, fontSize: 19, color: COLORS.ink, margin: "6px 2px 14px" }}>Where it went</div>
              {byCategory.length === 0 ? (
                <div style={{ color: COLORS.inkSoft, fontSize: 13, fontFamily: fontUI, padding: "20px 4px" }}>No expenses logged this month yet.</div>
              ) : (
                byCategory.map(([id, amt]) => {
                  const meta = catMeta(id);
                  const Icon = meta.icon;
                  return (
                    <div key={id} style={{ marginBottom: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: COLORS.ink }}>
                          <Icon size={14} /> {meta.label}
                        </span>
                        <span style={{ fontFamily: fontMono, fontSize: 13, color: COLORS.ink }}>${fmt(amt)}</span>
                      </div>
                      <div style={{ height: 8, background: COLORS.brassSoft, borderRadius: 5, overflow: "hidden" }}>
                        <div style={{ width: `${(amt / maxCat) * 100}%`, height: "100%", background: COLORS.brass }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div style={{ padding: "8px 2px" }}>
              <div style={{ fontFamily: fontDisplay, fontSize: 19, color: COLORS.ink, marginBottom: 10 }}>Settings</div>
              <div style={{ fontSize: 13, color: COLORS.inkSoft, lineHeight: 1.6 }}>
                Adjust your monthly budget above using the field in the header. It's saved to the database automatically.
              </div>
              {apiError && <div style={{ marginTop: 14, fontSize: 12, color: COLORS.rust, fontFamily: fontMono }}>{apiError}</div>}
            </div>
          )}
        </div>

        {tab === "home" && (
          <button onClick={() => setShowAdd(true)} aria-label="Add expense" style={{ position: "absolute", right: 18, bottom: 78, width: 52, height: 52, borderRadius: "50%", background: COLORS.rust, color: "#fff", border: "none", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 16px rgba(193,68,14,0.45)" }}>
            <Plus size={24} strokeWidth={2.5} />
          </button>
        )}

        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: COLORS.paperCard, borderTop: `1px solid ${COLORS.line}`, display: "flex", padding: "10px 0 14px" }}>
          {[
            { id: "home", label: "Ledger", icon: Home },
            { id: "stats", label: "Stats", icon: BarChart3 },
            { id: "settings", label: "Budget", icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", color: active ? COLORS.ink : "#9CA79B" }}>
                <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, letterSpacing: "0.03em" }}>{t.label}</span>
              </button>
            );
          })}
        </div>

        {showAdd && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(31,58,46,0.45)", display: "flex", alignItems: "flex-end", zIndex: 10 }} onClick={() => setShowAdd(false)}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.paperCard, width: "100%", borderRadius: "18px 18px 0 0", padding: "18px 20px 22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <span style={{ fontFamily: fontDisplay, fontSize: 20, color: COLORS.ink }}>New expense</span>
                <button onClick={() => setShowAdd(false)} style={{ background: "none", border: "none", color: COLORS.inkSoft }}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 16 }}>
                <span style={{ fontFamily: fontMono, fontSize: 24, color: COLORS.brass }}>$</span>
                <input autoFocus type="number" placeholder="0.00" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} style={{ fontFamily: fontMono, fontSize: 30, fontWeight: 700, border: "none", borderBottom: `2px solid ${COLORS.line}`, outline: "none", width: "100%", color: COLORS.ink }} />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = form.category === c.id;
                  return (
                    <button key={c.id} onClick={() => setForm((f) => ({ ...f, category: c.id }))} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 10px", borderRadius: 8, border: `1.5px solid ${active ? COLORS.ink : COLORS.line}`, background: active ? COLORS.ink : "transparent", color: active ? "#fff" : COLORS.inkSoft, fontSize: 12, fontWeight: 600 }}>
                      <Icon size={13} /> {c.label}
                    </button>
                  );
                })}
              </div>

              <input type="text" placeholder="Note (optional)" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13, marginBottom: 10, outline: "none" }} />

              <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13, marginBottom: 18, outline: "none", color: COLORS.inkSoft }} />

              <button onClick={handleAddExpense} disabled={!form.amount || parseFloat(form.amount) <= 0} style={{ width: "100%", padding: "13px", borderRadius: 10, border: "none", background: !form.amount || parseFloat(form.amount) <= 0 ? COLORS.line : COLORS.ink, color: "#fff", fontSize: 14, fontWeight: 700, letterSpacing: "0.02em" }}>
                Add to ledger
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onAdd }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px 20px", color: COLORS.inkSoft }}>
      <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, color: COLORS.ink, marginBottom: 6 }}>Nothing logged yet</div>
      <div style={{ fontSize: 13, marginBottom: 18, lineHeight: 1.5 }}>Tap the stamp button to record your first expense and start the tape.</div>
      <button onClick={onAdd} style={{ background: COLORS.rust, color: "#fff", border: "none", padding: "10px 18px", borderRadius: 8, fontSize: 13, fontWeight: 700 }}>
        + Add expense
      </button>
    </div>
  );
}
