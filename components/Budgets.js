'use client';
import { useState } from 'react';
import { useApp } from './DataProvider';
import { CatIcon, Empty, Field, Icon, Modal } from './ui';
import { api } from '@/lib/client';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import { byCategory, inRange } from '@/lib/stats';
import { monthKey, monthRange, toISO } from '@/lib/dates';

export default function Budgets() {
  const { budgets, expenses, money, reload, toast } = useApp();
  const [modal, setModal] = useState(null); const [err, setErr] = useState('');
  const today = toISO(new Date()), mk = monthKey(today), r = monthRange(mk);
  const dayN = Number(today.slice(8)), dim = Number(r.to.slice(8));
  const spent = byCategory(inRange(expenses, r.from, today));
  const free = EXPENSE_CATEGORIES.filter((c) => !budgets.some((b) => b.category === c));
  const [f, setF] = useState({ category: '', limit: '' });
  async function save(e) { e.preventDefault(); setErr(''); try { if (modal.b) await api(`/api/budgets/${modal.b._id}`, { method: 'PUT', body: { limit: Number(f.limit) } }); else await api('/api/budgets', { method: 'POST', body: { category: f.category || free[0], limit: Number(f.limit) } }); await reload(); toast('Budget saved'); setModal(null); } catch (er) { setErr(er.message); } }
  async function del(b) { if (!confirm(`Delete the ${b.category} budget?`)) return; try { await api(`/api/budgets/${b._id}`, { method: 'DELETE' }); await reload(); toast('Budget deleted'); } catch (e) { toast(e.message, 'err'); } }
  const open = (b) => { setErr(''); setF({ category: b?.category || free[0] || '', limit: b?.limit || '' }); setModal({ b }); };
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>Budgets</h1><div className="muted">Monthly limits, tracked month-to-date with a projection.</div></div><button className="btn primary" disabled={!free.length} onClick={() => open()}><Icon n="plus" size={16} /> Add budget</button></div>
      {!budgets.length ? <div className="card"><Empty title="No budgets yet" text="Pick a category and a monthly limit — we’ll warn you as you approach it." action={<button className="btn primary" onClick={() => open()}>Add budget</button>} /></div> : (
        <div className="grid g2">{budgets.map((b) => { const s = spent.find((c) => c.name === b.category)?.value || 0, p = s / b.limit, proj = (s / Math.max(1, dayN)) * dim; return (
          <div key={b._id} className="card gap" style={{ gap: 10 }}>
            <div className="row"><CatIcon name={b.category} /><div className="grow"><div style={{ fontWeight: 700 }}>{b.category}</div><div className="tiny muted">Limit {money(b.limit, false)} / month</div></div><button className="btn ghost sm" onClick={() => open(b)} aria-label={`Edit ${b.category} budget`}><Icon n="edit" size={16} /></button><button className="btn ghost sm" onClick={() => del(b)} aria-label={`Delete ${b.category} budget`}><Icon n="trash" size={16} /></button></div>
            <div className="row between"><span className="num" style={{ fontSize: 22, fontWeight: 700 }}>{money(s, false)}</span><span className={`small ${p > 1 ? 'neg' : 'muted'}`}>{Math.round(p * 100)}% used</span></div>
            <div className="bar"><i style={{ width: `${Math.min(100, p * 100)}%`, background: p > 1 ? 'var(--neg)' : p > 0.8 ? 'var(--warn)' : 'var(--accent)' }} /></div>
            <div className="small muted">{p > 1 ? `Over by ${money(s - b.limit, false)}.` : `${money(b.limit - s, false)} left.`} At this pace you’ll reach <b className={proj > b.limit ? 'neg' : ''}>{money(proj, false)}</b> by month-end.</div>
          </div>); })}</div>
      )}
      {modal && <Modal title={modal.b ? `Edit ${modal.b.category} budget` : 'Add budget'} onClose={() => setModal(null)}><form className="gap" onSubmit={save}>
        {!modal.b && <Field label="Category"><select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{free.map((c) => <option key={c}>{c}</option>)}</select></Field>}
        <Field label="Monthly limit"><input className="input" type="number" min="1" step="1" autoFocus value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} required /></Field>
        {err && <div className="small neg">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary">Save</button></div></form></Modal>}
    </div>
  );
}
