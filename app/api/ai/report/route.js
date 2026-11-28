import { route, json, readBody, HttpError } from '@/lib/api';
import { loadAll } from '@/lib/context';
import { aiTry, extractJson } from '@/lib/ai';
import { buildStatement } from '@/lib/statement';
import { isISO, todayISO } from '@/lib/dates';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export const POST = route(async ({ req, user }) => {
  const b = await readBody(req);
  if (!isISO(b.from) || !isISO(b.to) || b.from > b.to) throw new HttpError('Choose a valid date range');
  const data = await loadAll(user._id);
  const st = buildStatement(user, data.expenses, b.from, b.to, todayISO());
  if (!st.lines.length) throw new HttpError('No transactions in this period — pick a wider range');
  const facts = { holder: st.holder.name, currency: st.holder.currency, period: `${st.from} to ${st.to}`, summary: st.summary, categories: st.categories.slice(0, 6), topMerchants: st.topMerchants, biggest: [...st.lines].sort((a, z) => z.debit - a.debit).slice(0, 3).map((l) => ({ date: l.date, description: l.description, amount: l.debit })) };
  const res = await aiTry([
    { role: 'system', content: 'You are a private banker writing the analyst commentary on a customer statement. Professional, warm, specific. Use only the provided figures. Output strict JSON only.' },
    { role: 'user', content: `Write commentary for ${st.holder.name}'s statement as JSON: {"headline":string (max 12 words),"summary":string (2-3 sentences),"highlights":[3 short strings with exact figures],"recommendations":[3 short actionable strings],"outlook":string (1 sentence)}.\n${JSON.stringify(facts)}` },
  ], { temperature: 0.4, timeoutMs: 30000 });
  let n = res && extractJson(res.text);
  let provider = res?.provider;
  if (!n?.summary) {
    const s = st.summary, top = st.categories[0];
    n = {
      headline: s.closing >= s.opening ? 'Net cash position improved this period' : 'Spending outpaced income this period',
      summary: `Between ${st.from} and ${st.to} you recorded ${s.count} transactions: ${s.credits.toFixed(2)} in credits against ${s.debits.toFixed(2)} in debits.${top ? ` ${top.name} was the largest category at ${top.pct}% of spending.` : ''}`,
      highlights: [`Closing balance: ${s.closing.toFixed(2)} ${st.holder.currency}`, top ? `Top category: ${top.name} (${top.value.toFixed(2)})` : 'No spending categories recorded', s.savingsRate != null ? `Savings rate: ${s.savingsRate}%` : 'No income recorded in this period'],
      recommendations: ['Review your top category for savings opportunities', 'Set monthly budgets for your three largest categories', 'Schedule recurring bills as autopays so nothing is missed'],
      outlook: 'Keep logging transactions regularly for sharper forecasts.',
    };
    provider = 'local';
  }
  const arr = (a) => (Array.isArray(a) ? a.slice(0, 4).map(String) : []);
  st.narrative = { headline: String(n.headline || '').slice(0, 120), summary: String(n.summary || ''), highlights: arr(n.highlights), recommendations: arr(n.recommendations), outlook: String(n.outlook || ''), provider };
  return json(st);
});
