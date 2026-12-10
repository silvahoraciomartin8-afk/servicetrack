"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from "recharts";

export type MonthlyPoint = { month: string; income: number; jobs: number; accepted: number; rejected: number };

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const label = (m: string) => MONTHS[Number(m.slice(5, 7)) - 1];

const axis = { fontSize: 12, fill: "var(--muted)" };
const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 12,
  color: "var(--text)",
};

function compact(n: number) {
  return new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function IncomeChart({ data, currency }: { data: MonthlyPoint[]; currency: string }) {
  const fmt = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data.map((d) => ({ ...d, label: label(d.month) }))} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f74ff" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#2f74ff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={compact} width={48} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [fmt(Number(v)), "Ingresos"]} labelStyle={{ fontWeight: 600 }} />
        <Area type="monotone" dataKey="income" stroke="#1a56f5" strokeWidth={2.5} fill="url(#incomeFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function JobsChart({ data }: { data: MonthlyPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data.map((d) => ({ ...d, label: label(d.month) }))} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--border)", opacity: 0.4 }} formatter={(v) => [v, "Trabajos"]} />
        <Bar dataKey="jobs" fill="#13233d" className="dark:fill-[#5998ff]" radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function QuotesChart({ data }: { data: MonthlyPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data.map((d) => ({ ...d, label: label(d.month) }))} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--border)", opacity: 0.4 }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="accepted" name="Aceptados" fill="#1a56f5" radius={[6, 6, 0, 0]} maxBarSize={22} />
        <Bar dataKey="rejected" name="Rechazados" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
