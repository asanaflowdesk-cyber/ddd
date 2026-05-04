// Role-specific Dashboard variants — CRM Insurance
import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  TrendingUp, TrendingDown, Users, CheckSquare, AlertTriangle,
  BarChart2, Target, RefreshCw, Calendar, ArrowRight, Star,
  Building2, UserCheck, Shield, Award, ChevronUp, ChevronDown, ChevronRight,
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { parentalTasks } from '../data/parentalTaskData';
import { ParentalTaskCard } from '../components/ParentalTaskCard';
import { TaskDetailPanel } from '../components/TaskDetailPanel';
import { FloatingCardOverlay } from '../components/FloatingCardOverlay';
import type { ParentalTask } from '../data/mockData';

// ─── Shared helpers ────────────────────────────────────────────────────────────
const fmtSum = (n: number) =>
  n >= 1_000_000
    ? (n / 1_000_000).toFixed(1).replace('.0', '') + ' млн ₸'
    : Math.round(n).toLocaleString('ru') + ' ₸';

const MY_MANAGER = 'Иванов А.';
const MY_SM = 'Сидоров К.';
const TODAY = new Date(2026, 1, 20);
const isToday = (d: string) => {
  const [dd, mm, yy] = d.split('.').map(Number);
  return dd === TODAY.getDate() && mm === TODAY.getMonth() + 1 && yy === TODAY.getFullYear();
};

// ─── Mini KPI card ─────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, trend, color = '#1E4D8C', pct }: {
  label: string; value: string; sub?: string; trend?: 'up' | 'down' | 'neutral';
  color?: string; pct?: number;
}) {
  const tColor = trend === 'up' ? '#16A34A' : trend === 'down' ? '#DC2626' : '#94A3B8';
  return (
    <div className="rounded-xl p-4" style={{ background: '#FFF', border: '1px solid #E2E8F0' }}>
      <div className="text-xs uppercase tracking-wide mb-1.5" style={{ color: '#94A3B8' }}>{label}</div>
      <div className="text-xl font-bold mb-1" style={{ color: '#0F172A' }}>{value}</div>
      {sub && (
        <div className="flex items-center gap-1">
          {trend === 'up'   && <TrendingUp size={11} style={{ color: tColor }} />}
          {trend === 'down' && <TrendingDown size={11} style={{ color: tColor }} />}
          <span className="text-xs" style={{ color: tColor }}>{sub}</span>
        </div>
      )}
      {pct !== undefined && (
        <div className="mt-2">
          <div className="rounded-full overflow-hidden" style={{ height: 4, background: '#F1F5F9' }}>
            <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
          </div>
          <div className="text-xs mt-1 text-right font-semibold" style={{ color }}>{pct}%</div>
        </div>
      )}
    </div>
  );
}

// ─── Team performance row ──────────────────────────────────────────────────────
function ManagerRow({ rank, name, pct, fact, plan, deals, color = '#1E4D8C', branch }:
  { rank: number; name: string; pct: number; fact: number; plan: number; deals: number; color?: string; branch?: string }) {
  const bar = pct >= 80 ? '#16A34A' : pct >= 60 ? '#D97706' : '#DC2626';
  const initials = name.split(' ').map(w => w[0]).join('');
  return (
    <tr className="hover:bg-blue-50 transition-colors" style={{ borderBottom: '1px solid #F8FAFC' }}>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold w-5 text-center" style={{ color: '#94A3B8' }}>#{rank}</span>
          <div className="flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
            style={{ width: 28, height: 28, background: color, fontSize: 10 }}>{initials}</div>
          <div>
            <div className="text-sm font-semibold" style={{ color: '#0F172A' }}>{name}</div>
            {branch && <div className="text-xs" style={{ color: '#94A3B8' }}>{branch}</div>}
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 text-sm font-semibold" style={{ color: '#0F172A' }}>{fmtSum(fact)}</td>
      <td className="px-4 py-2.5 text-xs" style={{ color: '#94A3B8' }}>{fmtSum(plan)}</td>
      <td className="px-4 py-2.5">
        <span className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: pct >= 80 ? '#DCFCE7' : pct >= 60 ? '#FEF3C7' : '#FEE2E2', color: bar }}>
          {pct}%
        </span>
      </td>
      <td className="px-4 py-2.5 text-sm text-center font-medium" style={{ color: '#334155' }}>{deals}</td>
      <td className="px-4 py-2.5" style={{ minWidth: 100 }}>
        <div className="rounded-full overflow-hidden" style={{ height: 5, background: '#F1F5F9' }}>
          <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: bar }} />
        </div>
      </td>
    </tr>
  );
}

// ─── Section header ────────────────────────────────────────────────────────────
function SectionTitle({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-sm font-semibold" style={{ color: '#0F172A' }}>{children}</span>
      {count !== undefined && (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>{count}</span>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 2. SERVICE MANAGER
// ══════════════════════════════════════════════════════════════════════════════
export function DashboardServiceManager() {
  const navigate = useNavigate();
  const [selectedTask, setSelectedTask] = useState<ParentalTask | null>(null);

  const myTasks = parentalTasks.filter(t => t.manager === MY_SM);
  const todayTasks = myTasks.filter(t => isToday(t.deadline));
  const overdueTasks = myTasks.filter(t => t.overdue);

  const renewals = [
    { name: 'Алматова С.',   policy: 'КАСКО',  days: 3,  amount: 380_000, status: 'critical' },
    { name: 'Жаксыбеков Р.', policy: 'ДМС',    days: 7,  amount: 240_000, status: 'warning'  },
    { name: 'Петрова М.',    policy: 'ОСАГО',  days: 12, amount: 85_000,  status: 'normal'   },
    { name: 'Байтас О.',     policy: 'КАСКО',  days: 15, amount: 620_000, status: 'normal'   },
    { name: 'Нурланов А.',   policy: 'ДМС',    days: 19, amount: 180_000, status: 'normal'   },
  ];

  const statusColor = (s: string) =>
    s === 'critical' ? { bg: '#FEE2E2', color: '#DC2626', label: 'Критично' }
    : s === 'warning' ? { bg: '#FEF3C7', color: '#D97706', label: 'Скоро' }
    : { bg: '#DCFCE7', color: '#16A34A', label: 'Норма' };

  const C = { bg:'#F8FAFC', white:'#FFFFFF', border:'#E2E8F0', primary:'#0F172A', second:'#334155', muted:'#94A3B8', blue:'#1E4D8C', blueL:'#EFF6FF' };
  const s = { boxShadow:'0 1px 3px rgba(0,0,0,.05)' };

  // Phase distribution for chart
  const phaseChart = [
    { name: 'Лид',          count: myTasks.filter(t=>t.currentStepPhase==='lead').length,      color:'#7C3AED' },
    { name: 'Продажи',      count: myTasks.filter(t=>t.currentStepPhase==='sales').length,     color:'#F59E0B' },
    { name: 'Сервис',       count: myTasks.filter(t=>t.currentStepPhase==='service').length,   color:'#0891B2' },
    { name: 'Постпродажа',  count: myTasks.filter(t=>t.currentStepPhase==='aftercare').length, color:'#16A34A' },
  ];
  const phaseMax = Math.max(...phaseChart.map(p => p.count), 1);

  return (
    <div style={{ background: C.bg, minHeight:'100%', fontFamily:"'Inter',sans-serif", fontSize:13 }}>

      {/* TOP BAR */}
      <div style={{ background:C.white, borderBottom:`1px solid ${C.border}`, padding:'0 24px', height:52, display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ fontWeight:700, color:C.primary, fontSize:14 }}>
          Добрый день, Сидоров К.
          <span style={{ fontWeight:400, color:C.muted, fontSize:12 }}> — Сервис-менеджер · Пятница, 20 февраля 2026</span>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:8, background:'#EFF6FF', border:'1px solid #DBEAFE' }}>
            <RefreshCw size={13} style={{ color:C.blue }} />
            <span style={{ fontSize:12, fontWeight:600, color:C.blue }}>12 полисов на продлении</span>
          </div>
          <button onClick={() => navigate('/tasks')} style={{ padding:'6px 14px', borderRadius:8, border:`1px solid ${C.border}`, background:C.white, color:C.second, fontSize:12, fontWeight:600, cursor:'pointer' }}>
            Все задачи →
          </button>
        </div>
      </div>

      <div style={{ padding:'16px 24px', display:'flex', flexDirection:'column', gap:14 }}>

        {/* KPI CARDS — rich hovers */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12, position:'relative', zIndex:10 }}>
          <KpiCardBD
            label="АКТИВНЫХ КЛИЕНТОВ" value="47" sub="▲ +3 этот месяц" subColor="#16A34A"
            tooltipTitle="Статус клиентов"
            tooltipRows={[
              { text:'Полисы активны',    right:'38', rightColor:'#16A34A' },
              { text:'На продлении',      right:'9',  rightColor:'#D97706' },
              { text:'Риск расторжения',  right:'3',  rightColor:'#DC2626' },
            ]}
          />
          <KpiCardBD
            label="ПОЛИСОВ НА ПРОДЛЕНИИ" value="12" sub="3 просрочено" subColor="#DC2626"
            highlight
            tooltipTitle="По продукту"
            tooltipRows={[
              { text:'КАСКО',  right:'5', rightColor:'#1E4D8C' },
              { text:'ДМС',    right:'4', rightColor:'#0891B2' },
              { text:'ОСАГО',  right:'3', rightColor:'#F59E0B' },
            ]}
          />
          <KpiCardBD
            label="МОИ ЗАДАЧИ (ВСЕГО)" value={String(myTasks.length)} sub={`${overdueTasks.length} просрочено`} subColor={overdueTasks.length > 0 ? '#DC2626' : '#16A34A'}
            tooltipTitle="По фазе воронки"
            tooltipRows={[
              { text:'Лид',         right:String(myTasks.filter(t=>t.currentStepPhase==='lead').length),      dotColor:'#7C3AED' },
              { text:'Продажи',     right:String(myTasks.filter(t=>t.currentStepPhase==='sales').length),     dotColor:'#F59E0B' },
              { text:'Сервис',      right:String(myTasks.filter(t=>t.currentStepPhase==='service').length),   dotColor:'#0891B2' },
              { text:'Постпродажа', right:String(myTasks.filter(t=>t.currentStepPhase==='aftercare').length), dotColor:'#16A34A' },
            ]}
          />
          <KpiCardBD
            label="ВЫПОЛНЕНО ЗАДАЧ" value="18 / 24" sub="+4 сегодня" subColor="#16A34A"
            tooltipTitle="Прогресс месяца"
            tooltipRows={[
              { text:'Выполнено',  right:'18', rightColor:'#16A34A' },
              { text:'В работе',  right:'6',  rightColor:'#D97706' },
              { text:'Выполнено %', right:'75%', rightColor:'#1E4D8C' },
            ]}
          />
          <KpiCardBD
            label="ЗАДАЧИ НА СЕГОДНЯ" value={String(todayTasks.length || overdueTasks.length)} sub={overdueTasks.length > 0 ? `${overdueTasks.length} просрочено` : 'На текущий день'} subColor={overdueTasks.length > 0 ? '#DC2626' : '#64748B'}
            tooltipTitle="Ближайшие дедлайны"
            tooltipRows={(todayTasks.length > 0 ? todayTasks : overdueTasks).slice(0, 4).map(t => ({
              text: t.name.slice(0, 28) + (t.name.length > 28 ? '…' : ''),
              right: t.deadline, rightColor: t.overdue ? '#DC2626' : '#64748B',
              clickable: true,
            }))}
          />
        </div>

        {/* MAIN 2-COL GRID */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 380px', gap:14, alignItems:'start' }}>

          {/* LEFT: Renewals + single tasks block */}
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

            {/* Renewals table */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
              <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span style={{ fontSize:14 }}>🔄</span>
                  <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Полисы на продлении</span>
                  <span style={{ background:'#FEF3C7', color:'#D97706', borderRadius:20, padding:'1px 8px', fontSize:11, fontWeight:700 }}>{renewals.length}</span>
                </div>
                <button onClick={() => navigate('/counterparties')} style={{ fontSize:11, fontWeight:600, color:C.blue, background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                  Все контрагенты <ArrowRight size={11} />
                </button>
              </div>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:'#FAFBFC', borderBottom:`1px solid ${C.border}` }}>
                    {['КЛИЕНТ','ПРОДУКТ','ДНЕЙ','СУММА','СТАТУС'].map(h => (
                      <th key={h} style={{ padding:'7px 14px', textAlign:'left', fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:'.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {renewals.map(r => {
                    const sc = statusColor(r.status);
                    return (
                      <tr key={r.name}
                        style={{ borderBottom:'1px solid #F8FAFC', cursor:'pointer' }}
                        onClick={() => setSelectedTask(myTasks[0] ?? parentalTasks[0])}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='#F8FAFC'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                      >
                        <td style={{ padding:'9px 14px', fontWeight:600, color:C.primary, fontSize:12 }}>{r.name}</td>
                        <td style={{ padding:'9px 14px' }}>
                          <span style={{ fontSize:11, fontWeight:600, background:'#EFF6FF', color:C.blue, borderRadius:20, padding:'2px 8px' }}>{r.policy}</span>
                        </td>
                        <td style={{ padding:'9px 14px', fontSize:12, fontWeight:700, color: r.days <= 7 ? '#DC2626':'#64748B' }}>{r.days} дн.</td>
                        <td style={{ padding:'9px 14px', fontSize:12, fontWeight:600, color:'#16A34A' }}>{fmtSum(r.amount)}</td>
                        <td style={{ padding:'9px 14px' }}>
                          <span style={{ fontSize:11, fontWeight:600, background:sc.bg, color:sc.color, borderRadius:20, padding:'2px 8px' }}>{sc.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tasks by phase chart */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, padding:'14px 18px', ...s }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:12 }}>
                <BarChart2 size={14} style={{ color:C.blue }} />
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Задачи по фазам воронки</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {phaseChart.map(p => (
                  <div key={p.name} style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ fontSize:11, color:C.second, minWidth:96 }}>{p.name}</div>
                    <div style={{ flex:1, height:16, borderRadius:4, background:'#F1F5F9', overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${(p.count/phaseMax)*100}%`, borderRadius:4, background:p.color, display:'flex', alignItems:'center', paddingLeft:6, transition:'width .4s' }}>
                        {p.count > 0 && <span style={{ fontSize:10, fontWeight:700, color:'#fff' }}>{p.count}</span>}
                      </div>
                    </div>
                    <span style={{ fontSize:11, fontWeight:700, color:p.color, minWidth:24, textAlign:'right' }}>{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: single unified task block */}
          <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
            <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <CheckSquare size={14} style={{ color:C.blue }} />
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Мои задачи</span>
              </div>
              <span style={{ fontSize:11, fontWeight:700, background:'#FEF3C7', color:'#D97706', borderRadius:20, padding:'2px 8px' }}>
                {todayTasks.length || overdueTasks.length} сегодня
              </span>
            </div>
            {myTasks.length === 0 && (
              <div style={{ padding:32, textAlign:'center', fontSize:12, color:C.muted }}>Нет активных задач</div>
            )}
            {(todayTasks.length > 0 ? todayTasks : myTasks).slice(0, 8).map(t => (
              <ParentalTaskCard key={t.id} task={t} compact onClick={() => setSelectedTask(t)} />
            ))}
            <button onClick={() => navigate('/tasks')} style={{ width:'100%', padding:'10px 18px', background:'none', border:'none', borderTop:`1px solid ${C.border}`, cursor:'pointer', display:'flex', alignItems:'center', gap:4, fontSize:12, fontWeight:600, color:C.blue }}>
              Все задачи ({myTasks.length}) <ArrowRight size={12} />
            </button>
          </div>

        </div>
      </div>

      {selectedTask && (
        <FloatingCardOverlay>
          <TaskDetailPanel task={selectedTask} onClose={() => setSelectedTask(null)} />
        </FloatingCardOverlay>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// COMPARE MODAL  (used by DashboardBranchDirector)
// ══════════════════════════════════════════════════════════════════════════════

const C_M = {
  white: '#fff', border: '#E2E8F0', primary: '#0F172A',
  second: '#334155', muted: '#94A3B8', blue: '#1E4D8C',
  green: '#16A34A', red: '#DC2626',
};

const fmtM = (n: number) =>
  n >= 1_000_000
    ? (n / 1_000_000).toFixed(2).replace(/\.?0+$/, '') + ' млн ₸'
    : n.toLocaleString('ru') + ' ₸';

const MGR_DATA: Record<string, { closed:number; leads:number; conv:number; avgCheck:number; tasks:string; rank:string }> = {
  'Ким А.':     { closed:2_730_000, leads:28, conv:91, avgCheck:97_500,  tasks:'48/52', rank:'#1' },
  'Петрова М.': { closed:2_460_000, leads:24, conv:82, avgCheck:102_500, tasks:'42/46', rank:'#2' },
  'Иванов А.':  { closed:2_010_000, leads:32, conv:67, avgCheck:62_813,  tasks:'31/38', rank:'#3' },
  'Сидоров К.': { closed:1_350_000, leads:18, conv:45, avgCheck:75_000,  tasks:'24/32', rank:'#4' },
  'Жуков Д.':   { closed:840_000,   leads:21, conv:28, avgCheck:40_000,  tasks:'19/28', rank:'#5' },
};
const MGR_NAMES = Object.keys(MGR_DATA);
const MGR_COLORS: Record<string,string> = {
  'Ким А.':'#0891B2','Петрова М.':'#16A34A','Иванов А.':'#1E4D8C','Сидоров К.':'#7C3AED','Жуков Д.':'#F97316',
};

const BRANCH_DATA: Record<string, { closed:number; managers:number; conv:number; avgCheck:number; leads:number; rank:string }> = {
  'Алматы — Главный': { closed:8_400_000, managers:5, conv:71, avgCheck:227_027, leads:184, rank:'#2' },
  'Астана':           { closed:9_600_000, managers:6, conv:78, avgCheck:263_014, leads:201, rank:'#1' },
  'Шымкент':          { closed:5_200_000, managers:4, conv:62, avgCheck:185_714, leads:132, rank:'#3' },
  'Атырау':           { closed:3_800_000, managers:3, conv:58, avgCheck:172_727, leads:98,  rank:'#4' },
  'Актобе':           { closed:2_900_000, managers:3, conv:51, avgCheck:145_000, leads:84,  rank:'#5' },
};
const BRANCH_NAMES = Object.keys(BRANCH_DATA);

const PRODUCT_DATA: Record<string, { sold:number; deals:number; conv:number; avgCheck:number; leads:number; trend:number }> = {
  'КАСКО':        { sold:3_200_000, deals:14, conv:74, avgCheck:228_571, leads:38, trend:12 },
  'ДМС':          { sold:2_100_000, deals:9,  conv:61, avgCheck:233_333, leads:29, trend:5  },
  'ОСАГО':        { sold:1_400_000, deals:31, conv:85, avgCheck:45_161,  leads:58, trend:-3 },
  'Страх. жизни': { sold:1_200_000, deals:4,  conv:52, avgCheck:300_000, leads:15, trend:18 },
  'НС':           { sold:500_000,   deals:6,  conv:67, avgCheck:83_333,  leads:17, trend:2  },
};
const PRODUCT_NAMES = Object.keys(PRODUCT_DATA);

const PERIOD_ROWS = [
  { label:'Закрыто',        feb26:'8 400 000 ₸', jan26:'7 770 000 ₸', feb25:'5 900 000 ₸', dMoM:'+8%',  dYoY:'+42%' },
  { label:'Лидов',          feb26:'184',          jan26:'174',          feb25:'148',          dMoM:'+6%',  dYoY:'+24%' },
  { label:'Конверсия',      feb26:'71%',          jan26:'68%',          feb25:'63%',          dMoM:'+3рр', dYoY:'+8рр' },
  { label:'Ср. чек',        feb26:'227 000 ₸',   jan26:'210 000 ₸',   feb25:'189 000 ₸',   dMoM:'+8%',  dYoY:'+20%' },
  { label:'Новых клиентов', feb26:'23',           jan26:'19',           feb25:'17',           dMoM:'+21%', dYoY:'+35%' },
  { label:'Задач (всего)',  feb26:'165',          jan26:'154',          feb25:'127',          dMoM:'+7%',  dYoY:'+30%' },
];

type CmpTab = 'manager'|'branch'|'product'|'period';

function CompareModal({ onClose }: { onClose:()=>void }) {
  const [tab, setTab]   = useState<CmpTab>('manager');
  const [mgrA, setMgrA] = useState('Иванов А.');
  const [mgrB, setMgrB] = useState('Петрова М.');
  const [brA,  setBrA]  = useState('Алматы — Главный');
  const [brB,  setBrB]  = useState('Астана');
  const [prA,  setPrA]  = useState('КАСКО');
  const [prB,  setPrB]  = useState('ДМС');

  const TABS:{id:CmpTab;label:string}[] = [
    {id:'manager',label:'Менеджер vs Менеджер'},
    {id:'branch', label:'Филиал vs Филиал'},
    {id:'product',label:'Продукт vs Продукт'},
    {id:'period', label:'Период'},
  ];

  const Sel = ({val,onChange,opts}:{val:string;onChange:(v:string)=>void;opts:string[]}) => (
    <select value={val} onChange={e=>onChange(e.target.value)} style={{
      flex:1,padding:'8px 12px',borderRadius:8,
      border:`1.5px solid ${C_M.border}`,background:C_M.white,
      fontSize:13,fontWeight:600,color:C_M.primary,cursor:'pointer',outline:'none',
    }}>
      {opts.map(o=><option key={o} value={o}>{o}</option>)}
    </select>
  );

  type Row = {label:string;val:string;better:boolean};

  const buildMgr = (key:string):Row[] => {
    const d = MGR_DATA[key];
    return [
      {label:'Закрыто',         val:fmtM(d.closed),      better:false},
      {label:'Лидов активных',  val:String(d.leads),     better:false},
      {label:'Конверсия',       val:`${d.conv}%`,        better:false},
      {label:'Ср. чек',         val:fmtM(d.avgCheck),    better:false},
      {label:'Задач выполнено', val:d.tasks,             better:false},
      {label:'Рейтинг (филиал)',val:d.rank,              better:false},
    ];
  };
  const buildBr = (key:string):Row[] => {
    const d = BRANCH_DATA[key];
    return [
      {label:'Закрыто',       val:fmtM(d.closed),      better:false},
      {label:'Менеджеров',    val:String(d.managers),  better:false},
      {label:'Конверсия',     val:`${d.conv}%`,        better:false},
      {label:'Ср. чек',       val:fmtM(d.avgCheck),   better:false},
      {label:'Лидов (всего)', val:String(d.leads),    better:false},
      {label:'Рейтинг (сеть)',val:d.rank,             better:false},
    ];
  };
  const buildPr = (key:string):Row[] => {
    const d = PRODUCT_DATA[key];
    return [
      {label:'Продано (сумма)', val:fmtM(d.sold),                                 better:false},
      {label:'Кол-во сделок',   val:String(d.deals),                              better:false},
      {label:'Конверсия',       val:`${d.conv}%`,                                 better:false},
      {label:'Ср. чек',         val:fmtM(d.avgCheck),                            better:false},
      {label:'Лидов',           val:String(d.leads),                              better:false},
      {label:'Динамика MoM',    val:`${d.trend>0?'+':''}${d.trend}%`,            better:false},
    ];
  };

  const annotate = (rA:Row[],rB:Row[]):{rA:Row;rB:Row}[] =>
    rA.map((r,i)=>{
      const parseNum = (s:string)=>parseFloat(s.replace(/[^\d.,-]/g,'').replace(',','.'));
      const a=parseNum(r.val), b=parseNum(rB[i].val);
      const isRank = r.label.includes('Рейтинг');
      return {
        rA:{...r,  better:!isNaN(a)&&!isNaN(b)&&(isRank?a<b:a>b)},
        rB:{...rB[i],better:!isNaN(a)&&!isNaN(b)&&(isRank?b<a:b>a)},
      };
    });

  const SideCard = ({title,color,rows}:{title:string;color:string;rows:Row[]}) => (
    <div style={{flex:1,borderRadius:10,border:`1.5px solid ${color}33`,background:'#FAFBFC',overflow:'hidden'}}>
      <div style={{padding:'10px 14px',borderBottom:`1px solid ${color}22`,background:`${color}0D`}}>
        <span style={{fontWeight:700,fontSize:14,color}}>{title}</span>
      </div>
      <div style={{padding:'4px 14px 10px'}}>
        {rows.map(r=>(
          <div key={r.label} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #F1F5F9'}}>
            <span style={{fontSize:12,color:C_M.second}}>{r.label}</span>
            <span style={{fontWeight:700,fontSize:13,color:r.better?C_M.green:C_M.primary}}>{r.val}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const SideBySide = ({nameA,colA,rowsA,nameB,colB,rowsB}:{
    nameA:string;colA:string;rowsA:Row[];nameB:string;colB:string;rowsB:Row[];
  }) => {
    const pairs = annotate(rowsA,rowsB);
    return (
      <div style={{display:'flex',gap:12}}>
        <SideCard title={nameA} color={colA} rows={pairs.map(p=>p.rA)}/>
        <SideCard title={nameB} color={colB} rows={pairs.map(p=>p.rB)}/>
      </div>
    );
  };

  return (
    <>
      <style>{`@keyframes cmpIn{from{opacity:0;transform:translate(-50%,-50%) scale(.95)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}`}</style>
      <div onClick={onClose} style={{position:'fixed',inset:0,zIndex:200,background:'rgba(15,23,42,.45)',backdropFilter:'blur(3px)'}}/>
      <div style={{
        position:'fixed',top:'50%',left:'50%',zIndex:201,
        transform:'translate(-50%,-50%)',
        width:620,maxHeight:'88vh',overflowY:'auto',
        background:C_M.white,borderRadius:16,
        boxShadow:'0 24px 80px rgba(0,0,0,.22)',
        animation:'cmpIn .18s ease both',
        fontFamily:"'Inter',sans-serif",
      }}>
        {/* Header */}
        <div style={{
          padding:'18px 22px 14px',display:'flex',alignItems:'center',justifyContent:'space-between',
          borderBottom:`1px solid ${C_M.border}`,
          position:'sticky',top:0,background:C_M.white,zIndex:10,borderRadius:'16px 16px 0 0',
        }}>
          <span style={{fontWeight:800,fontSize:17,color:C_M.primary}}>Сравнение</span>
          <button onClick={onClose} style={{
            width:28,height:28,borderRadius:7,border:`1px solid ${C_M.border}`,
            background:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',
            color:C_M.muted,fontSize:16,lineHeight:1,
          }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{padding:'14px 22px 0',display:'flex',gap:6,flexWrap:'wrap'}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              padding:'6px 14px',borderRadius:20,border:'none',cursor:'pointer',
              fontSize:12,fontWeight:600,transition:'all .15s',
              background:tab===t.id?C_M.blue:'#F1F5F9',
              color:tab===t.id?'#fff':C_M.second,
            }}>{t.label}</button>
          ))}
        </div>

        {/* Body */}
        <div style={{padding:'16px 22px 20px'}}>

          {tab==='manager'&&(
            <>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16}}>
                <Sel val={mgrA} onChange={setMgrA} opts={MGR_NAMES}/>
                <span style={{fontWeight:700,color:C_M.muted,fontSize:13,flexShrink:0}}>VS</span>
                <Sel val={mgrB} onChange={setMgrB} opts={MGR_NAMES}/>
              </div>
              <SideBySide
                nameA={mgrA} colA={MGR_COLORS[mgrA]??C_M.blue} rowsA={buildMgr(mgrA)}
                nameB={mgrB} colB={MGR_COLORS[mgrB]??C_M.green} rowsB={buildMgr(mgrB)}
              />
            </>
          )}

          {tab==='branch'&&(
            <>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16}}>
                <Sel val={brA} onChange={setBrA} opts={BRANCH_NAMES}/>
                <span style={{fontWeight:700,color:C_M.muted,fontSize:13,flexShrink:0}}>VS</span>
                <Sel val={brB} onChange={setBrB} opts={BRANCH_NAMES}/>
              </div>
              <SideBySide
                nameA={brA} colA={C_M.blue} rowsA={buildBr(brA)}
                nameB={brB} colB='#7C3AED' rowsB={buildBr(brB)}
              />
            </>
          )}

          {tab==='product'&&(
            <>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16}}>
                <Sel val={prA} onChange={setPrA} opts={PRODUCT_NAMES}/>
                <span style={{fontWeight:700,color:C_M.muted,fontSize:13,flexShrink:0}}>VS</span>
                <Sel val={prB} onChange={setPrB} opts={PRODUCT_NAMES}/>
              </div>
              <SideBySide
                nameA={prA} colA='#F97316' rowsA={buildPr(prA)}
                nameB={prB} colB='#0891B2' rowsB={buildPr(prB)}
              />
            </>
          )}

          {tab==='period'&&(
            <div style={{borderRadius:10,border:`1px solid ${C_M.border}`,overflow:'hidden'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{background:'#F8FAFC',borderBottom:`1px solid ${C_M.border}`}}>
                    {['ПОКАЗАТЕЛЬ','ФЕВ 2026','ЯНВ 2026','ФЕВ 2025','MoM','YoY'].map(h=>(
                      <th key={h} style={{
                        padding:'9px 12px',textAlign:h==='ПОКАЗАТЕЛЬ'?'left':'right',
                        fontSize:10,fontWeight:700,color:C_M.muted,
                        textTransform:'uppercase',letterSpacing:'.4px',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIOD_ROWS.map((r,i)=>(
                    <tr key={r.label} style={{borderBottom:i<PERIOD_ROWS.length-1?`1px solid #F8FAFC`:'none'}}
                      onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='#F8FAFC'}
                      onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
                      <td style={{padding:'9px 12px',fontSize:12,color:C_M.second}}>{r.label}</td>
                      <td style={{padding:'9px 12px',fontSize:12,fontWeight:700,color:C_M.primary,textAlign:'right'}}>{r.feb26}</td>
                      <td style={{padding:'9px 12px',fontSize:12,color:C_M.second,textAlign:'right'}}>{r.jan26}</td>
                      <td style={{padding:'9px 12px',fontSize:12,color:C_M.muted,textAlign:'right'}}>{r.feb25}</td>
                      <td style={{padding:'9px 12px',textAlign:'right'}}>
                        <span style={{fontSize:11,fontWeight:700,color:r.dMoM.startsWith('+')?C_M.green:C_M.red}}>{r.dMoM}</span>
                      </td>
                      <td style={{padding:'9px 12px',textAlign:'right'}}>
                        <span style={{fontSize:11,fontWeight:700,color:r.dYoY.startsWith('+')?C_M.green:C_M.red}}>{r.dYoY}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding:'12px 22px',borderTop:`1px solid ${C_M.border}`,
          display:'flex',justifyContent:'flex-end',gap:10,
          position:'sticky',bottom:0,background:C_M.white,borderRadius:'0 0 16px 16px',
        }}>
          <button onClick={onClose} style={{
            padding:'9px 20px',borderRadius:8,border:`1px solid ${C_M.border}`,
            background:C_M.white,color:C_M.second,fontSize:13,fontWeight:600,cursor:'pointer',
          }}>Закрыть</button>
          <button style={{
            padding:'9px 20px',borderRadius:8,border:'none',
            background:C_M.blue,color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer',
          }}>Экспорт сравнения</button>
        </div>
      </div>
    </>
  );
}

// ── KPI card with rich hover dropdown panel ───────────────────────────────────
type KpiBDRow = {
  text: string; right?: string; rightColor?: string;
  barPct?: number; dotColor?: string; clickable?: boolean;
};
function KpiCardBD({ label, value, sub, subColor, highlight, tooltipTitle, tooltipRows }: {
  label: string; value: string; sub: string; subColor: string; highlight?: boolean;
  tooltipTitle: string; tooltipRows: KpiBDRow[];
}) {
  const navigate = useNavigate();
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        position: 'relative',
        background: highlight ? '#FFF5F5' : '#fff',
        border: `1px solid ${highlight ? '#FECACA' : hov ? '#BFDBFE' : '#E2E8F0'}`,
        borderRadius: 12, padding: '14px 16px',
        boxShadow: hov ? '0 4px 14px rgba(30,77,140,.10)' : '0 1px 3px rgba(0,0,0,.05)',
        cursor: 'default', transition: 'all .15s', zIndex: hov ? 20 : 1,
        fontFamily: "'Inter',sans-serif",
      }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: highlight ? '#DC2626' : '#0F172A', marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, color: subColor, fontWeight: 500 }}>{sub}</div>
      {hov && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 50,
          background: '#fff', borderRadius: 10, border: '1px solid #E2E8F0',
          boxShadow: '0 8px 28px rgba(0,0,0,.14)', padding: '10px 14px',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>{tooltipTitle}</div>
          {tooltipRows.map((r, i) => (
            <div key={i}
              onClick={r.clickable ? () => navigate('/counterparties') : undefined}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '6px 4px', borderTop: i > 0 ? '1px solid #F8FAFC' : 'none',
                cursor: r.clickable ? 'pointer' : 'default', borderRadius: 6,
              }}
              onMouseEnter={r.clickable ? e => (e.currentTarget as HTMLElement).style.background = '#F0F7FF' : undefined}
              onMouseLeave={r.clickable ? e => (e.currentTarget as HTMLElement).style.background = 'transparent' : undefined}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1, minWidth: 0 }}>
                {r.dotColor && <div style={{ width: 8, height: 8, borderRadius: '50%', background: r.dotColor, flexShrink: 0 }} />}
                <span style={{ fontSize: 12, color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.text}</span>
              </div>
              {r.barPct !== undefined ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 8 }}>
                  <div style={{ width: 56, height: 5, borderRadius: 3, background: '#F1F5F9', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${r.barPct}%`, borderRadius: 3, background: r.barPct < 50 ? '#F97316' : '#16A34A' }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: r.rightColor ?? '#F97316', minWidth: 30, textAlign: 'right' }}>{r.right}</span>
                </div>
              ) : r.right ? (
                <span style={{ fontSize: 12, fontWeight: 700, color: r.rightColor ?? '#0F172A', flexShrink: 0, marginLeft: 8 }}>{r.right}</span>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 3. BRANCH DIRECTOR
// ══════════════════════════════════════════════════════════════════════════════
export function DashboardBranchDirector() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<'Мес'|'Кв'|'Год'>('Мес');
  const [compareOpen, setCompareOpen] = useState(false);
  const [overlayTask, setOverlayTask] = useState<ParentalTask | null>(null);

  const C = {
    bg: '#F8FAFC', white: '#FFFFFF', border: '#E2E8F0',
    primary: '#0F172A', second: '#334155', muted: '#94A3B8',
    blue: '#1E4D8C', blueL: '#EFF6FF',
  };
  const fmt = (n: number) =>
    n >= 1_000_000 ? (n / 1_000_000).toFixed(1).replace('.0', '') + ' млн ₸'
    : n.toLocaleString('ru') + ' ₸';

  /** Find best matching task for a client/manager name, fall back to first task */
  const pickTask = (clientName: string, managerName?: string): ParentalTask => {
    return parentalTasks.find(t =>
      (managerName && t.manager === managerName) ||
      t.name.toLowerCase().includes(clientName.toLowerCase().split(' ')[0])
    ) ?? parentalTasks[0];
  };

  const BRANCH_NAME = 'Алматы — Главный';
  const FACT  = 8_400_000;
  const PLAN  = 15_000_000;
  const PLAN_PCT = Math.round((FACT / PLAN) * 100); // 56

  const managers = [
    { name: 'Ким А.',      closed: 2_730_000, leads: 28, pct: 91, color: '#0891B2' },
    { name: 'Петрова М.',  closed: 2_460_000, leads: 24, pct: 82, color: '#16A34A' },
    { name: 'Иванов А.',   closed: 2_010_000, leads: 32, pct: 67, color: '#1E4D8C' },
    { name: 'Сидоров К.',  closed: 1_350_000, leads: 18, pct: 45, color: '#7C3AED' },
    { name: 'Жуков Д.',    closed:   840_000, leads: 21, pct: 28, color: '#F97316' },
  ];
  const getStatus = (pct: number) =>
    pct >= 80 ? { label: '✓ Норма',      bg: '#DCFCE7', color: '#16A34A' }
    : pct >= 60 ? { label: '— Средний',   bg: '#F1F5F9', color: '#64748B' }
    : pct >= 40 ? { label: '⚠ Риск',      bg: '#FEF3C7', color: '#D97706' }
    :             { label: '✕ Ниже плана', bg: '#FEE2E2', color: '#DC2626' };

  const CHART_MES = [
    { w: '3-9 фев',   am: 80,  as: 160, sh: 60  },
    { w: '10-16 фев', am: 160, as: 220, sh: 100 },
    { w: '17-23 фев', am: 240, as: 260, sh: 140 },
    { w: '24-28 фев', am: 320, as: 300, sh: 160 },
  ];
  const CHART_KV = [
    { w: 'Янв', am: 220, as: 280, sh: 140 },
    { w: 'Фев', am: 320, as: 300, sh: 160 },
    { w: 'Мар', am: 280, as: 260, sh: 180 },
  ];
  const CHART_GOD = [
    { w: 'Q1 25', am: 180, as: 240, sh: 100 },
    { w: 'Q2 25', am: 240, as: 280, sh: 140 },
    { w: 'Q3 25', am: 260, as: 300, sh: 160 },
    { w: 'Q4 25', am: 300, as: 310, sh: 170 },
    { w: 'Q1 26', am: 320, as: 320, sh: 180 },
  ];
  const chartData = period === 'Мес' ? CHART_MES : period === 'Кв' ? CHART_KV : CHART_GOD;

  const funnel = [
    { label: 'Входящий поток', count: 184, color: '#38BDF8' },
    { label: 'Квалификация',   count: 132, color: '#34D399' },
    { label: 'В рабо��е',       count: 96,  color: '#FBBF24' },
    { label: 'Оформление',     count: 52,  color: '#F97316' },
    { label: 'Закрыто',        count: 37,  color: '#16A34A' },
  ];
  const funnelMax = funnel[0].count;

  const alerts = [
    { name: 'Жаксыбеков Е.',  warn: 'Решение до пятницы',    amount: 450_000,   color: '#F97316', bg: '#FFF7ED', initials: 'Ж' },
    { name: 'ТОО "КазСтрой"', warn: 'Нет активности 7 дней', amount: 1_200_000, color: '#EF4444', bg: '#FEF2F2', initials: 'Т' },
    { name: 'Нурланов Б.',     warn: 'Просрочен',             amount: 180_000,   color: '#DC2626', bg: '#FEE2E2', initials: 'Н' },
  ];

  const s = { boxShadow: '0 1px 3px rgba(0,0,0,.05)' };

  return (
    <div style={{ background: C.bg, minHeight: '100%', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>

      {/* ── TOP PROGRESS BAR ─────────────────────────────────────────────── */}
      <div style={{
        background: C.white, borderBottom: `1px solid ${C.border}`,
        padding: '0 24px', height: 52,
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{ fontWeight: 700, color: C.primary, whiteSpace: 'nowrap', fontSize: 14 }}>
          Филиал {BRANCH_NAME}:&nbsp;
          <span style={{ color: C.blue }}>8 400 000 ₸</span>
        </div>
        <div style={{ flex: 1, height: 8, borderRadius: 4, background: '#F1F5F9', overflow: 'hidden', minWidth: 0 }}>
          <div style={{
            height: '100%', borderRadius: 4, width: `${PLAN_PCT}%`,
            background: 'linear-gradient(90deg,#F59E0B,#FBBF24)',
            transition: 'width .4s ease',
          }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <span style={{ fontWeight: 700, color: C.blue, fontSize: 14 }}>{PLAN_PCT}%</span>
          <span style={{ color: C.muted, fontSize: 12, whiteSpace: 'nowrap' }}>
            План: 15 000 000 ₸ &nbsp;|&nbsp; Февраль 2026
          </span>
          <button onClick={() => setCompareOpen(true)} style={{
            padding: '5px 14px', borderRadius: 6, border: `1px solid ${C.border}`,
            background: C.white, color: C.second, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            transition: 'all .15s',
          }}>↑↓ Сравнить</button>
          <div style={{ display: 'flex', gap: 2, background: '#F1F5F9', borderRadius: 7, padding: 2 }}>
            {(['Мес','Кв','Год'] as const).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{
                padding: '4px 12px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 600, transition: 'all .15s',
                background: period === p ? C.white : 'transparent',
                color: period === p ? C.blue : C.muted,
                boxShadow: period === p ? '0 1px 4px rgba(0,0,0,.08)' : 'none',
              }}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── KPI CARDS ─────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
          <KpiCardBD
            label="ЗАКРЫТО (ФИЛИАЛ)" value="8.4 млн ₸"
            sub="▲ +8% vs прошлый месяц" subColor="#16A34A"
            tooltipTitle="Топ-5 сделок филиала"
            tooltipRows={[
              { text: 'АО "КазЭнерго" — ДМС',   right: '1 800 000 ₸', clickable: true },
              { text: 'ТОО "КазСтрой" — КАСКО',  right: '1 200 000 ₸', clickable: true },
              { text: 'Нурмаганбетов А.',          right: '750 000 ₸',   clickable: true },
              { text: 'ТОО "АлтынГрупп"',         right: '680 000 ₸',   clickable: true },
              { text: 'Жаксыбеков Е.',             right: '450 000 ₸',   clickable: true },
            ]}
          />
          <KpiCardBD
            label="ПОЧТИ ЗАКРЫТО" value="5.2 млн ₸"
            sub="18 сделок в работе" subColor={C.muted}
            tooltipTitle="Крупнейшие в финале"
            tooltipRows={[
              { text: 'ТОО "МегаТех"',      right: '2 100 000 ₸', clickable: true },
              { text: 'АО "КазМунай"',       right: '1 500 000 ₸', clickable: true },
              { text: 'Байтасов Р. — VIP',   right: '800 000 ₸',   clickable: true },
            ]}
          />
          <KpiCardBD
            label="МЕНЕДЖЕРОВ АКТИВНЫХ" value="8 / 10"
            sub="2 ниже плана" subColor="#D97706"
            tooltipTitle="Ниже плана (< 50%)"
            tooltipRows={[
              { text: 'Жуков Д.',   right: '28%', rightColor: '#F97316', barPct: 28 },
              { text: 'Сидоров К.', right: '45%', rightColor: '#F97316', barPct: 45 },
            ]}
          />
          <KpiCardBD
            label="КОНВЕРСИЯ (ФИЛИАЛ)" value="71%"
            sub="▲ +3рр vs прошлый меся��" subColor="#16A34A"
            tooltipTitle="Конверсия по продуктам"
            tooltipRows={[
              { text: 'ДМС',   right: '84%', rightColor: '#16A34A' },
              { text: 'КАСКО', right: '76%', rightColor: '#16A34A' },
              { text: 'Жизнь', right: '63%', rightColor: '#D97706' },
              { text: 'ОСАГО', right: '58%', rightColor: '#D97706' },
            ]}
          />
          <KpiCardBD
            label="ПРОБЛЕМНЫХ СДЕЛОК" value="11"
            sub="Требуют внимания" subColor="#DC2626"
            highlight
            tooltipTitle="По типу проблемы"
            tooltipRows={[
              { text: 'Нет активности 7+ дней',  right: '5', rightColor: '#DC2626', dotColor: '#DC2626' },
              { text: 'Просроченный дедлайн',     right: '4', rightColor: '#F97316', dotColor: '#F97316' },
              { text: 'Решение до пятницы',       right: '2', rightColor: '#D97706', dotColor: '#D97706' },
            ]}
          />
        </div>

        {/* ── MAIN 2-COL GRID ───────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 372px', gap: 16, alignItems: 'start' }}>

          {/* LEFT ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Manager table */}
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
              <div style={{
                padding: '12px 18px', borderBottom: `1px solid ${C.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: '#FAFBFC',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={14} style={{ color: C.blue }} />
                  <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Менеджеры филиала</span>
                </div>
                <button onClick={() => setCompareOpen(true)} style={{
                  padding: '5px 14px', borderRadius: 6, border: `1px solid ${C.border}`,
                  background: C.white, color: C.second, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  transition: 'all .15s',
                }}>↑↓ Сравнить</button>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#FAFBFC', borderBottom: `1px solid ${C.border}` }}>
                    {(['МЕНЕДЖЕР','ЗАКРЫТО','ЛИДЫ','%','СТАТУС']).map(h => (
                      <th key={h} style={{
                        padding: '8px 16px', textAlign: 'left', fontSize: 11,
                        fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {managers.map((m, i) => {
                    const st = getStatus(m.pct);
                    const initials = m.name.split(' ').map((w: string) => w[0]).join('');
                    return (
                      <tr key={m.name}
                        style={{ borderBottom: i < managers.length - 1 ? `1px solid #F8FAFC` : 'none', cursor: 'default' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8FAFC'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: '10px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{
                              width: 28, height: 28, borderRadius: '50%', background: m.color, color: '#fff',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 10, fontWeight: 700, flexShrink: 0,
                            }}>{initials}</div>
                            <span style={{ fontWeight: 600, color: C.primary, fontSize: 13 }}>{m.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '10px 16px', fontWeight: 600, color: C.primary }}>{fmt(m.closed)}</td>
                        <td style={{ padding: '10px 16px', color: C.second }}>{m.leads}</td>
                        <td style={{ padding: '10px 16px' }}>
                          <span style={{ fontWeight: 700, color: m.pct >= 80 ? '#16A34A' : m.pct >= 60 ? C.second : m.pct >= 40 ? '#D97706' : '#DC2626' }}>
                            {m.pct}%
                          </span>
                        </td>
                        <td style={{ padding: '10px 16px' }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', padding: '3px 10px',
                            borderRadius: 20, fontSize: 11, fontWeight: 600,
                            background: st.bg, color: st.color,
                          }}>{st.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ padding: '10px 16px', borderTop: `1px solid #F8FAFC` }}>
                <button onClick={() => navigate('/counterparties')} style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: C.blue, fontSize: 12, fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: 4, padding: 0,
                }}>
                  Все менеджеры <ChevronRight size={12} />
                </button>
              </div>
            </div>

            {/* Revenue chart */}
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
              <div style={{
                padding: '12px 18px', borderBottom: `1px solid ${C.border}`,
                display: 'flex', alignItems: 'center', gap: 10, background: '#FAFBFC', flexWrap: 'wrap',
              }}>
                <TrendingUp size={14} style={{ color: C.blue, flexShrink: 0 }} />
                <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>
                  Динамика выручки — {BRANCH_NAME} vs другие
                </span>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  {/* Period tabs */}
                  <div style={{ display: 'flex', gap: 2, background: '#F1F5F9', borderRadius: 6, padding: 2 }}>
                    {(['Мес','Кв','Год'] as const).map(p => (
                      <button key={p} onClick={() => setPeriod(p)} style={{
                        padding: '3px 10px', borderRadius: 4, border: 'none', cursor: 'pointer',
                        fontSize: 12, fontWeight: 600, transition: 'all .15s',
                        background: period === p ? C.white : 'transparent',
                        color: period === p ? C.blue : C.muted,
                        boxShadow: period === p ? '0 1px 3px rgba(0,0,0,.08)' : 'none',
                      }}>{p}</button>
                    ))}
                  </div>
                  {/* Legend */}
                  {[
                    { label: 'Алматы Гл.', color: '#1E4D8C' },
                    { label: 'Астана',     color: '#16A34A' },
                    { label: 'Шымкент',    color: '#F97316' },
                  ].map(l => (
                    <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.second }}>
                      <div style={{ width: 18, height: 2.5, background: l.color, borderRadius: 2 }} />
                      {l.label}
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ padding: '16px 8px 8px', height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="w" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} tickFormatter={v => `${v}M`} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 12 }}
                      formatter={(v: number, name: string) => [`${v}M ₸`, name === 'am' ? 'Алматы Гл.' : name === 'as' ? 'Астана' : 'Шымкент']}
                      labelStyle={{ fontWeight: 700, color: C.primary }}
                    />
                    <Line type="monotone" dataKey="am" stroke="#1E4D8C" strokeWidth={2.5} dot={{ r: 4, fill: '#1E4D8C' }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="as" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 4, fill: '#16A34A' }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="sh" stroke="#F97316" strokeWidth={2.5} dot={{ r: 4, fill: '#F97316' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>{/* /LEFT */}

          {/* RIGHT ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Funnel */}
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
              <div style={{ padding: '12px 18px', borderBottom: `1px solid ${C.border}`, background: '#FAFBFC', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14 }}>〜</span>
                <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Воронка филиала</span>
              </div>
              <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {funnel.map((f, i) => {
                  const pct = Math.round((f.count / funnelMax) * 100);
                  return (
                    <div key={f.label}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 12, color: C.second, minWidth: 120 }}>{f.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>{f.count}</span>
                          {i > 0 && <span style={{ fontSize: 11, color: C.muted, minWidth: 32, textAlign: 'right' }}>{pct}%</span>}
                        </div>
                      </div>
                      <div style={{ height: 8, borderRadius: 4, background: '#F1F5F9', overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 4, width: `${pct}%`, background: f.color, transition: 'width .4s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attention alerts */}
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
              <div style={{ padding: '12px 18px', borderBottom: `1px solid ${C.border}`, background: '#FFFBF5', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 15 }}>🔥</span>
                <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Требуют внимания</span>
                <span style={{ padding: '1px 8px', borderRadius: 20, background: '#FEE2E2', color: '#DC2626', fontSize: 11, fontWeight: 700 }}>11</span>
              </div>
              <div>
                {alerts.map((a, i) => (
                  <button key={a.name} style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                    padding: '11px 18px', background: 'none', border: 'none',
                    borderBottom: i < alerts.length - 1 ? `1px solid #F8FAFC` : 'none',
                    cursor: 'pointer', textAlign: 'left', transition: 'background .12s',
                  }}
                    onClick={() => setOverlayTask(pickTask(a.name))}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FAFBFC'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <div style={{
                      width: 38, height: 38, borderRadius: '50%',
                      background: a.bg, border: `1.5px solid ${a.color}44`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 14, fontWeight: 700, color: a.color, flexShrink: 0,
                    }}>{a.initials}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: C.primary, fontSize: 13, marginBottom: 2 }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: a.color, fontWeight: 500 }}>{a.warn}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: C.primary, whiteSpace: 'nowrap' }}>{fmt(a.amount)}</span>
                      <ChevronRight size={13} style={{ color: C.muted }} />
                    </div>
                  </button>
                ))}
              </div>
              <div style={{ padding: '10px 18px', borderTop: `1px solid #F8FAFC` }}>
                <button onClick={() => navigate('/tasks')} style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: C.blue, fontSize: 12, fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: 4, padding: 0,
                }}>
                  Открыть все <ChevronRight size={12} />
                </button>
              </div>
            </div>

          </div>{/* /RIGHT */}
        </div>
      </div>

      {/* ── COMPARE MODAL ──────────────────────────────────────────────── */}
      {compareOpen && <CompareModal onClose={() => setCompareOpen(false)} />}

      {/* ── TASK OVERLAY ───────────────────────────────────────────────── */}
      {overlayTask && (
        <FloatingCardOverlay>
          <TaskDetailPanel task={overlayTask} onClose={() => setOverlayTask(null)} />
        </FloatingCardOverlay>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 4. SUPERVISOR (КУРАТОР)
// ══════════════════════════════════════════════════════════════════════════════

// Rich KPI card with dropdown tooltip panel — unique to Supervisor
function KpiCardSup({ label, value, sub, subColor, highlight, tooltipTitle, tooltipRows }: {
  label: string; value: string; sub: string; subColor: string;
  highlight?: boolean; tooltipTitle: string;
  tooltipRows: { text: string; right?: string; rightColor?: string }[];
}) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        position: 'relative',
        background: highlight ? '#FFF5F5' : '#fff',
        border: `1px solid ${highlight ? '#FECACA' : hov ? '#BFDBFE' : '#E2E8F0'}`,
        borderRadius: 12, padding: '14px 16px',
        boxShadow: hov ? '0 4px 16px rgba(30,77,140,.12)' : '0 1px 3px rgba(0,0,0,.05)',
        cursor: 'default', transition: 'all .15s', zIndex: hov ? 20 : 1,
        fontFamily: "'Inter',sans-serif",
      }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: highlight ? '#DC2626' : '#0F172A', marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, color: subColor, fontWeight: 500 }}>{sub}</div>
      {hov && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 50,
          background: '#fff', borderRadius: 10, border: '1px solid #E2E8F0',
          boxShadow: '0 8px 28px rgba(0,0,0,.14)', padding: '10px 14px',
          pointerEvents: 'none',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 7 }}>{tooltipTitle}</div>
          {tooltipRows.map((r, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '5px 0', borderTop: i > 0 ? '1px solid #F8FAFC' : 'none',
            }}>
              <span style={{ fontSize: 12, color: '#334155' }}>{r.text}</span>
              {r.right && <span style={{ fontSize: 12, fontWeight: 700, color: r.rightColor ?? '#0F172A' }}>{r.right}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DashboardSupervisor() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<'Мес'|'Кв'|'Год'>('Мес');
  const [compareOpen, setCompareOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState('Все филиалы');
  const [overlayTask, setOverlayTask] = useState<ParentalTask | null>(null);
  const pickTask = (managerName: string): ParentalTask =>
    parentalTasks.find(t => t.manager === managerName) ?? parentalTasks[0];

  const C = {
    bg: '#F8FAFC', white: '#FFFFFF', border: '#E2E8F0',
    primary: '#0F172A', second: '#334155', muted: '#94A3B8',
    blue: '#1E4D8C', blueL: '#EFF6FF',
  };
  const s = { boxShadow: '0 1px 3px rgba(0,0,0,.05)' };
  const fmt = (n: number) =>
    n >= 1_000_000 ? (n / 1_000_000).toFixed(1).replace('.0', '') + ' млн ₸'
    : n.toLocaleString('ru') + ' ₸';

  const REGION_NAME = 'Алматинская область';
  const FACT  = 21_400_000;
  const PLAN  = 35_000_000;
  const PLAN_PCT = Math.round((FACT / PLAN) * 100); // 61

  const branches = [
    { name: 'Алматы — Главный', fact: 8_400_000, plan: 15_000_000, problems: 11 },
    { name: 'Алматы — Север',   fact: 7_200_000, plan: 11_250_000, problems: 8  },
    { name: 'Талдыкорган',       fact: 5_800_000, plan:  8_050_000, problems: 4  },
  ];

  const allDeals = [
    { name: 'Жаксыбеков Е.',     manager: 'Иванов А.',  branch: 'Алматы — Главный', warn: 'Решение до пятницы',       warnColor: '#F97316', warnBg: '#FFF7ED', amount: 450_000,   initials: 'Ж', color: '#F97316' },
    { name: 'ТОО "МегаТех"',     manager: 'Петрова М.', branch: 'Алматы — Север',   warn: 'Нет активности 7 дней',    warnColor: '#D97706', warnBg: '#FFFBEB', amount: 2_100_000, initials: 'Т', color: '#0891B2' },
    { name: 'Сейткали А.',        manager: 'Мусаев К.',  branch: 'Алматы — Север',   warn: 'Просрочен',                warnColor: '#DC2626', warnBg: '#FEE2E2', amount: 95_000,    initials: 'С', color: '#16A34A' },
    { name: 'АО "Азия Ломбард"', manager: 'Нурлеис А.', branch: 'Талдыкорган',      warn: 'Требует одобрения ставки', warnColor: '#7C3AED', warnBg: '#F5F3FF', amount: 380_000,   initials: 'А', color: '#7C3AED' },
  ];

  const visibleDeals = branchFilter === 'Все филиалы'
    ? allDeals
    : allDeals.filter(d => d.branch === branchFilter);

  const pctColor = (p: number) => p >= 70 ? '#16A34A' : p >= 55 ? '#D97706' : '#DC2626';
  const pctBg    = (p: number) => p >= 70 ? '#DCFCE7' : p >= 55 ? '#FEF3C7' : '#FEE2E2';
  const probBadge = (n: number) => n >= 10
    ? { bg: '#FEE2E2', color: '#DC2626' }
    : n >= 6 ? { bg: '#FEF3C7', color: '#D97706' }
    : { bg: '#FEF9C3', color: '#A16207' };

  return (
    <div style={{ background: C.bg, minHeight: '100%', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>

      {/* ── TOP PROGRESS BAR ──────────────────────────────────────────────── */}
      <div style={{
        background: C.white, borderBottom: `1px solid ${C.border}`,
        padding: '0 24px', height: 52,
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{ fontWeight: 700, color: C.primary, whiteSpace: 'nowrap', fontSize: 14 }}>
          Регион:&nbsp;<span style={{ color: C.blue }}>{REGION_NAME}</span>
          <span style={{ fontWeight: 400, color: C.muted, fontSize: 13 }}> — 3 филиала</span>
        </div>
        <div style={{ flex: 1, height: 8, borderRadius: 4, background: '#F1F5F9', overflow: 'hidden', minWidth: 0 }}>
          <div style={{
            height: '100%', borderRadius: 4, width: `${PLAN_PCT}%`,
            background: 'linear-gradient(90deg,#3B82F6,#60A5FA)',
            transition: 'width .4s ease',
          }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <span style={{ fontWeight: 700, color: C.blue, fontSize: 14 }}>{PLAN_PCT}%</span>
          <span style={{ color: C.muted, fontSize: 12, whiteSpace: 'nowrap' }}>
            Общий план: 35 000 000 ₸ &nbsp;|&nbsp; Февраль 2026
          </span>
          <button onClick={() => setCompareOpen(true)} style={{
            padding: '5px 14px', borderRadius: 6, border: `1.5px solid ${C.blue}`,
            background: C.blueL, color: C.blue, fontSize: 12, fontWeight: 700,
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, transition: 'all .15s',
          }}>
            <span style={{ fontSize: 14 }}>⇄</span> Сравнить
          </button>
          <div style={{ display: 'flex', gap: 2, background: '#F1F5F9', borderRadius: 7, padding: 2 }}>
            {(['Мес','Кв','Год'] as const).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{
                padding: '4px 12px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 600, transition: 'all .15s',
                background: period === p ? C.white : 'transparent',
                color: period === p ? C.blue : C.muted,
                boxShadow: period === p ? '0 1px 4px rgba(0,0,0,.08)' : 'none',
              }}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── KPI CARDS (with rich tooltips) ────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, position: 'relative', zIndex: 10 }}>
          <KpiCardSup
            label="ПРОБЛЕМНЫХ СДЕЛОК (РЕГИОН)" value="23"
            sub="Требуют вмешательства куратора" subColor="#DC2626"
            highlight
            tooltipTitle="По филиалам"
            tooltipRows={[
              { text: 'Алматы — Главный', right: '11', rightColor: '#DC2626' },
              { text: 'Алматы — Север',   right: '8',  rightColor: '#D97706' },
              { text: 'Талдыкорган',       right: '4',  rightColor: '#A16207' },
            ]}
          />
          <KpiCardSup
            label="ВЫРУЧКА РЕГИОНА" value="21.4 млн ₸"
            sub="▲ +6% vs прошлый месяц" subColor="#16A34A"
            tooltipTitle="По филиалам"
            tooltipRows={[
              { text: 'Алматы — Главный', right: '8 400 000 ₸' },
              { text: 'Алматы — Север',   right: '7 200 000 ₸' },
              { text: 'Талдыкорган',       right: '5 800 000 ₸' },
            ]}
          />
          <KpiCardSup
            label="АКТИВНЫХ МЕНЕДЖЕРОВ" value="24 / 28"
            sub="4 ниже плана" subColor="#D97706"
            tooltipTitle="Ниже 50% выполнения"
            tooltipRows={[
              { text: 'Жуков Д. (Алматы Гл.)', right: '28%', rightColor: '#DC2626' },
              { text: 'Мусаев К. (Север)',      right: '32%', rightColor: '#DC2626' },
              { text: 'Нурлеис А. (Талдык.)',   right: '41%', rightColor: '#D97706' },
            ]}
          />
          <KpiCardSup
            label="МОИ ЗАДАЧИ СЕГОДНЯ" value="6"
            sub="2 срочные" subColor="#DC2626"
            tooltipTitle="Срочные задачи"
            tooltipRows={[
              { text: 'Одобрить ставку — ТОО КазСтрой' },
              { text: 'Встреча с директором Алматы Гл.' },
              { text: 'Ревью воронки — Талдыкорган' },
            ]}
          />
        </div>

        {/* ── MAIN 2-COL GRID ─────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 16, alignItems: 'start' }}>

          {/* LEFT — Problem deals */}
          <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
            <div style={{
              padding: '12px 18px', borderBottom: `1px solid ${C.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: '#FAFBFC',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span style={{ fontSize: 15 }}>🔥</span>
                <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Проблемные сделки региона</span>
              </div>
              <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} style={{
                padding: '5px 10px', borderRadius: 8, border: `1px solid ${C.border}`,
                background: C.white, color: C.second, fontSize: 12, fontWeight: 600,
                cursor: 'pointer', outline: 'none', appearance: 'auto',
              }}>
                <option>Все филиалы</option>
                {branches.map(b => <option key={b.name}>{b.name}</option>)}
              </select>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#FAFBFC', borderBottom: `1px solid ${C.border}` }}>
                  {['КЛИЕНТ','МЕНЕДЖЕР · ФИЛИАЛ','ПРОБЛЕМА','СУММА'].map(h => (
                    <th key={h} style={{
                      padding: '8px 16px', textAlign: 'left', fontSize: 11,
                      fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleDeals.map((d, i) => (
                  <tr key={d.name}
                    style={{ borderBottom: i < visibleDeals.length - 1 ? `1px solid #F8FAFC` : 'none', cursor: 'pointer' }}
                    onClick={() => setOverlayTask(pickTask(d.manager))}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8FAFC'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%',
                          background: d.color, color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 700, flexShrink: 0,
                        }}>{d.initials}</div>
                        <span style={{ fontWeight: 600, color: C.primary, fontSize: 13 }}>{d.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ fontWeight: 600, color: C.second, fontSize: 13 }}>{d.manager}</div>
                      <div style={{ fontSize: 11, color: C.blue, marginTop: 1 }}>{d.branch}</div>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center',
                        padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                        background: d.warnBg, color: d.warnColor,
                      }}>{d.warn}</span>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ fontWeight: 600, color: C.primary, fontSize: 13, whiteSpace: 'nowrap' }}>
                          {d.amount.toLocaleString('ru')} ₸
                        </span>
                        <ChevronRight size={13} style={{ color: C.muted }} />
                      </div>
                    </td>
                  </tr>
                ))}
                {visibleDeals.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '32px', textAlign: 'center', fontSize: 12, color: C.muted }}>
                      Нет проблемных сделок по выбранному филиалу
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div style={{ padding: '10px 18px', borderTop: `1px solid #F8FAFC` }}>
              <button onClick={() => navigate('/counterparties')} style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: C.blue, fontSize: 12, fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 4, padding: 0,
              }}>
                Открыть все <ChevronRight size={12} />
              </button>
            </div>
          </div>

          {/* RIGHT */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Branch comparison table */}
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
              <div style={{ padding: '12px 18px', borderBottom: `1px solid ${C.border}`, background: '#FAFBFC', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14 }}>📊</span>
                <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Сравнение филиалов региона</span>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#FAFBFC', borderBottom: `1px solid ${C.border}` }}>
                    {['ФИЛИАЛ','ФАКТ','%','ПРОБЛЕМ'].map(h => (
                      <th key={h} style={{
                        padding: '8px 14px', textAlign: 'left', fontSize: 10,
                        fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {branches.map((b, i) => {
                    const pct = Math.round((b.fact / b.plan) * 100);
                    const pb  = probBadge(b.problems);
                    return (
                      <tr key={b.name} style={{ borderBottom: i < branches.length - 1 ? `1px solid #F8FAFC` : 'none' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8FAFC'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                        <td style={{ padding: '10px 14px', fontWeight: 600, color: C.primary, fontSize: 12 }}>{b.name}</td>
                        <td style={{ padding: '10px 14px', fontWeight: 600, color: C.second, fontSize: 12 }}>{fmt(b.fact)}</td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: pctColor(pct), background: pctBg(pct), padding: '2px 8px', borderRadius: 20 }}>
                            {pct}%
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, background: pb.bg, color: pb.color, padding: '2px 9px', borderRadius: 20, display: 'inline-block' }}>
                            {b.problems}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Supervisors ranking table — same style as managers table */}
            {(() => {
              const supervisors = [
                { name: 'Жумабеков Д.',  region: 'Астана',           closed: 9_600_000, pct: 85, color: '#0891B2', me: false },
                { name: 'Байтасов Р.',    region: 'Алматинская обл.', closed: 8_400_000, pct: 74, color: '#1E4D8C', me: true  },
                { name: 'Сейтжанов К.',   region: 'Шымкентский',      closed: 7_200_000, pct: 64, color: '#16A34A', me: false },
                { name: 'Ахметов Б.',     region: 'Атырауский',       closed: 5_800_000, pct: 48, color: '#7C3AED', me: false },
                { name: 'Нурлибеков С.',  region: 'Карагандинский',   closed: 4_200_000, pct: 38, color: '#F59E0B', me: false },
                { name: 'Дюсенов А.',     region: 'Актобинский',      closed: 3_100_000, pct: 22, color: '#F97316', me: false },
              ];
              const getRankStatus = (pct: number) =>
                pct >= 80 ? { label: '✓ Норма',      bg: '#DCFCE7', color: '#16A34A' }
                : pct >= 60 ? { label: '— Средний',   bg: '#F1F5F9', color: '#64748B' }
                : pct >= 40 ? { label: '⚠ Риск',      bg: '#FEF3C7', color: '#D97706' }
                :             { label: '✕ Ниже плана', bg: '#FEE2E2', color: '#DC2626' };
              const rankColor = (i: number) => i === 0 ? '#F59E0B' : i === 1 ? '#94A3B8' : i === 2 ? '#CD7C2F' : C.muted;
              return (
                <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', ...s }}>
                  <div style={{ padding: '12px 18px', borderBottom: `1px solid ${C.border}`, background: '#FAFBFC', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14 }}>⭐</span>
                    <span style={{ fontWeight: 700, color: C.primary, fontSize: 13 }}>Рейтинг кураторов</span>
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: C.muted, fontWeight: 500 }}>из 6 кураторов</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#FAFBFC', borderBottom: `1px solid ${C.border}` }}>
                        {['#','КУРАТОР','ЗАКРЫТО','%','СТАТУС'].map(h => (
                          <th key={h} style={{
                            padding: '8px 12px', textAlign: 'left', fontSize: 10,
                            fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px',
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {supervisors.map((m, i) => {
                        const st = getRankStatus(m.pct);
                        const initials = m.name.split(' ').map((w: string) => w[0]).join('');
                        return (
                          <tr key={m.name}
                            style={{
                              borderBottom: i < supervisors.length - 1 ? `1px solid #F8FAFC` : 'none',
                              background: m.me ? '#F0F7FF' : 'transparent',
                              cursor: 'default',
                            }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = m.me ? '#E6F1FF' : '#F8FAFC'}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = m.me ? '#F0F7FF' : 'transparent'}>
                            <td style={{ padding: '9px 12px', fontWeight: 800, color: rankColor(i), fontSize: 13, width: 28 }}>
                              {i + 1}
                            </td>
                            <td style={{ padding: '9px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                <div style={{
                                  width: 26, height: 26, borderRadius: '50%',
                                  background: m.color, color: '#fff',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontSize: 9, fontWeight: 700, flexShrink: 0,
                                  boxShadow: m.me ? `0 0 0 2px #BFDBFE` : 'none',
                                }}>{initials}</div>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ fontWeight: m.me ? 800 : 600, color: C.primary, fontSize: 12 }}>{m.name}</span>
                                    {m.me && (
                                      <span style={{ fontSize: 9, fontWeight: 700, background: C.blue, color: '#fff', borderRadius: 4, padding: '1px 4px' }}>ВЫ</span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: 10, color: C.muted }}>{m.region}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '9px 12px', fontWeight: 600, color: C.primary, fontSize: 12 }}>{fmt(m.closed)}</td>
                            <td style={{ padding: '9px 12px' }}>
                              <span style={{ fontWeight: 700, fontSize: 12, color: m.pct >= 80 ? '#16A34A' : m.pct >= 60 ? C.second : m.pct >= 40 ? '#D97706' : '#DC2626' }}>
                                {m.pct}%
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px' }}>
                              <span style={{
                                display: 'inline-flex', alignItems: 'center',
                                padding: '3px 8px', borderRadius: 20, fontSize: 10, fontWeight: 600,
                                background: st.bg, color: st.color,
                              }}>{st.label}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}

          </div>{/* /RIGHT */}
        </div>
      </div>

      {compareOpen && <CompareModal onClose={() => setCompareOpen(false)} />}
      {overlayTask && (
        <FloatingCardOverlay>
          <TaskDetailPanel task={overlayTask} onClose={() => setOverlayTask(null)} />
        </FloatingCardOverlay>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 5. ASSISTANT DIRECTOR
// ══════════════════════════════════════════════════════════════════════════════
// ── shared inner component ────────────────────────────────────────────────────
function ExecutiveDashboard({ scope }: { scope: 'region' | 'company' }) {
  const navigate = useNavigate();
  const [period,      setPeriod]      = useState<'Мес'|'Кв'|'Год'>('Мес');
  const [compareOpen, setCompareOpen] = useState(false);
  const [chartType,   setChartType]   = useState<'line'|'bar'>('line');

  const C = {
    bg:'#F8FAFC', white:'#FFFFFF', border:'#E2E8F0',
    primary:'#0F172A', second:'#334155', muted:'#94A3B8',
    blue:'#1E4D8C', blueL:'#EFF6FF',
  };
  const s = { boxShadow:'0 1px 3px rgba(0,0,0,.05)' };
  const fmt = (n: number) =>
    n >= 1_000_000 ? (n/1_000_000).toFixed(1).replace('.0','') + ' млн ₸'
    : n.toLocaleString('ru') + ' ₸';

  const isR = scope === 'region';
  const SCOPE = isR ? 'Алматы регион' : 'Компания';
  const FACT  = isR ? 21_400_000 : 62_100_000;
  const PLAN  = isR ? 34_250_000 : 105_000_000;
  const PCT   = Math.round((FACT / PLAN) * 100);

  const allBranches = [
    { name:'Астана — Центр',     fact:9_200_000, plan:12_000_000, problems:6  },
    { name:'Алматы — Главный',   fact:8_400_000, plan:15_000_000, problems:11 },
    { name:'Алматы — Север',     fact:7_200_000, plan:11_000_000, problems:8  },
    { name:'Шымкент',            fact:6_800_000, plan:10_000_000, problems:5  },
    { name:'Талдыкорган',        fact:5_800_000, plan: 8_000_000, problems:4  },
    { name:'Актобе',             fact:4_900_000, plan: 9_000_000, problems:7  },
    { name:'Атырау',             fact:4_200_000, plan: 8_000_000, problems:3  },
    { name:'Усть-Каменогорск',   fact:3_800_000, plan: 9_000_000, problems:9  },
    { name:'Кызылорда',          fact:3_100_000, plan: 7_000_000, problems:6  },
  ];
  const branches = isR ? [allBranches[1], allBranches[2], allBranches[4]] : allBranches;

  const allCurators = [
    { name:'Ахметов С.',  region:'Астана', pct:87, color:'#7C3AED', initials:'АС' },
    { name:'Байтасов Р.', region:'Алматы', pct:74, color:'#0891B2', initials:'БР' },
    { name:'Касымов Д.',  region:'Юг',     pct:61, color:'#1E4D8C', initials:'КД' },
    { name:'Нуров А.',    region:'Запад',  pct:48, color:'#EF4444', initials:'НА' },
  ];
  const curators = isR ? allCurators.slice(0, 2) : allCurators;

  const FT = isR ? 312 : 847;
  const funnel = [
    { label:'Все лиды',     count:FT,                      color:'#38BDF8' },
    { label:'Квалификация', count:Math.round(FT * 0.71),   color:'#FBBF24' },
    { label:'В работе',     count:Math.round(FT * 0.49),   color:'#FB923C' },
    { label:'Оформление',   count:Math.round(FT * 0.24),   color:'#34D399' },
    { label:'Закрыто',      count:Math.round(FT * 0.15),   color:'#16A34A' },
  ];

  const CHART = [
    { w:'3-9 фев',   comp:210, ast:80,  alm:60,  yug:30  },
    { w:'10-16 фев', comp:350, ast:140, alm:110, yug:60  },
    { w:'17-23 фев', comp:490, ast:200, alm:160, yug:90  },
    { w:'24-28 фев', comp:620, ast:260, alm:210, yug:120 },
  ];

  const getStatus = (p: number) =>
    p >= 70 ? { label:'✓ Норма',      bg:'#DCFCE7', color:'#16A34A' }
    : p >= 55 ? { label:'— Средний',   bg:'#F1F5F9', color:'#64748B' }
    : p >= 40 ? { label:'⚠ Риск',      bg:'#FEF3C7', color:'#D97706' }
    :           { label:'✕ Ниже плана', bg:'#FEE2E2', color:'#DC2626' };

  const legends = isR
    ? [{ label:'Регион',    color:'#1E4D8C' },{ label:'Алматы Гл.', color:'#16A34A' },{ label:'Алматы Св.',  color:'#0891B2' },{ label:'Талдыкорган',color:'#D97706' }]
    : [{ label:'Компания',  color:'#1E4D8C' },{ label:'Астана',     color:'#16A34A' },{ label:'Алматы',      color:'#0891B2' },{ label:'Юг',          color:'#D97706' }];

  return (
    <div style={{ background:C.bg, minHeight:'100%', fontFamily:"'Inter',sans-serif", fontSize:13 }}>

      {/* TOP BAR */}
      <div style={{ background:C.white, borderBottom:`1px solid ${C.border}`, padding:'0 24px', height:52, display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ fontWeight:700, color:C.primary, whiteSpace:'nowrap', fontSize:14 }}>
          {SCOPE} — Февраль 2026:&nbsp;<span style={{ color:C.blue }}>{fmt(FACT)}</span>
        </div>
        <div style={{ flex:1, height:8, borderRadius:4, background:'#F1F5F9', overflow:'hidden', minWidth:0 }}>
          <div style={{ height:'100%', borderRadius:4, width:`${PCT}%`, background:isR ? 'linear-gradient(90deg,#3B82F6,#60A5FA)' : 'linear-gradient(90deg,#7C3AED,#A78BFA)', transition:'width .4s ease' }} />
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:14, flexShrink:0 }}>
          <span style={{ fontWeight:700, color:C.blue, fontSize:14 }}>{PCT}%</span>
          <span style={{ color:C.muted, fontSize:12, whiteSpace:'nowrap' }}>План: {fmt(PLAN)} &nbsp;|&nbsp; 10 дней осталось</span>
          <button onClick={() => setCompareOpen(true)} style={{ padding:'5px 14px', borderRadius:6, border:`1.5px solid ${C.blue}`, background:C.blueL, color:C.blue, fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:5 }}>
            ⇄ Сравнить
          </button>
          <div style={{ display:'flex', gap:2, background:'#F1F5F9', borderRadius:7, padding:2 }}>
            {(['Мес','Кв','Год'] as const).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{ padding:'4px 12px', borderRadius:5, border:'none', cursor:'pointer', fontSize:12, fontWeight:600, background:period===p ? C.white:'transparent', color:period===p ? C.blue:C.muted, boxShadow:period===p ? '0 1px 4px rgba(0,0,0,.08)':'none' }}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding:'20px 24px', display:'flex', flexDirection:'column', gap:16 }}>

        {/* KPI CARDS */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12, position:'relative', zIndex:10 }}>
          <KpiCardBD
            label={isR ? 'ВЫРУЧКА (РЕГИОН)' : 'ВЫРУЧКА (КОМПАНИЯ)'}
            value={isR ? '21.4 млн ₸' : '62.1 млн ₸'}
            sub={isR ? '▲ +9% vs прошлый год' : '▲ +11% vs прошлый год'} subColor="#16A34A"
            tooltipTitle={isR ? 'Топ-3 филиала региона' : 'Топ-5 филиалов'}
            tooltipRows={isR ? [
              { text:'Алматы — Главный', right:'8.4 млн ₸', clickable:true },
              { text:'Алматы — Север',   right:'7.2 млн ₸', clickable:true },
              { text:'Талдыкорган',       right:'5.8 млн ₸', clickable:true },
            ] : [
              { text:'Астана — Центр',   right:'9.2 млн ₸', clickable:true },
              { text:'Алматы — Главный', right:'8.4 млн ₸', clickable:true },
              { text:'Алматы — Север',   right:'7.2 млн ₸', clickable:true },
              { text:'Шымкент',          right:'6.8 млн ₸', clickable:true },
              { text:'Талдыкорган',      right:'5.8 млн ₸', clickable:true },
            ]}
          />
          <KpiCardBD
            label="СРЕДНИЙ ЧЕК"
            value={isR ? '387 000 ₸' : '487 000 ₸'}
            sub="▲ +4% vs прошлый месяц" subColor="#16A34A"
            tooltipTitle="Средний чек по продуктам"
            tooltipRows={[
              { text:'ДМС (корп.)', right:'1 820 000 ₸' },
              { text:'КАСКО',       right:'640 000 ₸'   },
              { text:'Имущество',   right:'380 000 ₸'   },
              { text:'Жизнь',       right:'210 000 ₸'   },
              { text:'ОСАГО',       right:'85 000 ₸'    },
            ]}
          />
          <KpiCardBD
            label={isR ? 'КОНВЕРСИЯ (РЕГИОН)' : 'КОНВЕРСИЯ (КОМПАНИЯ)'}
            value={isR ? '71%' : '68%'}
            sub="▲ +2рр vs прошлый месяц" subColor="#16A34A"
            tooltipTitle={isR ? 'Конверсия по филиалам' : 'Конверсия по регионам'}
            tooltipRows={isR ? [
              { text:'Алматы — Главный', right:'71%', rightColor:'#16A34A' },
              { text:'Алматы — Север',   right:'65%', rightColor:'#D97706' },
              { text:'Талдыкорган',       right:'72%', rightColor:'#16A34A' },
            ] : [
              { text:'Алматы регион', right:'71%', rightColor:'#16A34A' },
              { text:'Астана регион', right:'74%', rightColor:'#16A34A' },
              { text:'Южный регион',  right:'63%', rightColor:'#D97706' },
            ]}
          />
          <KpiCardBD
            label="ВСЕГО МЕНЕДЖЕРОВ"
            value={isR ? '16 / 18' : '47 / 52'}
            sub={isR ? '2 ниже плана' : '9 ниже плана'} subColor="#D97706"
            tooltipTitle="Статус команды"
            tooltipRows={isR ? [
              { text:'Выше 80% плана', right:'9',  dotColor:'#16A34A' },
              { text:'50–80% плана',   right:'5',  dotColor:'#D97706' },
              { text:'Ниже 50%',       right:'2',  dotColor:'#DC2626' },
            ] : [
              { text:'Выше 80% плана', right:'21', dotColor:'#16A34A' },
              { text:'50–80% плана',   right:'17', dotColor:'#D97706' },
              { text:'Ниже 50%',       right:'9',  dotColor:'#DC2626' },
            ]}
          />
          <KpiCardBD
            label="ПРОБЛЕМНЫХ СДЕЛОК"
            value={isR ? '19' : '67'}
            sub={isR ? 'В регионе' : 'По всей компании'} subColor="#DC2626"
            highlight
            tooltipTitle="По типу проблемы"
            tooltipRows={isR ? [
              { text:'Нет активности', right:'8',  dotColor:'#DC2626', rightColor:'#DC2626' },
              { text:'Просрочены',     right:'7',  dotColor:'#F97316', rightColor:'#F97316' },
              { text:'До пятницы',     right:'4',  dotColor:'#D97706', rightColor:'#D97706' },
            ] : [
              { text:'Нет активности', right:'28', dotColor:'#DC2626', rightColor:'#DC2626' },
              { text:'Просрочены',     right:'19', dotColor:'#F97316', rightColor:'#F97316' },
              { text:'До пятницы',     right:'20', dotColor:'#D97706', rightColor:'#D97706' },
            ]}
          />
        </div>

        {/* MAIN 2-COL GRID */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 390px', gap:16, alignItems:'start' }}>

          {/* LEFT — Branch tile grid */}
          <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
            <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Building2 size={14} style={{ color:C.blue }} />
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>{isR ? 'Филиалы региона' : 'Все филиалы компании'}</span>
              </div>
              <div style={{ display:'flex', gap:2, background:'#F1F5F9', borderRadius:6, padding:2 }}>
                {(['Мес','Кв','Год'] as const).map(p => (
                  <button key={p} onClick={() => setPeriod(p)} style={{ padding:'3px 10px', borderRadius:4, border:'none', cursor:'pointer', fontSize:12, fontWeight:600, background:period===p ? C.white:'transparent', color:period===p ? C.blue:C.muted, boxShadow:period===p ? '0 1px 3px rgba(0,0,0,.08)':'none' }}>{p}</button>
                ))}
              </div>
            </div>
            <div style={{ padding:16, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {branches.map(b => {
                const pct = Math.round((b.fact / b.plan) * 100);
                const barColor = pct >= 70 ? '#16A34A' : pct >= 55 ? '#D97706' : '#DC2626';
                return (
                  <div key={b.name}
                    style={{ background:'#FAFBFC', borderRadius:10, padding:'12px 14px', border:`1px solid ${C.border}`, cursor:'pointer', transition:'all .12s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background='#F0F7FF'; (e.currentTarget as HTMLElement).style.borderColor='#BFDBFE'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background='#FAFBFC'; (e.currentTarget as HTMLElement).style.borderColor=C.border; }}
                    onClick={() => navigate('/counterparties')}
                  >
                    <div style={{ fontSize:11, color:C.muted, marginBottom:4, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{b.name}</div>
                    <div style={{ fontSize:19, fontWeight:800, color:barColor, marginBottom:2, lineHeight:1.1 }}>{(b.fact/1_000_000).toFixed(1)} млн</div>
                    <div style={{ fontSize:11, color:C.muted, marginBottom:8 }}>из {(b.plan/1_000_000).toFixed(0)} млн · {pct}%</div>
                    <div style={{ height:4, borderRadius:2, background:'#E2E8F0', overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${pct}%`, borderRadius:2, background:barColor, transition:'width .4s' }} />
                    </div>
                    {b.problems > 0 && <div style={{ marginTop:6, fontSize:10, fontWeight:600, color:'#DC2626' }}>⚠ {b.problems} проблемных</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT */}
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

            {/* Curator rating */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
              <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span style={{ fontSize:14 }}>⭐</span>
                  <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Рейтинг кураторов</span>
                </div>
                <button onClick={() => setCompareOpen(true)} style={{ padding:'4px 12px', borderRadius:6, border:`1.5px solid ${C.blue}`, background:C.blueL, color:C.blue, fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                  ⇄ Сравнить
                </button>
              </div>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ background:'#FAFBFC', borderBottom:`1px solid ${C.border}` }}>
                    {['#','КУРАТОР','РЕГИОН','%','СТАТУС'].map(h => (
                      <th key={h} style={{ padding:'7px 12px', textAlign:'left', fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:'.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {curators.map((c, i) => {
                    const bc = c.pct >= 70 ? '#16A34A' : c.pct >= 55 ? '#3B82F6' : '#EF4444';
                    const st = getStatus(c.pct);
                    return (
                      <tr key={c.name}
                        style={{ borderBottom:i < curators.length-1 ? '1px solid #F8FAFC':'none', cursor:'default' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='#F8FAFC'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                      >
                        <td style={{ padding:'9px 12px', fontWeight:700, color:C.muted, fontSize:12 }}>{i+1}</td>
                        <td style={{ padding:'9px 12px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                            <div style={{ width:26, height:26, borderRadius:'50%', background:c.color, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, fontWeight:700, flexShrink:0 }}>{c.initials}</div>
                            <span style={{ fontWeight:600, color:C.primary, fontSize:12 }}>{c.name}</span>
                          </div>
                        </td>
                        <td style={{ padding:'9px 12px', fontSize:11, color:C.second }}>{c.region}</td>
                        <td style={{ padding:'9px 12px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                            <div style={{ width:42, height:4, borderRadius:2, background:'#F1F5F9', overflow:'hidden' }}>
                              <div style={{ height:'100%', width:`${c.pct}%`, borderRadius:2, background:bc }} />
                            </div>
                            <span style={{ fontSize:12, fontWeight:700, color:bc }}>{c.pct}%</span>
                          </div>
                        </td>
                        <td style={{ padding:'9px 12px' }}>
                          <span style={{ display:'inline-flex', alignItems:'center', padding:'2px 8px', borderRadius:20, fontSize:10, fontWeight:600, background:st.bg, color:st.color }}>{st.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Funnel */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
              <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, background:'#FAFBFC', display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:14 }}>🔽</span>
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Воронка ({isR ? 'регион' : 'компания'})</span>
              </div>
              <div style={{ padding:'12px 16px', display:'flex', flexDirection:'column', gap:7 }}>
                {funnel.map((f, i) => {
                  const pct = Math.round((f.count / FT) * 100);
                  return (
                    <div key={f.label} style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div style={{ fontSize:11, color:C.muted, minWidth:96 }}>{f.label}</div>
                      <div style={{ flex:1, height:18, borderRadius:3, background:'#F1F5F9', overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${pct}%`, borderRadius:3, background:f.color, display:'flex', alignItems:'center', paddingLeft:7, transition:'width .4s ease' }}>
                          <span style={{ fontSize:10, fontWeight:700, color:'#fff', whiteSpace:'nowrap' }}>{f.count}</span>
                        </div>
                      </div>
                      <span style={{ fontSize:11, color:C.muted, minWidth:30, textAlign:'right' }}>{i === 0 ? '' : `${pct}%`}</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>{/* /RIGHT */}
        </div>

        {/* BOTTOM CHART */}
        <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
          <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', gap:10, background:'#FAFBFC', flexWrap:'wrap' }}>
            <TrendingUp size={14} style={{ color:C.blue, flexShrink:0 }} />
            <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Динамика выручки — {isR ? 'все филиалы' : 'все регионы'}</span>
            <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
              <div style={{ display:'flex', gap:2, background:'#F1F5F9', borderRadius:6, padding:2 }}>
                {([{id:'line',icon:'∿'},{id:'bar',icon:'▐▌'}] as const).map(ct => (
                  <button key={ct.id} onClick={() => setChartType(ct.id)} style={{ padding:'3px 9px', borderRadius:4, border:'none', cursor:'pointer', fontSize:13, fontWeight:700, background:chartType===ct.id ? C.white:'transparent', color:chartType===ct.id ? C.blue:C.muted, boxShadow:chartType===ct.id ? '0 1px 3px rgba(0,0,0,.08)':'none' }}>{ct.icon}</button>
                ))}
              </div>
              {legends.map(l => (
                <div key={l.label} style={{ display:'flex', alignItems:'center', gap:5 }}>
                  <div style={{ width:24, height:3, borderRadius:2, background:l.color }} />
                  <span style={{ fontSize:11, color:C.second }}>{l.label}</span>
                </div>
              ))}
              <div style={{ display:'flex', gap:2, background:'#F1F5F9', borderRadius:6, padding:2 }}>
                {(['Мес','Кв','Год'] as const).map(p => (
                  <button key={p} onClick={() => setPeriod(p)} style={{ padding:'3px 10px', borderRadius:4, border:'none', cursor:'pointer', fontSize:12, fontWeight:600, background:period===p ? C.white:'transparent', color:period===p ? C.blue:C.muted, boxShadow:period===p ? '0 1px 3px rgba(0,0,0,.08)':'none' }}>{p}</button>
                ))}
              </div>
            </div>
          </div>
          <div style={{ padding:'16px 18px 8px' }}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={CHART} margin={{ top:4, right:10, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="w" tick={{ fontSize:11, fill:'#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background:'#1E2A3A', border:'none', borderRadius:8, fontSize:11, color:'#fff' }} itemStyle={{ color:'#fff' }} />
                <Line type="monotone" dataKey="comp" stroke="#1E4D8C" strokeWidth={2.5} dot={{ r:4, fill:'#1E4D8C' }} name={legends[0].label} />
                <Line type="monotone" dataKey="ast"  stroke="#16A34A" strokeWidth={2}   dot={{ r:3, fill:'#16A34A' }} name={legends[1].label} />
                <Line type="monotone" dataKey="alm"  stroke="#0891B2" strokeWidth={2}   dot={{ r:3, fill:'#0891B2' }} name={legends[2].label} />
                <Line type="monotone" dataKey="yug"  stroke="#D97706" strokeWidth={2}   dot={{ r:3, fill:'#D97706' }} name={legends[3].label} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {compareOpen && <CompareModal onClose={() => setCompareOpen(false)} />}
    </div>
  );
}

export function DashboardAssistantDirector() {
  return <ExecutiveDashboard scope="region" />;
}

// (old bodies removed — logic moved to ExecutiveDashboard above)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function _OldAssistantBody_REMOVED() {
  const navigate = useNavigate();
  const region = 'Алматы (регион)';
  const branches = [
    { name: 'Алматы — центр', managers: 5, fact: 5_860_000, plan: 10_000_000, overdue: 3 },
    { name: 'Алматы — юг',   managers: 4, fact: 4_120_000, plan: 8_000_000,  overdue: 1 },
    { name: 'Алматы — запад', managers: 3, fact: 2_340_000, plan: 6_000_000,  overdue: 5 },
  ];
  const regionFact = branches.reduce((s, b) => s + b.fact, 0);
  const regionPlan = branches.reduce((s, b) => s + b.plan, 0);
  const regionPct  = Math.round((regionFact / regionPlan) * 100);

  const kpis = [
    { label: 'Выручка (регион)', value: fmtSum(regionFact), sub: `план ${fmtSum(regionPlan)}`, trend: 'up' as const, pct: regionPct },
    { label: 'Филиалов', value: String(branches.length), sub: 'в регионе', trend: 'neutral' as const },
    { label: 'Менеджеров', value: String(branches.reduce((s, b) => s + b.managers, 0)), sub: 'всего', trend: 'neutral' as const },
    { label: '% плана (регион)', value: `${regionPct}%`, sub: regionPct >= 70 ? 'В норме' : 'Требует внимания',
      trend: regionPct >= 70 ? 'up' as const : 'down' as const, pct: regionPct },
  ];

  const managerPerf = [
    { name: 'Иванов А.',  fact: 1_200_000, plan: 2_000_000, deals: 8,  color: '#1E4D8C' },
    { name: 'Петрова М.', fact: 1_640_000, plan: 2_000_000, deals: 14, color: '#16A34A' },
    { name: 'Сидоров К.', fact: 680_000,   plan: 2_000_000, deals: 5,  color: '#7c3aed' },
    { name: 'Жуков Д.',   fact: 580_000,   plan: 2_000_000, deals: 4,  color: '#f97316' },
    { name: 'Ким А.',     fact: 1_760_000, plan: 2_000_000, deals: 16, color: '#0891B2' },
  ];

  return (
    <div className="p-6 space-y-5" style={{ background: '#F1F5F9', minHeight: '100%' }}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold" style={{ color: '#0F172A' }}>Панель заместителя директора</h2>
          <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{region} · Февраль 2026</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/analytics')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: '#EFF6FF', color: '#1E4D8C', border: '1px solid #DBEAFE' }}>
            <BarChart2 size={13} /> Аналитика
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0' }}>
            ↑↓ Импорт / Экспорт
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Branches */}
        <div className="rounded-xl overflow-hidden" style={{ background: '#FFF', border: '1px solid #E2E8F0' }}>
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid #E2E8F0', background: '#FAFBFC' }}>
            <SectionTitle count={branches.length}>Филиалы региона</SectionTitle>
          </div>
          <div className="p-4 space-y-3">
            {branches.map(b => {
              const pct = Math.round((b.fact / b.plan) * 100);
              const bar = pct >= 70 ? '#16A34A' : pct >= 50 ? '#D97706' : '#DC2626';
              return (
                <div key={b.name} className="rounded-xl p-3" style={{ background: '#FAFBFC', border: '1px solid #F1F5F9' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 size={14} style={{ color: '#1E4D8C', flexShrink: 0 }} />
                    <span className="text-xs font-semibold flex-1" style={{ color: '#0F172A' }}>{b.name}</span>
                    {b.overdue > 0 && (
                      <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold" style={{ background: '#FEE2E2', color: '#DC2626' }}>⚠{b.overdue}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs" style={{ color: '#94A3B8' }}>{b.managers} менедж.</span>
                    <span className="text-xs font-semibold ml-auto" style={{ color: '#16A34A' }}>{fmtSum(b.fact)}</span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: 5, background: '#E2E8F0' }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: bar }} />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs" style={{ color: '#94A3B8' }}>план {fmtSum(b.plan)}</span>
                    <span className="text-xs font-bold" style={{ color: bar }}>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Manager table */}
        <div className="col-span-2 rounded-xl overflow-hidden" style={{ background: '#FFF', border: '1px solid #E2E8F0' }}>
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid #E2E8F0', background: '#FAFBFC' }}>
            <SectionTitle>Менеджеры (весь регион)</SectionTitle>
          </div>
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid #F1F5F9', background: '#FAFBFC' }}>
                {['МЕНЕДЖЕР', 'ФАКТ', 'ПЛАН', '%', 'СДЕЛОК', 'ПРОГРЕСС'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {managerPerf.slice().sort((a, b) => b.fact - a.fact).map((m, i) => (
                <ManagerRow key={m.name} rank={i + 1} name={m.name} pct={Math.round((m.fact / m.plan) * 100)}
                  fact={m.fact} plan={m.plan} deals={m.deals} color={m.color} />
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3" style={{ borderTop: '1px solid #F1F5F9' }}>
            <button onClick={() => navigate('/counterparties')} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#1E4D8C' }}>
              Все контрагенты региона <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═��════════════════════════════════════════════════════════════════════════════
// 6. DEPARTMENT DIRECTOR
// ══════════════════════════════════════════════════════════════════════════════
export function DashboardDepartmentDirector() {
  return <ExecutiveDashboard scope="company" />;
}

function _OldDepDirBody_REMOVED() {
  const navigate = useNavigate();
  const deptName = 'Отдел страхования — Алматы';
  const regions = [
    { name: 'Алматы',  branches: 3, managers: 12, fact: 12_220_000, plan: 18_000_000 },
    { name: 'Астана',  branches: 2, managers: 8,  fact: 9_400_000,  plan: 14_000_000 },
    { name: 'Шымкент', branches: 2, managers: 7,  fact: 6_800_000,  plan: 12_000_000 },
  ];
  const deptFact = regions.reduce((s, r) => s + r.fact, 0);
  const deptPlan = regions.reduce((s, r) => s + r.plan, 0);
  const deptPct  = Math.round((deptFact / deptPlan) * 100);

  const topManagers = [
    { name: 'Сейткали А.', region: 'Астана',  fact: 5_200_000, plan: 6_000_000, deals: 24, color: '#1E4D8C' },
    { name: 'Жумабеков Д.', region: 'Шымкент', fact: 4_750_000, plan: 6_000_000, deals: 19, color: '#0891B2' },
    { name: 'Ахметова М.',  region: 'Астана',  fact: 4_100_000, plan: 6_000_000, deals: 17, color: '#16A34A' },
    { name: 'Петрова М.',   region: 'Алматы',  fact: 3_420_000, plan: 6_000_000, deals: 14, color: '#7c3aed' },
    { name: 'Ким А.',       region: 'Алматы',  fact: 1_760_000, plan: 6_000_000, deals: 16, color: '#D97706' },
  ];

  const kpis = [
    { label: 'Выручка (отдел)', value: fmtSum(deptFact), sub: `план ${fmtSum(deptPlan)}`, trend: 'up' as const, pct: deptPct },
    { label: 'Регионов', value: String(regions.length), sub: 'в отделе', trend: 'neutral' as const },
    { label: 'Всего менеджеров', value: String(regions.reduce((s, r) => s + r.managers, 0)), sub: 'в отделе', trend: 'neutral' as const },
    { label: '% плана (отдел)', value: `${deptPct}%`, sub: deptPct >= 70 ? 'Выполняется' : 'Отставание',
      trend: deptPct >= 70 ? 'up' as const : 'down' as const, color: deptPct >= 70 ? '#16A34A' : '#DC2626', pct: deptPct },
  ];

  return (
    <div className="p-6 space-y-5" style={{ background: '#F1F5F9', minHeight: '100%' }}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold" style={{ color: '#0F172A' }}>Панель директора отдела</h2>
          <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{deptName} · Февраль 2026</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/analytics')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: '#EFF6FF', color: '#1E4D8C', border: '1px solid #DBEAFE' }}>
            <BarChart2 size={13} /> Аналитика
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0' }}>
            ↑↓ Импорт / Экспорт
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Regions */}
        <div className="rounded-xl overflow-hidden" style={{ background: '#FFF', border: '1px solid #E2E8F0' }}>
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid #E2E8F0', background: '#FAFBFC' }}>
            <SectionTitle>Регионы</SectionTitle>
          </div>
          <div className="p-4 space-y-3">
            {regions.map(r => {
              const pct = Math.round((r.fact / r.plan) * 100);
              const bar = pct >= 70 ? '#16A34A' : pct >= 50 ? '#D97706' : '#DC2626';
              return (
                <div key={r.name} className="rounded-xl p-3" style={{ background: '#FAFBFC', border: '1px solid #F1F5F9' }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold" style={{ color: '#0F172A' }}>{r.name}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                      style={{ background: pct >= 70 ? '#DCFCE7' : '#FEF3C7', color: bar }}>{pct}%</span>
                  </div>
                  <div className="flex items-center gap-4 mb-2 text-xs" style={{ color: '#94A3B8' }}>
                    <span>{r.branches} фил.</span>
                    <span>{r.managers} менедж.</span>
                    <span className="font-semibold" style={{ color: '#16A34A' }}>{fmtSum(r.fact)}</span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: 4, background: '#E2E8F0' }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: bar }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top manager table */}
        <div className="col-span-2 rounded-xl overflow-hidden" style={{ background: '#FFF', border: '1px solid #E2E8F0' }}>
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid #E2E8F0', background: '#FAFBFC' }}>
            <SectionTitle>ТОП менеджеры (весь отдел)</SectionTitle>
          </div>
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid #F1F5F9', background: '#FAFBFC' }}>
                {['МЕНЕДЖЕР', 'РЕГИОН', 'ФАКТ', 'ПЛАН', '%', 'СДЕЛОК', 'ПРОГРЕСС'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topManagers.map((m, i) => (
                <ManagerRow key={m.name} rank={i + 1} name={m.name} pct={Math.round((m.fact / m.plan) * 100)}
                  fact={m.fact} plan={m.plan} deals={m.deals} color={m.color} branch={m.region} />
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3" style={{ borderTop: '1px solid #F1F5F9' }}>
            <button onClick={() => navigate('/analytics')} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#1E4D8C' }}>
              Полная аналитика отдела <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════���════════════════════════════════════════
// 7. CEO
// ══════════════════════════════════════════════════════════════════════════════
export function DashboardCEO() {
  const navigate = useNavigate();
  const [period,     setPeriod]     = useState<'Мес'|'Кв'|'Год'>('Мес');
  const [sortRegion, setSortRegion] = useState<'revenue'|'plan'|'loss'>('revenue');

  const C = {
    bg:'#F8FAFC', white:'#FFFFFF', border:'#E2E8F0',
    primary:'#0F172A', second:'#334155', muted:'#94A3B8',
    blue:'#1E4D8C', blueL:'#EFF6FF',
  };
  const s = { boxShadow:'0 1px 3px rgba(0,0,0,.05)' };

  /* ── YTD top-bar data ─────────────────────────────────────────────────── */
  const YTD_FACT = 487_000_000;
  const ANNUAL_PLAN = 720_000_000;
  const YTD_PCT = Math.round((YTD_FACT / ANNUAL_PLAN) * 100); // 68%
  const MON_FACT = 62_100_000;
  const MON_PLAN = 65_000_000;
  const LOSS_RATIO = 34.2;
  const NPS = 72;

  /* ── Region table ────────────────────────────────────────────────────── */
  const regions = [
    { name:'Астана — Центр',       fact:9_200_000, clients:312, plan_pct:77, loss:28, nps:74, color:'#7C3AED' },
    { name:'Алматы — Главный',     fact:8_400_000, clients:287, plan_pct:54, loss:34, nps:70, color:'#1E4D8C' },
    { name:'Алматы — Север',       fact:7_200_000, clients:241, plan_pct:65, loss:31, nps:68, color:'#0891B2' },
    { name:'Шымкент',              fact:6_800_000, clients:198, plan_pct:68, loss:36, nps:65, color:'#16A34A' },
    { name:'Талдыкорган',          fact:5_800_000, clients:163, plan_pct:72, loss:28, nps:72, color:'#16A34A' },
    { name:'Актобе',               fact:4_900_000, clients:144, plan_pct:54, loss:38, nps:61, color:'#D97706' },
    { name:'Атырау',               fact:4_200_000, clients:131, plan_pct:52, loss:41, nps:0,  color:'#F97316' },
    { name:'Усть-Каменогорск',    fact:3_800_000, clients:118, plan_pct:42, loss:43, nps:54, color:'#EF4444' },
    { name:'Кызылорда',            fact:3_100_000, clients:97,  plan_pct:44, loss:46, nps:52, color:'#EF4444' },
  ];

  const sortedRegions = [...regions].sort((a, b) =>
    sortRegion === 'revenue' ? b.fact - a.fact
    : sortRegion === 'plan'  ? b.plan_pct - a.plan_pct
    :                          a.loss - b.loss
  );

  /* ── Portfolio structure ─────────────────────────────────────────────── */
  const portfolio = [
    { name:'ДМС',       pct:30, val:146_100_000, color:'#1E4D8C' },
    { name:'КАСКО',     pct:24, val:116_880_000, color:'#0891B2' },
    { name:'Имущество', pct:18, val: 87_660_000, color:'#F97316' },
    { name:'Жизнь',     pct:14, val: 68_180_000, color:'#16A34A' },
    { name:'ОСАГО',     pct: 9, val: 43_830_000, color:'#FBBF24' },
    { name:'Прочие',    pct: 5, val: 24_350_000, color:'#94A3B8' },
  ];

  /* ── Revenue chart ───────────────────────────────────────────────────── */
  const revenueChart = [
    { m:'Авг 25', fact:44, plan:55, prev:36 },
    { m:'Сен 25', fact:49, plan:58, prev:41 },
    { m:'Окт 25', fact:52, plan:60, prev:44 },
    { m:'Ноя 25', fact:55, plan:62, prev:47 },
    { m:'Дек 25', fact:61, plan:65, prev:51 },
    { m:'Янв 26', fact:58, plan:63, prev:49 },
    { m:'Фев 26', fact:62, plan:65, prev:55 },
  ];

  /* ── Risks & opportunities ───────────────────────────────────────────── */
  const risks = [
    { level:'HIGH', color:'#DC2626', bg:'#FEE2E2', title:'Усть-Каменогорск: убыточность 43%', desc:'Превышает порог 40%. Требует пересмотра андеррайтинга КАСКО.' },
    { level:'HIGH', color:'#DC2626', bg:'#FEE2E2', title:'9 менеджеров ниже 50% плана', desc:'В 4 разных филиалах. Риск невыполнения квартального плана.' },
    { level:'MED',  color:'#D97706', bg:'#FEF3C7', title:'Алматы — Главный: отставание -44%', desc:'Крупнейший филиал выполняет план на 56%. Нужен экшн-план.' },
  ];
  const opportunities = [
    { name:'АО «КазМунайГаз»',   product:'ДМС корп.',   amount:12_000_000, stage:'Финал',       stageColor:'#16A34A', stageBg:'#DCFCE7' },
    { name:'ТОО «Самрук Лизинг»',product:'КАСКО флот',  amount: 8_500_000, stage:'Переговоры',  stageColor:'#D97706', stageBg:'#FEF3C7' },
    { name:'АО «Халык Банк»',    product:'Жизнь, корп.',amount: 6_200_000, stage:'КП отправлено',stageColor:'#3B82F6', stageBg:'#DBEAFE' },
    { name:'ТОО «BTS Digital»',  product:'ДМС + Жизнь', amount: 4_800_000, stage:'Квалификация',stageColor:'#94A3B8', stageBg:'#F1F5F9' },
  ];

  const fmt = (n: number) =>
    n >= 1_000_000_000 ? (n/1_000_000_000).toFixed(1) + ' млрд ₸'
    : n >= 1_000_000 ? (n/1_000_000).toFixed(1).replace('.0','') + ' млн ₸'
    : n.toLocaleString('ru') + ' ₸';

  return (
    <div style={{ background:C.bg, minHeight:'100%', fontFamily:"'Inter',sans-serif", fontSize:13 }}>

      {/* ── TOP BAR ──────────────────────────────────────────────────────── */}
      <div style={{ background:C.white, borderBottom:`1px solid ${C.border}`, padding:'0 24px', height:52, display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ fontWeight:700, color:C.primary, whiteSpace:'nowrap', fontSize:13 }}>
          YTD 2026:&nbsp;<span style={{ color:C.blue }}>{(YTD_FACT/1_000_000).toFixed(0)} 000 000 ₸</span>
          <span style={{ fontWeight:400, color:C.muted }}> &nbsp;|&nbsp; Февраль:&nbsp;</span>
          <span style={{ color:C.blue }}>{(MON_FACT/1_000_000).toFixed(1)} млн ₸</span>
        </div>
        <div style={{ flex:1, height:8, borderRadius:4, background:'#F1F5F9', overflow:'hidden', minWidth:0 }}>
          <div style={{ height:'100%', borderRadius:4, width:`${YTD_PCT}%`, background:'linear-gradient(90deg,#7C3AED,#A78BFA)', transition:'width .4s ease' }} />
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:14, flexShrink:0 }}>
          <span style={{ fontWeight:700, color:'#7C3AED', fontSize:14 }}>{YTD_PCT}%</span>
          <span style={{ color:C.muted, fontSize:12, whiteSpace:'nowrap' }}>
            Годовой план: 720 млн ₸&nbsp;|&nbsp;Loss ratio: {LOSS_RATIO}%&nbsp;|&nbsp;NPS: {NPS}
          </span>
          <div style={{ display:'flex', gap:2, background:'#F1F5F9', borderRadius:7, padding:2 }}>
            {(['Мес','Кв','Год'] as const).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{ padding:'4px 12px', borderRadius:5, border:'none', cursor:'pointer', fontSize:12, fontWeight:600, background:period===p ? C.white:'transparent', color:period===p ? C.blue:C.muted, boxShadow:period===p ? '0 1px 4px rgba(0,0,0,.08)':'none' }}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding:'16px 24px', display:'flex', flexDirection:'column', gap:14 }}>

        {/* ── ROW 1: 4 big KPI cards ──────────────────────────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, position:'relative', zIndex:10 }}>
          <KpiCardBD
            label="ВЫРУЧКА YTD 2026" value="487 млн ₸" sub="▲ +11% vs аналог. период 2025" subColor="#16A34A"
            tooltipTitle="Динамика YTD по кварталам"
            tooltipRows={[
              { text:'Q1 2025', right:'164 млн ₸', rightColor:'#94A3B8' },
              { text:'Q2 2025', right:'189 млн ₸', rightColor:'#94A3B8' },
              { text:'Q3 2025', right:'201 млн ₸', rightColor:'#94A3B8' },
              { text:'Q4 2025', right:'218 млн ₸', rightColor:'#94A3B8' },
              { text:'Q1 2026 (нак.)', right:'487 млн ₸', rightColor:'#1E4D8C' },
            ]}
          />
          <KpiCardBD
            label="ВЫРУЧКА ТЕКУЩИЙ МЕСЯЦ" value="62.1 млн ₸" sub="▲ +11% vs февраль 2025, план 69 млн" subColor="#16A34A"
            tooltipTitle="Прогресс февраля"
            tooltipRows={[
              { text:'Факт', right:'62.1 млн ₸', rightColor:'#1E4D8C' },
              { text:'План', right:'65 млн ₸',   rightColor:'#94A3B8' },
              { text:'Выполнено', right:'95.5%',  rightColor:'#16A34A' },
              { text:'Осталось дней', right:'10', rightColor:'#D97706' },
            ]}
          />
          <KpiCardBD
            label="ГОДОВОЙ ПЛАН" value="720 млн ₸" sub="Выполнено: 67.6%, осталось 233 млн" subColor="#D97706"
            tooltipTitle="Прогноз выполнения"
            tooltipRows={[
              { text:'Выполнено YTD',   right:'487 млн ₸', rightColor:'#1E4D8C' },
              { text:'Осталось',        right:'233 млн ₸', rightColor:'#D97706' },
              { text:'Прогноз на год',  right:'~710 млн',  rightColor:'#94A3B8' },
              { text:'% выполнения',    right:'67.6%',     rightColor:'#16A34A' },
            ]}
          />
          <KpiCardBD
            label="СРЕДНИЙ ЧЕК" value="487 000 ₸" sub="+4% vs 2025 · цель 510 900 ₸" subColor="#16A34A"
            tooltipTitle="Средний чек по продуктам"
            tooltipRows={[
              { text:'ДМС (корп.)', right:'1 820 000 ₸' },
              { text:'КАСКО',       right:'640 000 ₸'   },
              { text:'Имущество',   right:'380 000 ₸'   },
              { text:'Жизнь',       right:'210 000 ₸'   },
              { text:'ОСАГО',       right:'85 000 ₸'    },
            ]}
          />
        </div>

        {/* ── ROW 2: 5 small metric tiles ─────────────────────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12 }}>
          {[
            { label:'НОВЫХ КЛИЕНТОВ (YTD)', value:'2 143', sub:'▲ +38% vs 2025', subColor:'#16A34A', icon:'👤' },
            { label:'ПОРТФЕЛЬ (ВСЕГО)',      value:'2.4 млрд ₸', sub:'Действующих договоров: 8 741', subColor:'#64748B', icon:'📋' },
            { label:'УБЫТОЧНОСТЬ (LOSS RATIO)', value:'34.2%', sub:'▼ -2.3рр vs 2025 · норма: ≤40%', subColor:'#16A34A', icon:'⚖️', highlight: false },
            { label:'NPS КЛИЕНТОВ',           value:'72', sub:'▼ -5 vs 2025 · цель: 75', subColor:'#D97706', icon:'⭐' },
            { label:'УДЕРЖАНИЕ КЛИЕНТОВ',     value:'84.7%', sub:'▲ +1.2рр · цель: 85%', subColor:'#16A34A', icon:'🔄' },
          ].map(t => (
            <div key={t.label} style={{ background:C.white, borderRadius:10, padding:'12px 16px', border:`1px solid ${C.border}`, ...s }}>
              <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:'.5px', marginBottom:5 }}>{t.label}</div>
              <div style={{ fontSize:20, fontWeight:800, color:C.primary, marginBottom:3 }}>{t.value}</div>
              <div style={{ fontSize:11, color:t.subColor, fontWeight:500 }}>{t.sub}</div>
            </div>
          ))}
        </div>

        {/* ── ROW 3: Revenue chart + Portfolio structure ───────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 420px', gap:14 }}>

          {/* Line chart */}
          <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
            <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <TrendingUp size={14} style={{ color:C.blue }} />
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Динамика выручки — последние 7 месяцев</span>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:16 }}>
                {[{l:'Факт',color:'#1E4D8C'},{l:'План',color:'#94A3B8'},{l:'Прошл. год',color:'#F97316'}].map(lg => (
                  <div key={lg.l} style={{ display:'flex', alignItems:'center', gap:5 }}>
                    <div style={{ width:20, height:3, borderRadius:2, background:lg.color }} />
                    <span style={{ fontSize:11, color:C.second }}>{lg.l}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ padding:'14px 18px 4px' }}>
              <ResponsiveContainer width="100%" height={190}>
                <LineChart data={revenueChart} margin={{ top:4, right:10, left:-15, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="m" tick={{ fontSize:11, fill:'#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => `${v}М`} tick={{ fontSize:11, fill:'#94A3B8' }} axisLine={false} tickLine={false} domain={[20,80]} />
                  <Tooltip formatter={(v: number) => [`${v} млн ₸`]} contentStyle={{ background:'#1E2A3A', border:'none', borderRadius:8, fontSize:11, color:'#fff' }} itemStyle={{ color:'#fff' }} />
                  <Line type="monotone" dataKey="fact" stroke="#1E4D8C" strokeWidth={2.5} dot={{ r:4, fill:'#1E4D8C' }} name="Факт" />
                  <Line type="monotone" dataKey="plan" stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="5 4" dot={false} name="План" />
                  <Line type="monotone" dataKey="prev" stroke="#F97316" strokeWidth={1.5} strokeDasharray="3 3" dot={false} name="Прошл. год" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* bottom annotations */}
            <div style={{ padding:'4px 18px 12px', display:'flex', gap:24 }}>
              {[
                { label:'Лучший месяц', value:'Дек 2025 — 61.7 млн', color:'#16A34A' },
                { label:'Тренд vs 2025', value:'+11% средний', color:'#1E4D8C' },
                { label:'Прогноз 2026', value:'~742 млн ₸', color:'#7C3AED' },
              ].map(a => (
                <div key={a.label}>
                  <div style={{ fontSize:10, color:C.muted, marginBottom:1 }}>{a.label}</div>
                  <div style={{ fontSize:11, fontWeight:700, color:a.color }}>{a.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Portfolio horizontal bars */}
          <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
            <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
              <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Структура портфеля по продуктам</span>
              <span style={{ fontSize:11, color:C.muted }}>Итого 62.1 млн ₸</span>
            </div>
            <div style={{ padding:'14px 18px', display:'flex', flexDirection:'column', gap:10 }}>
              {portfolio.map(p => (
                <div key={p.name}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:12, fontWeight:600, color:C.primary }}>{p.name}</span>
                    <span style={{ fontSize:12, color:C.muted }}>{(p.val/1_000_000).toFixed(1)} млн</span>
                  </div>
                  <div style={{ height:14, borderRadius:3, background:'#F1F5F9', overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${p.pct}%`, borderRadius:3, background:p.color, transition:'width .4s ease' }} />
                  </div>
                </div>
              ))}
            </div>
            {/* legend */}
            <div style={{ padding:'4px 18px 12px', display:'flex', flexWrap:'wrap', gap:'6px 12px' }}>
              {portfolio.map(p => (
                <div key={p.name} style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <div style={{ width:8, height:8, borderRadius:2, background:p.color }} />
                  <span style={{ fontSize:10, color:C.second }}>{p.name} {p.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── ROW 4: Region table + Risks/Opportunities ───────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 380px', gap:14 }}>

          {/* Region table */}
          <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
            <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:'#FAFBFC' }}>
              <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Результаты по всем регионам</span>
              <div style={{ display:'flex', gap:4 }}>
                {([{id:'revenue',label:'Выручка'},{id:'plan',label:'% плана'},{id:'loss',label:'Убыточность'}] as const).map(s => (
                  <button key={s.id} onClick={() => setSortRegion(s.id)} style={{
                    padding:'4px 10px', borderRadius:5, border:'none', cursor:'pointer', fontSize:11, fontWeight:600,
                    background:sortRegion===s.id ? C.blue : '#F1F5F9',
                    color:sortRegion===s.id ? '#fff' : C.muted,
                  }}>{s.label}</button>
                ))}
              </div>
            </div>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr style={{ background:'#FAFBFC', borderBottom:`1px solid ${C.border}` }}>
                  {['РЕГИОН','ФАКТ YTD','КЛИЕНТОВ','% ПЛАНА','LOSS RATIO','NPS'].map(h => (
                    <th key={h} style={{ padding:'7px 12px', textAlign:'left', fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase', letterSpacing:'.4px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedRegions.map((r, i) => {
                  const planColor  = r.plan_pct >= 70 ? '#16A34A' : r.plan_pct >= 55 ? '#D97706' : '#DC2626';
                  const lossColor  = r.loss <= 35 ? '#16A34A' : r.loss <= 40 ? '#D97706' : '#DC2626';
                  return (
                    <tr key={r.name}
                      style={{ borderBottom:'1px solid #F8FAFC', cursor:'pointer' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='#F8FAFC'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                      onClick={() => navigate('/counterparties')}
                    >
                      <td style={{ padding:'9px 12px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ width:8, height:8, borderRadius:'50%', background:r.color, flexShrink:0 }} />
                          <span style={{ fontWeight:600, color:C.primary, fontSize:12 }}>{r.name}</span>
                        </div>
                      </td>
                      <td style={{ padding:'9px 12px', fontSize:12, fontWeight:700, color:'#1E4D8C' }}>
                        {(r.fact/1_000_000).toFixed(1)} млн
                      </td>
                      <td style={{ padding:'9px 12px', fontSize:12, color:C.second }}>{r.clients}</td>
                      <td style={{ padding:'9px 12px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <div style={{ width:50, height:5, borderRadius:2, background:'#F1F5F9', overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${Math.min(r.plan_pct,100)}%`, borderRadius:2, background:planColor }} />
                          </div>
                          <span style={{ fontSize:11, fontWeight:700, color:planColor, minWidth:28 }}>{r.plan_pct}%</span>
                        </div>
                      </td>
                      <td style={{ padding:'9px 12px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <div style={{ width:40, height:5, borderRadius:2, background:'#F1F5F9', overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${Math.min(r.loss/50*100,100)}%`, borderRadius:2, background:lossColor }} />
                          </div>
                          <span style={{ fontSize:11, fontWeight:700, color:lossColor, minWidth:24 }}>{r.loss}%</span>
                        </div>
                      </td>
                      <td style={{ padding:'9px 12px', fontSize:12, fontWeight:700, color:r.nps >= 70 ? '#16A34A' : r.nps >= 60 ? '#D97706' : '#94A3B8' }}>
                        {r.nps > 0 ? r.nps : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Risks + Opportunities */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

            {/* Strategic risks */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
              <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', gap:8, background:'#FAFBFC' }}>
                <span style={{ fontSize:14 }}>⚡</span>
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Стратегические риски</span>
                <span style={{ marginLeft:'auto', background:'#FEE2E2', color:'#DC2626', borderRadius:20, padding:'1px 8px', fontSize:11, fontWeight:700 }}>5</span>
              </div>
              <div style={{ padding:'10px 14px', display:'flex', flexDirection:'column', gap:8 }}>
                {risks.map((r, i) => (
                  <div key={i} style={{ display:'flex', gap:10, padding:'8px 10px', borderRadius:8, background:r.bg }}>
                    <span style={{
                      flexShrink:0, width:36, height:18, borderRadius:4, background:r.color, color:'#fff',
                      fontSize:9, fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center',
                      letterSpacing:'.5px',
                    }}>{r.level}</span>
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontWeight:700, color:C.primary, fontSize:12, marginBottom:2 }}>{r.title}</div>
                      <div style={{ fontSize:11, color:C.second, lineHeight:1.4 }}>{r.desc}</div>
                    </div>
                  </div>
                ))}
                <button style={{ fontSize:11, fontWeight:600, color:C.blue, background:'none', border:'none', cursor:'pointer', textAlign:'left', padding:'2px 0' }}>
                  Показать все риски (5) →
                </button>
              </div>
            </div>

            {/* Big opportunities */}
            <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`, overflow:'hidden', ...s }}>
              <div style={{ padding:'12px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', gap:8, background:'#FAFBFC' }}>
                <span style={{ fontSize:14 }}>🚀</span>
                <span style={{ fontWeight:700, color:C.primary, fontSize:13 }}>Крупные возможности</span>
                <span style={{ marginLeft:'auto', background:'#DCFCE7', color:'#16A34A', borderRadius:20, padding:'1px 8px', fontSize:11, fontWeight:700 }}>4</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column' }}>
                {opportunities.map((o, i) => (
                  <div key={i}
                    style={{ padding:'10px 14px', borderBottom: i < opportunities.length-1 ? '1px solid #F8FAFC':'none', cursor:'pointer', transition:'background .12s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='#F8FAFC'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                    onClick={() => navigate('/counterparties')}
                  >
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
                      <div style={{ minWidth:0 }}>
                        <div style={{ fontWeight:600, color:C.primary, fontSize:12 }}>{o.name}</div>
                        <div style={{ fontSize:11, color:C.muted, marginTop:1 }}>{o.product}</div>
                      </div>
                      <div style={{ textAlign:'right', flexShrink:0 }}>
                        <div style={{ fontWeight:700, color:'#1E4D8C', fontSize:12 }}>{fmt(o.amount)}</div>
                        <span style={{ fontSize:10, fontWeight:600, color:o.stageColor, background:o.stageBg, borderRadius:20, padding:'1px 7px', marginTop:2, display:'inline-block' }}>{o.stage}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── BOTTOM DARK SUMMARY BAR ──────────────────────────────────────── */}
        <div style={{
          background:'#0F172A', borderRadius:12, padding:'16px 24px',
          display:'flex', alignItems:'center', gap:0,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginRight:24, flexShrink:0 }}>
            <span style={{ fontSize:13 }}>📋</span>
            <span style={{ fontWeight:700, color:'#fff', fontSize:13, whiteSpace:'nowrap' }}>Сводка для совета директоров — Февраль 2026</span>
          </div>
          <div style={{ flex:1, display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:0 }}>
            {[
              { label:'Выручка vs план', value:'62.1 / 65 млн', sub:'95.5% выполнения', subColor:'#16A34A' },
              { label:'Loss ratio', value:'34.2%', sub:'В норме (<40%)', subColor:'#16A34A' },
              { label:'Клиентская база', value:'8 741', sub:'+8% новых YTD', subColor:'#60A5FA' },
              { label:'Команда', value:'47 / 52', sub:'9 ниже плана', subColor:'#F97316' },
              { label:'NPS', value:'72', sub:'Цель — 75', subColor:'#FBBF24' },
            ].map((m, i) => (
              <div key={m.label} style={{ padding:'0 16px', borderLeft: i > 0 ? '1px solid rgba(255,255,255,.1)':'none' }}>
                <div style={{ fontSize:10, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.5px', marginBottom:3 }}>{m.label}</div>
                <div style={{ fontSize:15, fontWeight:800, color:'#fff', marginBottom:2 }}>{m.value}</div>
                <div style={{ fontSize:11, color:m.subColor, fontWeight:500 }}>{m.sub}</div>
              </div>
            ))}
          </div>
          <button style={{
            marginLeft:16, padding:'8px 18px', borderRadius:8,
            background:'#1E4D8C', color:'#fff', fontSize:12, fontWeight:700,
            border:'none', cursor:'pointer', whiteSpace:'nowrap', flexShrink:0,
          }}>
            + Экспорт PDF
          </button>
        </div>

      </div>
    </div>
  );
}
