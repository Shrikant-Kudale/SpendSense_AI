'use client';
import { useState } from 'react';
import { useApp } from './DataProvider';
import { Avatar, Empty, Field, Icon, Modal } from './ui';
import { api, fmtDate } from '@/lib/client';
import { sum } from '@/lib/stats';
import { toISO } from '@/lib/dates';

const COLORS = ['#6366F1', '#EC4899', '#14B8A6', '#F59E0B', '#8B5CF6', '#EF4444', '#0EA5E9', '#22C55E'];
const RELATIONS = ['Family', 'Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Roommate', 'Colleague', 'Other'];

function PersonForm({ person, onClose }) {
  const { reload, toast } = useApp();
  const [f, setF] = useState({ name: person?.name || '', relation: person?.relation || 'Friend', phone: person?.phone || '', color: person?.color || COLORS[Math.floor(Math.random() * COLORS.length)] });
  const [err, setErr] = useState('');
  async function save(e) { e.preventDefault(); try { if (person) await api(`/api/people/${person._id}`, { method: 'PUT', body: f }); else await api('/api/people', { method: 'POST', body: f }); await reload(); toast(person ? 'Person updated' : `${f.name} added`); onClose(); } catch (er) { setErr(er.message); } }
  return (
    <Modal title={person ? 'Edit person' : 'Add person'} onClose={onClose}>
      <form className="gap" onSubmit={save}>
        <Field label="Name"><input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={40} /></Field>
        <div className="grid g2"><Field label="Relation"><select className="select" value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })}>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select></Field><Field label="Phone (optional)"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field></div>
        <Field label="Colour"><div className="row wrap">{COLORS.map((c) => <button type="button" key={c} onClick={() => setF({ ...f, color: c })} aria-label={`Colour ${c}`} style={{ width: 30, height: 30, borderRadius: '50%', background: c, border: f.color === c ? '3px solid var(--ink)' : '3px solid transparent', cursor: 'pointer' }} />)}</div></Field>
        {err && <div className="small neg">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Save</button></div>
      </form>
    </Modal>
  );
}
function MoneyForm({ person, direction, suggested, onClose }) {
  const { reload, toast, money } = useApp();
  const [f, setF] = useState({ amount: suggested || '', note: '', date: toISO(new Date()) });
  const [err, setErr] = useState('');
  async function save(e) { e.preventDefault(); try { await api('/api/ledger', { method: 'POST', body: { ...f, personId: person._id, direction } }); await reload(); toast(direction === 'given' ? `Recorded ${money(Number(f.amount))} given to ${person.name}` : `Recorded ${money(Number(f.amount))} received from ${person.name}`); onClose(); } catch (er) { setErr(er.message); } }
  return (
    <Modal title={direction === 'given' ? `Give money to ${person.name}` : `Receive from ${person.name}`} onClose={onClose}>
      <form className="gap" onSubmit={save}>
        <div className="grid g2"><Field label="Amount"><input className="input" type="number" step="0.01" min="0" autoFocus value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required /></Field><Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field></div>
        <Field label="Note"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={direction === 'given' ? 'Loan, pocket money, advance…' : 'Repayment, share of dinner…'} /></Field>
        {err && <div className="small neg">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Save</button></div>
      </form>
    </Modal>
  );
}
function History({ person, onClose }) {
  const { expenses, ledger, money, reload, toast, bal } = useApp();
  const items = [
    ...expenses.filter((e) => e.participants?.some((p) => p.personId === person._id) || e.paidBy === person._id).map((e) => { const pp = e.participants.find((p) => p.personId === person._id), me = e.participants.find((p) => p.personId === 'me'); const paidByThem = e.paidBy === person._id; return { k: 'e' + e._id, date: e.date, title: e.description, sub: paidByThem ? 'They paid · your share' : `Split ${e.splitMode || ''} · their share`, amt: paidByThem ? -me.amount : pp?.amount || 0 }; }),
    ...ledger.filter((l) => l.personId === person._id).map((l) => ({ k: 'l' + l._id, id: l._id, date: l.date, title: l.direction === 'given' ? 'You gave' : 'You received', sub: l.note, amt: l.direction === 'given' ? l.amount : -l.amount, ledger: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  async function del(id) { if (!confirm('Delete this entry?')) return; try { await api(`/api/ledger/${id}`, { method: 'DELETE' }); await reload(); toast('Entry deleted'); } catch (e) { toast(e.message, 'err'); } }
  return (
    <Modal title={`${person.name} · history`} onClose={onClose} wide>
      <div className="muted small" style={{ marginBottom: 8 }}>Balance: <b className={bal[person._id] >= 0 ? 'pos' : 'neg'}>{bal[person._id] > 0 ? `${person.name} owes you ${money(bal[person._id])}` : bal[person._id] < 0 ? `You owe ${person.name} ${money(-bal[person._id])}` : 'Settled up'}</b></div>
      {!items.length ? <Empty title="No activity" text="Split an expense or record money given to see it here." /> : items.map((it) => <div key={it.k} className="tx"><div className="grow"><div style={{ fontWeight: 600 }}>{it.title}</div><div className="tiny muted">{fmtDate(it.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {it.sub}</div></div><div className={`amt num ${it.amt >= 0 ? '' : 'pos'}`}>{it.amt >= 0 ? '+' : '−'}{money(Math.abs(it.amt))}</div>{it.ledger && <button className="btn ghost sm" onClick={() => del(it.id)} aria-label="Delete entry"><Icon n="trash" size={16} /></button>}</div>)}
      <div className="tiny muted mt">Positive amounts increase what they owe you; green amounts reduce it.</div>
    </Modal>
  );
}
export default function People() {
  const { people, bal, money, reload, toast } = useApp();
  const [modal, setModal] = useState(null);
  const owed = sum(Object.values(bal).filter((v) => v > 0)), owe = sum(Object.values(bal).filter((v) => v < 0).map(Math.abs));
  async function remove(p) { if (!confirm(`Remove ${p.name}? Their money-given/received entries will be deleted; past split expenses keep their name.`)) return; try { await api(`/api/people/${p._id}`, { method: 'DELETE' }); await reload(); toast(`${p.name} removed`); } catch (e) { toast(e.message, 'err'); } }
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>People</h1><div className="muted">Family and friends you split with or lend to.</div></div><button className="btn primary" onClick={() => setModal({ t: 'person' })}><Icon n="plus" size={16} /> Add person</button></div>
      <div className="grid g3"><div className="card kpi"><div className="l">Owed to you</div><div className="v num pos">{money(owed, false)}</div></div><div className="card kpi"><div className="l">You owe</div><div className="v num neg">{money(owe, false)}</div></div><div className="card kpi"><div className="l">People tracked</div><div className="v num">{people.length}</div></div></div>
      {!people.length ? <div className="card"><Empty title="Add your first person" text="Add family or friends to split bills with them and track money you give or receive." action={<button className="btn primary" onClick={() => setModal({ t: 'person' })}>Add person</button>} /></div> : (
        <div className="grid g3">{people.map((p) => { const b = bal[p._id] || 0; return (
          <div key={p._id} className="card gap" style={{ gap: 12 }}>
            <div className="row"><Avatar name={p.name} color={p.color} /><div className="grow"><div style={{ fontWeight: 700 }}>{p.name}</div><div className="tiny muted">{p.relation}{p.phone && ` · ${p.phone}`}</div></div><button className="btn ghost sm" onClick={() => setModal({ t: 'person', p })} aria-label={`Edit ${p.name}`}><Icon n="edit" size={16} /></button><button className="btn ghost sm" onClick={() => remove(p)} aria-label={`Remove ${p.name}`}><Icon n="trash" size={16} /></button></div>
            <div><div className={`num ${b > 0 ? 'pos' : b < 0 ? 'neg' : 'muted'}`} style={{ fontSize: 24, fontWeight: 700 }}>{money(Math.abs(b))}</div><div className="small muted">{b > 0 ? 'owes you' : b < 0 ? 'you owe them' : 'all settled'}</div></div>
            <div className="row wrap"><button className="btn sm" onClick={() => setModal({ t: 'money', p, d: 'given' })}>Give</button><button className="btn sm" onClick={() => setModal({ t: 'money', p, d: 'received' })}>Receive</button>{b !== 0 && <button className="btn sm primary" onClick={() => setModal({ t: 'money', p, d: b > 0 ? 'received' : 'given', s: Math.abs(b) })}>Settle up</button>}<button className="btn sm ghost" onClick={() => setModal({ t: 'hist', p })}>History</button></div>
          </div>); })}</div>
      )}
      {modal?.t === 'person' && <PersonForm person={modal.p} onClose={() => setModal(null)} />}
      {modal?.t === 'money' && <MoneyForm person={modal.p} direction={modal.d} suggested={modal.s} onClose={() => setModal(null)} />}
      {modal?.t === 'hist' && <History person={modal.p} onClose={() => setModal(null)} />}
    </div>
  );
}
