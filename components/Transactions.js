'use client';
import { useMemo, useState } from 'react';
import { useApp } from './DataProvider';
import { CatIcon, Empty, Icon, Seg } from './ui';
import QuickAdd from './QuickAdd';
import { api, fmtDate } from '@/lib/client';
import { CATEGORIES } from '@/lib/constants';
import { eff } from '@/lib/stats';

export default function Transactions({ openEntry, prefill }) {
  const { expenses, money, reload, toast } = useApp();
  const [q, setQ] = useState(''), [type, setType] = useState('all'), [cat, setCat] = useState('all'), [month, setMonth] = useState('all'), [limit, setLimit] = useState(40);
  const months = useMemo(() => [...new Set(expenses.map((e) => e.date.slice(0, 7)))].sort().reverse(), [expenses]);
  const rows = useMemo(() => expenses.filter((e) => (type === 'all' || e.type === type) && (cat === 'all' || e.category === cat) && (month === 'all' || e.date.startsWith(month)) && (!q || `${e.description} ${e.notes} ${e.category}`.toLowerCase().includes(q.toLowerCase()))), [expenses, q, type, cat, month]);
  async function del(e) { if (!confirm(`Delete “${e.description}”?`)) return; try { await api(`/api/expenses/${e._id}`, { method: 'DELETE' }); await reload(); toast('Transaction deleted'); } catch (er) { toast(er.message, 'err'); } }
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>Transactions</h1><div className="muted">{rows.length} of {expenses.length} shown</div></div>
        <div className="row"><a className="btn" href="/api/export?format=csv"><Icon n="down" size={16} /> CSV</a><button className="btn primary" onClick={() => openEntry()}><Icon n="plus" size={16} /> Add</button></div></div>
      <QuickAdd onEntry={prefill} />
      <div className="card">
        <div className="row wrap" style={{ marginBottom: 12 }}>
          <input className="input" style={{ maxWidth: 260 }} placeholder="Search description or notes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search transactions" />
          <Seg value={type} onChange={setType} options={[['all', 'All'], ['expense', 'Spent'], ['income', 'Income']]} />
          <select className="select" style={{ maxWidth: 190 }} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}</select>
          <select className="select" style={{ maxWidth: 150 }} value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month"><option value="all">All time</option>{months.map((m) => <option key={m} value={m}>{m}</option>)}</select>
        </div>
        {!rows.length ? <Empty title={expenses.length ? 'No matches' : 'No transactions yet'} text={expenses.length ? 'Try clearing the filters.' : 'Add one above or tap the + button.'} /> : rows.slice(0, limit).map((e) => (
          <div key={e._id} className="tx">
            <CatIcon name={e.category} />
            <div className="grow"><div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description}</div>
              <div className="tiny muted">{fmtDate(e.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {e.category} · {e.method}{e.source === 'ingest' && ' · from alert'}{e.source === 'recurring' && ' · autopay'}</div>
              {e.participants && <div className="tiny" style={{ marginTop: 2 }}><span className="badge">Split {e.participants.length}-way</span> <span className="muted">{e.participants.filter((p) => p.personId !== 'me').map((p) => `${p.name} ${money(p.amount)}`).join(', ')}{e.paidBy !== 'me' && ' · paid by someone else'}</span></div>}
            </div>
            <div className="amt"><div className={`num ${e.type === 'income' ? 'pos' : ''}`}>{e.type === 'income' ? '+' : '−'}{money(eff(e))}</div>{e.participants && <div className="tiny muted">of {money(e.amount)}</div>}</div>
            <div className="row" style={{ gap: 2 }}><button className="btn ghost sm" onClick={() => openEntry(e)} aria-label={`Edit ${e.description}`}><Icon n="edit" size={16} /></button><button className="btn ghost sm" onClick={() => del(e)} aria-label={`Delete ${e.description}`}><Icon n="trash" size={16} /></button></div>
          </div>
        ))}
        {rows.length > limit && <div style={{ textAlign: 'center', marginTop: 12 }}><button className="btn" onClick={() => setLimit(limit + 40)}>Show more</button></div>}
      </div>
    </div>
  );
}
