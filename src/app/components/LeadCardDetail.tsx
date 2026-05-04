import { parentalTasks as allParentalTasks } from '../data/parentalTaskData';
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

const LEAD_STATUSES: Record<string, { label: string; bg: string; color: string }> = {
  cold:       { label: 'Холодный',        bg: '#F1F5F9', color: '#64748B' },
  warm:       { label: 'Тёплый',          bg: '#FEF3C7', color: '#D97706' },
  qualifying: { label: 'На квалификации', bg: '#DBEAFE', color: '#1E4D8C' },
  targeted:   { label: 'Целевой',         bg: '#EEF2FF', color: '#4F46E5' },
  consulting: { label: 'На консультации', bg: '#CFFAFE', color: '#0891B2' },
  thinking:   { label: 'Думает',          bg: '#FEE2E2', color: '#D97706' },
  agreed:     { label: 'Согласен',        bg: '#DCFCE7', color: '#16A34A' },
  closed:     { label: 'Закрыт',          bg: '#FEE2E2', color: '#DC2626' },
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

// ── Task row accordion ────────────────────────────────────────────────────────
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
export function LeadCardDetail({ lead, onClose, onTaskClick }: {
  lead: Lead;
  onClose: () => void;
  onTaskClick?: (pt: ParentalTask) => void;
}) {
  const { role } = useRole();
  const canEdit = !HIDE_EDIT_ROLES.includes(role.id);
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
      <div style={{ height: '100%', background: DC.bg, display: 'flex', flexDirection: 'column', animation: 'cpPanelIn .2s ease', fontFamily: "'Inter', sans-serif", fontSize: 13, color: DC.primary }}>

        {/* ── Top bar ── */}
        <div style={{ background: DC.white, borderBottom: `1px solid ${DC.border}`, padding: '0 22px', height: 52, display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: DC.second }}>
            <span style={{ color: DC.blue, cursor: 'pointer' }}>Лиды</span>
            <ChevronRight size={12} style={{ color: DC.muted }} />
            <span style={{ fontFamily: 'monospace' }}>{lead.id}</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {canEdit && (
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

        {/* ── Scrollable body ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>

          {/* ── LEFT (main) ── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

            {/* Header block */}
            <DBlock>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 11, padding: '2px 9px', borderRadius: 20, fontWeight: 700, background: '#E0F2FE', color: '#0284C7', border: '1px solid #BAE6FD' }}>🔵 Лид</span>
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
                  <span style={{ color: lead.overdue ? DC.red : DC.primary, fontWeight: lead.overdue ? 700 : 500 }}>
                    {lead.overdue ? '⚠ ' : ''}{lead.deadline}
                  </span>
                } />
              </div>
            </DBlock>

            {/* Source + product */}
            <DBlock>
              <DSectionLabel icon={<TrendingUp size={11} />}>Источник</DSectionLabel>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <DField label="Источник" value={lead.source} />
                <DField label="Продукт" value={<DBadge color="#1E4D8C" bg="#EFF6FF">{lead.product}</DBadge>} />
                <DField label="Срочность" value={urgency} />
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