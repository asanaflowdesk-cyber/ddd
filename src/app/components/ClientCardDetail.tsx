import React, { useState, useMemo } from 'react';
import {
  X, Edit2, CheckSquare, ChevronDown, ChevronUp, ChevronRight, Plus,
  Users, FileText, Shield, Clock, Calendar, TrendingUp,
} from 'lucide-react';
import type { Client, ParentalTask } from '../data/mockData';
import {
  genAddress, genCreatedDate, genPolicies, genTasksForCard,
  genInsuranceCases, genLoyalty, genHistory, type TaskRow,
} from '../data/cardDataGen';
import { parentalTasks as allParentalTasks } from '../data/parentalTaskData';
import { FUNNEL_STEPS } from '../data/funnelSteps';
import { useRole } from '../contexts/RoleContext';

const HIDE_EDIT_ROLES = ['sales_manager', 'service_manager', 'supervisor'];

// ── Design tokens (mirrors Counterparties) ────────────────────────────────────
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

const PHASE_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  lead:      { label: 'Лид',         bg: '#ede9fe', color: '#6d28d9' },
  sales:     { label: 'Продажи',     bg: '#fef3c7', color: '#92400e' },
  service:   { label: 'Сервис',      bg: '#ccfbf1', color: '#134e4a' },
  aftercare: { label: 'Постпродажа', bg: '#dbeafe', color: '#1e40af' },
};

const CLIENT_STATUSES: Record<string, { label: string; bg: string; color: string }> = {
  active:   { label: 'Активный',     bg: '#DCFCE7', color: '#16A34A' },
  renewal:  { label: 'На продлении', bg: '#DBEAFE', color: '#1E4D8C' },
  churn:    { label: 'Риск оттока',  bg: '#FEE2E2', color: '#DC2626' },
  conflict: { label: 'Конфликтный',  bg: '#FEF3C7', color: '#D97706' },
  lost:     { label: 'Утерян',       bg: '#F1F5F9', color: '#64748B' },
};
const SEGMENTS: Record<string, { label: string; bg: string; color: string }> = {
  individual: { label: 'Физлицо',     bg: '#F0FDF4', color: '#16A34A' },
  b2b_small:  { label: 'B2B малый',   bg: '#EFF6FF', color: '#2563EB' },
  b2b_large:  { label: 'B2B крупный', bg: '#EEF2FF', color: '#4F46E5' },
  vip:        { label: 'VIP',         bg: '#FEF3C7', color: '#B45309' },
};

const MGR_BG: Record<string, string> = {
  'Иванов А.': '#1E4D8C', 'Петрова М.': '#16A34A',
  'Сидоров К.': '#4F46E5', 'Жуков Д.': '#D97706', 'Ким А.': '#0891B2',
};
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

// ── Shared primitives ─────────────────────────────────────────────────────────
function DBlock({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: DC.white, borderRadius: 12, border: `1px solid ${DC.border}`, padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,.07)', ...style }}>
      {children}
    </div>
  );
}
function DSectionLabel({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px', color: DC.muted, marginBottom: 12 }}>
      {icon}{children}
      <span style={{ flex: 1, height: 1, background: DC.border }} />
    </div>
  );
}
function DBadge({ color, bg, dot, children }: { color: string; bg: string; dot?: boolean; children: React.ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, color, background: bg }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', flexShrink: 0 }} />}
      {children}
    </span>
  );
}
function DField({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div style={{ gridColumn: wide ? '1 / -1' : undefined }}>
      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px', color: DC.muted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, color: DC.primary, fontWeight: 500 }}>{value || '—'}</div>
    </div>
  );
}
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

// ── Task row accordion ───────────────────────────────────────────────────────
function CPTaskRow({ task, onOpenTask }: { task: ParentalTask; onOpenTask?: (t: ParentalTask) => void }) {
  const [expanded, setExpanded] = useState(false);
  const ph = PHASE_STYLE[task.currentStepPhase] ?? { label: task.currentStepPhase, bg: DC.gray, color: DC.muted };
  const statusLabel = task.status === 'completed' ? '✅ Завершена' : task.status === 'lost' ? '❌ Потеря' : '🔄 В работе';
  const statusColor = task.status === 'completed' ? DC.green : task.status === 'lost' ? DC.red : DC.blue;
  const doneSteps  = (task.steps ?? []).filter(s => s.status === 'done').length;
  const totalSteps = (task.steps ?? []).length;

  return (
    <div style={{ borderRadius: 8, border: `1px solid ${expanded ? DC.blue + '44' : DC.border}`, overflow: 'hidden', transition: 'border-color .15s' }}>
      <button
        onClick={() => setExpanded(e => !e)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: expanded ? '#F0F6FF' : DC.white, cursor: 'pointer', textAlign: 'left', border: 'none', transition: 'background .12s' }}
        onMouseEnter={e => { if (!expanded) e.currentTarget.style.background = '#F8FAFF'; }}
        onMouseLeave={e => { if (!expanded) e.currentTarget.style.background = DC.white; }}
      >
        <span style={{ flexShrink: 0, color: expanded ? DC.blue : DC.muted, display: 'flex', transition: 'color .12s' }}>
          {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </span>
        <span style={{ fontSize: 10, fontFamily: 'monospace', color: DC.muted, flexShrink: 0 }}>{task.id}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: DC.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.name}</div>
        </div>
        <span style={{ fontSize: 11, flexShrink: 0, color: task.overdue ? DC.red : DC.muted, fontWeight: task.overdue ? 700 : 400 }}>
          {task.overdue ? '⚠ ' : ''}до {task.deadline}
        </span>
      </button>
      {expanded && (
        <div style={{ borderTop: `1px solid #E8F0FB`, background: '#FAFBFD' }}>
          <div style={{ display: 'flex', gap: 12, padding: '12px 14px 4px 14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 2, flexShrink: 0, width: 12 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', flexShrink: 0, background: ph.color, boxShadow: `0 0 0 3px ${ph.bg}, 0 0 0 4px ${ph.color}44` }} />
              <div style={{ flex: 1, width: 1.5, background: `linear-gradient(to bottom, ${ph.color}55, ${DC.border})`, marginTop: 6, minHeight: 40 }} />
            </div>
            <div style={{ flex: 1, minWidth: 0, paddingBottom: 10 }}>
              <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px', color: DC.muted, marginBottom: 6 }}>Текущий подшаг</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
                <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', background: ph.bg, color: ph.color }}>{ph.label}</span>
                <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: ph.bg, color: ph.color, border: `1px solid ${ph.color}33` }}>{task.currentStepLabel}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 20px' }}>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Статус</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: statusColor }}>{statusLabel}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: DC.muted, marginBottom: 2 }}>Дедлайн</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: task.overdue ? DC.red : DC.primary }}>{task.overdue ? '⚠ ' : ''}{task.deadline}</div>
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
          <div style={{ padding: '0 12px 12px 12px' }}>
            <button
              onClick={e => { e.stopPropagation(); onOpenTask?.(task); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '7px 14px', borderRadius: 6, border: `1px solid ${DC.blueL}`, background: '#EFF6FF', color: DC.blue, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'background .12s' }}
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

// ── Main exported component ───────────────────────────────────────────────────
export function ClientCardDetail({ client, onClose, onTaskClick }: {
  client: Client;
  onClose: () => void;
  onTaskClick?: (pt: ParentalTask) => void;
}) {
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
  const linkedTasks = useMemo(() => allParentalTasks.filter(t => t.linkedClientId === client.id).slice(0, 5), [client.id]);
  const shownTasks  = linkedTasks;

  const cs  = CLIENT_STATUSES[client.status] ?? { label: client.status, bg: DC.gray, color: DC.muted };
  const seg = SEGMENTS[client.segment]       ?? { label: client.segment, bg: DC.gray, color: DC.muted };
  const isOverdue = (() => { const [dd, mm, yyyy] = client.nextRenewal.split('.').map(Number); return new Date(yyyy, mm - 1, dd) < new Date(2026, 1, 20); })();

  return (
    <>
      <style>{`@keyframes cpPanelIn { from { transform:translateX(32px); opacity:0 } to { transform:none; opacity:1 } }`}</style>
      <div style={{ height: '100%', background: DC.bg, display: 'flex', flexDirection: 'column', animation: 'cpPanelIn .2s ease', fontFamily: "'Inter', sans-serif", fontSize: 13, color: DC.primary }}>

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

        {/* ── Scrollable body ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>

          {/* ── LEFT (main) ── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

            {/* Header block */}
            <DBlock>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 11, padding: '2px 9px', borderRadius: 20, fontWeight: 700, background: '#DCFCE7', color: '#16A34A', border: '1px solid #BBF7D0' }}>🟢 Клиент</span>
                <span style={{ fontFamily: 'monospace', fontSize: 11, color: DC.muted }}>{client.id}</span>
                {isOverdue && <DBadge color={DC.red} bg={DC.redL}>⚠ Просрочено</DBadge>}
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
                        {['№ полиса', 'Продукт', 'Срок', 'Сумма', 'Статус'].map(h => (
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
                  <CPTaskRow key={task.id} task={task} onOpenTask={onTaskClick} />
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

            {/* Insurance cases */}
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
                  <span style={{ color: isOverdue ? DC.red : DC.primary, fontWeight: isOverdue ? 700 : 500 }}>
                    {isOverdue ? '⚠ ' : ''}{client.nextRenewal}
                  </span>
                } />
              </div>
            </DBlock>

            {/* Loyalty */}
            <DBlock style={{ padding: '14px 18px' }}>
              <DSectionLabel icon={<TrendingUp size={11} />}>Лояльность</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <DField label="Уровень" value={genLoyalty(client.id, client.segment, client.amount).level} />
                <DField label="Баллы" value={genLoyalty(client.id, client.segment, client.amount).points} />
                <DField label="NPS" value={`${genLoyalty(client.id, client.segment, client.amount).nps}/10`} />
                <DField label="Рефералы" value={String(genLoyalty(client.id, client.segment, client.amount).referrals)} />
              </div>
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