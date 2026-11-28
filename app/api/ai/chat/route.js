import { route, json, readBody, HttpError } from '@/lib/api';
import { loadAll, buildContext } from '@/lib/context';
import { aiTry } from '@/lib/ai';
import { localAnswer } from '@/lib/localai';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 60;
const SYSTEM = (ctx) => `You are SpendSense AI, a precise personal-finance analyst inside an expense tracker app.
Answer ONLY from the JSON data below (the user's own records). Quote the exact figures given; never invent transactions or numbers.
If the data cannot answer the question, say what is missing. Be concise (max ~120 words), friendly, use the currency ${ctx.currency}. Plain text, no markdown tables.
Positive peopleBalances mean that person owes the user. "thisMonth" is month-to-date. Today is ${ctx.today}.
DATA:
${JSON.stringify(ctx)}`;
export const POST = route(async ({ req, user }) => {
  const b = await readBody(req);
  const q = String(b.message || '').trim().slice(0, 500);
  if (!q) throw new HttpError('Ask a question');
  const ctx = buildContext(user, await loadAll(user._id));
  const history = (Array.isArray(b.history) ? b.history : []).slice(-6).filter((m) => ['user', 'assistant'].includes(m.role)).map((m) => ({ role: m.role, content: String(m.content).slice(0, 600) }));
  const res = await aiTry([{ role: 'system', content: SYSTEM(ctx) }, ...history, { role: 'user', content: q }], { temperature: 0.2, timeoutMs: 25000 });
  if (res) return json({ answer: res.text, provider: res.provider });
  return json({ answer: localAnswer(q, ctx), provider: 'local' });
});
