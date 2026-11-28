'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from './DataProvider';
import { ForecastChart } from './charts';
import { Empty, Icon, Spinner } from './ui';
import { api, fmtDate } from '@/lib/client';

const SUGGEST = ['What was my last month spend?', 'Which category am I overspending on?', 'Who owes me money?', 'How much did I spend on food this month?', 'What autopays are coming up?'];
export default function Insights() {
  const { money, toast } = useApp();
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: 'Ask me anything about your money — for example “What was my last month spend?”' }]);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [fc, setFc] = useState(null); const end = useRef(null);
  useEffect(() => { api('/api/forecast').then(setFc).catch((e) => toast(e.message, 'err')); }, [toast]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs, busy]);
  async function ask(q) {
    q = (q ?? text).trim(); if (!q || busy) return; setText('');
    const history = msgs.filter((m, i) => i > 0);
    setMsgs((m) => [...m, { role: 'user', content: q }]); setBusy(true);
    try { const r = await api('/api/ai/chat', { method: 'POST', body: { message: q, history } }); setMsgs((m) => [...m, { role: 'assistant', content: r.answer, provider: r.provider }]); }
    catch (e) { setMsgs((m) => [...m, { role: 'assistant', content: e.message }]); } finally { setBusy(false); }
  }
  const chart = fc ? [...(fc.series || []).map((s) => ({ date: s.date, actual: s.value })), ...(fc.series?.length ? [{ date: fc.series[fc.series.length - 1].date, actual: fc.series[fc.series.length - 1].value, forecast: fc.series[fc.series.length - 1].value }] : []), ...(fc.forecast || []).map((s) => ({ date: s.date, forecast: s.value }))].filter((d, i, a) => a.findIndex((x) => x.date === d.date && x.actual === d.actual && x.forecast === d.forecast) === i) : [];
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>AI insights</h1><div className="muted">Chat with your data and see what the models predict.</div></div></div>
      <div className="grid g2">
        <div className="card"><div className="card-h"><h2>Ask your money</h2></div>
          <div className="chat" aria-live="polite">{msgs.map((m, i) => <div key={i} className={`msg ${m.role === 'user' ? 'u' : 'a'}`}>{m.content}{m.provider === 'local' && <div className="tiny muted" style={{ marginTop: 4 }}>Answered from your numbers (AI model unreachable)</div>}</div>)}{busy && <div className="msg a"><Spinner /></div>}<div ref={end} /></div>
          <div className="row wrap" style={{ margin: '10px 0' }}>{SUGGEST.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); ask(); }}><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about spending, budgets, people…" maxLength={500} aria-label="Question" /><button className="btn primary" disabled={busy || !text.trim()} aria-label="Send"><Icon n="send" size={16} /></button></form>
        </div>
        <div className="card"><div className="card-h"><h2>Next 30 days forecast</h2>{fc?.best && <span className="badge">{fc.enough ? `Best: ${fc.best}` : 'Average'}</span>}</div>
          {!fc ? <div className="skeleton" style={{ height: 260 }} /> : !fc.series ? <Empty title="No data yet" text={fc.message} /> : <>
            <div className="num" style={{ fontSize: 28, fontWeight: 700 }}>{money(fc.next30, false)}</div><div className="small muted" style={{ marginBottom: 8 }}>{fc.enough ? `Projected spend over the next 30 days using ${fc.ensembleOf.join(' + ')}` : fc.message}</div>
            <ForecastChart data={chart} />
          </>}
        </div>
      </div>
      {fc?.enough && <div className="grid g2">
        <div className="card"><div className="card-h"><h2>Model comparison</h2><span className="tiny muted">Backtest on last {fc.backtestDays} days</span></div>
          <div className="scroll-x"><table className="t"><thead><tr><th>Model</th><th className="r">MAE</th><th className="r">RMSE</th><th className="r">Next 30d</th></tr></thead><tbody>{fc.models.map((m, i) => <tr key={m.name}><td>{m.name} {i === 0 && <span className="badge">best</span>}</td><td className="r num">{money(m.mae)}</td><td className="r num">{money(m.rmse)}</td><td className="r num">{money(m.next30, false)}</td></tr>)}</tbody></table></div>
          <div className="tiny muted mt">Models are trained in-app on your daily spend (weekday, day-of-month, lags, rolling averages). Lower error is better; the top two are averaged for the forecast above.</div></div>
        <div className="card"><div className="card-h"><h2>Projected by category</h2></div>
          {fc.categoryProjection.map((c) => <div key={c.name} className="row between small" style={{ padding: '6px 0' }}><span>{c.name}</span><b className="num">{money(c.projected, false)}</b></div>)}
          <div className="card-h mt"><h2>Unusual spends</h2></div>
          {fc.anomalies.length ? fc.anomalies.map((a) => <div key={a.id} className="tx"><div className="grow"><div style={{ fontWeight: 600 }}>{a.description}</div><div className="tiny muted">{fmtDate(a.date)} · {a.category} · typical {money(a.typical, false)}</div></div><div className="amt num neg">{money(a.amount, false)}</div></div>) : <div className="small muted">Nothing out of the ordinary in the last 4 months.</div>}
        </div>
      </div>}
    </div>
  );
}
