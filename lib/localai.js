// Deterministic fallback "analyst" used when no LLM provider is reachable, so the app always answers.
import { monthKey, addMonths, monthLabel } from './dates';
import { guessCategory, EXPENSE_CATEGORIES } from './constants';
const fmt = (n, c) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: c || 'INR', maximumFractionDigits: 0 }).format(n || 0);

export function localAnswer(q, ctx) {
  const s = q.toLowerCase(), c = ctx.currency, tm = ctx.thisMonth, lm = ctx.lastMonth;
  const catHit = EXPENSE_CATEGORIES.find((x) => s.includes(x.toLowerCase().split(' ')[0]));
  if (catHit && /spen|spent|how much/.test(s)) {
    const period = /last month|previous/.test(s) ? lm : tm;
    const v = period.byCategory.find((x) => x.name === catHit)?.value || 0;
    return `You spent ${fmt(v, c)} on ${catHit} in ${monthLabel(period.month)}.`;
  }
  if (/last month|previous month/.test(s)) {
    const top = lm.byCategory.slice(0, 3).map((x) => `${x.name} ${fmt(x.value, c)}`).join(', ');
    return `In ${monthLabel(lm.month)} you spent ${fmt(lm.expense, c)} and earned ${fmt(lm.income, c)} (net ${fmt(lm.net, c)}).${top ? ` Biggest categories: ${top}.` : ''}`;
  }
  if (/this month|so far|current month/.test(s) || /spen|spent/.test(s)) {
    const top = tm.byCategory.slice(0, 3).map((x) => `${x.name} ${fmt(x.value, c)}`).join(', ');
    return `So far in ${monthLabel(tm.month)} you've spent ${fmt(tm.expense, c)} and earned ${fmt(tm.income, c)}.${top ? ` Top categories: ${top}.` : ''} Last month's total was ${fmt(lm.expense, c)}.`;
  }
  if (/owe|owes|balance|lend|lent|settle/.test(s)) {
    const rows = ctx.peopleBalances.filter((p) => p.balance !== 0);
    return rows.length ? rows.map((p) => `${p.name}: ${p.balance > 0 ? 'owes you' : 'you owe'} ${fmt(Math.abs(p.balance), c)}`).join('\n') : 'Everyone is settled up.';
  }
  if (/budget/.test(s)) return ctx.budgets.length ? ctx.budgets.map((b) => `${b.category}: ${fmt(b.spentThisMonth, c)} of ${fmt(b.limit, c)} (${Math.round((b.spentThisMonth / b.limit) * 100)}%)`).join('\n') : 'No budgets set yet — add some under Budgets.';
  if (/upcoming|due|autopay|bill|next/.test(s)) return ctx.upcomingAutopays.length ? ctx.upcomingAutopays.slice(0, 6).map((u) => `${u.date}: ${u.title} ${fmt(u.amount, c)}`).join('\n') : 'No upcoming autopays in the next 30 days.';
  if (/top|biggest|most|largest/.test(s)) return tm.topMerchants.length ? `Biggest spends this month: ${tm.topMerchants.map((m) => `${m.name} (${fmt(m.total, c)})`).join(', ')}.` : 'No spending recorded this month yet.';
  return `This month: spent ${fmt(tm.expense, c)}, earned ${fmt(tm.income, c)}. Last month: spent ${fmt(lm.expense, c)}. (The AI model is unreachable right now, so I answered from your numbers directly — try asking about last month, a category, budgets, or who owes you.)`;
}

export function localInsights(ctx) {
  const out = [], c = ctx.currency, tm = ctx.thisMonth, lm = ctx.lastMonth;
  if (lm.expense > 0) { const d = ((tm.expense - lm.expense) / lm.expense) * 100; out.push(`Spending this month is ${fmt(tm.expense, c)}, ${Math.abs(Math.round(d))}% ${d >= 0 ? 'above' : 'below'} last month's ${fmt(lm.expense, c)} total (month isn't over yet).`); }
  if (tm.byCategory[0]) out.push(`${tm.byCategory[0].name} is your largest category this month at ${fmt(tm.byCategory[0].value, c)}.`);
  const over = ctx.budgets.filter((b) => b.spentThisMonth > b.limit);
  if (over.length) out.push(`You've exceeded your ${over.map((b) => b.category).join(', ')} budget.`);
  const owed = ctx.peopleBalances.filter((p) => p.balance > 0).reduce((s, p) => s + p.balance, 0);
  if (owed > 0) out.push(`People owe you ${fmt(owed, c)} in total — a gentle reminder could help recover it.`);
  if (ctx.upcomingAutopays[0]) out.push(`Next autopay: ${ctx.upcomingAutopays[0].title} (${fmt(ctx.upcomingAutopays[0].amount, c)}) on ${ctx.upcomingAutopays[0].date}.`);
  if (tm.income > 0) out.push(`Savings rate this month: ${Math.round(((tm.income - tm.expense) / tm.income) * 100)}% of income.`);
  return out.slice(0, 5);
}

export function localParseEntry(text, people = []) {
  const t = text.trim();
  const num = t.match(/(?:rs\.?|inr|₹|\$)?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k\b)?/i);
  let amount = num ? parseFloat(num[1].replace(/,/g, '')) * (num[2] ? 1000 : 1) : 0;
  const type = /\b(salary|received|credited|income|earned|got paid|refund)\b/i.test(t) ? 'income' : 'expense';
  const named = people.filter((p) => new RegExp(`\\b${p.name.split(' ')[0].toLowerCase()}\\b`, 'i').test(t));
  const wantSplit = /\b(split|share|shared|with|between|equally)\b/i.test(t) && (named.length > 0 || /\b(\d+)\s*(people|persons|friends)\b/i.test(t));
  const cnt = t.match(/\b(\d+)\s*(people|persons|friends|of us)\b/i);
  let desc = t.replace(num ? num[0] : '', ' ').replace(/\b(spent|paid|on|for|rs\.?|inr|with|split|equally|and|between|at)\b/gi, ' ');
  named.forEach((p) => (desc = desc.replace(new RegExp(p.name.split(' ')[0], 'i'), ' ')));
  desc = desc.replace(/[^\w&' -]/g, ' ').replace(/\s+/g, ' ').trim() || (type === 'income' ? 'Income' : 'Expense');
  const total = (named.length ? named.length + 1 : cnt ? Number(cnt[1]) : 0);
  return {
    type, amount, description: desc.charAt(0).toUpperCase() + desc.slice(1), category: guessCategory(t, type), date: null, method: 'UPI',
    split: wantSplit ? { mode: 'equal', paidBy: 'me', people: named.map((p) => p.name), guests: Math.max(0, (cnt ? Number(cnt[1]) : total) - 1 - named.length) } : null,
  };
}
