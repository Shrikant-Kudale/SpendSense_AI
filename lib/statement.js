import crypto from 'crypto';
import { identifiers } from './auth';
import { eff, totals, byCategory, inRange, netBefore, topMerchants, r2 } from './stats';
import { daysBetween } from './dates';
const PALETTE = ['#1E3A8A', '#0F766E', '#7C2D12', '#4C1D95', '#831843', '#14532D', '#1E293B'];

/** Deterministic statement skeleton (numbers). Narrative is added by the AI route. */
export function buildStatement(user, expenses, from, to, today) {
  const rows = inRange(expenses, from, to).sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || ''));
  const opening = netBefore(expenses, from, user.openingBalance || 0);
  let bal = opening;
  const lines = rows.map((e) => {
    const v = eff(e), debit = e.type === 'expense' ? v : 0, credit = e.type === 'income' ? v : 0;
    bal = r2(bal + credit - debit);
    return { date: e.date, description: e.description + (e.participants ? ` (split ${e.participants.length}-way)` : ''), category: e.category, method: e.method, debit: r2(debit), credit: r2(credit), balance: bal };
  });
  const t = totals(rows), ids = identifiers(user._id);
  const sid = crypto.createHash('sha1').update(`${user._id}|${from}|${to}|${today}`).digest('hex').slice(0, 10).toUpperCase();
  return {
    statementId: `SS-${sid}`, generatedOn: today, from, to, days: daysBetween(from, to) + 1,
    holder: { name: user.name, email: user.email, customerId: ids.customerId, accountNo: ids.accountNo, currency: user.currency || 'INR' },
    accent: PALETTE[parseInt(crypto.createHash('md5').update(user._id).digest('hex').slice(0, 4), 16) % PALETTE.length],
    summary: { opening, credits: t.income, debits: t.expense, closing: bal, count: rows.length, savingsRate: t.income > 0 ? Math.round(((t.income - t.expense) / t.income) * 100) : null },
    categories: byCategory(rows).map((c) => ({ ...c, pct: t.expense ? Math.round((c.value / t.expense) * 100) : 0 })),
    topMerchants: topMerchants(rows, 5), lines,
  };
}
