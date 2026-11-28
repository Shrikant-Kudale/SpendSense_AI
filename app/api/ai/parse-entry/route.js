import { route, json, readBody, HttpError } from '@/lib/api';
import { col } from '@/lib/db';
import { aiTry, extractJson } from '@/lib/ai';
import { localParseEntry } from '@/lib/localai';
import { CATEGORIES } from '@/lib/constants';
import { todayISO } from '@/lib/dates';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export const POST = route(async ({ req, user }) => {
  const b = await readBody(req);
  const text = String(b.text || '').trim().slice(0, 300);
  if (!text) throw new HttpError('Type what you spent, e.g. "Dinner 1200 with Aarav and Meera split equally"');
  const people = await (await col('people')).find({ userId: user._id }).toArray();
  const today = b.today || todayISO();
  const prompt = `Convert the user's note into ONE transaction as strict JSON, no prose.
Schema: {"type":"expense"|"income","amount":number,"description":string,"category":one of ${JSON.stringify(CATEGORIES.map((c) => c.name))},"date":"YYYY-MM-DD","method":"UPI"|"Card"|"Cash"|"Bank transfer"|"Wallet"|"Other","split":null|{"mode":"equal"|"percent"|"shares"|"exact","paidBy":"me"|<person name>,"people":[{"name":string,"value":number}],"guests":number}}
Rules: today is ${today}; resolve "yesterday"/weekday words to a date. Only include a split if the note implies sharing the cost. Known people: ${JSON.stringify(people.map((p) => p.name))}; use these exact names. "people" excludes the user. For "equal" omit value. 'guests' = extra unnamed people. amount is the full bill.
Note: ${text}`;
  const res = await aiTry([{ role: 'system', content: 'You output only valid minified JSON.' }, { role: 'user', content: prompt }], { temperature: 0, timeoutMs: 20000 });
  let p = res ? extractJson(res.text) : null;
  let provider = res?.provider;
  if (!p || !(Number(p.amount) > 0)) { p = localParseEntry(text, people); provider = 'local'; }
  // Map split people names -> ids, drop unknowns into guests.
  const norm = (s) => String(s || '').toLowerCase().trim();
  let split = null;
  if (p.split && (p.split.people?.length || p.split.guests)) {
    const sp = (p.split.people || []).map((x) => (typeof x === 'string' ? { name: x } : x));
    const mapped = [], extraGuests = Number(p.split.guests) || 0;
    let unknown = 0;
    for (const x of sp) { const hit = people.find((q) => norm(q.name) === norm(x.name) || norm(q.name).split(' ')[0] === norm(x.name).split(' ')[0]); if (hit) mapped.push({ personId: hit._id, name: hit.name, value: x.value }); else unknown++; }
    const paid = people.find((q) => norm(q.name) === norm(p.split.paidBy));
    split = { mode: ['equal', 'percent', 'shares', 'exact'].includes(p.split.mode) ? p.split.mode : 'equal', paidBy: paid ? paid._id : 'me', participants: mapped, guests: extraGuests + unknown, myValue: p.split.myValue };
  }
  return json({ entry: { type: p.type === 'income' ? 'income' : 'expense', amount: Number(p.amount) || 0, description: String(p.description || '').slice(0, 120), category: CATEGORIES.some((c) => c.name === p.category) ? p.category : undefined, date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today, method: p.method || 'UPI', split }, provider });
});
