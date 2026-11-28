'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, makeFmt } from '@/lib/client';
import { balances } from '@/lib/balances';
import { toISO } from '@/lib/dates';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const PAL = { light: { accent: '#3347E0', ink: '#121826', muted: '#5B6475', line: '#E3E6EC', pos: '#0B8F5F', neg: '#C93A47', surface: '#fff' }, dark: { accent: '#8FA0FF', ink: '#E8ECF4', muted: '#98A2B5', line: '#252D3D', pos: '#4ADE9B', neg: '#FF7B86', surface: '#141A24' } };

export default function DataProvider({ children }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [theme, setThemeState] = useState('light');
  useEffect(() => { setThemeState(document.documentElement.dataset.theme || 'light'); }, []);
  const setTheme = (t) => { document.documentElement.dataset.theme = t; try { localStorage.setItem('ss-theme', t); } catch {} setThemeState(t); };

  const toast = useCallback((msg, kind = 'ok') => { const id = Math.random(); setToasts((t) => [...t, { id, msg, kind }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600); }, []);
  const reload = useCallback(async () => {
    try { const d = await api('/api/bootstrap'); setData(d); return d; }
    catch (e) { if (e.status === 401) router.replace('/login'); else toast(e.message, 'err'); }
  }, [router, toast]);

  useEffect(() => {
    (async () => {
      const d = await reload();
      if (d) { try { const r = await api('/api/recurring/run', { method: 'POST', body: { today: toISO(new Date()) } }); if (r.created) { await reload(); toast(`${r.created} autopay${r.created > 1 ? 's' : ''} posted`); } } catch {} }
    })();
  }, [reload, toast]);

  const value = useMemo(() => {
    if (!data) return { data: null, reload, toast, theme, setTheme };
    const f = makeFmt(data.user.currency);
    return { data, ...data, ...f, fmt: f, reload, toast, theme, setTheme, pal: PAL[theme] || PAL.light, bal: balances(data.people, data.expenses, data.ledger) };
  }, [data, reload, toast, theme]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.kind === 'err' ? 'err' : ''}`}>{t.msg}</div>)}</div>
    </Ctx.Provider>
  );
}
