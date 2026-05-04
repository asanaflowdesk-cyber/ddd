import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Info, TrendingDown, AlertTriangle, X } from 'lucide-react';
import { leads as allLeads, tasks as allTasks } from '../data/mockData';
import type { ParentalTask } from '../data/mockData';
import { parentalTasks } from '../data/parentalTaskData';
import { TaskDetailPanel } from '../components/TaskDetailPanel';
import { ParentalTaskCard } from '../components/ParentalTaskCard';
import { useRole } from '../contexts/RoleContext';
import {
  DashboardServiceManager,
  DashboardBranchDirector,
  DashboardSupervisor,
  DashboardAssistantDirector,
  DashboardDepartmentDirector,
  DashboardCEO,
} from './DashboardVariants';

// ─── Helpers ───────────────────────────────────────────────────────────────────
const fmtSum = (n: number) =>
  n >= 1_000_000
    ? (n / 1_000_000).toFixed(1).replace('.0', '') + ' млн ₸'
    : Math.round(n).toLocaleString('ru') + ' ₸';

const fmtSumShort = (n: number) =>
  n >= 1_000_000
    ? (n / 1_000_000).toFixed(1) + 'M'
    : n >= 1_000
    ? (n / 1_000).toFixed(0) + 'k'
    : String(n);

// ─── Static plan data (current month target for "Иванов А.") ─────────────────
// Using the same figures as the reference design (1.2M closed / 3M plan = 40%)
const CLOSED_THIS_MONTH  = 1_200_000;
const PLAN_MONTH         = 3_000_000;

// ─── Company-wide leaderboard ─────────────────────────────────────────────────
const COMPANY_LEADERBOARD = [
  { name: 'Сейткали Айдар',   branch: 'Астана',  pct: 96, amount: 5_200_000, isMe: false },
  { name: 'Жумабеков Даулет', branch: 'Шымкент', pct: 91, amount: 4_750_000, isMe: false },
  { name: 'Ахметова Мадина',  branch: 'Астана',  pct: 86, amount: 4_100_000, isMe: false },
  { name: 'Петрова М.',       branch: 'Алматы',  pct: 82, amount: 3_420_000, isMe: false },
  { name: 'Нурланов Берик',   branch: 'Атырау',  pct: 75, amount: 2_890_000, isMe: false },
  { name: 'Ким А.',           branch: 'Алматы',  pct: 70, amount: 2_450_000, isMe: false },
  { name: 'Байжанова Карина', branch: 'Актобе',  pct: 64, amount: 2_010_000, isMe: false },
  { name: 'Иванов А.',        branch: 'Алматы',  pct: 55, amount: 1_650_000, isMe: true  },
  { name: 'Сидоров К.',       branch: 'Алматы',  pct: 47, amount: 1_180_000, isMe: false },
  { name: 'Жуков Д.',         branch: 'Алматы',  pct: 35, amount:   780_000, isMe: false },
];

// ─── Campaigns ────────────────────────────────────────────────────────────────
const CAMPAIGNS = [
  { product: 'КАСКО',             color: '#1E4D8C', bg: '#EFF6FF',
    label: '«Весна 2026»',        bonus: '+8% комиссия', deadline: 'до 31.03.2026',
    desc: 'Скидка 15% при оформлении до 31.03. Мин. сумма — 300 000 ₸.' },
  { product: 'ДМС',               color: '#16A34A', bg: '#DCFCE7',
    label: 'Корп. бонус',         bonus: '+3% за сделку', deadline: 'апрель 2026',
    desc: 'За каждую корп. сделку ≥ 500 000 ₸ — доп. бонус 3%.' },
  { product: 'Страх. жизни',      color: '#7C3AED', bg: '#F5F3FF',
    label: '«Семейная защита»',   bonus: '×2 балла', deadline: 'до 31.03.2026',
    desc: 'Двойное начисление баллов за полисы «Жизнь» до конца квартала.' },
  { product: 'ОСАГО',             color: '#D97706', bg: '#FEF3C7',
    label: 'Пиковый сезон',       bonus: 'Цель: 15/мес', deadline: 'март 2026',
    desc: 'Пик сезона ОСАГО. Цель — 15 полисов в месяц на менеджера.' },
];

// ─── Funnel stages ───────────────────────────────────────────────────────────
const STAGE_ORDER = [
  'Входящий поток', 'Квалификация', 'Работа с клиентом',
  'Возражения', 'Оформление сделки', 'Постпродажа',
] as const;
const STAGE_COLORS: Record<string, string> = {
  'Входящий поток':    '#93C5FD',
  'Квалификация':      '#FDE68A',
  'Работа с клиентом': '#FDBA74',
  'Возражения':        '#FCA5A5',
  'Оформление сделки': '#86EFAC',
  'Постпродажа':       '#5EEAD4',
};
const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

// ─── "My" closed & pipeline deals — amounts sum exactly to card values ────────
// "Закрыто": 430 + 285 + 245 + 155 + 85 = 1 200 000 ✓
const MY_CLOSED_DEALS = [
  { name: 'Байтасов Дамир',         product: 'КАСКО',          amount: 430_000 },
  { name: 'Рахимова Динара',         product: 'ДМС',            amount: 285_000 },
  { name: 'ТОО «КазПром»',           product: 'КМС',            amount: 245_000 },
  { name: 'Жакупов Ернар',           product: 'ОСАГО',          amount: 155_000 },
  { name: 'Ахметова Наргиз',         product: 'Имущество',      amount:  85_000 },
] as const;                            // Σ = 1 200 000

// "Почти закрыто": 720 + 480 + 340 + 280 + 180 = 2 000 000 ✓
const MY_ALMOST_DEALS = [
  { name: 'АО «МегаГрупп»',          product: 'КМС',            amount: 720_000 },
  { name: 'ТОО «АзияТранс»',         product: 'КАСКО',          amount: 480_000 },
  { name: 'Сарсенова Дина',           product: 'ДМС',            amount: 340_000 },
  { name: 'Мухамеджанова Венера',    product: 'Страх. жизни',   amount: 280_000 },
  { name: 'Конаев Серик',             product: 'ОСАГО',          amount: 180_000 },
] as const;                            // Σ = 2 000 000

// ── Data hook ───────────────────────────────────────────────────────────────
function useDashData() {
  return useMemo(() => {
    const MY = 'Иванов А.';

    // ── MY leads only ──
    const myLeads   = allLeads.filter(l => l.manager === MY);
    const myActive  = myLeads.filter(l => l.status !== 'closed');
    const myAgreed  = myLeads.filter(l => l.status === 'agreed');
    const myOverdue = [...myLeads.filter(l => l.overdue)]
                        .sort((a, b) => b.amount - a.amount);

    const convPct   = myActive.length
      ? Math.round((myAgreed.length / myActive.length) * 100) : 0;
    const planPct   = Math.round((CLOSED_THIS_MONTH / PLAN_MONTH) * 100); // 40 %

    // Static "my" totals — must match tooltip item sums
    const closedAmt = MY_CLOSED_DEALS.reduce((s, d) => s + d.amount, 0);  // 1 200 000
    const almostAmt = MY_ALMOST_DEALS.reduce((s, d) => s + d.amount, 0);  // 2 000 000
    const almostCnt = MY_ALMOST_DEALS.length;                              // 5

    // ── Conversion by product (MY leads only) ──
    const productConv = (['КАСКО','ОСАГО','ДМС','Страх. жизни','Имущество'] as const)
      .map(prod => {
        const pl = myLeads.filter(l => l.product === prod);
        const ag = pl.filter(l => l.status === 'agreed');
        const pct = pl.length ? Math.round((ag.length / pl.length) * 100) : 0;
        return { name: prod, pct };
      })
      .sort((a, b) => b.pct - a.pct);

    // ── Funnel ──
    const funnel = STAGE_ORDER.map(stage => {
      const stageLeads    = allLeads.filter(l => l.stage === stage);
      const stageLeadIds  = new Set(stageLeads.map(l => l.id));
      const overdueLeads  = stageLeads.filter(l => l.overdue);

      // Overdue tasks linked to leads in this stage, sorted high→low by priority
      const problemTasks  = allTasks
        .filter(t => t.overdue && t.linkedLeadId && stageLeadIds.has(t.linkedLeadId))
        .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9));

      return {
        name: stage, count: stageLeads.length, color: STAGE_COLORS[stage],
        problemTasks, overdueLeads, totalProblems: problemTasks.length + overdueLeads.length,
      };
    });
    const maxCount = Math.max(...funnel.map(f => f.count), 1);

    // ── Revenue (weekly) ──
    const revenue = {
      labels: ['3–9 фев', '10–16 фев', '17–23 фев', '24–28 фев'],
      fact:   [280_000, 450_000, 320_000, 160_000],
      plan:   [750_000, 750_000, 750_000, 750_000],
    };

    // ── Today's tasks — use ParentalTasks filtered by today/overdue for MY_MANAGER only ──
    const todayStr = '20.02.2026';
    const todayTasks: ParentalTask[] = parentalTasks
      .filter(t => t.manager === MY && (t.overdue || t.deadline === todayStr))
      .slice(0, 8);

    // ── Branch rating ──
    const MANAGERS   = ['Иванов А.', 'Петрова М.', 'Сидоров К.', 'Жуков Д.', 'Ким А.'];
    const MGR_COLORS: Record<string, string> = {
      'Иванов А.': '#2563EB', 'Петрова М.': '#16A34A',
      'Сидоров К.': '#7C3AED', 'Жуков Д.': '#F59E0B', 'Ким А.': '#0891B2',
    };
    const branchRating = MANAGERS.map(m => {
      const mLeads  = allLeads.filter(l => l.manager === m);
      const mAgreed = mLeads.filter(l => l.status === 'agreed');
      const amount  = mAgreed.reduce((s, l) => s + l.amount, 0);
      const pct     = mLeads.length ? Math.round((mAgreed.length / mLeads.length) * 100) : 0;
      return { name: m, pct, amount, color: MGR_COLORS[m] };
    }).sort((a, b) => b.pct - a.pct);

    // Remove old closedTop / almostTop / hotLeads; return new fields
    const myBranchRank  = branchRating.findIndex(r => r.name === MY) + 1;
    const myCompanyRank = COMPANY_LEADERBOARD.findIndex(r => r.isMe) + 1;
    const me            = branchRating.find(r => r.name === MY);

    return {
      planPct, convPct,
      activeCount: myActive.length, overdueCount: myOverdue.length,
      closedAmt, almostAmt, almostCnt,
      myOverdue,         // for "leads" tooltip
      productConv,       // for "conv" tooltip
      funnel, maxCount, revenue, todayTasks, branchRating,
      myBranchRank, myCompanyRank, myPct: me?.pct ?? 0, myAmount: me?.amount ?? 0,
    };
  }, []);
}

// ─── Manager avatar ───────────────────────────────────────────────────────────
const MGR_BG: Record<string, string> = {
  'Иванов А.': '#2563EB', 'Петрова М.': '#16A34A',
  'Сидоров К.': '#7C3AED', 'Жуков Д.': '#F59E0B', 'Ким А.': '#0891B2',
};
function MgrAvatar({ name, size = 28 }: { name: string; size?: number }) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: MGR_BG[name] ?? '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.38, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
      {initials}
    </div>
  );
}

// ─── Task type badge style ─────────────────────────────────────────────────────
const TYPE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  'Звонок':    { bg: '#EFF6FF', color: '#1E4D8C', border: '#BFDBFE' },
  'Email':     { bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0' },
  'Встеча':   { bg: '#F5F3FF', color: '#5B21B6', border: '#DDD6FE' },
  'Расчёт':    { bg: '#F0FDF4', color: '#166534', border: '#BBF7D0' },
  'Оформление':{ bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  'Продление': { bg: '#EFF6FF', color: '#1E4D8C', border: '#BFDBFE' },
  'Другое':    { bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' },
};
const PRIO_STYLE: Record<string, { bg: string; color: string }> = {
  high:   { bg: '#FEE2E2', color: '#DC2626' },
  medium: { bg: '#FEF3C7', color: '#D97706' },
  low:    { bg: '#DCFCE7', color: '#16A34A' },
};
const PRIO_LABEL: Record<string, string> = { high: '⚡ Высокий', medium: '▪ Средний', low: '▿ Низкий' };

// ─── Small segment control ────────────────────────────────────────────────────
function Seg({ options, active, onChange }: { options: string[]; active: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center rounded-lg overflow-hidden" style={{ border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
      {options.map(o => (
        <button key={o} onClick={() => onChange(o)}
          style={{ border: 'none', background: active === o ? '#EFF6FF' : 'transparent', color: active === o ? '#1E4D8C' : '#94A3B8', fontWeight: active === o ? 700 : 400, padding: '4px 10px', fontSize: 12, cursor: 'pointer', transition: 'all .12s' }}>
          {o}
        </button>
      ))}
    </div>
  );
}

// ─── KPI popover (fixed position, no-interaction) ─────────────────────────────
function KpiPop({ show, x, y, title, children }: { show: boolean; x: number; y: number; title: string; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <div style={{ position: 'fixed', left: x, top: y + 8, zIndex: 9999, width: 320, background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, boxShadow: '0 12px 40px rgba(15,23,42,.16)', padding: '12px 14px', pointerEvents: 'none' }}>
      <div className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: '#94A3B8' }}>{title}</div>
      {children}
    </div>
  );
}

// ─── Funnel problem tasks tooltip ─────────────────────────────────────────────
function FunnelTaskTip({ tasks, overdueLeads, x, y, stageName }: {
  tasks: Task[];
  overdueLeads: { name: string; amount: number; product: string }[];
  x: number; y: number;
  stageName: string;
}) {
  const all = [
    ...tasks.map(t => ({
      name: t.name,
      subtitle: `${t.type} · ${t.linkedLeadName ?? ''}`,
      prio: t.priority,
      amount: allLeads.find(l => l.id === t.linkedLeadId)?.amount ?? 0,
      tag: t.type,
      tagStyle: TYPE_STYLE[t.type] ?? TYPE_STYLE['Другое'],
      prioStyle: PRIO_STYLE[t.priority] ?? PRIO_STYLE['medium'],
      prioLabel: PRIO_LABEL[t.priority] ?? '',
    })),
    ...overdueLeads.map(l => ({
      name: `Просрочен лид: ${l.name}`,
      subtitle: l.product,
      prio: 'high',
      amount: l.amount,
      tag: l.product,
      tagStyle: { bg: '#FEF3C7', color: '#D97706', border: '#FDE68A' },
      prioStyle: PRIO_STYLE['high'],
      prioLabel: '⚡ Высокий',
    })),
  ].sort((a, b) => (PRIORITY_ORDER[a.prio] ?? 9) - (PRIORITY_ORDER[b.prio] ?? 9)
    || b.amount - a.amount);

  if (all.length === 0) return null;

  // Clamp so tooltip doesn't go off-screen
  const clampedX = Math.min(x, window.innerWidth - 340);
  const clampedY = Math.min(y, window.innerHeight - all.length * 58 - 60);

  return (
    <div style={{ position: 'fixed', left: clampedX, top: clampedY + 8, zIndex: 9999, width: 320, background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, boxShadow: '0 12px 40px rgba(15,23,42,.16)', overflow: 'hidden', pointerEvents: 'none' }}>
      <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: '#FEF2F2', borderBottom: '1px solid #FECACA' }}>
        <AlertTriangle size={13} style={{ color: '#DC2626', flexShrink: 0 }} />
        <span className="text-xs font-bold" style={{ color: '#DC2626' }}>{all.length} проблемных · {stageName}</span>
      </div>
      {all.slice(0, 5).map((item, i) => (
        <div key={i} className="flex items-start gap-3 px-4 py-2.5" style={{ borderBottom: i < Math.min(all.length, 5) - 1 ? '1px solid #F8FAFC' : 'none' }}>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold truncate" style={{ color: '#0F172A' }}>{item.name}</div>
            <div className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{item.subtitle}</div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full" style={{ background: item.prioStyle.bg, color: item.prioStyle.color }}>{item.prioLabel}</span>
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full" style={{ background: item.tagStyle.bg, color: item.tagStyle.color, border: `1px solid ${item.tagStyle.border}` }}>{item.tag}</span>
            </div>
          </div>
          <div className="text-xs font-bold flex-shrink-0 pt-0.5" style={{ color: '#0F172A' }}>{fmtSumShort(item.amount)}</div>
        </div>
      ))}
      {all.length > 5 && (
        <div className="px-4 py-2 text-xs" style={{ color: '#94A3B8', background: '#FAFAFA' }}>
          +{all.length - 5} ещё...
        </div>
      )}
    </div>
  );
}

// ─── SVG Revenue Chart with hover tooltips ────────────────────────────────────
function RevenueChart({ labels, fact, plan }: { labels: string[]; fact: number[]; plan: number[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const W = 700, H = 148, PL = 0, PR = 8, PT = 8, PB = 24;
  const maxV = Math.max(...plan, ...fact, 1);
  const xStep  = (W - PL - PR) / (labels.length - 1);
  const yScale = (v: number) => PT + (1 - v / maxV) * (H - PT - PB);
  const xPos   = (i: number) => PL + i * xStep;
  const pathD  = (vals: number[]) => vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yScale(v).toFixed(1)}`).join(' ');
  const area   = fact.map((v, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yScale(v).toFixed(1)}`).join(' ')
    + ` L${xPos(fact.length - 1).toFixed(1)},${(H - PB).toFixed(1)} L${PL},${(H - PB).toFixed(1)} Z`;

  return (
    <div style={{ position: 'relative' }}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E4D8C" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#1E4D8C" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {/* Grid lines */}
        {[0, 0.5, 1].map((r, i) => (
          <line key={i} x1={PL} y1={yScale(maxV * r)} x2={W - PR} y2={yScale(maxV * r)} stroke="#F1F5F9" strokeWidth="1" />
        ))}
        <path d={area} fill="url(#areaGrad)" />
        <path d={pathD(plan)} fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5,4" />
        <path d={pathD(fact)} fill="none" stroke="#1E4D8C" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Y-axis labels */}
        {[maxV, maxV * 0.5, 0].map((v, i) => (
          <text key={i} x={2} y={yScale(v) + (i === 2 ? -4 : 4)} fontSize="10" fill="#94A3B8" dominantBaseline={i === 2 ? 'auto' : 'middle'}>{fmtSumShort(v)}</text>
        ))}
        {/* Data points */}
        {fact.map((v, i) => (
          <g key={i}>
            {/* Invisible hit area */}
            <circle cx={xPos(i)} cy={yScale(v)} r="14" fill="transparent"
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }} />
            {/* Visible dot */}
            <circle cx={xPos(i)} cy={yScale(v)} r={hovered === i ? 6 : 4}
              fill={hovered === i ? '#fff' : '#1E4D8C'}
              stroke="#1E4D8C" strokeWidth="2"
              style={{ transition: 'r .12s' }} />
          </g>
        ))}
        {/* X labels */}
        {labels.map((l, i) => (
          <text key={i} x={xPos(i)} y={H - 4} textAnchor="middle" fontSize="10" fill="#94A3B8">{l}</text>
        ))}
        {/* Hover tooltip (inline SVG foreignObject) */}
        {hovered !== null && (() => {
          const cx = xPos(hovered);
          const cy = yScale(fact[hovered]);
          const tx = Math.min(cx - 60, W - 130);
          return (
            <foreignObject x={tx} y={Math.max(cy - 64, 0)} width="126" height="60" style={{ pointerEvents: 'none' }}>
              <div style={{ background: '#0F172A', borderRadius: 8, padding: '7px 10px', boxShadow: '0 4px 14px rgba(0,0,0,.22)' }}>
                <div style={{ fontSize: 10, color: '#94A3B8', marginBottom: 3 }}>{labels[hovered]}</div>
                <div style={{ fontSize: 11, color: '#fff', fontWeight: 700 }}>Факт: {fmtSum(fact[hovered])}</div>
                <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 1 }}>План: {fmtSum(plan[hovered])}</div>
              </div>
            </foreignObject>
          );
        })()}
      </svg>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export function Dashboard() {
  const d = useDashData();
  const navigate = useNavigate();

  const [period, setPeriod]           = useState('Мес');
  const [ratingTab, setRatingTab]     = useState<'branch' | 'company'>('branch');
  const [showCampaigns, setShowCampaigns] = useState(false);
  const [kpiPop, setKpiPop]           = useState<{ id: string; x: number; y: number } | null>(null);
  const [funnelTip, setFunnelTip]     = useState<{ idx: number; x: number; y: number } | null>(null);
  const [selectedTask, setSelectedTask] = useState<ParentalTask | null>(null);

  const campaignBtnRef = useRef<HTMLButtonElement | null>(null);
  const campaignPopRef = useRef<HTMLDivElement | null>(null);
  const kpiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const funnelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Close campaigns popover on outside click ──
  useEffect(() => {
    if (!showCampaigns) return;
    function handleDown(e: MouseEvent) {
      if (
        campaignBtnRef.current && !campaignBtnRef.current.contains(e.target as Node) &&
        campaignPopRef.current && !campaignPopRef.current.contains(e.target as Node)
      ) {
        setShowCampaigns(false);
      }
    }
    document.addEventListener('mousedown', handleDown);
    return () => document.removeEventListener('mousedown', handleDown);
  }, [showCampaigns]);

  const showKpi = useCallback((id: string, e: React.MouseEvent) => {
    if (kpiTimer.current) clearTimeout(kpiTimer.current);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setKpiPop({ id, x: r.left, y: r.bottom });
  }, []);
  const hideKpi = useCallback(() => {
    kpiTimer.current = setTimeout(() => setKpiPop(null), 100);
  }, []);

  const showFunnel = useCallback((idx: number, e: React.MouseEvent) => {
    if (funnelTimer.current) clearTimeout(funnelTimer.current);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setFunnelTip({ idx, x: r.left, y: r.bottom });
  }, []);
  const hideFunnel = useCallback(() => {
    funnelTimer.current = setTimeout(() => setFunnelTip(null), 120);
  }, []);

  // ── Campaigns popover position (fixed, portal-like) ──
  const [campPos, setCampPos] = useState({ x: 0, y: 0 });
  const handleCampaignClick = () => {
    if (!showCampaigns && campaignBtnRef.current) {
      const r = campaignBtnRef.current.getBoundingClientRect();
      setCampPos({ x: r.right - 340, y: r.bottom + 6 });
    }
    setShowCampaigns(v => !v);
  };

  const role = useRole();

  // Route to role-specific dashboard
  if (role.role.dashboardVariant === 'service_manager')    return <DashboardServiceManager />;
  if (role.role.dashboardVariant === 'branch_director')    return <DashboardBranchDirector />;
  if (role.role.dashboardVariant === 'supervisor')         return <DashboardSupervisor />;
  if (role.role.dashboardVariant === 'assistant_director') return <DashboardAssistantDirector />;
  if (role.role.dashboardVariant === 'department_director') return <DashboardDepartmentDirector />;
  if (role.role.dashboardVariant === 'ceo')                return <DashboardCEO />;
  // Default: sales_manager variant (rendered below)

  return (
    <div className="flex h-full" style={{ background: '#F1F5F9' }}>

      {/* ── Scrollable dashboard content ── */}
      <div className="flex-1 overflow-y-scroll" style={{ minWidth: 0 }}>
      <div className="px-6 py-5" style={{ maxWidth: 1280 }}>

        {/* ── Plan progress bar ─────────────────────────────────────── */}
        <div className="flex items-center gap-4 mb-5 px-5 py-3.5 rounded-xl"
          style={{ background: '#fff', border: '1px solid #E2E8F0' }}>
          <span className="text-sm whitespace-nowrap" style={{ color: '#64748B' }}>
            Закрыто в феврале: <strong style={{ color: '#0F172A' }}>{fmtSum(CLOSED_THIS_MONTH)}</strong>
          </span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
            <div style={{ height: '100%', width: `${d.planPct}%`, borderRadius: 999, transition: 'width .5s', background: d.planPct < 40 ? '#EF4444' : d.planPct < 75 ? '#F59E0B' : '#16A34A' }} />
          </div>
          <span className="text-sm font-extrabold" style={{ color: '#0F172A', minWidth: 36 }}>{d.planPct}%</span>
          <span className="text-xs whitespace-nowrap" style={{ color: '#94A3B8' }}>
            из {fmtSum(PLAN_MONTH)} плана · Февраль 2026 · &lt;10 дней
          </span>
          <Seg options={['Мес', 'Кв', 'Год']} active={period} onChange={setPeriod} />
        </div>

        {/* ── KPI cards ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-4 gap-4 mb-5">
          {[
            { id: 'closed', label: 'Закрыто',        value: fmtSum(CLOSED_THIS_MONTH), sub: '▲ +12% vs прошлый мес', subColor: '#16A34A' },
            { id: 'almost', label: 'Почти закрыто',  value: fmtSum(d.almostAmt),        sub: `${d.almostCnt} сделок в финале`,  subColor: '#64748B' },
            { id: 'leads',  label: 'Активных лидов', value: String(d.activeCount),     sub: `▼ ${d.overdueCount} просрочено`,   subColor: '#EF4444' },
            { id: 'conv',   label: 'Конверсия',       value: `${d.convPct}%`,           sub: '▲ +5pp vs прошлый мес', subColor: '#16A34A' },
          ].map(k => (
            <div key={k.id}
              className="rounded-xl p-4 cursor-default transition-all hover:shadow-md hover:-translate-y-px"
              style={{ background: '#fff', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)' }}
              onMouseEnter={e => showKpi(k.id, e)} onMouseLeave={hideKpi}>
              <div className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: '#94A3B8' }}>{k.label}</div>
              <div className="text-2xl font-extrabold leading-none mb-2" style={{ color: '#0F172A', letterSpacing: '-.02em' }}>{k.value}</div>
              <div className="text-xs font-medium" style={{ color: k.subColor }}>{k.sub}</div>
            </div>
          ))}
        </div>

        {/* ── Main 2-col grid ──────────────────────────────────────────── */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '2fr 1.25fr', alignItems: 'start' }}>

          {/* LEFT */}
          <div className="flex flex-col gap-4">

            {/* ── Funnel ────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden" style={{ background: '#fff', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)' }}>
              <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid #F1F5F9' }}>
                <span className="text-sm font-bold" style={{ color: '#0F172A' }}>📈 Моя воронка продаж</span>
                <Seg options={['Мес', 'Кв', 'Год']} active={period} onChange={setPeriod} />
              </div>

              {/* Column headers */}
              <div className="grid px-5 pt-2 pb-1" style={{ gridTemplateColumns: '168px 52px 1fr 110px 46px', gap: 10 }}>
                {['Этап', 'Лидов', 'Прогресс', 'Проблемы', '%'].map((h, i) => (
                  <div key={i} className="text-xs font-semibold" style={{ color: '#94A3B8', textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
                ))}
              </div>

              {d.funnel.map((row, i) => (
                <div key={i}
                  className="grid items-center px-5 py-2.5 transition-colors hover:bg-slate-50"
                  style={{ gridTemplateColumns: '168px 52px 1fr 110px 46px', gap: 10, borderTop: '1px solid #F8FAFC' }}>

                  {/* Stage dot + name */}
                  <div className="flex items-center gap-2">
                    <div style={{ width: 9, height: 9, borderRadius: '50%', background: row.color, flexShrink: 0 }} />
                    <span className="text-sm truncate" style={{ color: '#334155' }}>{row.name}</span>
                  </div>

                  {/* Count */}
                  <span className="text-sm font-bold" style={{ color: '#0F172A' }}>{row.count}</span>

                  {/* Progress bar */}
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
                    <div style={{ height: '100%', width: `${(row.count / d.maxCount) * 100}%`, background: row.color, borderRadius: 999 }} />
                  </div>

                  {/* Problem tasks badge — hoverable */}
                  <div className="relative"
                    onMouseEnter={row.totalProblems > 0 ? e => showFunnel(i, e) : undefined}
                    onMouseLeave={row.totalProblems > 0 ? hideFunnel : undefined}>
                    {row.totalProblems > 0 ? (
                      <span className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer"
                        style={{ background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA' }}>
                        <AlertTriangle size={10} />
                        {row.totalProblems} задач
                      </span>
                    ) : (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full"
                        style={{ background: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0' }}>
                        ✓ Норма
                      </span>
                    )}
                  </div>

                  {/* Conversion % */}
                  <span className="text-xs font-semibold text-right" style={{ color: '#94A3B8' }}>
                    {i === 0 ? '100%' : `${Math.round((row.count / d.funnel[0].count) * 100)}%`}
                  </span>
                </div>
              ))}
              <div style={{ height: 8 }} />
            </div>

            {/* ── Revenue chart ──────────────────────────────────────── */}
            <div className="rounded-xl px-5 py-4" style={{ background: '#fff', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold" style={{ color: '#0F172A' }}>Динамика выручки по неделям</span>
                <div className="flex items-center gap-4 text-xs" style={{ color: '#94A3B8' }}>
                  <span className="flex items-center gap-1.5">
                    <span style={{ display: 'inline-block', width: 16, borderTop: '2.5px solid #1E4D8C', borderRadius: 2 }} /> Факт
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span style={{ display: 'inline-block', width: 16, borderTop: '2px dashed #CBD5E1', borderRadius: 2 }} /> План
                  </span>
                </div>
              </div>
              <RevenueChart {...d.revenue} />
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex flex-col gap-4">

            {/* ── Tasks today ─────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden" style={{ background: '#fff', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)' }}>
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #F1F5F9' }}>
                <div className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                    <rect x="1" y="1" width="14" height="14" rx="3" stroke="#1E4D8C" strokeWidth="1.5" fill="none" />
                    <path d="M4.5 8.5l2.5 2.5 4.5-4.5" stroke="#1E4D8C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-sm font-bold" style={{ color: '#0F172A' }}>Задачи на сегодня</span>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: '#FEF3C7', color: '#D97706', border: '1px solid #FDE68A' }}>
                  {d.todayTasks.length} задач
                </span>
              </div>
              {d.todayTasks.length === 0
                ? <p className="text-sm text-center py-8" style={{ color: '#94A3B8' }}>Нет задач 🎉</p>
                : d.todayTasks.map(task => (
                    <ParentalTaskCard
                      key={task.id}
                      task={task}
                      compact
                      onClick={() => setSelectedTask(task)}
                    />
                  ))
              }
            </div>

            {/* ── Rating ──────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden" style={{ background: '#fff', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(15,23,42,.06)' }}>
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #F1F5F9' }}>
                <span className="text-sm font-bold" style={{ color: '#0F172A' }}>⭐ Мой рейтинг</span>
                <div className="flex items-center gap-2">
                  {/* Info / campaigns button */}
                  <button ref={campaignBtnRef} onClick={handleCampaignClick}
                    className="flex items-center justify-center rounded-lg transition-all"
                    style={{ width: 28, height: 28, background: showCampaigns ? '#EFF6FF' : '#F8FAFC', border: `1px solid ${showCampaigns ? '#1E4D8C' : '#E2E8F0'}`, color: showCampaigns ? '#1E4D8C' : '#94A3B8', cursor: 'pointer' }}
                    title="Акции и кампании компании">
                    <Info size={13} />
                  </button>
                  <Seg options={['Филиал', 'Компания']} active={ratingTab === 'branch' ? 'Филиал' : 'Компания'}
                    onChange={v => setRatingTab(v === 'Филиал' ? 'branch' : 'company')} />
                </div>
              </div>

              <div className="p-4">
                {/* My rank summary */}
                <div className="flex items-center gap-3 rounded-xl p-3 mb-4" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                  <span className="text-2xl font-black" style={{ color: '#1E4D8C', minWidth: 36 }}>
                    #{ratingTab === 'branch' ? d.myBranchRank : d.myCompanyRank}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold" style={{ color: '#64748B' }}>
                      Место в {ratingTab === 'branch' ? 'филиале Алматы' : 'компании'}
                    </div>
                    <div className="text-sm font-bold" style={{ color: '#0F172A' }}>Иванов Алексей</div>
                    <div className="text-xs mt-0.5" style={{ color: '#64748B' }}>
                      <span style={{ color: '#1E4D8C', fontWeight: 700 }}>{d.myPct}%</span>
                      <span className="mx-1.5" style={{ color: '#CBD5E1' }}>·</span>
                      <span style={{ fontWeight: 700 }}>{fmtSum(d.myAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* Branch top-5 */}
                {ratingTab === 'branch' && (
                  <div className="space-y-2">
                    {d.branchRating.map((r, i) => {
                      const isMe = r.name === 'Иванов А.';
                      return (
                        <div key={r.name} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2"
                          style={{ background: isMe ? '#EFF6FF' : 'transparent', border: isMe ? '1px solid #DBEAFE' : '1px solid transparent' }}>
                          <div className="flex items-center justify-center rounded-full text-white font-black flex-shrink-0"
                            style={{ width: 20, height: 20, background: r.color, fontSize: 10 }}>{i + 1}</div>
                          <MgrAvatar name={r.name} size={26} />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold truncate" style={{ color: isMe ? '#1E4D8C' : '#0F172A' }}>
                              {r.name}{isMe ? ' (я)' : ''}
                            </div>
                            <div className="text-xs" style={{ color: '#94A3B8' }}>{fmtSum(r.amount)}</div>
                          </div>
                          <div className="flex-shrink-0" style={{ width: 72 }}>
                            <div className="text-xs font-bold mb-1 text-right" style={{ color: isMe ? '#1E4D8C' : '#64748B' }}>{r.pct}%</div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
                              <div style={{ height: '100%', width: `${r.pct}%`, background: r.pct >= 70 ? '#16A34A' : r.pct >= 50 ? '#F59E0B' : '#EF4444', borderRadius: 999 }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Company top-10 */}
                {ratingTab === 'company' && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: '#94A3B8' }}>Топ-10 по компании</div>
                    <div className="space-y-1">
                      {COMPANY_LEADERBOARD.map((r, i) => {
                        const isMe = r.isMe;
                        const rankColor = i === 0 ? '#D97706' : i === 1 ? '#94A3B8' : i === 2 ? '#B45309' : '#E2E8F0';
                        const rankTextColor = i < 3 ? '#fff' : '#94A3B8';
                        return (
                          <div key={i} className="flex items-center gap-2 rounded-lg px-2.5 py-2"
                            style={{ background: isMe ? '#EFF6FF' : i < 3 ? '#FAFAFA' : 'transparent', border: isMe ? '1px solid #DBEAFE' : '1px solid transparent' }}>
                            <div className="flex-shrink-0 flex items-center justify-center rounded-full font-black"
                              style={{ width: 18, height: 18, background: rankColor, color: rankTextColor, fontSize: 9 }}>{i + 1}</div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold truncate" style={{ color: isMe ? '#1E4D8C' : '#0F172A' }}>
                                {r.name}{isMe ? ' (я)' : ''}
                              </div>
                              <div className="text-xs" style={{ color: '#94A3B8' }}>{r.branch}</div>
                            </div>
                            <span className="text-xs font-semibold flex-shrink-0" style={{ color: '#64748B', minWidth: 44, textAlign: 'right' }}>
                              {fmtSumShort(r.amount)}
                            </span>
                            <div className="flex-shrink-0" style={{ width: 60 }}>
                              <div className="text-xs font-bold mb-0.5 text-right" style={{ color: isMe ? '#1E4D8C' : '#64748B' }}>{r.pct}%</div>
                              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
                                <div style={{ height: '100%', width: `${r.pct}%`, background: r.pct >= 80 ? '#16A34A' : r.pct >= 60 ? '#F59E0B' : '#EF4444', borderRadius: 999 }} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5 mt-3 pt-3" style={{ borderTop: '1px dashed #E2E8F0' }}>
                      <TrendingDown size={12} style={{ color: '#94A3B8' }} />
                      <span className="text-xs" style={{ color: '#94A3B8' }}>
                        Из <strong style={{ color: '#0F172A' }}>10</strong> менеджеров в компании
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* ── Inline TaskDetailPanel — opens when a today-task is clicked ── */}
      {selectedTask && (
        <TaskDetailPanel
          key={selectedTask.id}
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* ── Campaigns popover (portal-fixed, closes on outside click) ─── */}
      {showCampaigns && (
        <div ref={campaignPopRef}
          style={{ position: 'fixed', left: campPos.x, top: campPos.y, zIndex: 9999, width: 340, background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, boxShadow: '0 12px 40px rgba(15,23,42,.2)', overflow: 'hidden' }}>
          <div className="flex items-center justify-between px-4 py-3" style={{ background: '#F8FAFC', borderBottom: '1px solid #F1F5F9' }}>
            <div>
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: '#1E4D8C' }}>📣 Акции компании</div>
              <div className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>Февраль — Март 2026</div>
            </div>
            <button onClick={() => setShowCampaigns(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', display: 'flex', alignItems: 'center' }}>
              <X size={14} />
            </button>
          </div>
          <div className="p-3 space-y-2.5">
            {CAMPAIGNS.map((c, i) => (
              <div key={i} className="rounded-lg p-3" style={{ background: c.bg, border: `1px solid ${c.color}22` }}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: c.color }}>{c.product}</span>
                    <span className="text-xs font-semibold" style={{ color: c.color }}>{c.label}</span>
                  </div>
                  <span className="text-xs font-bold" style={{ color: '#16A34A' }}>{c.bonus}</span>
                </div>
                <div className="text-xs leading-relaxed" style={{ color: '#475569' }}>{c.desc}</div>
                <div className="text-xs mt-1.5" style={{ color: '#94A3B8' }}>⏱ {c.deadline}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── KPI popovers — each tooltip uses SAME dataset as its card ─────── */}

      {/* "Закрыто": MY_CLOSED_DEALS, Σ = 1 200 000 = card value ✓ */}
      <KpiPop show={kpiPop?.id === 'closed'} x={kpiPop?.x ?? 0} y={kpiPop?.y ?? 0}
        title={`${MY_CLOSED_DEALS.length} закрытых сделок · Σ = ${fmtSum(d.closedAmt)}`}>
        {[...MY_CLOSED_DEALS].map((l, i) => (
          <div key={i} className="flex items-center gap-2 py-1.5"
            style={{ borderBottom: i < MY_CLOSED_DEALS.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
            <span className="text-xs font-semibold flex-1 truncate" style={{ color: '#0F172A' }}>{l.name}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: '#EFF6FF', color: '#1E4D8C' }}>{l.product}</span>
            <span className="text-xs font-black flex-shrink-0 tabular-nums"
              style={{ color: '#0F172A', minWidth: 86, textAlign: 'right' }}>{l.amount.toLocaleString('ru')} ₸</span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-2 mt-1"
          style={{ borderTop: '2px solid #DBEAFE' }}>
          <span className="text-xs font-bold" style={{ color: '#64748B' }}>Итого</span>
          <span className="text-xs font-black tabular-nums" style={{ color: '#1E4D8C' }}>{fmtSum(d.closedAmt)}</span>
        </div>
      </KpiPop>

      {/* "Почти закрыто": MY_ALMOST_DEALS, Σ = 2 000 000 = card value ✓ */}
      <KpiPop show={kpiPop?.id === 'almost'} x={kpiPop?.x ?? 0} y={kpiPop?.y ?? 0}
        title={`${MY_ALMOST_DEALS.length} сделок в финале · Σ = ${fmtSum(d.almostAmt)}`}>
        {[...MY_ALMOST_DEALS].map((l, i) => (
          <div key={i} className="flex items-center gap-2 py-1.5"
            style={{ borderBottom: i < MY_ALMOST_DEALS.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
            <span className="text-xs font-semibold flex-1 truncate" style={{ color: '#0F172A' }}>{l.name}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: '#FEF3C7', color: '#D97706' }}>{l.product}</span>
            <span className="text-xs font-black flex-shrink-0 tabular-nums"
              style={{ color: '#0F172A', minWidth: 86, textAlign: 'right' }}>{l.amount.toLocaleString('ru')} ₸</span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-2 mt-1"
          style={{ borderTop: '2px solid #FDE68A' }}>
          <span className="text-xs font-bold" style={{ color: '#64748B' }}>Итого</span>
          <span className="text-xs font-black tabular-nums" style={{ color: '#D97706' }}>{fmtSum(d.almostAmt)}</span>
        </div>
      </KpiPop>

      {/* "Активных лидов": MY overdue leads sorted ↓ amount = matches card sub-text count */}
      <KpiPop show={kpiPop?.id === 'leads'} x={kpiPop?.x ?? 0} y={kpiPop?.y ?? 0}
        title={`${d.myOverdue.length} просроч. лидов · ↓ по сумме риска`}>
        {d.myOverdue.length === 0
          ? <p className="text-xs py-2 text-center" style={{ color: '#94A3B8' }}>Просроченных нет 🎉</p>
          : d.myOverdue.slice(0, 5).map((l, i) => (
              <div key={i} className="flex items-center gap-2 py-1.5"
                style={{ borderBottom: i < Math.min(d.myOverdue.length, 5) - 1 ? '1px solid #F1F5F9' : 'none' }}>
                <span className="text-xs font-semibold flex-1 truncate" style={{ color: '#DC2626' }}>{l.name}</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ background: '#FEE2E2', color: '#DC2626' }}>{l.product}</span>
                <span className="text-xs font-black flex-shrink-0 tabular-nums"
                  style={{ color: '#0F172A', minWidth: 86, textAlign: 'right' }}>{l.amount.toLocaleString('ru')} ₸</span>
              </div>
            ))
        }
        {d.myOverdue.length > 5 && (
          <div className="text-xs pt-1.5" style={{ color: '#94A3B8' }}>+{d.myOverdue.length - 5} ещё...</div>
        )}
      </KpiPop>

      {/* "Конверсия": MY per-product conv sorted ↓ pct = explains overall convPct card ✓ */}
      <KpiPop show={kpiPop?.id === 'conv'} x={kpiPop?.x ?? 0} y={kpiPop?.y ?? 0}
        title={`Конверсия по продуктам · общая ${d.convPct}%`}>
        {d.productConv.map((row, i) => (
          <div key={i} className="flex items-center gap-3 py-1.5"
            style={{ borderBottom: i < d.productConv.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
            <span className="text-xs font-semibold" style={{ color: '#0F172A', minWidth: 110 }}>{row.name}</span>
            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
              <div style={{ height: '100%', width: `${row.pct}%`, background: '#1E4D8C', borderRadius: 999 }} />
            </div>
            <span className="text-xs font-black tabular-nums" style={{ color: '#64748B', minWidth: 28, textAlign: 'right' }}>{row.pct}%</span>
          </div>
        ))}
      </KpiPop>

      {/* ── Funnel problem tasks tooltip ────────────────────────────────── */}
      {funnelTip !== null && (() => {
        const row = d.funnel[funnelTip.idx];
        return (
          <FunnelTaskTip
            tasks={row.problemTasks}
            overdueLeads={row.overdueLeads}
            x={funnelTip.x} y={funnelTip.y}
            stageName={row.name}
          />
        );
      })()}
    </div>
  );
}