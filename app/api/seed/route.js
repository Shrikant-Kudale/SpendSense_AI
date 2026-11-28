import { route, json } from '@/lib/api';
import { col, uid } from '@/lib/db';
import { todayISO, addDays, toISO, parseISO, monthKey, addMonths } from '@/lib/dates';
import { computeSplit } from '@/lib/split';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
// Loads ~120 days of realistic demo data so charts, forecasts and the people ledger are populated.
export const POST = route(async ({ user }) => {
  const today = todayISO(), r = rng(7), ec = await col('expenses'), pc = await col('people');
  const existing = await pc.find({ userId: user._id }).toArray();
  const mk = async (name, relation, color) => { const f = existing.find((p) => p.name === name); if (f) return f; const p = { _id: uid(), userId: user._id, name, relation, color, phone: '', createdAt: new Date().toISOString() }; await pc.insertOne(p); return p; };
  const ppl = [await mk('Aarav', 'Roommate', '#6366F1'), await mk('Meera', 'Sister', '#EC4899'), await mk('Rohan', 'Friend', '#14B8A6')];
  const docs = [];
  const add = (date, type, amount, description, category, method = 'UPI', extra = {}) => docs.push({ _id: uid(), userId: user._id, type, amount: Math.round(amount), description, category, date, method, notes: '', participants: null, splitMode: null, paidBy: 'me', myShare: null, source: 'seed', createdAt: new Date().toISOString(), ...extra });
  const spend = [['Zomato', 'Food & Dining', 180, 520], ['Swiggy', 'Food & Dining', 150, 480], ['Starbucks', 'Food & Dining', 220, 480], ['BigBasket', 'Groceries', 400, 1800], ['Blinkit', 'Groceries', 150, 600], ['Uber', 'Transport', 90, 420], ['Rapido', 'Transport', 60, 160], ['Petrol', 'Transport', 500, 1500], ['Amazon', 'Shopping', 300, 3200], ['Myntra', 'Shopping', 600, 2800], ['Pharmacy', 'Health', 120, 900], ['BookMyShow', 'Entertainment', 300, 900], ['Udemy course', 'Education', 450, 1200]];
  for (let i = 120; i >= 0; i--) {
    const d = addDays(today, -i), dt = parseISO(d), dow = dt.getDay();
    const n = r() < 0.55 ? 1 : r() < 0.3 ? 2 : 0;
    for (let k = 0; k < n; k++) { const [name, cat, lo, hi] = pick(r, spend); const wk = dow === 0 || dow === 6 ? 1.35 : 1; add(d, 'expense', (lo + r() * (hi - lo)) * wk, name, cat); }
    if (dt.getDate() === 1) { add(d, 'income', 85000, 'Salary', 'Salary', 'Bank transfer'); add(d, 'expense', 22000, 'House rent', 'Rent & Housing', 'Bank transfer'); }
    if (dt.getDate() === 5) { add(d, 'expense', 649, 'Netflix', 'Subscriptions', 'Card'); add(d, 'expense', 119, 'Spotify', 'Subscriptions', 'Card'); }
    if (dt.getDate() === 10) add(d, 'expense', 1450, 'Electricity bill', 'Bills & Utilities', 'UPI');
    if (dt.getDate() === 15) add(d, 'expense', 999, 'Jio fiber', 'Bills & Utilities', 'UPI');
    if (dt.getDate() === 20) add(d, 'expense', 10000, 'SIP - Index fund', 'Investments', 'Bank transfer');
  }
  // A few split dinners / trips
  for (const [back, name, total, mode, who] of [[6, 'Dinner at Barbeque Nation', 3600, 'equal', [0, 2]], [19, 'Goa trip hotel', 12000, 'percent', [1]], [33, 'Movie + snacks', 1800, 'equal', [0, 1, 2]], [52, 'Weekend brunch', 2400, 'shares', [2]]]) {
    const parts = [{ personId: 'me', name: 'You', value: mode === 'percent' ? 60 : mode === 'shares' ? 2 : 1 }, ...who.map((i) => ({ personId: ppl[i]._id, name: ppl[i].name, value: mode === 'percent' ? 40 / who.length : 1 }))];
    const res = computeSplit(total, mode, parts);
    if (res.ok) add(addDays(today, -back), 'expense', total, name, name.includes('hotel') ? 'Travel' : name.includes('Movie') ? 'Entertainment' : 'Food & Dining', 'Card', { participants: res.participants.map(({ personId, name: n, value, amount }) => ({ personId, name: n, value, amount })), splitMode: mode, myShare: res.participants[0].amount });
  }
  // One unusual purchase for the anomaly detector
  add(addDays(today, -4), 'expense', 24999, 'Amazon', 'Shopping', 'Card');
  await ec.insertMany(docs);
  const lc = await col('ledger'); await lc.insertOne({ _id: uid(), userId: user._id, personId: ppl[0]._id, direction: 'given', amount: 2000, note: 'Cash for groceries', date: addDays(today, -9), createdAt: new Date().toISOString() });
  const rc = await col('recurring'), tm = monthKey(today);
  if (!(await rc.findOne({ userId: user._id }))) for (const [title, amount, cat, day, type] of [['House rent', 22000, 'Rent & Housing', 1, 'expense'], ['Netflix', 649, 'Subscriptions', 5, 'expense'], ['SIP - Index fund', 10000, 'Investments', 20, 'expense'], ['Salary', 85000, 'Salary', 1, 'income']]) {
    let ds = `${tm}-${String(day).padStart(2, '0')}`; if (ds <= today) ds = `${addMonths(tm, 1)}-${String(day).padStart(2, '0')}`;
    await rc.insertOne({ _id: uid(), userId: user._id, title, amount, type, category: cat, frequency: 'monthly', startDate: ds, nextDate: ds, method: 'Bank transfer', autopay: true, active: true, endDate: null, createdAt: new Date().toISOString() });
  }
  const bc = await col('budgets');
  if (!(await bc.findOne({ userId: user._id }))) for (const [category, limit] of [['Food & Dining', 12000], ['Shopping', 8000], ['Transport', 5000], ['Groceries', 9000]]) await bc.insertOne({ _id: uid(), userId: user._id, category, limit, createdAt: new Date().toISOString() });
  return json({ ok: true, transactions: docs.length });
});
