import { route, json } from '@/lib/api';
import { loadAll, buildContext } from '@/lib/context';
import { aiTry, extractJson } from '@/lib/ai';
import { localInsights } from '@/lib/localai';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 60;
export const POST = route(async ({ user }) => {
  const ctx = buildContext(user, await loadAll(user._id));
  const res = await aiTry([
    { role: 'system', content: 'You are a sharp personal-finance coach. Use only the given data and exact figures. Output strict JSON only.' },
    { role: 'user', content: `From this data produce 4 short, specific, actionable insights (each under 28 words) as JSON {"insights":[string,...]}. Mention concrete amounts, categories, people balances or upcoming autopays when relevant. Currency ${ctx.currency}.\n${JSON.stringify(ctx)}` },
  ], { temperature: 0.3, timeoutMs: 25000 });
  const parsed = res && extractJson(res.text);
  if (parsed?.insights?.length) return json({ insights: parsed.insights.slice(0, 5).map(String), provider: res.provider });
  return json({ insights: localInsights(ctx), provider: 'local' });
});
