'use client';
import { useEffect, useState } from 'react';
import { useApp } from './DataProvider';
import { Icon, Modal } from './ui';
import Dashboard from './Dashboard';
import Transactions from './Transactions';
import People from './People';
import Calendar from './Calendar';
import Budgets from './Budgets';
import Insights from './Insights';
import Reports from './Reports';
import Settings from './Settings';
import EntryModal from './EntryModal';

const NAV = [['dashboard', 'Home', 'home'], ['transactions', 'Activity', 'list'], ['people', 'People', 'users'], ['calendar', 'Calendar', 'cal'], ['budgets', 'Budgets', 'target'], ['insights', 'AI insights', 'spark'], ['reports', 'Statements', 'file'], ['settings', 'Settings', 'gear']];
const MOBILE = ['dashboard', 'transactions', 'insights', 'people'];

export default function Shell() {
  const { data, theme, setTheme, user } = useApp();
  const [view, setView] = useState('dashboard');
  const [entry, setEntry] = useState(null); // null closed, {} new, {...} edit/prefill
  const [more, setMore] = useState(false);
  useEffect(() => { const h = location.hash.slice(1); if (NAV.some((n) => n[0] === h)) setView(h); }, []);
  const go = (v) => { setView(v); setMore(false); history.replaceState(null, '', `#${v}`); window.scrollTo({ top: 0 }); };
  const openEntry = (e) => setEntry(e || {});
  if (!data) return <div className="main"><div className="skeleton" style={{ height: 40, width: 220, marginBottom: 20 }} /><div className="grid g4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 110 }} />)}</div></div>;
  const ThemeBtn = <button className="btn ghost sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}><Icon n={theme === 'dark' ? 'sun' : 'moon'} size={18} /></button>;
  return (
    <div className="app">
      <aside className="side" aria-label="Main navigation">
        <div className="brand"><div className="logo"><Icon n="spark" size={18} /></div>SpendSense</div>
        {NAV.map(([k, l, i]) => <button key={k} className={`nav ${view === k ? 'on' : ''}`} onClick={() => go(k)} aria-current={view === k ? 'page' : undefined}><Icon n={i} />{l}</button>)}
        <div style={{ flex: 1 }} />
        <div className="row between" style={{ padding: '8px 10px' }}><div className="small" style={{ minWidth: 0 }}><b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</b><span className="tiny muted">{theme === 'dark' ? 'Dark' : 'Light'} theme</span></div>{ThemeBtn}</div>
      </aside>
      <main className="main" id="main">
        <div className="row between noprint" style={{ marginBottom: 6, display: 'none' }} />
        {view === 'dashboard' && <Dashboard go={go} openEntry={openEntry} prefill={openEntry} />}
        {view === 'transactions' && <Transactions openEntry={openEntry} prefill={openEntry} />}
        {view === 'people' && <People />}
        {view === 'calendar' && <Calendar />}
        {view === 'budgets' && <Budgets />}
        {view === 'insights' && <Insights />}
        {view === 'reports' && <Reports />}
        {view === 'settings' && <Settings />}
      </main>
      <button className="fab noprint" onClick={() => openEntry()} aria-label="Add transaction"><Icon n="plus" /><span>Add</span></button>
      <nav className="tabs noprint" aria-label="Main navigation">
        {NAV.filter((n) => MOBILE.includes(n[0])).map(([k, l, i]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => go(k)}><Icon n={i} />{l.replace('AI insights', 'AI')}</button>)}
        <button className={!MOBILE.includes(view) ? 'on' : ''} onClick={() => setMore(true)}><Icon n="more" />More</button>
      </nav>
      {more && <Modal title="More" onClose={() => setMore(false)}><div className="gap" style={{ gap: 6 }}>{NAV.filter((n) => !MOBILE.includes(n[0])).map(([k, l, i]) => <button key={k} className="nav" onClick={() => go(k)}><Icon n={i} />{l}</button>)}<button className="nav" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><Icon n={theme === 'dark' ? 'sun' : 'moon'} />{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button></div></Modal>}
      {entry && <EntryModal key={entry._id || JSON.stringify(entry).length} entry={entry._id || entry.amount ? entry : null} onClose={() => setEntry(null)} />}
    </div>
  );
}
