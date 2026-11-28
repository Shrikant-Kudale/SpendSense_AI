'use client';
import { useMemo, useState } from 'react';
import { Modal, Field, Seg, Avatar } from './ui';
import { useApp } from './DataProvider';
import { api } from '@/lib/client';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, METHODS, guessCategory } from '@/lib/constants';
import { computeSplit } from '@/lib/split';
import { toISO } from '@/lib/dates';

const equalVals = (mode, n) => {
  if (mode === 'shares') return Array(n).fill(1);
  if (mode !== 'percent') return Array(n).fill('');
  const base = Math.floor((100 / n) * 100) / 100;
  return Array.from({ length: n }, (_, i) => (i === 0 ? Math.round((100 - base * (n - 1)) * 100) / 100 : base));
};

// `entry`: existing expense (edit) or AI prefill ({split:{participants,guests,mode,paidBy}}). `onClose(saved?)`
export default function EntryModal({ entry, onClose }) {
  const { people, money, reload, toast } = useApp();
  const editing = !!entry?._id;
  const [f, setF] = useState({ type: entry?.type || 'expense', amount: entry?.amount || '', description: entry?.description || '', category: entry?.category || '', date: entry?.date || toISO(new Date()), method: entry?.method || 'UPI', notes: entry?.notes || '' });
  const [catTouched, setCatTouched] = useState(!!entry?.category);
  const initSplit = () => {
    if (entry?.participants?.length) return { on: true, mode: entry.splitMode, paidBy: entry.paidBy || 'me', parts: entry.participants.map((p) => ({ personId: p.personId, name: p.name, value: p.value })) };
    if (entry?.split) {
      const s = entry.split, parts = [{ personId: 'me', name: 'You', value: '' }, ...s.participants.map((p) => ({ ...p })), ...Array.from({ length: s.guests || 0 }, (_, i) => ({ personId: 'guest', name: `Guest ${i + 1}`, value: '' }))];
      const vals = equalVals(s.mode, parts.length);
      if (s.mode === 'percent' && s.participants.every((p) => p.value > 0)) { const sum = s.participants.reduce((a, p) => a + p.value, 0); parts[0].value = Math.round((100 - sum) * 100) / 100; parts.slice(1).forEach((p) => (p.value = Number(p.value))); }
      else parts.forEach((p, i) => (p.value = vals[i]));
      return { on: true, mode: s.mode, paidBy: s.paidBy || 'me', parts };
    }
    return { on: false, mode: 'equal', paidBy: 'me', parts: [{ personId: 'me', name: 'You', value: '' }] };
  };
  const [sp, setSp] = useState(initSplit);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const cats = f.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const category = f.category && cats.includes(f.category) ? f.category : guessCategory(f.description, f.type);

  const reseed = (mode, parts) => { const v = equalVals(mode, parts.length); return parts.map((p, i) => ({ ...p, value: mode === 'exact' ? '' : v[i] })); };
  const setMode = (mode) => setSp((s) => ({ ...s, mode, parts: reseed(mode, s.parts) }));
  const addPart = (p) => setSp((s) => ({ ...s, parts: reseed(s.mode, [...s.parts, p]) }));
  const rmPart = (i) => setSp((s) => ({ ...s, parts: reseed(s.mode, s.parts.filter((_, j) => j !== i)) }));
  const setVal = (i, v) => setSp((s) => ({ ...s, parts: s.parts.map((p, j) => (j === i ? { ...p, value: v } : p)) }));
  const guestN = sp.parts.filter((p) => p.personId === 'guest').length;
  const remaining = people.filter((p) => !sp.parts.some((x) => x.personId === p._id));
  const toggleSplit = (on) => setSp((s) => ({ ...s, on, parts: on && s.parts.length < 2 ? reseed(s.mode, [...s.parts, ...(people[0] ? [{ personId: people[0]._id, name: people[0].name, value: '' }] : [{ personId: 'guest', name: 'Guest 1', value: '' }])]) : s.parts }));
  const calc = useMemo(() => (sp.on ? computeSplit(Number(f.amount), sp.mode, sp.parts) : null), [sp, f.amount]);

  async function suggest() {
    if (!f.description.trim()) return;
    try { const r = await api('/api/ai/categorize', { method: 'POST', body: { description: f.description, type: f.type } }); set('category', r.category); setCatTouched(true); } catch {}
  }
  async function submit(e) {
    e.preventDefault(); setErr('');
    if (!(Number(f.amount) > 0)) return setErr('Enter an amount greater than zero');
    if (sp.on && calc && !calc.ok) return setErr(calc.error);
    setBusy(true);
    try {
      const body = { ...f, amount: Number(f.amount), category, split: sp.on && f.type === 'expense' ? { mode: sp.mode, paidBy: sp.paidBy, participants: sp.parts.map((p) => ({ personId: p.personId, name: p.name, value: Number(p.value) || 0 })) } : undefined };
      if (editing) await api(`/api/expenses/${entry._id}`, { method: 'PUT', body }); else await api('/api/expenses', { method: 'POST', body });
      await reload(); toast(editing ? 'Changes saved' : f.type === 'income' ? 'Income added' : 'Expense added'); onClose(true);
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }

  return (
    <Modal title={editing ? 'Edit transaction' : 'Add transaction'} onClose={() => onClose(false)}>
      <form onSubmit={submit} className="gap">
        <Seg value={f.type} onChange={(v) => { set('type', v); setCatTouched(false); set('category', ''); if (v === 'income') setSp((s) => ({ ...s, on: false })); }} options={[['expense', 'Expense'], ['income', 'Income']]} />
        <div className="grid g2">
          <Field label="Amount"><input className="input" inputMode="decimal" type="number" step="0.01" min="0" autoFocus value={f.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0.00" required /></Field>
          <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => set('date', e.target.value)} required /></Field>
        </div>
        <Field label="Description"><input className="input" value={f.description} onChange={(e) => set('description', e.target.value)} onBlur={() => !catTouched && f.description && suggest()} placeholder={f.type === 'income' ? 'Salary, refund…' : 'Lunch, Uber, groceries…'} maxLength={120} /></Field>
        <div className="grid g2">
          <Field label="Category"><div className="row"><select className="select" value={category} onChange={(e) => { set('category', e.target.value); setCatTouched(true); }}>{cats.map((c) => <option key={c}>{c}</option>)}</select><button type="button" className="btn sm" onClick={suggest} title="Let AI pick a category">AI pick</button></div></Field>
          <Field label="Paid via"><select className="select" value={f.method} onChange={(e) => set('method', e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Notes (optional)"><input className="input" value={f.notes} onChange={(e) => set('notes', e.target.value)} maxLength={300} /></Field>

        {f.type === 'expense' && (
          <div className="card" style={{ boxShadow: 'none', background: 'var(--surface2)' }}>
            <div className="row between"><div><h3>Split this expense</h3><div className="tiny muted">Share the bill with people or guests</div></div>
              <label className="row small" style={{ cursor: 'pointer' }}><input type="checkbox" checked={sp.on} onChange={(e) => toggleSplit(e.target.checked)} /> Split</label></div>
            {sp.on && (
              <div className="gap mt">
                <Seg value={sp.mode} onChange={setMode} options={[['equal', 'Equally'], ['percent', 'By percentage'], ['shares', 'By shares'], ['exact', 'Exact amounts']]} />
                <Field label="Who paid the bill?"><select className="select" value={sp.paidBy} onChange={(e) => setSp((s) => ({ ...s, paidBy: e.target.value }))}><option value="me">You paid</option>{sp.parts.filter((p) => p.personId !== 'me' && p.personId !== 'guest').map((p) => <option key={p.personId} value={p.personId}>{p.name} paid</option>)}</select></Field>
                <div style={{ display: 'grid', gap: 8 }}>
                  {sp.parts.map((p, i) => (
                    <div key={i} className="row">
                      <Avatar name={p.name} size={30} color={p.personId === 'me' ? '#3347E0' : p.personId === 'guest' ? '#94A3B8' : people.find((x) => x._id === p.personId)?.color} />
                      <div className="grow small" style={{ fontWeight: 600 }}>{p.name}</div>
                      {sp.mode !== 'equal' && <input className="input" style={{ width: 96 }} type="number" step="0.01" min="0" value={p.value} onChange={(e) => setVal(i, e.target.value)} aria-label={`${p.name} ${sp.mode}`} placeholder={sp.mode === 'percent' ? '%' : sp.mode === 'shares' ? 'parts' : 'amt'} />}
                      <div className="small num" style={{ width: 82, textAlign: 'right', fontWeight: 700 }}>{calc?.ok ? money(calc.participants[i].amount) : '—'}</div>
                      {p.personId !== 'me' && sp.parts.length > 2 ? <button type="button" className="btn ghost sm" onClick={() => rmPart(i)} aria-label={`Remove ${p.name}`}>✕</button> : <span style={{ width: 34 }} />}
                    </div>
                  ))}
                </div>
                <div className="row wrap">
                  {remaining.map((p) => <button type="button" key={p._id} className="chip" onClick={() => addPart({ personId: p._id, name: p.name, value: '' })}>+ {p.name}</button>)}
                  <button type="button" className="chip" onClick={() => addPart({ personId: 'guest', name: `Guest ${guestN + 1}`, value: '' })}>+ Guest</button>
                </div>
                {!people.length && <div className="tiny muted">Tip: add family or friends under People to track who owes you.</div>}
                {calc && !calc.ok && f.amount ? <div className="small neg" role="alert">{calc.error}</div> : calc?.ok && <div className="small muted">Your share: <b className="num">{money(calc.participants[0]?.personId === 'me' ? calc.participants[0].amount : calc.participants.find((p) => p.personId === 'me')?.amount)}</b></div>}
              </div>
            )}
          </div>
        )}
        {err && <div className="small neg" role="alert">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => onClose(false)}>Cancel</button><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add transaction'}</button></div>
      </form>
    </Modal>
  );
}
