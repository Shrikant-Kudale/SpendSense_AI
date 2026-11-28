import { route, json } from '@/lib/api';
import { loadAll } from '@/lib/context';
import { forecastSpending, detectAnomalies } from '@/lib/ml';
import { todayISO, addDays } from '@/lib/dates';
import { byCategory, inRange, r2, sum } from '@/lib/stats';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 30;
export const GET = route(async ({ user }) => {
  const { expenses } = await loadAll(user._id);
  const today = todayISO();
  const f = forecastSpending(expenses, today, 30);
  const recent = inRange(expenses, addDays(today, -90), today);
  const cats = byCategory(recent), tot = sum(cats.map((c) => c.value)) || 1;
  const categoryProjection = f.next30 ? cats.slice(0, 6).map((c) => ({ name: c.name, projected: r2((c.value / tot) * f.next30) })) : [];
  return json({ ...f, categoryProjection, anomalies: detectAnomalies(inRange(expenses, addDays(today, -120), today)) });
});
