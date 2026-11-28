'use client';
import { useMemo, useState } from 'react';
import { useApp } from './DataProvider';
import { CategoryDonut, DailyArea, MonthlyBars } from './charts';
import { CatIcon, Empty, Seg, Spinner } from './ui';
import QuickAdd from './QuickAdd';
import { api, fmtDate } from '@/lib/client';
import { catMeta } from '@/lib/constants';
import { todayISO, addDays, addMonths, monthKey, monthRange, monthLabel, toISO } from '@/lib/dates';
import { totals, byCategory, byMonth, dailySeries, inRange, eff, sum } from '@/lib/stats';
import { occurrences } from '@/lib/recurrence';

export default function Dashboard({ go, openEntry, prefill }) {
  const { expenses, recurring, budgets, user, bal, money, toast } = useApp();
  const [range, setRange] = useState('month');
  const [ins, setIns] = useState(null); const [busy, setBusy] = useState(false);
  const today = toISO(new Date());
  const { from, to, label } = useMemo(() => {
    if (range === 'month') return { ...monthRange(monthKey(today)), to: today, label: monthLabel(monthKey(today)) };
    if (range === 'last') { const k = addMonths(monthKey(today), -1); return { ...monthRange(k), label: monthLabel(k) }; }
    if (range === '90') return { from: addDays(today, -89), to: today, label: 'Last 90 days' };
    return { from: `${today.slice(0, 4)}-01-01`, to: today, label: today.slice(0, 4) };
  }, [range, today]);
  const list = useMemo(() => inRange(expenses, from, to), [expenses, from, to]);
  const t = totals(list), cats = byCategory(list);
  const daily = useMemo(() => dailySeries(list, from < addDays(to, -59) ? addDays(to, -59) : from, to), [list, from, to]);
  const months = useMemo(() => { const m = byMonth(expenses); const out = []; for (let i = 5; i >= 0; i--) { const k = addMonths(monthKey(today), -i); const x = m.find((r) => r.month === k) || { expense: 0, income: 0 }; out.push({ label: monthLabel(k).split(' ')[0], expense: x.expense, income: x.income }); } return out; }, [expenses, today]);
  const owed = sum(Object.values(bal).filter((v) => v > 0)), owe = sum(Object.values(bal).filter((v) => v < 0).map(Math.abs));
  const monthSpend = byCategory(inRange(expenses, monthRange(monthKey(today)).from, today));
  const bud = budgets.map((b) => ({ ...b, spent: monthSpend.find((c) => c.name === b.category)?.value || 0 })).sort((a, z) => z.spent / z.limit - a.spent / a.limit).slice(0, 4);
  const upcoming = recurring.flatMap((r) => occurrences(r, today, addDays(today, 30)).map((d) => ({ d, r }))).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 5);

  async function getInsights() { setBusy(true); try { const r = await api('/api/ai/insights', { method: 'POST' }); setIns(r); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } }
  const first = user.name.split(' ')[0];
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>Hi {first}</h1><div className="muted">Here’s how {label} looks.</div></div>
        <Seg value={range} onChange={setRange} options={[['month', 'This month'], ['last', 'Last month'], ['90', '90 days'], ['year', 'This year']]} /></div>
      <QuickAdd onEntry={prefill} />
      <div className="grid g4">
        <div className="card kpi"><div className="l">Spent</div><div className="v num">{money(t.expense, false)}</div><div className="tiny muted">{list.filter((e) => e.type === 'expense').length} transactions</div></div>
        <div className="card kpi"><div className="l">Income</div><div className="v num pos">{money(t.income, false)}</div></div>
        <div className="card kpi"><div className="l">Net saved</div><div className={`v num ${t.net >= 0 ? 'pos' : 'neg'}`}>{money(t.net, false)}</div><div className="tiny muted">{t.income > 0 ? `${Math.round((t.net / t.income) * 100)}% of income` : 'No income logged'}</div></div>
        <div className="card kpi" role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go('people')} onKeyDown={(e) => e.key === 'Enter' && go('people')}><div className="l">People owe you</div><div className="v num">{money(owed, false)}</div><div className="tiny muted">{owe > 0 ? `You owe ${money(owe, false)}` : 'You owe nothing'}</div></div>
      </div>
      {!expenses.length ? (
        <div className="card"><Empty title="Nothing here yet" text="Add your first expense, type it in plain English above, or load sample data to explore the charts and AI forecasts." action={<div className="row" style={{ justifyContent: 'center' }}><button className="btn primary" onClick={() => openEntry()}>Add expense</button><button className="btn" onClick={() => go('settings')}>Load sample data</button></div>} /></div>
      ) : (
        <>
          <div className="grid g21">
            <div className="card"><div className="card-h"><h2>Daily spending</h2><span className="tiny muted">{label}</span></div><DailyArea data={daily} /></div>
            <div className="card"><div className="card-h"><h2>By category</h2></div>
              {cats.length ? <><CategoryDonut data={cats} total={t.expense} /><div className="gap" style={{ gap: 8, marginTop: 8 }}>{cats.slice(0, 5).map((c) => <div key={c.name} className="row small"><i style={{ width: 10, height: 10, borderRadius: 3, background: catMeta(c.name).color }} /><span className="grow">{c.name}</span><b className="num">{money(c.value, false)}</b><span className="muted" style={{ width: 38, textAlign: 'right' }}>{Math.round((c.value / t.expense) * 100)}%</span></div>)}</div></> : <Empty title="No spending" text="Nothing spent in this period." />}
            </div>
          </div>
          <div className="grid g2">
            <div className="card"><div className="card-h"><h2>Income vs spending</h2><span className="tiny muted">Last 6 months</span></div><MonthlyBars data={months} /></div>
            <div className="card"><div className="card-h"><h2>AI insights</h2><button className="btn sm" onClick={getInsights} disabled={busy}>{ins ? 'Refresh' : 'Generate'}</button></div>
              {busy ? <div style={{ padding: 20 }}><Spinner /></div> : ins ? <><ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>{ins.insights.map((x, i) => <li key={i}>{x}</li>)}</ul><div className="tiny muted mt">{ins.provider === 'local' ? 'Computed from your data (AI model unreachable).' : 'Written by AI from your records.'}</div></> : <div className="muted small">Get 4 plain-language insights about this month’s spending, budgets and people balances.</div>}
            </div>
          </div>
          <div className="grid g3">
            <div className="card"><div className="card-h"><h2>Budgets</h2><button className="btn ghost sm" onClick={() => go('budgets')}>Manage</button></div>
              {bud.length ? <div className="gap" style={{ gap: 12 }}>{bud.map((b) => { const p = b.spent / b.limit; return <div key={b._id}><div className="row between small"><span>{b.category}</span><span className={p > 1 ? 'neg' : 'muted'}>{money(b.spent, false)} / {money(b.limit, false)}</span></div><div className="bar"><i style={{ width: `${Math.min(100, p * 100)}%`, background: p > 1 ? 'var(--neg)' : p > 0.8 ? 'var(--warn)' : 'var(--accent)' }} /></div></div>; })}</div> : <Empty title="No budgets" text="Set monthly limits to stay on track." action={<button className="btn sm" onClick={() => go('budgets')}>Add budget</button>} />}
            </div>
            <div className="card"><div className="card-h"><h2>Upcoming autopays</h2><button className="btn ghost sm" onClick={() => go('calendar')}>Calendar</button></div>
              {upcoming.length ? upcoming.map(({ d, r }, i) => <div key={i} className="tx"><CatIcon name={r.category} /><div className="grow"><div style={{ fontWeight: 600 }}>{r.title}</div><div className="tiny muted">{fmtDate(d)} · {r.frequency}</div></div><div className={`amt num ${r.type === 'income' ? 'pos' : ''}`}>{money(r.amount, false)}</div></div>) : <Empty title="Nothing scheduled" text="Add rent, subscriptions or EMIs as autopays." action={<button className="btn sm" onClick={() => go('calendar')}>Schedule one</button>} />}
            </div>
            <div className="card"><div className="card-h"><h2>Recent</h2><button className="btn ghost sm" onClick={() => go('transactions')}>All</button></div>
              {expenses.slice(0, 5).map((e) => <div key={e._id} className="tx"><CatIcon name={e.category} /><div className="grow"><div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description}</div><div className="tiny muted">{fmtDate(e.date)} · {e.category}</div></div><div className={`amt num ${e.type === 'income' ? 'pos' : ''}`}>{e.type === 'income' ? '+' : ''}{money(eff(e))}</div></div>)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
