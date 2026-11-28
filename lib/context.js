import { col } from './db';
import { todayISO, addMonths, monthKey, monthRange, addDays } from './dates';
import { totals, byCategory, inRange, topMerchants, byMonth, eff, r2 } from './stats';
import { balances } from './balances';
import { occurrences } from './recurrence';

export async function loadAll(userId) {
  const q = { userId };
  const [expenses, people, ledger, recurring, budgets] = await Promise.all(
    ['expenses', 'people', 'ledger', 'recurring', 'budgets'].map(async (n) => (await col(n)).find(q).toArray()),
  );
  expenses.sort((a, b) => (a.date === b.date ? (b.createdAt || '').localeCompare(a.createdAt || '') : b.date.localeCompare(a.date)));
  return { expenses, people, ledger, recurring, budgets };
}

/** Compact, pre-computed facts so the LLM quotes numbers instead of doing arithmetic. */
export function buildContext(user, data, tz) {
  const today = todayISO(tz), tm = monthKey(today), lm = addMonths(tm, -1);
  const T = monthRange(tm), L = monthRange(lm);
  const thisM = inRange(data.expenses, T.from, today), lastM = inRange(data.expenses, L.from, L.to);
  const bal = balances(data.people, data.expenses, data.ledger);
  const upcoming = data.recurring.flatMap((r) => occurrences(r, today, addDays(today, 30)).map((d) => ({ date: d, title: r.title, amount: r.amount, type: r.type }))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
  return {
    today, currency: user.currency || 'INR', userName: user.name,
    thisMonth: { month: tm, ...totals(thisM), byCategory: byCategory(thisM).slice(0, 8), topMerchants: topMerchants(thisM, 5) },
    lastMonth: { month: lm, ...totals(lastM), byCategory: byCategory(lastM).slice(0, 8), topMerchants: topMerchants(lastM, 5) },
    monthlyHistory: byMonth(data.expenses).slice(-6),
    budgets: data.budgets.map((b) => ({ category: b.category, limit: b.limit, spentThisMonth: r2(byCategory(thisM).find((c) => c.name === b.category)?.value || 0) })),
    peopleBalances: data.people.map((p) => ({ name: p.name, relation: p.relation, balance: bal[p._id], meaning: bal[p._id] > 0 ? 'owes the user' : bal[p._id] < 0 ? 'user owes them' : 'settled' })),
    upcomingAutopays: upcoming,
    recentTransactions: data.expenses.slice(0, 25).map((e) => ({ date: e.date, type: e.type, amount: eff(e), billTotal: e.amount, description: e.description, category: e.category })),
  };
}
