import { route, json, readBody } from '@/lib/api';
import { aiTry } from '@/lib/ai';
import { CATEGORIES, guessCategory } from '@/lib/constants';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 30;
export const POST = route(async ({ req }) => {
  const b = await readBody(req);
  const desc = String(b.description || '').trim().slice(0, 120), type = b.type === 'income' ? 'income' : 'expense';
  const local = guessCategory(desc, type);
  if (!desc || local !== (type === 'income' ? 'Other Income' : 'Other')) return json({ category: local, provider: 'local' });
  const names = CATEGORIES.filter((c) => !!c.income === (type === 'income')).map((c) => c.name);
  const res = await aiTry([{ role: 'user', content: `Pick the best category for the transaction "${desc}" from: ${names.join(', ')}. Reply with the category name only.` }], { temperature: 0, timeoutMs: 12000 });
  const hit = res && names.find((n) => res.text.toLowerCase().includes(n.toLowerCase()));
  return json({ category: hit || local, provider: hit ? res.provider : 'local' });
});
