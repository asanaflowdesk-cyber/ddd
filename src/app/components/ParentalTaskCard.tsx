import type { ParentalTask } from '../data/mockData';
import { PRIORITY_MAP } from '../data/mockData';

const PHASE_STYLE: Record<string, { label: string; bg: string; color: string }> = {
  lead:      { label: 'Лид',         bg: '#ede9fe', color: '#6d28d9' },
  sales:     { label: 'Продажи',     bg: '#fef3c7', color: '#92400e' },
  service:   { label: 'Сервис',      bg: '#ccfbf1', color: '#134e4a' },
  aftercare: { label: 'Постпродажа', bg: '#dbeafe', color: '#1e40af' },
};

// Task type badge styling matching the screenshot palette
const TYPE_BADGE: Record<string, { bg: string; color: string }> = {
  'Звонок':     { bg: '#EFF6FF', color: '#1E4D8C' },
  'Встреча':    { bg: '#F5F3FF', color: '#6D28D9' },
  'Расчёт':     { bg: '#F0FDF4', color: '#16A34A' },
  'Оформление': { bg: '#FEF3C7', color: '#92400E' },
  'Продление':  { bg: '#E0F2FE', color: '#0284C7' },
  'Email':      { bg: '#ECFDF5', color: '#065F46' },
  'Другое':     { bg: '#F8FAFC', color: '#64748B' },
};

function fmtAmount(n?: number): string {
  if (!n) return '';
  return n >= 1_000_000
    ? (n / 1_000_000).toFixed(1).replace('.0', '') + ' млн ₸'
    : Math.round(n).toLocaleString('ru') + ' ₸';
}

interface Props {
  task: ParentalTask;
  onClick: () => void;
  /** Compact mode: styled card matching the "Задачи на сегодня" screenshot design */
  compact?: boolean;
}

/** Renders a ParentalTask as a clickable card.
 *  compact={true} → new screenshot-style row (entity name + product·amount + type badge + time).
 *  compact={false} → full expanded card for Tasks page / Calendar sidebar. */
export function ParentalTaskCard({ task, onClick, compact }: Props) {
  const ph = PHASE_STYLE[task.currentStepPhase] ?? PHASE_STYLE.sales;

  /* ── Compact mode: screenshot-style row ────────────────────────────────── */
  if (compact) {
    const entityName = task.linkedClientName ?? task.linkedLeadName ?? task.name;
    const typeBadge  = TYPE_BADGE[task.taskType ?? 'Звонок'] ?? TYPE_BADGE['Другое'];
    const amount     = fmtAmount(task.linkedAmount);
    const isDone     = task.status === 'completed';

    return (
      <button
        onClick={onClick}
        className="w-full text-left transition-colors hover:bg-slate-50 active:bg-blue-50"
        style={{
          borderBottom: '1px solid #F1F5F9',
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          minWidth: 0,
        }}
      >
        {/* Overdue "!" marker */}
        {task.overdue && (
          <span
            style={{
              width: 20, height: 20, borderRadius: '50%',
              background: '#FEE2E2', color: '#DC2626',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 900, flexShrink: 0,
            }}
          >
            !
          </span>
        )}

        {/* Left: name + product/amount */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {/* Overdue badge */}
            {task.overdue && (
              <span style={{
                fontSize: 10, padding: '1px 6px', borderRadius: 4, fontWeight: 700,
                background: '#FEE2E2', color: '#DC2626', whiteSpace: 'nowrap', flexShrink: 0,
              }}>
                Просрочен
              </span>
            )}
            {/* Entity name, strikethrough if done */}
            <span style={{
              fontSize: 13, fontWeight: 600,
              color: task.overdue ? '#DC2626' : isDone ? '#94A3B8' : '#0F172A',
              textDecoration: isDone ? 'line-through' : 'none',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {entityName}
            </span>
          </div>
          {/* Product · amount */}
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
            {task.product}
            {amount && (
              <> · <span style={{ color: '#64748B', fontWeight: 500 }}>{amount}</span></>
            )}
          </div>
        </div>

        {/* Right: task type badge + time */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span style={{
            fontSize: 11, padding: '3px 9px', borderRadius: 6, fontWeight: 600,
            background: typeBadge.bg, color: typeBadge.color,
            whiteSpace: 'nowrap',
          }}>
            {task.taskType ?? 'Звонок'}
          </span>
          <span style={{
            fontSize: 11, fontWeight: 600, minWidth: 36, textAlign: 'right',
            color: task.overdue ? '#DC2626' : '#94A3B8',
            whiteSpace: 'nowrap',
          }}>
            {task.taskTime ?? task.deadline}
          </span>
        </div>
      </button>
    );
  }

  /* ── Full mode (Tasks page / Calendar sidebar) ─────────────────────────── */
  const entity   = task.linkedClientName ?? task.linkedLeadName ?? '—';
  const entityId = task.linkedClientId   ?? task.linkedLeadId   ?? '';
  const isClient = !!task.linkedClientId;
  const pr       = PRIORITY_MAP[task.priority];

  return (
    <button
      onClick={onClick}
      className="w-full text-left transition-colors hover:bg-blue-50 active:bg-blue-100"
      style={{ borderBottom: '1px solid #F8FAFC', padding: '9px 16px', display: 'block' }}
    >
      {/* Row 1: ID · Name · Entity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
        <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#CBD5E1', flexShrink: 0, letterSpacing: '0.02em' }}>
          {task.id}
        </span>
        <span style={{
          flex: 1, minWidth: 0,
          fontSize: 13, fontWeight: 600, color: task.overdue ? '#DC2626' : '#0F172A',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {task.overdue && '⚠ '}{task.name}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <span style={{
            fontSize: 10, padding: '1px 5px', borderRadius: 3, fontWeight: 700,
            background: isClient ? '#DCFCE7' : '#E0F2FE',
            color:      isClient ? '#16A34A' : '#0284C7',
          }}>
            {isClient ? 'КЛТ' : 'ЛИД'}
          </span>
          <span style={{ fontSize: 12, color: '#64748B', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {entity}
          </span>
          {entityId && (
            <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#CBD5E1' }}>
              {entityId}
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Product · Phase › Step · Priority · Deadline */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, padding: '1px 7px', borderRadius: 99, background: '#EFF6FF', color: '#1E4D8C', fontWeight: 600 }}>
          {task.product}
        </span>
        <span style={{ fontSize: 10, color: '#94A3B8', whiteSpace: 'nowrap' }}>{ph.label}</span>
        <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 4, background: ph.bg, color: ph.color, fontWeight: 600, whiteSpace: 'nowrap' }}>
          {task.currentStepLabel}
        </span>
        {pr && (
          <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 99, background: pr.bg, color: pr.color, fontWeight: 600 }}>
            {pr.label}
          </span>
        )}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, fontWeight: 600, color: task.overdue ? '#DC2626' : '#64748B', whiteSpace: 'nowrap' }}>
          {task.overdue ? '⚠ ' : ''}{task.deadline}
        </span>
      </div>
    </button>
  );
}
