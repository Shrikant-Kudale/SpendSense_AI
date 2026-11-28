'use client';
import { useMemo, useState } from 'react';
import { useApp } from './DataProvider';
import { CatIcon, Empty, Field, Icon, Modal, Seg } from './ui';
import { api, fmtDate } from '@/lib/client';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, FREQUENCIES } from '@/lib/constants';
import { addMonths, monthKey, monthLabel, parseISO, toISO, pad, addDays } from '@/lib/dates';
import { occurrences } from '@/lib/recurrence';
import { eff } from '@/lib/stats';

function RecurringForm({ item, onClose }) {
  const { reload, toast } = useApp();
  const [f, setF] = useState({ title: item?.title || '', amount: item?.amount || '', type: item?.type || 'expense', category: item?.category || 'Bills & Utilities', frequency: item?.frequency || 'monthly', startDate: item?.startDate || toISO(new Date()), endDate: item?.endDate || '', autopay: item ? item.autopay : true, active: item ? item.active : true });
  const [err, setErr] = useState('');
  const cats = f.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  async function save(e) { e.preventDefault(); try { const body = { ...f, amount: Number(f.amount), endDate: f.endDate || null }; if (item) await api(`/api/recurring/${item._id}`, { method: 'PUT', body }); else await api('/api/recurring', { method: 'POST', body }); await api('/api/recurring/run', { method: 'POST', body: { today: toISO(new Date()) } }); await reload(); toast(item ? 'Schedule updated' : 'Autopay scheduled'); onClose(); } catch (er) { setErr(er.message); } }
  return (
    <Modal title={item ? 'Edit recurring item' : 'Schedule recurring payment'} onClose={onClose}>
      <form className="gap" onSubmit={save}>
        <Seg value={f.type} onChange={(v) => setF({ ...f, type: v, category: v === 'income' ? 'Salary' : 'Bills & Utilities' })} options={[['expense', 'Payment'], ['income', 'Income']]} />
        <Field label="Title"><input className="input" autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Rent, Netflix, SIP, Salary…" required maxLength={80} /></Field>
        <div className="grid g2"><Field label="Amount"><input className="input" type="number" step="0.01" min="0" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required /></Field><Field label="Repeats"><select className="select" value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })}>{FREQUENCIES.map((x) => <option key={x}>{x}</option>)}</select></Field></div>
        <div className="grid g2"><Field label="First date"><input className="input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} required /></Field><Field label="End date (optional)"><input className="input" type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field></div>
        <Field label="Category"><select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{cats.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <label className="row small"><input type="checkbox" checked={f.autopay} onChange={(e) => setF({ ...f, autopay: e.target.checked })} /> Post automatically on the due date (autopay)</label>
        {err && <div className="small neg">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Save</button></div>
      </form>
    </Modal>
  );
}
export default function Calendar() {
  const { expenses, recurring, money, reload, toast } = useApp();
  const today = toISO(new Date());
  const [mk, setMk] = useState(monthKey(today)); const [sel, setSel] = useState(today); const [modal, setModal] = useState(null);
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1), start = first.getDay(), dim = new Date(y, m, 0).getDate();
  const cells = useMemo(() => Array.from({ length: Math.ceil((start + dim) / 7) * 7 }, (_, i) => { const d = i - start + 1; return d >= 1 && d <= dim ? `${mk}-${pad(d)}` : null; }), [mk, start, dim]);
  const spendBy = useMemo(() => { const o = {}; expenses.forEach((e) => { if (e.type === 'expense' && e.date.startsWith(mk)) o[e.date] = (o[e.date] || 0) + eff(e); }); return o; }, [expenses, mk]);
  const dueBy = useMemo(() => { const o = {}; const to = `${mk}-31`; recurring.forEach((r) => occurrences(r, `${mk}-01`, to).forEach((d) => { if (d.startsWith(mk)) (o[d] ||= []).push(r); })); return o; }, [recurring, mk]);
  const dayTx = expenses.filter((e) => e.date === sel);
  const next30 = recurring.flatMap((r) => occurrences(r, today, addDays(today, 30)).map((d) => ({ d, r }))).sort((a, b) => a.d.localeCompare(b.d));
  const dueTotal = next30.filter((x) => x.r.type === 'expense').reduce((s, x) => s + x.r.amount, 0);
  async function del(r) { if (!confirm(`Delete “${r.title}”? Past posted transactions stay.`)) return; try { await api(`/api/recurring/${r._id}`, { method: 'DELETE' }); await reload(); toast('Schedule deleted'); } catch (e) { toast(e.message, 'err'); } }
  async function toggle(r) { try { await api(`/api/recurring/${r._id}`, { method: 'PUT', body: { ...r, active: !r.active } }); await reload(); } catch (e) { toast(e.message, 'err'); } }
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>Calendar & autopays</h1><div className="muted">{next30.length ? `${money(dueTotal, false)} due in the next 30 days` : 'Schedule rent, subscriptions, EMIs and salary.'}</div></div><button className="btn primary" onClick={() => setModal({})}><Icon n="plus" size={16} /> Schedule</button></div>
      <div className="grid g21">
        <div className="card">
          <div className="row between" style={{ marginBottom: 10 }}><button className="btn sm" onClick={() => setMk(addMonths(mk, -1))} aria-label="Previous month"><Icon n="chevl" size={16} /></button><h2>{monthLabel(mk)}</h2><button className="btn sm" onClick={() => setMk(addMonths(mk, 1))} aria-label="Next month"><Icon n="chev" size={16} /></button></div>
          <div className="cal">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="h">{d}</div>)}
            {cells.map((d, i) => d ? <button key={i} className={`day ${d === today ? 'today' : ''} ${d === sel ? 'sel' : ''}`} onClick={() => setSel(d)} aria-label={fmtDate(d)}><b>{Number(d.slice(8))}</b>{spendBy[d] > 0 && <span className="s">−{money(spendBy[d], false)}</span>}{dueBy[d]?.slice(0, 2).map((r) => <span key={r._id} className="d">⏰ {r.title}</span>)}</button> : <div key={i} className="day out" style={{ visibility: 'hidden' }} />)}
          </div>
        </div>
        <div className="card"><h2 style={{ marginBottom: 8 }}>{fmtDate(sel, { weekday: 'short', day: 'numeric', month: 'long' })}</h2>
          {(dueBy[sel] || []).map((r) => <div key={r._id} className="tx"><CatIcon name={r.category} /><div className="grow"><div style={{ fontWeight: 600 }}>{r.title}</div><div className="tiny muted">Due · {r.frequency}</div></div><div className="amt num">{money(r.amount, false)}</div></div>)}
          {dayTx.map((e) => <div key={e._id} className="tx"><CatIcon name={e.category} /><div className="grow"><div style={{ fontWeight: 600 }}>{e.description}</div><div className="tiny muted">{e.category}</div></div><div className={`amt num ${e.type === 'income' ? 'pos' : ''}`}>{e.type === 'income' ? '+' : '−'}{money(eff(e))}</div></div>)}
          {!dayTx.length && !(dueBy[sel] || []).length && <Empty title="Nothing on this day" text="No transactions or payments due." />}
        </div>
      </div>
      <div className="card"><div className="card-h"><h2>Recurring & autopays</h2></div>
        {!recurring.length ? <Empty title="No schedules yet" text="Add rent, Netflix, SIPs or salary once — they post automatically." action={<button className="btn primary" onClick={() => setModal({})}>Schedule one</button>} /> : recurring.map((r) => (
          <div key={r._id} className="tx" style={{ opacity: r.active ? 1 : 0.55 }}>
            <CatIcon name={r.category} /><div className="grow"><div style={{ fontWeight: 600 }}>{r.title} {r.autopay && <span className="badge">autopay</span>}</div><div className="tiny muted">{r.frequency} · next {fmtDate(r.nextDate, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
            <div className={`amt num ${r.type === 'income' ? 'pos' : ''}`}>{r.type === 'income' ? '+' : ''}{money(r.amount, false)}</div>
            <div className="row" style={{ gap: 2 }}><button className="btn sm ghost" onClick={() => toggle(r)}>{r.active ? 'Pause' : 'Resume'}</button><button className="btn sm ghost" onClick={() => setModal({ r })} aria-label={`Edit ${r.title}`}><Icon n="edit" size={16} /></button><button className="btn sm ghost" onClick={() => del(r)} aria-label={`Delete ${r.title}`}><Icon n="trash" size={16} /></button></div>
          </div>))}
      </div>
      {modal && <RecurringForm item={modal.r} onClose={() => setModal(null)} />}
    </div>
  );
}
