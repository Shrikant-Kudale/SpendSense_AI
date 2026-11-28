import { monthKey, addDays, parseISO, toISO, daysBetween } from './dates';
// Effective amount = what the user personally bears (their share if the bill was split).
export const eff = (e) => (e.myShare != null ? e.myShare : e.amount);
export const sum = (a) => a.reduce((s, x) => s + x, 0);
export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export function totals(list) {
  const expense = r2(sum(list.filter((e) => e.type === 'expense').map(eff)));
  const income = r2(sum(list.filter((e) => e.type === 'income').map(eff)));
  return { expense, income, net: r2(income - expense), count: list.length };
}
export function inRange(list, from, to) { return list.filter((e) => e.date >= from && e.date <= to); }
export function byCategory(list) {
  const m = {};
  for (const e of list) if (e.type === 'expense') m[e.category] = (m[e.category] || 0) + eff(e);
  return Object.entries(m).map(([name, value]) => ({ name, value: r2(value) })).sort((a, b) => b.value - a.value);
}
export function byMonth(list) {
  const m = {};
  for (const e of list) { const k = monthKey(e.date); m[k] ||= { month: k, expense: 0, income: 0 }; m[k][e.type] += eff(e); }
  return Object.values(m).sort((a, b) => a.month.localeCompare(b.month)).map((x) => ({ ...x, expense: r2(x.expense), income: r2(x.income) }));
}
export function dailySeries(list, from, to, type = 'expense') {
  const m = {};
  for (const e of list) if (e.type === type) m[e.date] = (m[e.date] || 0) + eff(e);
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ date: d, value: r2(m[d] || 0) });
  return out;
}
export function topMerchants(list, n = 5) {
  const m = {};
  for (const e of list) if (e.type === 'expense') { const k = (e.description || 'Unknown').trim().toLowerCase(); m[k] ||= { name: e.description, total: 0, count: 0 }; m[k].total += eff(e); m[k].count++; }
  return Object.values(m).map((x) => ({ ...x, total: r2(x.total) })).sort((a, b) => b.total - a.total).slice(0, n);
}
export function netBefore(list, date, opening = 0) {
  const t = totals(list.filter((e) => e.date < date));
  return r2(opening + t.net);
}
export { daysBetween, parseISO, toISO };
