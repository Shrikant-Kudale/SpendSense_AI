'use client';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import { catMeta } from '@/lib/constants';
import { useApp } from './DataProvider';
import { fmtDate } from '@/lib/client';

const tip = (pal) => ({ contentStyle: { background: pal.surface, border: `1px solid ${pal.line}`, borderRadius: 10, color: pal.ink, fontSize: 13 }, labelStyle: { color: pal.muted }, itemStyle: { color: pal.ink } });
export function CategoryDonut({ data, total }) {
  const { pal, money } = useApp();
  if (!data.length) return null;
  return (
    <div style={{ position: 'relative', height: 230 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">{data.map((d) => <Cell key={d.name} fill={catMeta(d.name).color} />)}</Pie><Tooltip {...tip(pal)} formatter={(v, n) => [money(v), n]} /></PieChart>
      </ResponsiveContainer>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}><div><div className="tiny muted">Spent</div><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{money(total, false)}</div></div></div>
    </div>
  );
}
export function DailyArea({ data }) {
  const { pal, money, compact } = useApp();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: -12, right: 6, top: 8 }}>
        <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={pal.accent} stopOpacity={0.35} /><stop offset="100%" stopColor={pal.accent} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke={pal.line} vertical={false} /><XAxis dataKey="date" tickFormatter={(d) => fmtDate(d)} tick={{ fill: pal.muted, fontSize: 11 }} minTickGap={28} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={compact} tick={{ fill: pal.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tip(pal)} labelFormatter={(d) => fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })} formatter={(v) => [money(v), 'Spent']} />
        <Area type="monotone" dataKey="value" stroke={pal.accent} strokeWidth={2} fill="url(#ga)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function MonthlyBars({ data }) {
  const { pal, money, compact } = useApp();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ left: -12, right: 6, top: 8 }} barGap={4}>
        <CartesianGrid stroke={pal.line} vertical={false} /><XAxis dataKey="label" tick={{ fill: pal.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={compact} tick={{ fill: pal.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tip(pal)} formatter={(v, n) => [money(v), n]} cursor={{ fill: pal.line, opacity: 0.4 }} /><Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="income" name="Income" fill={pal.pos} radius={[5, 5, 0, 0]} /><Bar dataKey="expense" name="Spent" fill={pal.accent} radius={[5, 5, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
export function ForecastChart({ data }) {
  const { pal, money, compact } = useApp();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: -12, right: 6, top: 8 }}>
        <CartesianGrid stroke={pal.line} vertical={false} /><XAxis dataKey="date" tickFormatter={(d) => fmtDate(d)} tick={{ fill: pal.muted, fontSize: 11 }} minTickGap={32} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={compact} tick={{ fill: pal.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tip(pal)} labelFormatter={(d) => fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })} formatter={(v, n) => [money(v), n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="actual" name="Actual" stroke={pal.accent} strokeWidth={2} dot={false} connectNulls={false} />
        <Line type="monotone" dataKey="forecast" name="ML forecast" stroke={pal.neg} strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
