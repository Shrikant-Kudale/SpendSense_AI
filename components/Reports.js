'use client';
import { useState } from 'react';
import { useApp } from './DataProvider';
import { Field, Icon, Seg, Spinner } from './ui';
import { api, fmtDate } from '@/lib/client';
import { addMonths, monthKey, monthRange, toISO, fyStart, addDays } from '@/lib/dates';

const n2 = (n) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
export function Statement({ st }) {
  const nar = st.narrative; const cur = st.holder.currency;
  return (
    <div className="stmt" id="statement">
      <div className="hd" style={{ background: st.accent }}><div><div style={{ fontSize: 20, fontWeight: 700 }}>SpendSense AI</div><div style={{ opacity: .85 }}>Statement of Account</div></div><div style={{ textAlign: 'right', fontSize: 12 }}><div>Statement No: {st.statementId}</div><div>Generated: {fmtDate(st.generatedOn, { day: 'numeric', month: 'short', year: 'numeric' })}</div><div>Period: {fmtDate(st.from, { day: 'numeric', month: 'short', year: 'numeric' })} – {fmtDate(st.to, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div></div>
      <div className="bd">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><div><b style={{ fontSize: 15 }}>{st.holder.name.toUpperCase()}</b><div style={{ color: '#6B7280' }}>Customer ID {st.holder.customerId} · Account XXXX XXXX {st.holder.accountNo.slice(-4)}</div><div style={{ color: '#6B7280' }}>{st.holder.email}</div></div><div style={{ color: '#6B7280', textAlign: 'right' }}>Currency {cur}<br />{st.summary.count} transactions · {st.days} days</div></div>
        <div className="box">{[['Opening balance', st.summary.opening], ['Total credits', st.summary.credits], ['Total debits', st.summary.debits], ['Closing balance', st.summary.closing]].map(([l, v]) => <div key={l}><small>{l}</small><b>{n2(v)}</b></div>)}</div>
        <div><div style={{ color: st.accent, fontWeight: 700, marginBottom: 4 }}>Analyst notes · {nar.provider === 'local' ? 'computed' : 'AI-generated'}</div><b>{nar.headline}</b><p style={{ margin: '4px 0 8px' }}>{nar.summary}</p>
          {[['Highlights', nar.highlights], ['Recommendations', nar.recommendations]].map(([t, a]) => a.length > 0 && <div key={t}><b>{t}</b><ul style={{ margin: '2px 0 8px', paddingLeft: 18 }}>{a.map((x, i) => <li key={i}>{x}</li>)}</ul></div>)}{nar.outlook && <i>Outlook: {nar.outlook}</i>}</div>
        <div className="scroll-x"><table><thead><tr><th>Category</th><th className="r">Amount ({cur})</th><th className="r">Share</th></tr></thead><tbody>{st.categories.map((c) => <tr key={c.name}><td>{c.name}</td><td className="r">{n2(c.value)}</td><td className="r">{c.pct}%</td></tr>)}</tbody></table></div>
        <div className="scroll-x"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th className="r">Debit</th><th className="r">Credit</th><th className="r">Balance</th></tr></thead><tbody>
          <tr style={{ fontWeight: 700 }}><td>{fmtDate(st.from)}</td><td>Opening balance</td><td /><td /><td /><td className="r">{n2(st.summary.opening)}</td></tr>
          {st.lines.map((l, i) => <tr key={i}><td>{fmtDate(l.date)}</td><td>{l.description}</td><td>{l.category}</td><td className="r">{l.debit ? n2(l.debit) : ''}</td><td className="r">{l.credit ? n2(l.credit) : ''}</td><td className="r">{n2(l.balance)}</td></tr>)}
          <tr style={{ fontWeight: 700 }}><td>{fmtDate(st.to)}</td><td>Closing balance</td><td /><td className="r">{n2(st.summary.debits)}</td><td className="r">{n2(st.summary.credits)}</td><td className="r">{n2(st.summary.closing)}</td></tr></tbody></table></div>
      </div>
      <div className="ft">Computer-generated statement from SpendSense AI. Figures reflect data recorded by the account holder; AI commentary is informational, not financial advice. · {st.statementId}</div>
    </div>
  );
}
export default function Reports() {
  const { toast } = useApp();
  const today = toISO(new Date()), tm = monthKey(today);
  const presets = { month: [monthRange(tm).from, today], last: (() => { const r = monthRange(addMonths(tm, -1)); return [r.from, r.to]; })(), q: [addDays(today, -89), today], fy: [fyStart(today), today], custom: null };
  const [p, setP] = useState('month'); const [range, setRange] = useState({ from: presets.month[0], to: today });
  const [st, setSt] = useState(null); const [busy, setBusy] = useState(false);
  const pick = (v) => { setP(v); if (presets[v]) setRange({ from: presets[v][0], to: presets[v][1] }); };
  async function gen() { setBusy(true); setSt(null); try { setSt(await api('/api/ai/report', { method: 'POST', body: range })); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } }
  async function pdf() { try { const m = await import('@/lib/pdf'); await m.downloadStatementPDF(st); } catch (e) { toast('Could not create the PDF: ' + e.message, 'err'); } }
  const q = `from=${range.from}&to=${range.to}`;
  return (
    <div className="gap">
      <div className="top noprint" style={{ marginBottom: 0 }}><div><h1>Statements & reports</h1><div className="muted">AI-written statements in a bank-statement layout, unique to your account.</div></div></div>
      <div className="card noprint gap">
        <Seg value={p} onChange={pick} options={[['month', 'This month'], ['last', 'Last month'], ['q', 'Last 90 days'], ['fy', 'This financial year'], ['custom', 'Custom']]} />
        <div className="row wrap"><Field label="From"><input className="input" type="date" value={range.from} onChange={(e) => { setP('custom'); setRange({ ...range, from: e.target.value }); }} /></Field><Field label="To"><input className="input" type="date" value={range.to} onChange={(e) => { setP('custom'); setRange({ ...range, to: e.target.value }); }} /></Field><div style={{ alignSelf: 'end' }}><button className="btn primary" onClick={gen} disabled={busy}>{busy ? 'Writing statement…' : 'Generate statement'}</button></div></div>
      </div>
      {busy && <div className="card" style={{ textAlign: 'center', padding: 40 }}><Spinner /><div className="muted small mt">The AI analyst is reading your transactions…</div></div>}
      {st && <>
        <div className="row wrap noprint"><button className="btn primary" onClick={pdf}><Icon n="down" size={16} /> Download PDF</button><a className="btn" href={`/api/export?format=csv&${q}`}>CSV</a><a className="btn" href={`/api/export?format=json&${q}`}>JSON</a><button className="btn" onClick={() => window.print()}>Print</button></div>
        <Statement st={st} />
      </>}
    </div>
  );
}
