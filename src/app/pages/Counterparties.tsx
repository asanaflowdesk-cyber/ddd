import { useState, useMemo } from 'react';
import { Search, Plus, List, KanbanSquare, ChevronDown, ChevronUp, ChevronRight, X, Edit2, CheckSquare, UserPlus, Calendar, TrendingUp, Shield, FileText, Clock, Users } from 'lucide-react';
import { useRole } from '../contexts/RoleContext';

import {
  leads as allLeads, clients as allClients,
  Lead, Client,
  LEAD_STATUSES_MAP, CLIENT_STATUSES_MAP, SEGMENTS_MAP,
  type ParentalTask,
} from '../data/mockData';
import { parentalTasks as allParentalTasks } from '../data/parentalTaskData';
import {
  genAddress, genCreatedDate, genCreatedDateTime, genIIN, genMessenger, genCity, genObject, genUrgency,
  genPolicies, genTasksForCard, genInsuranceCases, genLoyalty, genHistory, genLeadHistory,
  TaskRow,
} from '../data/cardDataGen';
import { TaskDetailPanel } from '../components/TaskDetailPanel';
import { FloatingCardOverlay } from '../components/FloatingCardOverlay';
import { FilterToolbar, FilterState, SortState, GroupBy, EMPTY_FILTER_STATE } from '../components/FilterToolbar';
import { useNavigate } from 'react-router';
import { FUNNEL_STEPS, FUNNEL_STEP_ORDER } from '../data/funnelSteps';
import {
  MY_MANAGER, getMyUserForRole, MGR_ORG, getSmFor, getSalesMgrFor,
  BRANCH_OPTIONS, REGION_OPTIONS, SM_OPTIONS, SALES_MGR_OPTIONS, DIR_OPTIONS,
} from '../data/orgData';

// ── Types ──────────────────────────────────────────────────────────────────────
type CPType = 'lead' | 'client';
interface CPItem {
  type: CPType;
  id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  statusLabel: string;
  statusBg: string;
  statusColor: string;
  manager: string;
  deadline: string;
  overdue: boolean;
  product?: string;
  segment?: string;
  segmentLabel?: string;
  amount: number;
  city?: string;
  source?: string;
  stage?: string;
  raw: Lead | Client;
  // Org hierarchy
  branch:   string;
  region:   string;
  respRole: string;
  pairedSM:  string;
  pairedMgr: string;
  director:  string;
}

// ── Status maps ───────────────────────────────────────────────────────────────
const CLIENT_STATUSES: Record<string, { label: string; bg: string; color: string }> = {
  active:   { label: 'Активный',     bg: '#DCFCE7', color: '#16A34A' },
  renewal:  { label: 'На продлении', bg: '#DBEAFE', color: '#1E4D8C' },
  churn:    { label: 'Риск оттока',  bg: '#FEE2E2', color: '#DC2626' },
  conflict: { label: 'Конфликтный',  bg: '#FEF3C7', color: '#D97706' },
  lost:     { label: 'Утерян',       bg: '#F1F5F9', color: '#64748B' },
};
const LEAD_STATUSES: Record<string, { label: string; bg: string; color: string }> = {
  cold:       { label: 'Холодный',        bg: '#F1F5F9', color: '#64748B' },
  warm:       { label: 'Тёплый',          bg: '#FEF3C7', color: '#D97706' },
  qualifying: { label: 'На квалификации', bg: '#DBEAFE', color: '#1E4D8C' },
  targeted:   { label: 'Целевой',         bg: '#EEF2FF', color: '#4F46E5' },
  targeting:  { label: 'Целевой',         bg: '#EEF2FF', color: '#4F46E5' },
  consulting: { label: 'На консультации', bg: '#CFFAFE', color: '#0891B2' },
  thinking:   { label: 'Думает',          bg: '#FEE2E2', color: '#D97706' },
  agreed:     { label: 'Согласен',        bg: '#DCFCE7', color: '#16A34A' },
  closed:     { label: 'Закрыт',          bg: '#FEE2E2', color: '#DC2626' },
};
const SEGMENTS: Record<string, { label: string; bg: string; color: string }> = {
  individual: { label: 'Физлицо',     bg: '#F0FDF4', color: '#16A34A' },
  b2b_small:  { label: 'B2B малый',   bg: '#EFF6FF', color: '#2563EB' },
  b2b_large:  { label: 'B2B крупный', bg: '#EEF2FF', color: '#4F46E5' },
  vip:        { label: 'VIP',         bg: '#FEF3C7', color: '#B45309' },
};
const PHASE_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  lead:      { label: 'Лид',         bg: '#ede9fe', color: '#6d28d9' },
  sales:     { label: 'Продажи',     bg: '#fef3c7', color: '#92400e' },
  service:   { label: 'Сервис',      bg: '#ccfbf1', color: '#134e4a' },
  aftercare: { label: 'Постпродажа', bg: '#dbeafe', color: '#1e40af' },
};

// ── Build merged list ─────────────────────────────────────────────────────────
function buildItems(): CPItem[] {
  const now = new Date(2026, 1, 20);
  const isOverdueDate = (d: string) => {
    const [dd, mm, yyyy] = d.split('.').map(Number);
    return new Date(yyyy, mm - 1, dd) < now;
  };
  const orgOf = (manager: string) => {
    const info = MGR_ORG[manager];
    return {
      branch:   info?.branch   ?? '—',
      region:   info?.region   ?? '—',
      respRole: info?.respRole ?? '—',
      pairedSM:  getSmFor(manager),
      pairedMgr: getSalesMgrFor(manager),
      director:  info?.director ?? '—',
    };
  };

  const leadItems: CPItem[] = allLeads.map(l => {
    const st = LEAD_STATUSES[l.status] ?? { label: l.status, bg: '#F1F5F9', color: '#64748B' };
    return {
      type: 'lead', id: l.id, name: l.name, phone: l.phone, email: l.email,
      status: l.status, statusLabel: st.label, statusBg: st.bg, statusColor: st.color,
      manager: l.manager, deadline: l.deadline, overdue: l.overdue,
      product: l.product, amount: l.amount, source: l.source, stage: l.stage,
      city: genCity(l.id), raw: l,
      ...orgOf(l.manager),
    };
  });
  const clientItems: CPItem[] = allClients.map(c => {
    const st  = CLIENT_STATUSES[c.status]  ?? { label: c.status,   bg: '#F1F5F9', color: '#64748B' };
    const seg = SEGMENTS[c.segment]         ?? { label: c.segment,  bg: '#F1F5F9', color: '#64748B' };
    return {
      type: 'client', id: c.id, name: c.name, phone: c.phone, email: c.email,
      status: c.status, statusLabel: st.label, statusBg: st.bg, statusColor: st.color,
      manager: c.manager, deadline: c.nextRenewal, overdue: isOverdueDate(c.nextRenewal),
      segment: c.segment, segmentLabel: seg.label, amount: c.amount, city: c.city, raw: c,
      ...orgOf(c.manager),
    };
  });
  return [...leadItems, ...clientItems];
}

const ALL_ITEMS = buildItems();

// ── Tag badge ─────────────────────────────────────────────────────────────────
function Tag({ color, bg, children }: { color: string; bg: string; children: React.ReactNode }) {
  return <span className="text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap" style={{ color, background: bg }}>{children}</span>;
}

// ── Type badge ────────────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: CPType }) {
  return type === 'lead'
    ? <span className="text-xs px-2 py-0.5 rounded-full font-bold whitespace-nowrap" style={{ background: '#E0F2FE', color: '#0284C7', border: '1px solid #BAE6FD' }}>🔵 Лид</span>
    : <span className="text-xs px-2 py-0.5 rounded-full font-bold whitespace-nowrap" style={{ background: '#DCFCE7', color: '#16A34A', border: '1px solid #BBF7D0' }}>🟢 Клиент</span>;
}

// ── Manager avatar ────────────────────────────────────────────────────────────
const MGR_BG: Record<string, string> = {
  'Иванов А.': '#1E4D8C', 'Петрова М.': '#16A34A',
  'Сидоров К.': '#4F46E5', 'Жуков Д.': '#D97706', 'Ким А.': '#0891B2',
};
function MgrAvatar({ name, size = 22 }: { name: string; size?: number }) {
  const parts = name.split(' ');
  const initials = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  const bg = MGR_BG[name] ?? '#64748B';
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
        style={{ width: size, height: size, background: bg, fontSize: size * 0.4 }}>{initials}</div>
      <span className="text-xs" style={{ color: '#64748B' }}>{name}</span>
    </div>
  );
}

// ── Participants generator (deterministic) ─────────────────────────────────────
const ALL_MANAGERS_LIST = ['Иванов А.', 'Петрова М.', 'Сидоров К.', 'Жуков Д.', 'Ким А.'];
const PART_ROLES = ['Ответственный', 'Наблюдатель', 'Куратор', 'Супервайзер'];
function genParticipants(id: string, manager: string) {
  const n = parseInt(id.replace(/\D/g, '')) || 1;
  const others = ALL_MANAGERS_LIST.filter(m => m !== manager);
  const count = (n % 2) + 1;
  return [
    { name: manager, role: 'Ответственный' },
    ...Array.from({ length: count }, (_, i) => ({
      name: others[(n + i) % others.length],
      role: PART_ROLES[(i + 1) % PART_ROLES.length],
    })),
  ];
}

// ────────────────────────────────────────────────────────────���────────────��───
// DETAIL CARD DESIGN SYSTEM  (mirrors TaskDetailPanel visual language)
// ─────────────────────────────────────────────────────────────────────────────
const DC = {
  bg:      '#f4f6fb',
  white:   '#ffffff',
  border:  '#e4e8f0',
  primary: '#1a2744',
  second:  '#6b7a99',
  muted:   '#9aa3ba',
  blue:    '#1E4D8C',
  blueL:   '#dbeafe',
  red:     '#ef4444',
  redL:    '#fee2e2',
  green:   '#16a34a',
  greenL:  '#dcfce7',
  amber:   '#d97706',
  amberL:  '#fef3c7',
  gray:    '#f1f5f9',
};

/** White rounded card block — same as TaskDetailPanel's <Block> */
function DBlock({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: DC.white, borderRadius: 12, border: `1px solid ${DC.border}`,
      padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,.07)', ...style,
    }}>
      {children}
    </div>
  );
}

/** Section label with extending hr — same as TaskDetailPanel's <SectionLabel> */
function DSectionLabel({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px',
      color: DC.muted, marginBottom: 12,
    }}>
      {icon}
      {children}
      <span style={{ flex: 1, height: 1, background: DC.border }} />
    </div>
  );
}

/** Pill badge — same as TaskDetailPanel's <Badge> */
function DBadge({ color, bg, dot, children }: { color: string; bg: string; dot?: boolean; children: React.ReactNode }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, color, background: bg,
    }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', flexShrink: 0 }} />}
      {children}
    </span>
  );
}

/** Key–value field for info grids */
function DField({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div style={{ gridColumn: wide ? '1 / -1' : undefined }}>
      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px', color: DC.muted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, color: DC.primary, fontWeight: 500 }}>{value || '—'}</div>
    </div>
  );
}

/** Manager avatar row for the detail card */
function DMgrRow({ name }: { name: string }) {
  const bg = MGR_BG[name] ?? '#64748B';
  const initials = name.split(' ').map(w => w[0]).join('');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{initials}</div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: DC.primary }}>{name}</div>
        <div style={{ fontSize: 11, color: DC.muted }}>Ответственный</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TASK ROW — accordion with history-event substep expansion
// ─────────────────────────────────────────────────────────────────────────────
function CPTaskRow({ task, onOpenTask }: { task: ParentalTask; onOpenTask: (t: ParentalTask) => void }) {
  const [expanded, setExpanded] = useState(false);
  const ph = PHASE_STYLE[task.currentStepPhase] ?? { label: task.currentStepPhase, bg: DC.gray, color: DC.muted };
  const statusLabel = task.status === 'completed' ? '✅ Завершена' : task.status === 'lost' ? '❌ Потеря' : '🔄 В работе';
  const statusColor = task.status === 'completed' ? DC.green : task.status === 'lost' ? DC.red : DC.blue;
  const doneSteps  = (task.steps ?? []).filter(s => s.status === 'done').length;
  const totalSteps = (task.steps ?? []).length;

  return (
    <div style={{ borderRadius: 8, border: `1px solid ${expanded ? DC.blue + '44' : DC.border}`, overflow: 'hidden', transition: 'border-color .15s' }}>

      {/* ── Header row ── */}
      <button
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          padding: '9px 12px', background: expanded ? '#F0F6FF' : DC.white,
          cursor: 'pointer', textAlign: 'left', border: 'none', transition: 'background .12s',
        }}
        onMouseEnter={e => { if (!expanded) e.currentTarget.style.background = '#F8FAFF'; }}
        onMouseLeave={e => { if (!expanded) e.currentTarget.style.background = DC.white; }}
      >
        <span style={{ flexShrink: 0, color: expanded ? DC.blue : DC.muted, display: 'flex', transition: 'color .12s' }}>
          {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </span>
        <span style={{ fontSize: 10, fontFamily: 'monospace', color: DC.muted, flexShrink: 0 }}>{task.id}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: DC.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {task.name}
          </div>
        </div>
        <span style={{ fontSize: 11, flexShrink: 0, color: task.overdue ? DC.red : DC.muted, fontWeight: task.overdue ? 700 : 400 }}>
          {task.overdue ? '⚠ ' : ''}до {task.deadline}
        </span>
      </button>

      {/* ── Expanded: substep in history-event style ── */}
      {expanded && (
        <div style={{ borderTop: `1px solid #E8F0FB`, background: '#FAFBFD' }}>

          {/* Timeline block */}
          <div style={{ display: 'flex', gap: 12, padding: '12px 14px 4px 14px' }}>

            {/* Vertical timeline track */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 2, flexShrink: 0, width: 12 }}>
              <div style={{
                width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                background: ph.color,
                boxShadow: `0 0 0 3px ${ph.bg}, 0 0 0 4px ${ph.color}44`,
              }} />
              <div style={{ flex: 1, width: 1.5, background: `linear-gradient(to bottom, ${ph.color}55, ${DC.border})`, marginTop: 6, minHeight: 40 }} />
            </div>

            {/* Step content */}
            <div style={{ flex: 1, minWidth: 0, paddingBottom: 10 }}>
              {/* Label */}
              <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px', color: DC.muted, marginBottom: 6 }}>
                Текущий подшаг
              </div>

              {/* Phase + substep badges */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
                <span style={{
                  padding: '2px 8px', borderRadius: 20, display: 'inline-flex', alignItems: 'center',
                  fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px',
                  background: ph.bg, color: ph.color,
                }}>{ph.label}</span>
                <span style={{
                  padding: '3px 10px', borderRadius: 20, display: 'inline-flex', alignItems: 'center',
                  fontSize: 11, fontWeight: 600,
                  background: ph.bg, color: ph.color,
                  border: `1px solid ${ph.color}33`,
                }}>{task.currentStepLabel}</span>
              </div>

              {/* Fields grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 20px' }}>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Статус</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: statusColor }}>{statusLabel}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Дедлайн</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: task.overdue ? DC.red : DC.primary }}>
                    {task.overdue ? '⚠ ' : ''}{task.deadline}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Ответственный</div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: DC.second }}>{task.manager}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Прогресс</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ flex: 1, height: 4, borderRadius: 4, background: DC.border, overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: 4, background: ph.color, width: `${Math.round((doneSteps / Math.max(totalSteps, 1)) * 100)}%`, transition: 'width .3s' }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 600, color: DC.second, flexShrink: 0 }}>{doneSteps}/{totalSteps}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Open full task panel */}
          <div style={{ padding: '0 12px 12px 12px' }}>
            <button
              onClick={e => { e.stopPropagation(); onOpenTask(task); }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 6, padding: '7px 14px', borderRadius: 6,
                border: `1px solid ${DC.blueL}`, background: '#EFF6FF',
                color: DC.blue, fontSize: 12, fontWeight: 600,
                cursor: 'pointer', transition: 'background .12s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#DBEAFE')}
              onMouseLeave={e => (e.currentTarget.style.background = '#EFF6FF')}
            >
              Открыть задачу полностью <ChevronRight size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const HIDE_EDIT_ROLES = ['sales_manager', 'service_manager', 'supervisor'];

// ─────────────────────────────────────────────────────────────────────────────
// CLIENT DETAIL CARD
// ─────────────────────────────────────────────────────────────────────────────
function ClientDetailCard({ item, onClose, onOpenTask }: {
  item: CPItem;
  onClose: () => void;
  onOpenTask: (task: ParentalTask) => void;
}) {
  const client = item.raw as Client;
  const { role } = useRole();
  const canEdit = !HIDE_EDIT_ROLES.includes(role.id);
  const [openSec, setOpenSec] = useState({ policies: true, insurance: false, loyalty: false, history: false });
  const toggle = (k: keyof typeof openSec) => setOpenSec(p => ({ ...p, [k]: !p[k] }));

  const policies   = genPolicies(client.id, client.policies, client.amount, client.nextRenewal, client.status);
  const cardTasks  = genTasksForCard(client.id, client.status, 3);
  const insCases   = genInsuranceCases(client.id, client.amount, client.status);
  const loyalty    = genLoyalty(client.id, client.segment, client.amount);
  const history    = genHistory(client.id, client.status, client.manager);
  const address    = genAddress(client.city, parseInt(client.id.replace(/\D/g, '')) || 1);
  const createdAt  = genCreatedDate(client.id);
  const participants = genParticipants(client.id, client.manager);

  const linkedTasks = useMemo(() => allParentalTasks.filter(t => t.linkedClientId === client.id).slice(0, 5), [client.id]);
  const shownTasks = linkedTasks;

  const cs  = CLIENT_STATUSES[client.status] ?? { label: client.status, bg: DC.gray, color: DC.muted };
  const seg = SEGMENTS[client.segment] ?? { label: client.segment, bg: DC.gray, color: DC.muted };

  return (
    <>
      <style>{`@keyframes cpPanelIn { from { transform:translateX(32px); opacity:0 } to { transform:none; opacity:1 } }`}</style>
      <div style={{
        height: '100%',
        background: DC.bg,
        display: 'flex', flexDirection: 'column',
        animation: 'cpPanelIn .2s ease',
        fontFamily: "'Inter', sans-serif", fontSize: 13, color: DC.primary,
      }}>

        {/* ── Top bar ── */}
        <div style={{ background: DC.white, borderBottom: `1px solid ${DC.border}`, padding: '0 22px', height: 52, display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: DC.second }}>
            <span style={{ color: DC.blue, cursor: 'pointer' }}>Клиенты</span>
            <ChevronRight size={12} style={{ color: DC.muted }} />
            <span style={{ fontFamily: 'monospace' }}>{client.id}</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {canEdit && (
              <button style={{ padding: '5px 12px', borderRadius: 6, border: `1px solid ${DC.border}`, background: DC.white, color: DC.second, fontSize: 12, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Edit2 size={12} /> Изменить
              </button>
            )}
            <button style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: DC.blue, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckSquare size={12} /> Новая задача
            </button>
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 6, border: `1px solid ${DC.border}`, background: DC.white, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: DC.muted }}>
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── Scrollable body — two columns ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>

          {/* ── LEFT (main) ── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

            {/* Header block */}
            <DBlock>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <TypeBadge type="client" />
                <span style={{ fontFamily: 'monospace', fontSize: 11, color: DC.muted }}>{client.id}</span>
                {item.overdue && <DBadge color={DC.red} bg={DC.redL}>⚠ Просрочено</DBadge>}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: DC.primary, lineHeight: 1.3, marginBottom: 12 }}>{client.name}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <DBadge color={cs.color} bg={cs.bg} dot>{cs.label}</DBadge>
                <DBadge color={seg.color} bg={seg.bg}>🏢 {seg.label}</DBadge>
                <DBadge color="#16A34A" bg="#DCFCE7">💰 {client.amount.toLocaleString('ru')} ₸</DBadge>
                <DBadge color="#1E4D8C" bg="#EFF6FF">📄 {client.policies} полисов</DBadge>
              </div>
            </DBlock>

            {/* Contact block */}
            <DBlock>
              <DSectionLabel icon={<Users size={11} />}>Контактные данные</DSectionLabel>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
                <DField label="Имя / Название" value={client.name} />
                <DField label="Телефон" value={<span style={{ color: DC.blue }}>{client.phone}</span>} />
                <DField label="Email" value={<span style={{ color: DC.blue }}>{client.email}</span>} />
                <DField label="Город" value={client.city} />
                <DField label="Адрес" value={address} wide />
              </div>
            </DBlock>

            {/* Policies block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('policies')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.policies ? 12 : 0 }}>
                <DSectionLabel icon={<FileText size={11} />}>
                  Полисы ({client.policies})
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.policies ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.policies && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${DC.border}` }}>
                        {['��� полиса', 'Продукт', 'Срок', 'Сумма', 'Статус'].map(h => (
                          <th key={h} style={{ padding: '6px 8px 6px 0', textAlign: 'left', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: DC.muted }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {policies.map(p => (
                        <tr key={p.num} style={{ borderBottom: `1px solid ${DC.gray}` }}>
                          <td style={{ padding: '7px 8px 7px 0', fontFamily: 'monospace', fontSize: 11, color: DC.second }}>{p.num}</td>
                          <td style={{ padding: '7px 8px 7px 0' }}><DBadge color="#1E4D8C" bg="#EFF6FF">{p.product}</DBadge></td>
                          <td style={{ padding: '7px 8px 7px 0', color: DC.second, whiteSpace: 'nowrap' }}>{p.period}</td>
                          <td style={{ padding: '7px 8px 7px 0', fontWeight: 600, color: DC.primary }}>{p.amount}</td>
                          <td style={{ padding: '7px 8px 7px 0' }}>
                            <DBadge
                              color={p.statusKey === 'renewal' ? '#1E4D8C' : p.statusKey === 'lost' ? '#64748B' : '#16A34A'}
                              bg={p.statusKey === 'renewal' ? '#DBEAFE' : p.statusKey === 'lost' ? '#F1F5F9' : '#DCFCE7'}>
                              {p.statusKey === 'renewal' ? 'На продл.' : p.statusKey === 'lost' ? 'Истёк' : 'Активный'}
                            </DBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ borderTop: `1px solid ${DC.border}` }}>
                        <td colSpan={3} style={{ paddingTop: 8, fontSize: 12, fontWeight: 600, color: DC.primary }}>Итого:</td>
                        <td style={{ paddingTop: 8, fontWeight: 700, color: DC.green }}>{client.amount.toLocaleString('ru')} ₸</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </DBlock>

            {/* Tasks block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <DSectionLabel icon={<CheckSquare size={11} />}>
                Задачи ({shownTasks.length || cardTasks.length})
              </DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {shownTasks.map(task => (
                  <CPTaskRow key={task.id} task={task} onOpenTask={onOpenTask} />
                ))}
                {!shownTasks.length && cardTasks.map((t: TaskRow, i: number) => (
                  <div key={i} style={{ borderRadius: 8, border: `1px solid ${DC.border}`, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: DC.gray }}>
                      <ChevronRight size={13} style={{ color: DC.muted, flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: 13, color: DC.second }}>{t.name}</div>
                      <DBadge color={t.status.color} bg={t.status.bg}>{t.status.label}</DBadge>
                      <span style={{ fontSize: 11, color: DC.muted }}>до {t.deadline}</span>
                    </div>
                  </div>
                ))}
                <button style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px', borderRadius: 8, border: `1px dashed ${DC.blueL}`, background: 'transparent', color: DC.blue, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                  <Plus size={13} /> Добавить задачу
                </button>
              </div>
            </DBlock>

            {/* Insurance cases block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('insurance')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.insurance ? 12 : 0 }}>
                <DSectionLabel icon={<Shield size={11} />}>
                  Страховые случаи
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.insurance ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.insurance && (
                insCases.length === 0
                  ? <p style={{ fontSize: 12, color: DC.muted, margin: 0 }}>Страховых случаев нет</p>
                  : <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {insCases.map((c, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: DC.gray, border: `1px solid ${DC.border}` }}>
                          <span style={{ fontSize: 11, color: DC.second }}>{c.date}</span>
                          <DBadge color="#1E4D8C" bg="#EFF6FF">{c.product}</DBadge>
                          <DBadge color={c.statusColor} bg={c.statusBg}>{c.statusLabel}</DBadge>
                          <span style={{ fontSize: 12, fontWeight: 600, marginLeft: 'auto', color: DC.red }}>-{c.amount}</span>
                        </div>
                      ))}
                    </div>
              )}
            </DBlock>

            {/* History */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('history')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.history ? 12 : 0 }}>
                <DSectionLabel icon={<Clock size={11} />}>
                  История взаимодействий
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.history ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.history && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {history.map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: DC.blue, marginTop: 3, flexShrink: 0 }} />
                        {i < history.length - 1 && <div style={{ flex: 1, width: 1, background: DC.border, marginTop: 4 }} />}
                      </div>
                      <div style={{ paddingBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: DC.second }}>{h.date}</span>
                          <DBadge color="#1E4D8C" bg="#EFF6FF">{h.type}</DBadge>
                          {h.manager && <span style={{ fontSize: 11, color: DC.muted }}>{h.manager}</span>}
                        </div>
                        <div style={{ fontSize: 12, color: DC.second, lineHeight: 1.5 }}>{h.comment}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DBlock>
          </div>

          {/* ── RIGHT (meta sidebar) ── */}
          <div style={{ width: 196, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Manager */}
            <DBlock>
              <DSectionLabel>Ответственный</DSectionLabel>
              <DMgrRow name={client.manager} />
            </DBlock>

            {/* Key dates */}
            <DBlock>
              <DSectionLabel icon={<Calendar size={11} />}>Даты</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <DField label="Создан" value={createdAt} />
                <DField label="Продление" value={
                  <span style={{ color: item.overdue ? DC.red : DC.primary, fontWeight: item.overdue ? 700 : 500 }}>
                    {item.overdue ? '⚠ ' : ''}{client.nextRenewal}
                  </span>
                } />
              </div>
            </DBlock>

            {/* Loyalty */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('loyalty')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.loyalty ? 10 : 0 }}>
                <DSectionLabel icon={<TrendingUp size={11} />}>
                  Лояльность
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.loyalty ? <ChevronUp size={12} /> : <ChevronDown size={12} />}</span>
                </DSectionLabel>
              </button>
              {openSec.loyalty && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <DField label="Уровень" value={loyalty.level} />
                  <DField label="Баллы" value={loyalty.points} />
                  <DField label="NPS" value={`${loyalty.nps}/10`} />
                  <DField label="Рефералы" value={String(loyalty.referrals)} />
                </div>
              )}
            </DBlock>

            {/* Participants */}
            <DBlock>
              <DSectionLabel icon={<Users size={11} />}>Участники</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {genParticipants(client.id, client.manager).map((p, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', background: MGR_BG[p.name] ?? '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                      {p.name.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: DC.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                      <div style={{ fontSize: 10, color: DC.muted }}>{p.role}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button style={{ marginTop: 10, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px', borderRadius: 6, border: `1px solid ${DC.border}`, background: 'transparent', color: DC.second, fontSize: 11, cursor: 'pointer' }}>
                <Plus size={11} /> Добавить
              </button>
            </DBlock>
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LEAD DETAIL CARD
// ───────────────────────────────────���─────────────────────────────────────────
function LeadDetailCard({ item, onClose, onOpenTask }: {
  item: CPItem;
  onClose: () => void;
  onOpenTask: (task: ParentalTask) => void;
}) {
  const lead = item.raw as Lead;
  const { role } = useRole();
  const canEditLead = !HIDE_EDIT_ROLES.includes(role.id);
  const [openSec, setOpenSec] = useState({ interest: true, tasks: true, history: false, conversion: false });
  const toggle = (k: keyof typeof openSec) => setOpenSec(p => ({ ...p, [k]: !p[k] }));

  const city      = genCity(lead.id);
  const iin       = genIIN(lead.id);
  const messenger = genMessenger(lead.source, lead.id);
  const createdAt = genCreatedDateTime(lead.id);
  const object    = genObject(lead.product, lead.id);
  const urgency   = genUrgency(lead.id);
  const history   = genLeadHistory(lead.id, lead.status, lead.source, lead.manager);
  const cardTasks = genTasksForCard(lead.id, lead.status, 2);

  const linkedTasks = useMemo(() => allParentalTasks.filter(t => t.linkedLeadId === lead.id).slice(0, 5), [lead.id]);
  const shownTasks  = linkedTasks;

  const ls = LEAD_STATUSES[lead.status] ?? { label: lead.status, bg: DC.gray, color: DC.muted };

  return (
    <>
      <style>{`@keyframes cpPanelIn { from { transform:translateX(32px); opacity:0 } to { transform:none; opacity:1 } }`}</style>
      <div style={{
        height: '100%',
        background: DC.bg,
        display: 'flex', flexDirection: 'column',
        animation: 'cpPanelIn .2s ease',
        fontFamily: "'Inter', sans-serif", fontSize: 13, color: DC.primary,
      }}>

        {/* ── Top bar ── */}
        <div style={{ background: DC.white, borderBottom: `1px solid ${DC.border}`, padding: '0 22px', height: 52, display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: DC.second }}>
            <span style={{ color: DC.blue, cursor: 'pointer' }}>Лиды</span>
            <ChevronRight size={12} style={{ color: DC.muted }} />
            <span style={{ fontFamily: 'monospace' }}>{lead.id}</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {canEditLead && (
              <button style={{ padding: '5px 12px', borderRadius: 6, border: `1px solid ${DC.border}`, background: DC.white, color: DC.second, fontSize: 12, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Edit2 size={12} /> Изменить
              </button>
            )}
            <button style={{ padding: '5px 12px', borderRadius: 6, border: 'none', background: DC.green, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              <UserPlus size={12} /> Конвертировать
            </button>
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 6, border: `1px solid ${DC.border}`, background: DC.white, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: DC.muted }}>
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── Scrollable body — two columns ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>

          {/* ── LEFT (main) ── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

            {/* Header block */}
            <DBlock>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <TypeBadge type="lead" />
                <span style={{ fontFamily: 'monospace', fontSize: 11, color: DC.muted }}>{lead.id}</span>
                {lead.overdue && <DBadge color={DC.red} bg={DC.redL}>⚠ Просрочен</DBadge>}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: DC.primary, lineHeight: 1.3, marginBottom: 12 }}>{lead.name}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <DBadge color={ls.color} bg={ls.bg} dot>{ls.label}</DBadge>
                <DBadge color="#1E4D8C" bg="#EFF6FF">📋 {lead.product}</DBadge>
                <DBadge color="#64748B" bg="#F1F5F9">🔀 {lead.stage}</DBadge>
                {lead.amount > 0 && <DBadge color="#D97706" bg="#FEF3C7">💰 {lead.amount.toLocaleString('ru')} ₸</DBadge>}
                <DBadge color="#64748B" bg="#F1F5F9">📥 {lead.source}</DBadge>
              </div>
            </DBlock>

            {/* Contact block */}
            <DBlock>
              <DSectionLabel icon={<Users size={11} />}>Контактные данные</DSectionLabel>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
                <DField label="Имя" value={lead.name} />
                <DField label="Телефон" value={<span style={{ color: DC.blue }}>{lead.phone}</span>} />
                <DField label="Email" value={<span style={{ color: DC.blue }}>{lead.email}</span>} />
                <DField label="Мессенджер" value={messenger} />
                <DField label="Город" value={city} />
                <DField label="ИИН" value={<span style={{ fontFamily: 'monospace', fontSize: 12 }}>{iin}</span>} />
              </div>
            </DBlock>

            {/* Interest block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('interest')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.interest ? 12 : 0 }}>
                <DSectionLabel icon={<Shield size={11} />}>
                  Интерес и продукт
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.interest ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.interest && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
                  <DField label="Продукт" value={<DBadge color="#1E4D8C" bg="#EFF6FF">{lead.product}</DBadge>} />
                  <DField label="Объект страхования" value={object} />
                  <DField label="Бюджет" value={lead.budget} />
                  <DField label="Срочность" value={urgency} />
                  <DField label="Сумма" value={lead.amount ? `${lead.amount.toLocaleString('ru')} ₸` : '—'} />
                  <DField label="Этап воронки" value={lead.stage} />
                </div>
              )}
            </DBlock>

            {/* Tasks block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('tasks')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.tasks ? 12 : 0 }}>
                <DSectionLabel icon={<CheckSquare size={11} />}>
                  Задачи ({shownTasks.length || cardTasks.length})
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.tasks ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.tasks && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {shownTasks.map(task => (
                    <CPTaskRow key={task.id} task={task} onOpenTask={onOpenTask} />
                  ))}
                  {!shownTasks.length && cardTasks.map((t: TaskRow, i: number) => (
                    <div key={i} style={{ borderRadius: 8, border: `1px solid ${DC.border}`, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: DC.gray }}>
                        <ChevronRight size={13} style={{ color: DC.muted, flexShrink: 0 }} />
                        <div style={{ flex: 1, fontSize: 13, color: DC.second }}>{t.name}</div>
                        <DBadge color={t.status.color} bg={t.status.bg}>{t.status.label}</DBadge>
                        <span style={{ fontSize: 11, color: DC.muted }}>до {t.deadline}</span>
                      </div>
                    </div>
                  ))}
                  <button style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px', borderRadius: 8, border: `1px dashed ${DC.blueL}`, background: 'transparent', color: DC.blue, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                    <Plus size={13} /> Добавить задачу
                  </button>
                </div>
              )}
            </DBlock>

            {/* History */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('history')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.history ? 12 : 0 }}>
                <DSectionLabel icon={<Clock size={11} />}>
                  История взаимодействий
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.history ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.history && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {history.map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: DC.blue, marginTop: 3, flexShrink: 0 }} />
                        {i < history.length - 1 && <div style={{ flex: 1, width: 1, background: DC.border, marginTop: 4 }} />}
                      </div>
                      <div style={{ paddingBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: DC.second }}>{h.date}</span>
                          <DBadge color="#1E4D8C" bg="#EFF6FF">{h.type}</DBadge>
                        </div>
                        <div style={{ fontSize: 12, color: DC.second, lineHeight: 1.5 }}>{h.comment}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DBlock>

            {/* Conversion block */}
            <DBlock style={{ padding: '14px 18px' }}>
              <button onClick={() => toggle('conversion')} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: openSec.conversion ? 12 : 0 }}>
                <DSectionLabel>
                  🔄 Конвертация
                  <span style={{ marginLeft: 'auto', color: DC.muted }}>{openSec.conversion ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
                </DSectionLabel>
              </button>
              {openSec.conversion && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px' }}>
                  <DField label="Конвертирован" value={lead.status === 'closed' ? <DBadge color={DC.green} bg={DC.greenL}>✓ Да</DBadge> : <DBadge color={DC.muted} bg={DC.gray}>Нет</DBadge>} />
                  <DField label="Связанный клиент" value={lead.linkedClientId || '—'} />
                </div>
              )}
            </DBlock>
          </div>

          {/* ── RIGHT (meta sidebar) ── */}
          <div style={{ width: 196, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Manager */}
            <DBlock>
              <DSectionLabel>Ответственный</DSectionLabel>
              <DMgrRow name={lead.manager} />
            </DBlock>

            {/* Key dates */}
            <DBlock>
              <DSectionLabel icon={<Calendar size={11} />}>Даты</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <DField label="Создан" value={createdAt} />
                <DField label="Дедлайн" value={
                  <span style={{ color: item.overdue ? DC.red : DC.primary, fontWeight: item.overdue ? 700 : 500 }}>
                    {item.overdue ? '⚠ ' : ''}{lead.deadline}
                  </span>
                } />
              </div>
            </DBlock>

            {/* Source + product */}
            <DBlock>
              <DSectionLabel icon={<TrendingUp size={11} />}>Источник</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <DField label="Канал" value={lead.source} />
                <DField label="Продукт" value={<DBadge color="#1E4D8C" bg="#EFF6FF">{lead.product}</DBadge>} />
              </div>
            </DBlock>

            {/* Participants */}
            <DBlock>
              <DSectionLabel icon={<Users size={11} />}>Участники</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {genParticipants(lead.id, lead.manager).map((p, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', background: MGR_BG[p.name] ?? '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                      {p.name.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: DC.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                      <div style={{ fontSize: 10, color: DC.muted }}>{p.role}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button style={{ marginTop: 10, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px', borderRadius: 6, border: `1px solid ${DC.border}`, background: 'transparent', color: DC.second, fontSize: 11, cursor: 'pointer' }}>
                <Plus size={11} /> Добавить
              </button>
            </DBlock>
          </div>
        </div>
      </div>
    </>
  );
}

// ───────────────────────────��─────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
type ViewMode = 'list' | 'kanban';
type FilterType = 'all' | 'leads' | 'clients';

// ── Helpers ────────────────────────────────────────────────���─────────────────
const parseDeadline = (s: string) => { const [d, m, y] = s.split('.').map(Number); return new Date(y, m - 1, d); };
const startOfDay    = (d: Date)   => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const DEMO_TODAY    = new Date(2026, 1, 20);

// ── Filter / Sort / Group config ─────────────────────────────────────────────
const CP_STATUS_OPTIONS = [
  { value: 'cold',       label: 'Холодный' },
  { value: 'warm',       label: 'Тёплый' },
  { value: 'qualifying', label: 'На квалификации' },
  { value: 'consulting', label: 'На консультации' },
  { value: 'thinking',   label: 'Думает' },
  { value: 'agreed',     label: 'Согласен' },
  { value: 'active',     label: 'Активный' },
  { value: 'renewal',    label: 'На продлении' },
  { value: 'churn',      label: 'Риск оттока' },
  { value: 'conflict',   label: 'Конфликтный' },
  { value: 'lost',       label: 'Утерян' },
];
const CP_PRODUCT_OPTIONS = [
  { value: 'КАСКО',             label: 'КАСКО' },
  { value: 'ОСАГО',             label: 'ОСАГО' },
  { value: 'ДМС',               label: 'ДМС' },
  { value: 'Страхование жизни', label: 'Жизнь' },
  { value: 'Имущество',         label: 'Имущество' },
  { value: 'КМС',               label: 'КМС' },
];
const CP_OWNER_OPTIONS = [
  { value: 'Иванов А.',  label: 'Иванов А.' },
  { value: 'Петрова М.', label: 'Петрова М.' },
  { value: 'Сидоров К.', label: 'Сидоров К.' },
  { value: 'Жуков Д.',   label: 'Жуков Д.' },
  { value: 'Ким А.',     label: 'Ким А.' },
];
// Sort/group options are computed inside the component based on role


export function Counterparties() {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [view, setView] = useState<ViewMode>('list');
  const [selectedItem, setSelectedItem] = useState<CPItem | null>(null);
  const [selectedTask, setSelectedTask] = useState<ParentalTask | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const navigate = useNavigate();
  const { role } = useRole();


  const [filters, setFilters] = useState<FilterState>({ ...EMPTY_FILTER_STATE });
  const [sort, setSort] = useState<SortState>({ by: 'deadline', dir: 'asc' });
  const [groupBy, setGroupBy] = useState<GroupBy>('none');

  // Substep options from all tasks
  const substepOptions = useMemo(() =>
    FUNNEL_STEP_ORDER.map(code => FUNNEL_STEPS[code]).filter(Boolean)
      .map(s => ({ value: s.label, label: s.label })), []);

  // Sort options by role
  const cpSortOptions = useMemo(() => [
    { value: 'deadline', label: 'Срок / дедлайн' },
    { value: 'name',     label: 'Алфавит (А→Я)' },
    { value: 'amount',   label: 'По сумме' },
    { value: 'status',   label: 'По статусу' },
    { value: 'substep',  label: 'По подшагу воронки' },
    ...(role.showResponsibleColumn ? [{ value: 'owner', label: 'По ответственному' }] : []),
    ...(role.filterByManagerSM ? [
      { value: 'salesMgr', label: 'По менеджеру продаж' },
      { value: 'sm',       label: 'По менеджеру сервиса' },
    ] : []),
    ...(role.filterByBranch ? [{ value: 'branch', label: 'По филиалу' }] : []),
    ...(role.filterByRegion ? [{ value: 'region', label: 'По региону' }] : []),
    ...(role.filterByDir    ? [{ value: 'dir',    label: 'По директору' }] : []),
  ], [role]);

  // Group options by role
  const cpGroupOptions = useMemo(() => [
    { value: 'none',        label: 'Без группировки' },
    { value: 'type',        label: 'По типу (Лид / ��лиент)' },
    { value: 'status',      label: 'По статусу' },
    { value: 'funnelphase', label: 'По фазе воронки' },
    ...(role.filterByFunnelSubstep ? [{ value: 'substep', label: 'По подшагу воронки' }] : []),
    ...(role.canGroupByOwner ? [{ value: 'owner', label: 'По ответственному' }] : []),
    ...(role.filterByManagerSM ? [
      { value: 'salesMgr', label: 'По менеджеру продаж' },
      { value: 'sm',       label: 'По менеджеру сервиса' },
    ] : []),
    { value: 'product',  label: 'По продукту / сегменту' },
    ...(role.filterByBranch ? [{ value: 'branch', label: 'По филиалу' }] : []),
    ...(role.filterByRegion ? [{ value: 'region', label: 'По региону' }] : []),
    ...(role.filterByDir    ? [{ value: 'dir',    label: 'По директору' }] : []),
  ], [role]);


  // ── Filter logic ──────────────────────────────────────────────────────────
  const applyFilters = (list: CPItem[]): CPItem[] => {
    let res = list;
    if (filterType === 'leads')   res = res.filter(i => i.type === 'lead');
    if (filterType === 'clients') res = res.filter(i => i.type === 'client');
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(item => [
        item.name, item.id, item.phone, item.email,
        item.statusLabel, item.manager, item.deadline,
        item.product ?? '', item.segmentLabel ?? '',
        item.city ?? '', item.stage ?? '', item.source ?? '',
        String(item.amount),
      ].some(s => s.toLowerCase().includes(q)));
    }
    if (filters.attentionOnly) res = res.filter(i => i.overdue);
    if (filters.statuses.size) res = res.filter(i => filters.statuses.has(i.status));
    if (filters.products.size) res = res.filter(i =>
      i.type === 'client' || [...filters.products].some(p =>
        (i.product ?? '').toLowerCase() === p.toLowerCase()
      )
    );
    if (filters.owner)    res = res.filter(i => i.manager === filters.owner);
    if (filters.substep)  res = res.filter(i => { const t = getItemTask(i); return t?.currentStepLabel === filters.substep; });
    if (filters.branch)   res = res.filter(i => i.branch === filters.branch);
    if (filters.region)   res = res.filter(i => i.region === filters.region);
    if (filters.sm)       res = res.filter(i => i.pairedSM === filters.sm);
    if (filters.salesMgr) res = res.filter(i => i.pairedMgr === filters.salesMgr);
    if (filters.dir)      res = res.filter(i => i.director === filters.dir);
    if (filters.dueQuick) {
      const todayS     = startOfDay(DEMO_TODAY);
      const tomorrowS  = new Date(todayS); tomorrowS.setDate(todayS.getDate() + 1);
      const monOff     = (todayS.getDay() + 6) % 7;
      const weekStart  = new Date(todayS); weekStart.setDate(todayS.getDate() - monOff);
      const weekEnd    = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
      res = res.filter(i => {
        const due = startOfDay(parseDeadline(i.deadline));
        if (filters.dueQuick === 'today')    return due.getTime() === todayS.getTime();
        if (filters.dueQuick === 'tomorrow') return due.getTime() === tomorrowS.getTime();
        if (filters.dueQuick === 'week')     return due >= weekStart && due <= weekEnd;
        if (filters.dueQuick === 'month')    return due.getFullYear() === DEMO_TODAY.getFullYear() && due.getMonth() === DEMO_TODAY.getMonth();
        if (filters.dueQuick === 'overdue')  return i.overdue;
        return true;
      });
    }
    return res;
  };

  // ── Sort logic ────────────────────────────────────────────────────────────
  const applySort = (list: CPItem[]): CPItem[] =>
    [...list].sort((a, b) => {
      let cmp = 0;
      if (sort.by === 'deadline') cmp = parseDeadline(a.deadline).getTime() - parseDeadline(b.deadline).getTime();
      else if (sort.by === 'name')   cmp = a.name.localeCompare(b.name, 'ru');
      else if (sort.by === 'amount') cmp = a.amount - b.amount;
      else if (sort.by === 'status') cmp = a.statusLabel.localeCompare(b.statusLabel, 'ru');
      else if (sort.by === 'owner')    cmp = a.manager.localeCompare(b.manager, 'ru');
      else if (sort.by === 'substep') { const ta = getItemTask(a); const tb = getItemTask(b); cmp = (ta?.currentStepLabel ?? '').localeCompare(tb?.currentStepLabel ?? '', 'ru'); }
      else if (sort.by === 'branch')   cmp = a.branch.localeCompare(b.branch, 'ru');
      else if (sort.by === 'region')   cmp = a.region.localeCompare(b.region, 'ru');
      else if (sort.by === 'sm')       cmp = a.pairedSM.localeCompare(b.pairedSM, 'ru');
      else if (sort.by === 'salesMgr') cmp = a.pairedMgr.localeCompare(b.pairedMgr, 'ru');
      else if (sort.by === 'dir')      cmp = a.director.localeCompare(b.director, 'ru');
      return sort.dir === 'desc' ? -cmp : cmp;
    });

  // ── Lead/Client → ParentalTask maps (declared before applyGroup to avoid TDZ) ──
  const leadTaskMap = useMemo(() => {
    const m = new Map<string, ParentalTask>();
    allParentalTasks.forEach(t => { if (t.linkedLeadId) m.set(t.linkedLeadId, t); });
    return m;
  }, []);
  const clientTaskMap = useMemo(() => {
    const m = new Map<string, ParentalTask>();
    allParentalTasks.forEach(t => { if (t.linkedClientId) m.set(t.linkedClientId, t); });
    return m;
  }, []);
  const getItemTask = (item: CPItem): ParentalTask | undefined =>
    item.type === 'lead' ? leadTaskMap.get(item.id) : clientTaskMap.get(item.id);

  // ── Group logic ───────────────────────────────────────────────────────────
  interface Group { key: string; label: string; items: CPItem[]; isLeads?: boolean; isClients?: boolean }
  const applyGroup = (list: CPItem[]): Group[] => {
    // 'none' → single merged table (no split by type)
    if (groupBy === 'none') {
      return [{ key: '__all__', label: '', items: list }];
    }
    if (groupBy === 'type') {
      const leads   = list.filter(i => i.type === 'lead');
      const clients = list.filter(i => i.type === 'client');
      const out: Group[] = [];
      if (leads.length)   out.push({ key: '__leads__',   label: 'Лиды',    items: leads,   isLeads: true });
      if (clients.length) out.push({ key: '__clients__', label: 'Клиенты', items: clients, isClients: true });
      return out;
    }
    const eff = groupBy;
    const map = new Map<string, CPItem[]>();
    list.forEach(item => {
      let key = '';
      if (eff === 'status')    key = item.statusLabel;
      if (eff === 'owner')     key = item.manager;
      if (eff === 'product')   key = item.product || item.segmentLabel || '—';
      if (eff === 'branch')    key = item.branch;
      if (eff === 'region')    key = item.region;
      if (eff === 'sm')        key = item.pairedSM;
      if (eff === 'salesMgr')  key = item.pairedMgr;
      if (eff === 'dir')       key = item.director;
      if (eff === 'funnelphase') {
        const task = getItemTask(item);
        key = task ? (PHASE_STYLE[task.currentStepPhase]?.label ?? task.currentStepPhase) : 'Нет данных';
      }
      if (eff === 'substep') {
        const task = getItemTask(item);
        key = task?.currentStepLabel ?? 'Нет данных';
      }
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    });
    // For substep / funnelphase — preserve canonical funnel order
    if (eff === 'substep') {
      const ordered: Group[] = [];
      FUNNEL_STEP_ORDER.forEach(code => {
        const label = FUNNEL_STEPS[code]?.label;
        if (label && map.has(label)) ordered.push({ key: label, label, items: map.get(label)! });
      });
      map.forEach((items, key) => { if (!ordered.find(g => g.key === key)) ordered.push({ key, label: key, items }); });
      return ordered;
    }
    if (eff === 'funnelphase') {
      const PHASE_ORDER = ['Лид', 'Продажи', 'Сервис', 'Постпродажа'];
      const ordered: Group[] = [];
      PHASE_ORDER.forEach(label => { if (map.has(label)) ordered.push({ key: label, label, items: map.get(label)! }); });
      map.forEach((items, key) => { if (!ordered.find(g => g.key === key)) ordered.push({ key, label: key, items }); });
      return ordered;
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'ru')).map(([key, items]) => ({ key, label: key, items }));
  };

  const toggleGroup = (key: string) =>
    setCollapsedGroups(prev => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });

  // Scope pool by role
  const myUser = getMyUserForRole(role.id);
  const scopedItems = role.scope === 'own'
    ? ALL_ITEMS.filter(i => i.manager === myUser)
    : ALL_ITEMS;

  const filtered = applyFilters(scopedItems);
  const sorted   = applySort(filtered);
  const grouped  = applyGroup(sorted);

  const statLeads   = scopedItems.filter(i => i.type === 'lead').length;
  const statClients = scopedItems.filter(i => i.type === 'client').length;
  const statOverdue = scopedItems.filter(i => i.overdue).length;

  const handleItemClick = (item: CPItem) => { setSelectedTask(null); setSelectedItem(item); };
  // Open TaskDetailPanel alongside the counterparty detail card (side-by-side)
  const handleTaskOpen  = (task: ParentalTask) => setSelectedTask(task);
  const handleCloseDetail = () => { setSelectedItem(null); setSelectedTask(null); };
  const handleCloseTask   = () => setSelectedTask(null);

  // ── Single unified table for all counterparties ───────────────────────────
  const isDirectorOrCeo = ['branch_director', 'assistant_director', 'department_director', 'ceo'].includes(role.id);

  const renderMixedTable = (items: CPItem[]) => {
    // Fixed columns shown to every role
    const cols: string[] = [
      'ТИП', 'ID', 'ИМЯ / КОМПАНИЯ', 'ТЕЛЕФОН', 'ГОРОД',
      'СЕГМЕНТ', 'СТАТУС', 'ВОРОНКА', 'ПОДШАГ', 'ЭТАП',
      'ДЕДЛАЙН', 'СУММА', 'ПОЛИСЫ', 'ПРОДЛЕНИЕ',
    ];
    // Director / CEO extras
    if (isDirectorOrCeo) {
      cols.push('ФИЛИАЛ');
      cols.push('ОТВЕТСТВЕННЫЙ');
    }

    return (
      <table className="w-full" style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#FAFBFD', borderBottom: '2px solid #E2E8F0' }}>
            {cols.map(h => (
              <th
                key={h}
                className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap"
                style={{ color: '#94A3B8' }}
              >{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map(item => {
            const isLead = item.type === 'lead';
            const c = !isLead ? (item.raw as Client) : null;
            const l =  isLead ? (item.raw as Lead)   : null;
            const seg = item.segment ? SEGMENTS[item.segment] : null;
            const linkedTask = getItemTask(item);
            const ph = linkedTask ? (PHASE_STYLE[linkedTask.currentStepPhase] ?? null) : null;

            // Derived values
            const city        = item.city ?? (c?.city ?? '—');
            const funnelPhase = ph ? ph.label : '—';
            const funnelPhaseBg    = ph?.bg    ?? 'transparent';
            const funnelPhaseColor = ph?.color ?? '#94A3B8';
            const substep     = linkedTask?.currentStepLabel ?? '—';
            const stage       = isLead ? (l?.stage ?? '—') : (linkedTask?.currentStepLabel ?? '—');
            const policies    = c ? String(c.policies) : '—';
            const prolong     = c ? c.nextRenewal       : '—';

            return (
              <tr
                key={item.id}
                onClick={() => handleItemClick(item)}
                className="transition-colors cursor-pointer"
                style={{ borderBottom: '1px solid #F1F5F9' }}
                onMouseEnter={e => (e.currentTarget.style.background = isLead ? '#EFF6FF' : '#F0FDF4')}
                onMouseLeave={e => (e.currentTarget.style.background = '')}
              >
                {/* ТИП */}
                <td className="px-3 py-2.5">
                  <TypeBadge type={item.type} />
                </td>

                {/* ID */}
                <td className="px-3 py-2 text-xs font-mono" style={{ color: '#94A3B8' }}>
                  {item.id}
                </td>

                {/* ИМЯ */}
                <td className="px-3 py-2" style={{ maxWidth: 190 }}>
                  <div className="text-sm font-semibold" style={{ color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 188 }}>
                    {item.name}
                  </div>
                </td>

                {/* ТЕЛЕФОН */}
                <td className="px-3 py-2 text-xs whitespace-nowrap" style={{ color: '#64748B' }}>
                  {item.phone}
                </td>

                {/* ГОРОД */}
                <td className="px-3 py-2 text-xs whitespace-nowrap" style={{ color: '#334155' }}>
                  {city}
                </td>

                {/* СЕГМЕНТ / ПРОДУКТ */}
                <td className="px-3 py-2">
                  {isLead && item.product
                    ? <Tag color="#1E4D8C" bg="#EFF6FF">{item.product}</Tag>
                    : seg
                      ? <Tag color={seg.color} bg={seg.bg}>{seg.label}</Tag>
                      : <span className="text-xs" style={{ color: '#CBD5E1' }}>—</span>}
                </td>

                {/* СТАТУС */}
                <td className="px-3 py-2">
                  <Tag color={item.statusColor} bg={item.statusBg}>{item.statusLabel}</Tag>
                </td>

                {/* ВОРОНКА (phase) */}
                <td className="px-3 py-2">
                  {ph
                    ? <span className="text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
                        style={{ background: funnelPhaseBg, color: funnelPhaseColor }}>{funnelPhase}</span>
                    : <span className="text-xs" style={{ color: '#CBD5E1' }}>—</span>}
                </td>

                {/* ПОДШАГ (substep label) */}
                <td className="px-3 py-2">
                  {linkedTask
                    ? <span className="text-xs font-semibold px-1.5 py-0.5 rounded whitespace-nowrap"
                        style={{ background: ph?.bg ?? '#F1F5F9', color: ph?.color ?? '#64748B' }}>{substep}</span>
                    : <span className="text-xs" style={{ color: '#CBD5E1' }}>—</span>}
                </td>

                {/* ЭТАП (stage name) */}
                <td className="px-3 py-2 text-xs" style={{ color: '#475569', maxWidth: 130 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 128 }}>
                    {stage}
                  </div>
                </td>

                {/* ДЕДЛАЙН */}
                <td className="px-3 py-2 whitespace-nowrap">
                  {item.overdue
                    ? <span className="text-xs font-bold" style={{ color: '#DC2626' }}>⚠ {item.deadline}</span>
                    : <span className="text-xs" style={{ color: '#64748B' }}>{item.deadline}</span>}
                </td>

                {/* СУММА */}
                <td className="px-3 py-2 text-xs font-semibold whitespace-nowrap" style={{ color: isLead ? '#1E4D8C' : '#16A34A' }}>
                  {item.amount.toLocaleString('ru')} ₸
                </td>

                {/* ПОЛИСЫ */}
                <td className="px-3 py-2 text-xs text-center font-semibold" style={{ color: c ? '#0F172A' : '#CBD5E1' }}>
                  {policies}
                </td>

                {/* ПРОДЛЕНИЕ */}
                <td className="px-3 py-2 whitespace-nowrap">
                  {c
                    ? <span className="text-xs font-medium" style={{ color: item.overdue ? '#DC2626' : '#2563EB' }}>{prolong}</span>
                    : <span className="text-xs" style={{ color: '#CBD5E1' }}>—</span>}
                </td>

                {/* ФИЛИАЛ (directors + CEO only) */}
                {isDirectorOrCeo && (
                  <td className="px-3 py-2 text-xs whitespace-nowrap" style={{ color: '#475569' }}>
                    {item.branch}
                  </td>
                )}

                {/* ОТВЕТСТВЕННЫЙ (directors + CEO only) */}
                {isDirectorOrCeo && (
                  <td className="px-3 py-2">
                    <MgrAvatar name={item.manager} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  return (
    <div className="flex flex-col h-full" style={{ background: '#F1F5F9' }}>

      {/* ── Row 1: Search + type tabs + add ─────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-3 flex items-center gap-3 flex-wrap" style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Поиск контрагентов..."
            className="pl-8 pr-8 py-1.5 rounded-lg text-sm outline-none"
            style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', width: 240, color: '#0F172A' }} />
          {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }}><X size={13} /></button>}
        </div>

        {/* Type tabs */}
        <div className="flex gap-1">
          {([['all', 'Все', statLeads + statClients], ['leads', 'Лиды', statLeads], ['clients', 'Клиенты', statClients]] as const).map(([k, label, count]) => (
            <button key={k} onClick={() => setFilterType(k)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{ background: filterType === k ? '#1E4D8C' : '#F8FAFC', color: filterType === k ? '#FFF' : '#64748B', border: `1px solid ${filterType === k ? '#1E4D8C' : '#E2E8F0'}` }}>
              {label}
              <span className="rounded-full px-1.5" style={{ background: filterType === k ? 'rgba(255,255,255,0.2)' : '#E2E8F0', color: filterType === k ? '#FFF' : '#64748B', fontSize: 10, fontWeight: 700 }}>{count}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 ml-2 text-xs" style={{ color: '#64748B' }}>
          <span>Найдено: <strong style={{ color: '#0F172A' }}>{filtered.length}</strong></span>
          {statOverdue > 0 && <span style={{ color: '#DC2626' }}>⚠ Просрочено: <strong>{statOverdue}</strong></span>}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {role.canChangeButton && (
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-white" style={{ background: '#1E4D8C' }}>
              <Plus size={14} /> Добавить
            </button>
          )}
        </div>
      </div>

      {/* ── Row 2: FilterToolbar + view toggle ──────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-2.5" style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
        <div className="flex items-center gap-2 flex-wrap">
          <FilterToolbar
            config={{
              statusOptions:   CP_STATUS_OPTIONS,
              productOptions:  CP_PRODUCT_OPTIONS,
              ownerOptions:    [],
              sortOptions:     cpSortOptions,
              groupOptions:    cpGroupOptions,
              exportFilename:  'counterparties',
              substepOptions:  role.filterByFunnelSubstep ? substepOptions : undefined,
              branchOptions:   role.filterByBranch   ? BRANCH_OPTIONS    : undefined,
              regionOptions:   role.filterByRegion   ? REGION_OPTIONS    : undefined,
              salesMgrOptions: role.filterByManagerSM ? SALES_MGR_OPTIONS : undefined,
              smOptions:       role.filterByManagerSM ? SM_OPTIONS        : undefined,
              dirOptions:      role.filterByDir      ? DIR_OPTIONS        : undefined,
            }}
            filters={filters}
            sort={sort}
            groupBy={groupBy}
            onFiltersChange={setFilters}
            onSortChange={setSort}
            onGroupChange={g => { setGroupBy(g); setCollapsedGroups(new Set()); }}
            totalFiltered={filtered.length}
            currentRows={sorted.map(i => ({
              id: i.id, тип: i.type === 'lead' ? 'Лид' : 'Клиент',
              имя: i.name, телефон: i.phone, email: i.email,
              статус: i.statusLabel, продукт: i.product ?? i.segmentLabel ?? '',
              сумма: i.amount, менеджер: i.manager, дедлайн: i.deadline,
              ...(role.showBranchRegionCols ? { филиал: i.branch, регион: i.region } : {}),
            }))}
          />
          <div className="ml-auto flex items-center rounded-lg overflow-hidden flex-shrink-0" style={{ border: '1px solid #E2E8F0' }}>
            {([['list', List, 'Список'], ['kanban', KanbanSquare, 'Канбан']] as const).map(([v, Icon, lbl]) => (
              <button key={v} onClick={() => setView(v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
                style={{ background: view === v ? '#1E4D8C' : '#FFF', color: view === v ? '#FFF' : '#64748B' }}>
                <Icon size={13} />{lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content row (list + inline panels) ───────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Main list / kanban area */}
        <div className="flex-1 overflow-auto px-6 py-4" style={{ minWidth: 0 }}>
          {view === 'list' ? (
            <div className="space-y-4">
              {grouped.map(group => {
                const isAll       = group.key === '__all__';
                const isTypeGroup = group.isLeads || group.isClients;
                const collapsed   = !isAll && !isTypeGroup && collapsedGroups.has(group.key);
                return (
                  <div key={group.key}>
                    {/* ── No header for the flat "all" group ── */}
                    {/* ── Colored header for explicit type grouping ── */}
                    {isTypeGroup && (
                      <div className="flex items-center gap-2 mb-2">
                        {group.isLeads
                          ? <span className="text-xs px-2.5 py-1 rounded-full font-bold" style={{ background: '#E0F2FE', color: '#0284C7', border: '1px solid #BAE6FD' }}>🔵 ЛИДЫ</span>
                          : <span className="text-xs px-2.5 py-1 rounded-full font-bold" style={{ background: '#DCFCE7', color: '#16A34A', border: '1px solid #BBF7D0' }}>🟢 КЛИЕНТЫ</span>}
                        <span className="text-xs font-semibold" style={{ color: '#0F172A' }}>{group.items.length}</span>
                        <div className="flex-1 h-px" style={{ background: '#E2E8F0' }} />
                      </div>
                    )}
                    {/* ── Collapsible header for all other groupings ── */}
                    {!isAll && !isTypeGroup && (
                      <button onClick={() => toggleGroup(group.key)}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left mb-1 transition-all hover:bg-white"
                        style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                        <span className="text-sm font-semibold" style={{ color: '#0F172A' }}>{group.label}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>{group.items.length}</span>
                        <span className="ml-auto text-xs" style={{ color: '#94A3B8' }}>{collapsed ? '▸' : '▾'}</span>
                      </button>
                    )}

                    {/* ── Table (always uses unified renderMixedTable) ── */}
                    {!collapsed && (
                      <div className="rounded-xl overflow-hidden" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,.05)' }}>
                        {renderMixedTable(group.items)}
                      </div>
                    )}
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24" style={{ color: '#94A3B8' }}>
                  <Search size={40} strokeWidth={1} style={{ marginBottom: 12 }} />
                  <p className="text-sm">Ничего не найдено по заданным критериям</p>
                </div>
              )}
            </div>
          ) : (
            <KanbanView items={sorted} onItemClick={handleItemClick}
              groupBy={groupBy} leadTaskMap={leadTaskMap} clientTaskMap={clientTaskMap} />
          )}
        </div>

        {/* ── Floating counterparty detail overlay ──────────────────────────── */}
        {selectedItem && (
          <FloatingCardOverlay zIndex={60}>
            {selectedItem.type === 'client'
              ? <ClientDetailCard item={selectedItem} onClose={handleCloseDetail} onOpenTask={handleTaskOpen} />
              : <LeadDetailCard   item={selectedItem} onClose={handleCloseDetail} onOpenTask={handleTaskOpen} />
            }
          </FloatingCardOverlay>
        )}

        {/* ── Task detail panel — slides in to the left of the counterparty card ── */}
        {selectedTask && selectedItem && (
          <TaskDetailPanel
            key={selectedTask.id}
            task={selectedTask}
            rightOffset={880}
            onClose={handleCloseTask}
          />
        )}

      </div>
    </div>
  );
}

// ─────────────────────────���───────────────────────────────────────────────────
// KANBAN VIEW
// ─────────────────────────────────────────────────────────────────────────────
function KanbanView({ items, onItemClick, groupBy, leadTaskMap, clientTaskMap }: {
  items: CPItem[];
  onItemClick: (i: CPItem) => void;
  groupBy: GroupBy;
  leadTaskMap: Map<string, ParentalTask>;
  clientTaskMap: Map<string, ParentalTask>;
}) {
  const getTask = (item: CPItem) =>
    item.type === 'lead' ? leadTaskMap.get(item.id) : clientTaskMap.get(item.id);

  const leadCols  = [
    { key: 'cold',       label: 'Холодный',        color: '#64748B', bg: '#F1F5F9' },
    { key: 'warm',       label: 'Тёплый',          color: '#D97706', bg: '#FEF3C7' },
    { key: 'qualifying', label: 'На квалификации', color: '#1E4D8C', bg: '#DBEAFE' },
    { key: 'consulting', label: 'На консультации', color: '#0891B2', bg: '#CFFAFE' },
    { key: 'thinking',   label: 'Думает',          color: '#D97706', bg: '#FEE2E2' },
    { key: 'agreed',     label: 'Согласен',        color: '#16A34A', bg: '#DCFCE7' },
  ];
  const clientCols = [
    { key: 'active',   label: 'Активный',     color: '#16A34A', bg: '#DCFCE7' },
    { key: 'renewal',  label: 'На продлении', color: '#1E4D8C', bg: '#DBEAFE' },
    { key: 'churn',    label: 'Риск оттока',  color: '#DC2626', bg: '#FEE2E2' },
    { key: 'conflict', label: 'Конфликтный',  color: '#D97706', bg: '#FEF3C7' },
  ];

  // ── Unified column definitions for funnel-based groupings ────────────────
  type ColDef = { key: string; label: string; sublabel?: string; color: string; bg: string };

  const PHASE_COLS: ColDef[] = [
    { key: 'lead',      label: 'Лид',         color: '#6d28d9', bg: '#ede9fe' },
    { key: 'sales',     label: 'Продажи',     color: '#92400e', bg: '#fef3c7' },
    { key: 'service',   label: 'Сервис',      color: '#134e4a', bg: '#ccfbf1' },
    { key: 'aftercare', label: 'Постпродажа', color: '#1e40af', bg: '#dbeafe' },
  ];

  const activeSubstepKeys = new Set(
    items.map(i => getTask(i)?.currentStepLabel).filter(Boolean) as string[]
  );
  const SUBSTEP_COLS: ColDef[] = FUNNEL_STEP_ORDER
    .map(code => FUNNEL_STEPS[code])
    .filter(s => s && activeSubstepKeys.has(s.label))
    .map(s => ({
      key: s.label,
      label: s.label,
      sublabel: PHASE_STYLE[s.phase]?.label,
      color: PHASE_STYLE[s.phase]?.color ?? '#64748B',
      bg:    PHASE_STYLE[s.phase]?.bg    ?? '#F1F5F9',
    }));

  const OWNER_BG: Record<string, string> = {
    'Иванов А.': '#1E4D8C', 'Петрова М.': '#16A34A',
    'Сидоров К.': '#7c3aed', 'Жуков Д.': '#f97316', 'Ким А.': '#0891B2',
  };
  const OWNER_COLS: ColDef[] = Object.keys(OWNER_BG).map(name => ({
    key: name, label: name, color: OWNER_BG[name], bg: '#EFF6FF',
  }));

  const PRODUCT_COLS: ColDef[] = [
    'КАСКО', 'ОСАГО', 'ДМС', 'Страхование жизни', 'Имущество', 'КМС',
  ].map(p => ({ key: p, label: p, color: '#1E4D8C', bg: '#EFF6FF' }));

  // Decide whether to render unified or two-section layout
  const useUnified = groupBy === 'funnelphase' || groupBy === 'substep' ||
                     groupBy === 'owner' || groupBy === 'product';

  const unifiedCols: ColDef[] =
    groupBy === 'funnelphase' ? PHASE_COLS :
    groupBy === 'substep'     ? SUBSTEP_COLS :
    groupBy === 'owner'       ? OWNER_COLS :
    groupBy === 'product'     ? PRODUCT_COLS :
    PHASE_COLS;

  const matchUnified = (item: CPItem, colKey: string): boolean => {
    if (groupBy === 'funnelphase') return getTask(item)?.currentStepPhase === colKey;
    if (groupBy === 'substep')     return getTask(item)?.currentStepLabel  === colKey;
    if (groupBy === 'owner')       return item.manager === colKey;
    if (groupBy === 'product')     return item.product === colKey;
    return false;
  };

  // ── Shared card renderer ─────────────────────────────────────────────────
  const renderCard = (item: CPItem, accentColor: string) => {
    const segStyle  = SEGMENTS[item.segment ?? ''];
    const clientRaw = item.type === 'client' ? item.raw as Client : null;
    const task      = getTask(item);
    const ph        = task ? PHASE_STYLE[task.currentStepPhase] : null;
    return (
      <button key={item.id} onClick={() => onItemClick(item)}
        className="w-full text-left rounded-xl overflow-hidden hover:shadow-md transition-all"
        style={{ background: '#FFFFFF', border: `1px solid ${item.overdue ? '#FECACA' : '#E2E8F0'}`, boxShadow: '0 1px 3px rgba(15,23,42,.05)' }}>
        <div style={{ height: 3, background: accentColor }} />
        <div className="p-3">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <TypeBadge type={item.type} />
              <span className="font-mono" style={{ color: '#CBD5E1', fontSize: 10 }}>{item.id}</span>
            </div>
            {item.overdue && <span className="text-xs font-bold" style={{ color: '#DC2626' }}>⚠</span>}
          </div>
          <div className="text-sm font-semibold leading-snug mb-2 line-clamp-2" style={{ color: '#0F172A' }}>{item.name}</div>
          {/* Funnel step — matching table design: gray phase + colored substep */}
          {task && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 8 }}>
              {groupBy === 'substep' ? (
                ph && <span className="text-xs px-2 py-0.5 rounded font-semibold self-start" style={{ background: ph.bg, color: ph.color }}>{ph.label}</span>
              ) : (
                <>
                  <span className="text-xs" style={{ color: '#94A3B8' }}>{ph?.label}</span>
                  {ph && <span className="text-xs px-2 py-0.5 rounded font-semibold self-start" style={{ background: ph.bg, color: ph.color }}>{task.currentStepLabel}</span>}
                </>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1 mb-2">
            {item.product && <span className="text-xs px-2 py-0.5 rounded-md font-semibold" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>{item.product}</span>}
            {segStyle && <span className="text-xs px-2 py-0.5 rounded-md font-semibold" style={{ background: segStyle.bg, color: segStyle.color }}>{item.segmentLabel}</span>}
          </div>
          {item.amount > 0 && (
            <div className="flex items-center justify-between rounded-lg px-2.5 py-1.5 mb-2"
              style={{ background: item.type === 'client' ? '#F0FDF4' : '#EFF6FF', border: `1px solid ${item.type === 'client' ? '#BBF7D0' : '#BFDBFE'}` }}>
              <span className="text-xs font-bold tabular-nums" style={{ color: item.type === 'client' ? '#16A34A' : '#1E4D8C' }}>
                {item.amount.toLocaleString('ru')} ₸
              </span>
              {clientRaw && <span className="text-xs" style={{ color: '#94A3B8' }}>{clientRaw.policies} пол.</span>}
            </div>
          )}
          <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid #F1F5F9' }}>
            <MgrAvatar name={item.manager} size={20} />
            <span className="text-xs font-medium tabular-nums" style={{ color: item.overdue ? '#DC2626' : '#94A3B8' }}>
              {item.overdue ? '⚠ ' : ''}{item.deadline}
            </span>
          </div>
        </div>
      </button>
    );
  };

  // ── Unified layout (funnelphase / substep / owner / product) ────────────
  if (useUnified) {
    return (
      <div className="flex gap-3 overflow-x-auto pb-3" style={{ alignItems: 'flex-start' }}>
        {unifiedCols.map(col => {
          const colItems = items.filter(i => matchUnified(i, col.key));
          return (
            <div key={col.key} style={{ minWidth: 236, maxWidth: 236, flexShrink: 0 }}>
              <div className="flex flex-col gap-0.5 mb-2.5 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: col.color }} />
                  <span className="text-xs font-semibold flex-1 truncate" style={{ color: '#334155' }}>{col.label}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-bold flex-shrink-0"
                    style={{ background: col.bg, color: col.color }}>{colItems.length}</span>
                </div>
                {col.sublabel && (
                  <span className="text-xs ml-4 px-2 py-0.5 rounded-full font-semibold self-start"
                    style={{ background: col.bg, color: col.color }}>{col.sublabel}</span>
                )}
              </div>
              <div className="space-y-2" style={{ maxHeight: 'calc(100vh - 220px)', overflowY: 'auto' }}>
                {colItems.slice(0, 10).map(i => renderCard(i, col.color))}
                {colItems.length > 10 && (
                  <div className="text-xs text-center py-1" style={{ color: '#94A3B8' }}>+{colItems.length - 10} ещё</div>
                )}
                {colItems.length === 0 && (
                  <div className="rounded-xl py-5 text-center text-xs" style={{ color: '#CBD5E1', border: '1.5px dashed #E2E8F0' }}>
                    Нет записей
                  </div>
                )}
                <button className="w-full py-2 rounded-xl text-xs flex items-center justify-center gap-1"
                  style={{ border: '1px dashed #E2E8F0', color: '#94A3B8' }}>
                  <Plus size={12} /> Добавить
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ── Two-section layout (type / status / none) ─────────────────────────────
  const renderKanbanSection = (cols: { key: string; label: string; color: string; bg: string }[], type: CPType) => (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <TypeBadge type={type} />
        <span className="text-sm font-semibold" style={{ color: '#0F172A' }}>{type === 'lead' ? 'Лиды' : 'Клиенты'}</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3" style={{ minHeight: 120 }}>
        {cols.map(col => {
          const colItems = items.filter(i => i.type === type && i.status === col.key);
          return (
            <div key={col.key} style={{ minWidth: 236, maxWidth: 236, flexShrink: 0 }}>
              <div className="flex items-center gap-2 mb-2.5 px-1">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: col.color }} />
                <span className="text-xs font-semibold flex-1 truncate" style={{ color: '#334155' }}>{col.label}</span>
                <span className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                  style={{ background: col.bg, color: col.color }}>{colItems.length}</span>
              </div>
              <div className="space-y-2" style={{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }}>
                {colItems.slice(0, 8).map(i => renderCard(i, col.color))}
                {colItems.length > 8 && (
                  <div className="text-xs text-center py-1" style={{ color: '#94A3B8' }}>+{colItems.length - 8} ещё</div>
                )}
                <button className="w-full py-2 rounded-xl text-xs flex items-center justify-center gap-1"
                  style={{ border: '1px dashed #E2E8F0', color: '#94A3B8' }}>
                  <Plus size={12} /> Добавить
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {renderKanbanSection(leadCols, 'lead')}
      {renderKanbanSection(clientCols, 'client')}
    </div>
  );
}
