import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus, ChevronDown, Lock } from 'lucide-react';
import { useRole } from '../contexts/RoleContext';

// ── Mock data ────────────────────────────────────────────────────────────────

const PERIODS = ['Февраль 2026', 'Январь 2026', 'Декабрь 2025', 'Q1 2026'];

const monthlyRevenue = [
  { month: 'Авг', plan: 2500000, fact: 2100000 },
  { month: 'Сен', plan: 2700000, fact: 2650000 },
  { month: 'Окт', plan: 3000000, fact: 2900000 },
  { month: 'Ноя', plan: 3000000, fact: 3200000 },
  { month: 'Дек', plan: 3500000, fact: 3400000 },
  { month: 'Янв', plan: 2800000, fact: 2600000 },
  { month: 'Фев', plan: 3000000, fact: 1200000 },
];

const productData = [
  { name: 'КАСКО',              value: 34, amount: 408000,  color: '#1E4D8C' },
  { name: 'ОСАГО',              value: 18, amount: 216000,  color: '#2563EB' },
  { name: 'ДМС',                value: 22, amount: 264000,  color: '#3B82F6' },
  { name: 'Имущество',          value: 12, amount: 144000,  color: '#60A5FA' },
  { name: 'Страх. жизни',       value: 8,  amount: 96000,   color: '#93C5FD' },
  { name: 'КМС',                value: 6,  amount: 72000,   color: '#BFDBFE' },
];

const funnelData = [
  { stage: 'Входящий поток',    count: 108, converted: 108 },
  { stage: 'Квалификация',      count: 72,  converted: 72  },
  { stage: 'Работа с клиентом', count: 54,  converted: 54  },
  { stage: 'Возражения',        count: 36,  converted: 36  },
  { stage: 'Оформление',        count: 22,  converted: 22  },
  { stage: 'Постпродажа',       count: 14,  converted: 14  },
];

const managerData = [
  { name: 'Иванов А.',  fact: 380000,  plan: 600000, deals: 12, conversion: 68 },
  { name: 'Петрова М.', fact: 520000,  plan: 600000, deals: 17, conversion: 82 },
  { name: 'Сидоров К.', fact: 180000,  plan: 600000, deals: 7,  conversion: 45 },
  { name: 'Ким А.',     fact: 560000,  plan: 600000, deals: 19, conversion: 91 },
  { name: 'Жуков Д.',   fact: 160000,  plan: 600000, deals: 5,  conversion: 28 },
];

const sourceData = [
  { name: 'Сайт',          leads: 28, amount: 1240000 },
  { name: 'Рекомендация',  leads: 22, amount: 1080000 },
  { name: 'Звонок',        leads: 18, amount: 620000  },
  { name: 'WhatsApp',      leads: 14, amount: 380000  },
  { name: 'Партнёр',       leads: 12, amount: 980000  },
  { name: 'Выставка',      leads: 8,  amount: 560000  },
  { name: 'Email',         leads: 6,  amount: 240000  },
];

const kpiCards = [
  {
    label: 'Выручка (факт)',
    value: '1 200 000 ₸',
    plan: '3 000 000 ₸',
    pct: 40,
    delta: '+12%',
    trend: 'up',
    sub: 'vs январь 2026',
  },
  {
    label: 'Новые клиенты',
    value: '14',
    plan: '20',
    pct: 70,
    delta: '+3',
    trend: 'up',
    sub: 'vs январь 2026',
  },
  {
    label: 'Новые лиды',
    value: '48',
    plan: '60',
    pct: 80,
    delta: '-4',
    trend: 'down',
    sub: 'vs январь 2026',
  },
  {
    label: 'Конверсия лидов',
    value: '29%',
    plan: '35%',
    pct: 83,
    delta: '+2%',
    trend: 'up',
    sub: 'vs январь 2026',
  },
  {
    label: 'Средний чек',
    value: '85 714 ₸',
    plan: '100 000 ₸',
    pct: 86,
    delta: '+8%',
    trend: 'up',
    sub: 'vs январь 2026',
  },
  {
    label: 'Задачи выполнено',
    value: '31 / 42',
    plan: '42',
    pct: 74,
    delta: '±0',
    trend: 'neutral',
    sub: 'текущий период',
  },
];

function fmt(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)} млн`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)} тыс`;
  return String(v);
}

function CustomTooltipRevenue({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="rounded-lg shadow-lg px-3 py-2" style={{ background: '#0F172A', color: '#fff', fontSize: 12 }}>
        <div className="font-medium mb-1">{label}</div>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2">
            <span style={{ color: p.color }}>●</span>
            <span>{p.name === 'fact' ? 'Факт' : 'План'}: {fmt(p.value)} ₸</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

function CustomTooltipBar({ active, payload, label }: any) {
  if (active && payload?.length) {
    return (
      <div className="rounded-lg shadow-lg px-3 py-2" style={{ background: '#0F172A', color: '#fff', fontSize: 12 }}>
        <div className="font-medium mb-1">{label}</div>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-1.5">
            <span style={{ color: p.fill }}>●</span>
            <span>{p.name}: {typeof p.value === 'number' && p.value > 10000 ? fmt(p.value) + ' ₸' : p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export function Analytics() {
  const [period, setPeriod] = useState(PERIODS[0]);
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false);
  const { role } = useRole();

  // Guard: roles without analytics access
  if (!role.showAnalytics) {
    return (
      <div className="flex flex-col items-center justify-center h-full" style={{ background: '#F1F5F9' }}>
        <div className="flex flex-col items-center gap-4 p-10 rounded-2xl" style={{ background: '#FFF', border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(0,0,0,.06)', maxWidth: 420, textAlign: 'center' }}>
          <div className="flex items-center justify-center rounded-2xl" style={{ width: 64, height: 64, background: '#FEF2F2' }}>
            <Lock size={28} style={{ color: '#DC2626' }} />
          </div>
          <div>
            <div className="text-base font-bold mb-1" style={{ color: '#0F172A' }}>Нет доступа к аналитике</div>
            <div className="text-sm" style={{ color: '#64748B' }}>
              Раздел «Аналитика» недоступен для роли <strong>{role.label}</strong>. Обратитесь к руководителю для получения доступа.
            </div>
          </div>
          <div className="px-4 py-2 rounded-lg text-xs font-semibold" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' }}>
            Уровень доступа: {role.scope === 'own' ? 'Только свои данные' : role.scope}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 min-h-full" style={{ background: '#F1F5F9' }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold" style={{ color: '#0F172A' }}>Аналитика</h1>
          <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>Сводные показатели продаж и эффективности команды</p>
        </div>
        {/* Period picker */}
        <div className="relative">
          <button
            onClick={() => setShowPeriodDropdown(p => !p)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
            style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: '#334155' }}
          >
            {period}
            <ChevronDown size={14} style={{ color: '#94A3B8' }} />
          </button>
          {showPeriodDropdown && (
            <div
              className="absolute right-0 top-full mt-1 z-50 rounded-xl overflow-hidden shadow-xl"
              style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', minWidth: 180 }}
            >
              {PERIODS.map(p => (
                <button
                  key={p}
                  onClick={() => { setPeriod(p); setShowPeriodDropdown(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors"
                  style={{ color: p === period ? '#1E4D8C' : '#334155', fontWeight: p === period ? 600 : 400 }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const barColor = card.pct >= 80 ? '#16A34A' : card.pct >= 60 ? '#D97706' : '#DC2626';
          return (
            <div
              key={card.label}
              className="rounded-xl p-4"
              style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}
            >
              <div className="text-xs mb-2 uppercase tracking-wide" style={{ color: '#94A3B8' }}>{card.label}</div>
              <div className="text-xl font-bold mb-1" style={{ color: '#0F172A' }}>{card.value}</div>
              <div className="flex items-center gap-1 mb-2">
                {card.trend === 'up'      && <TrendingUp  size={11} style={{ color: '#16A34A' }} />}
                {card.trend === 'down'    && <TrendingDown size={11} style={{ color: '#DC2626' }} />}
                {card.trend === 'neutral' && <Minus size={11} style={{ color: '#94A3B8' }} />}
                <span
                  className="text-xs font-medium"
                  style={{ color: card.trend === 'up' ? '#16A34A' : card.trend === 'down' ? '#DC2626' : '#94A3B8' }}
                >
                  {card.delta}
                </span>
                <span className="text-xs" style={{ color: '#94A3B8' }}>{card.sub}</span>
              </div>
              <div className="rounded-full overflow-hidden" style={{ height: 4, background: '#F1F5F9' }}>
                <div className="h-full rounded-full" style={{ width: `${card.pct}%`, background: barColor }} />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs" style={{ color: '#94A3B8' }}>План: {card.plan}</span>
                <span className="text-xs font-semibold" style={{ color: barColor }}>{card.pct}%</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Revenue Chart + Product Mix ───────────────────────────────── */}
      <div className="grid grid-cols-3 gap-5">
        {/* Revenue line chart */}
        <div className="col-span-2 rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: '#0F172A' }}>Динамика выручки (авг 2025 — фев 2026)</h3>
            <div className="flex items-center gap-4 text-xs" style={{ color: '#64748B' }}>
              <span className="flex items-center gap-1.5">
                <span className="inline-block rounded" style={{ width: 16, height: 3, background: '#1E4D8C' }} /> Факт
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block" style={{ width: 16, height: 2, borderTop: '2px dashed #94A3B8' }} /> План
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyRevenue} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}К`} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltipRevenue />} />
              <Line type="monotone" dataKey="fact" stroke="#1E4D8C" strokeWidth={2.5} dot={{ fill: '#1E4D8C', r: 4 }} activeDot={{ r: 6 }} name="fact" />
              <Line type="monotone" dataKey="plan" stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="6 3" dot={false} name="plan" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Product Pie */}
        <div className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: '#0F172A' }}>Структура продаж по продуктам</h3>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie
                data={productData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={65}
                paddingAngle={2}
                dataKey="value"
              >
                {productData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any, name: any, props: any) => [`${value}%`, props.payload.name]}
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {productData.map(p => (
              <div key={p.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
                  <span className="text-xs" style={{ color: '#64748B' }}>{p.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium" style={{ color: '#0F172A' }}>{p.value}%</span>
                  <span className="text-xs" style={{ color: '#94A3B8' }}>{fmt(p.amount)} ₸</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Funnel + Source ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-5">

        {/* Funnel conversion */}
        <div className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: '#0F172A' }}>Воронка конверсии</h3>
          <div className="space-y-2">
            {funnelData.map((stage, idx) => {
              const pct = Math.round((stage.count / funnelData[0].count) * 100);
              const conv = idx > 0 ? Math.round((stage.count / funnelData[idx - 1].count) * 100) : 100;
              return (
                <div key={stage.stage} className="flex items-center gap-3">
                  <div className="text-right flex-shrink-0" style={{ width: 148 }}>
                    <span className="text-xs" style={{ color: '#64748B' }}>{stage.stage}</span>
                  </div>
                  <div className="flex-1 flex items-center gap-2">
                    <div className="flex-1 rounded-lg overflow-hidden" style={{ height: 26, background: '#F8FAFC' }}>
                      <div
                        className="h-full rounded-lg flex items-center pl-2"
                        style={{
                          width: `${pct}%`,
                          background: pct >= 80 ? '#DBEAFE' : pct >= 50 ? '#FEF3C7' : '#FEE2E2',
                          borderLeft: `3px solid ${pct >= 80 ? '#1E4D8C' : pct >= 50 ? '#D97706' : '#DC2626'}`,
                        }}
                      >
                        <span className="text-xs font-semibold" style={{ color: pct >= 80 ? '#1E4D8C' : pct >= 50 ? '#92400E' : '#DC2626' }}>
                          {stage.count}
                        </span>
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-right" style={{ width: 44 }}>
                      {idx > 0 ? (
                        <span className="text-xs font-medium" style={{ color: conv >= 60 ? '#16A34A' : '#D97706' }}>
                          {conv}%
                        </span>
                      ) : (
                        <span className="text-xs" style={{ color: '#94A3B8' }}>100%</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #F1F5F9' }}>
            <div className="flex justify-between text-xs" style={{ color: '#94A3B8' }}>
              <span>Общая конверсия воронки</span>
              <span className="font-bold" style={{ color: '#1E4D8C' }}>
                {Math.round((funnelData[funnelData.length - 1].count / funnelData[0].count) * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Source */}
        <div className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: '#0F172A' }}>Источники лидов</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={sourceData} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={60} />
              <Tooltip content={<CustomTooltipBar />} />
              <Bar dataKey="leads" name="Лиды" fill="#1E4D8C" radius={[0, 4, 4, 0]} barSize={12} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {sourceData.slice(0, 4).map(s => (
              <div key={s.name} className="flex items-center justify-between">
                <span className="text-xs" style={{ color: '#64748B' }}>{s.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium" style={{ color: '#0F172A' }}>{s.leads} лид.</span>
                  <span className="text-xs" style={{ color: '#94A3B8' }}>{fmt(s.amount)} ₸</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Manager Performance ─────────────────────────────────────────── */}
      <div className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
        <h3 className="text-sm font-semibold mb-4" style={{ color: '#0F172A' }}>Результаты менеджеров — {period}</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid #F1F5F9', background: '#FAFBFC' }}>
                {['Менеджер', 'Выручка (факт)', 'Выручка (план)', '% выполнения', 'Сделок', 'Конверсия', 'Прогресс'].map(col => (
                  <th key={col} className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {managerData
                .slice()
                .sort((a, b) => b.fact - a.fact)
                .map((m, idx) => {
                  const pct = Math.round((m.fact / m.plan) * 100);
                  const barColor = pct >= 80 ? '#16A34A' : pct >= 60 ? '#D97706' : '#DC2626';
                  const initials = m.name.split(' ').map(w => w[0]).join('');
                  return (
                    <tr key={m.name} className="hover:bg-blue-50 transition-colors" style={{ borderBottom: '1px solid #F8FAFC' }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex items-center justify-center rounded-full text-white text-xs font-semibold flex-shrink-0"
                            style={{ width: 28, height: 28, background: barColor }}
                          >
                            {initials}
                          </div>
                          <div>
                            <div className="text-sm font-medium" style={{ color: '#0F172A' }}>{m.name}</div>
                            <div className="text-xs" style={{ color: '#94A3B8' }}>#{idx + 1} место</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold" style={{ color: '#0F172A' }}>{fmt(m.fact)} ₸</td>
                      <td className="px-4 py-3 text-sm" style={{ color: '#94A3B8' }}>{fmt(m.plan)} ₸</td>
                      <td className="px-4 py-3">
                        <span
                          className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: pct >= 80 ? '#DCFCE7' : pct >= 60 ? '#FEF3C7' : '#FEE2E2',
                            color: barColor,
                          }}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium" style={{ color: '#334155' }}>{m.deals}</td>
                      <td className="px-4 py-3">
                        <span
                          className="text-xs font-medium"
                          style={{ color: m.conversion >= 70 ? '#16A34A' : m.conversion >= 50 ? '#D97706' : '#DC2626' }}
                        >
                          {m.conversion}%
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ minWidth: 120 }}>
                        <div className="rounded-full overflow-hidden" style={{ height: 6, background: '#F1F5F9' }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.min(pct, 100)}%`, background: barColor }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Product Bar Chart ───────────────────────────────────────────── */}
      <div className="rounded-xl p-5" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
        <h3 className="text-sm font-semibold mb-4" style={{ color: '#0F172A' }}>Выручка по продуктам (тыс ₸)</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart
            data={productData.map(p => ({ name: p.name, Сумма: p.amount, fill: p.color }))}
            margin={{ top: 5, right: 20, bottom: 5, left: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}К`} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltipBar />} />
            <Bar dataKey="Сумма" radius={[4, 4, 0, 0]} barSize={36}>
              {productData.map((p, idx) => (
                <Cell key={idx} fill={p.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}