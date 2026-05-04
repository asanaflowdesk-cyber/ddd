import { useState, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, X, ChevronDown } from 'lucide-react';
import { parentalTasks } from '../data/parentalTaskData';
import type { ParentalTask } from '../data/mockData';
import { TaskDetailPanel as ParentalTaskPanel } from '../components/TaskDetailPanel';
import { ParentalTaskCard } from '../components/ParentalTaskCard';
import { useRole } from '../contexts/RoleContext';
import { usePanelWidth } from '../contexts/PanelWidthContext';
import { getMyUserForRole } from '../data/orgData';

// ── Constants ────────────────────────────────────────────────────────────────
const HOURS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const DEMO_TODAY = new Date(2026, 1, 20); // Feb 20 2026

const PHASE_STYLE: Record<string, { bg: string; border: string; color: string }> = {
  lead:      { bg: '#ede9fe', border: '#a78bfa', color: '#6d28d9' },
  sales:     { bg: '#fef3c7', border: '#fbbf24', color: '#92400e' },
  service:   { bg: '#ccfbf1', border: '#34d399', color: '#134e4a' },
  aftercare: { bg: '#dbeafe', border: '#60a5fa', color: '#1e40af' },
};

const SLOT_H = 64; // taller slots to show more content

// ── Helpers ──────────────────────────────────────────────────────────────────
const parseDeadline = (s: string): Date => {
  const [d, m, y] = s.split('.').map(Number);
  return new Date(y, m - 1, d);
};

const getMondayOf = (date: Date, offsetWeeks = 0): Date => {
  const d = new Date(date);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - dow + offsetWeeks * 7);
  d.setHours(0, 0, 0, 0);
  return d;
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Assign a deterministic hour slot (0–9) to a parental task */
const taskHour = (task: ParentalTask): number => {
  const PHASE_HOUR: Record<string, number> = { lead: 0, sales: 3, service: 6, aftercare: 8 };
  const base = PHASE_HOUR[task.currentStepPhase] ?? 0;
  const n    = parseInt(task.id.replace(/\D/g, ''), 10) % 3;
  return Math.min(base + n, 9);
};

// ── Day Summary Sidebar ───────────────────────────────────────────────────
function DaySummary({ weekDays, tasksByDay, onSelectTask }: {
  weekDays: { date: Date; dayShort: string; dayNum: number; isToday: boolean }[];
  tasksByDay: Record<number, ParentalTask[]>;
  onSelectTask: (t: ParentalTask) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const total  = Object.values(tasksByDay).reduce((s, a) => s + a.length, 0);
  const overdue = Object.values(tasksByDay).flat().filter(t => t.overdue).length;

  return (
    <div className="flex flex-col" style={{ width: 320, background: '#FAFBFC', borderLeft: '1px solid #E2E8F0', flexShrink: 0, overflowY: 'auto' }}>
      {/* Summary stats */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid #E2E8F0' }}>
        <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: '#94A3B8' }}>Эта неделя</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Задач', val: total,  color: '#1E4D8C', bg: '#EFF6FF' },
            { label: 'Просроч.', val: overdue, color: '#DC2626', bg: '#FEE2E2' },
          ].map(s => (
            <div key={s.label} className="rounded-lg p-2 text-center" style={{ background: s.bg }}>
              <p className="text-base font-bold" style={{ color: s.color }}>{s.val}</p>
              <p className="text-xs" style={{ color: s.color, opacity: 0.8 }}>{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Per-day accordion */}
      {weekDays.map((day, idx) => {
        const dayTasks = tasksByDay[idx] || [];
        const isOpen = open === idx;
        return (
          <div key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
            <button
              onClick={() => setOpen(isOpen ? null : idx)}
              className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-gray-100 transition-all"
            >
              <span className="flex items-center justify-center rounded-full text-xs font-bold flex-shrink-0"
                style={{ width: 24, height: 24, background: day.isToday ? '#1E4D8C' : '#E2E8F0', color: day.isToday ? '#FFFFFF' : '#64748B' }}>
                {day.dayNum}
              </span>
              <span className="text-xs font-medium flex-1 text-left" style={{ color: '#334155' }}>{day.dayShort}</span>
              {dayTasks.length > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>{dayTasks.length}</span>
              )}
              <ChevronDown size={12} style={{ color: '#94A3B8', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {isOpen && (
              <div style={{ borderTop: '1px solid #F1F5F9' }}>
                {dayTasks.length === 0 ? (
                  <p className="text-xs px-4 py-3" style={{ color: '#94A3B8' }}>Нет задач</p>
                ) : dayTasks.map(task => (
                  <ParentalTaskCard key={task.id} task={task} onClick={() => onSelectTask(task)} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main Calendar Page ────────────────────────────────────────────────────
export function CalendarPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedTask, setSelectedTask] = useState<ParentalTask | null>(null);
  const [quickAdd, setQuickAdd] = useState<{ dayIdx: number; hourIdx: number } | null>(null);
  const [filterPhase, setFilterPhase] = useState('all');

  const { role } = useRole();
  const { panelWidth } = usePanelWidth();
  const isOwnScope = role.scope === 'own';

  // Use role-aware current user (service_manager = Сидоров К., others = Иванов А.)
  const myUser = getMyUserForRole(role.id);

  // For own-scope roles, lock manager filter to myUser
  const [filterManager, setFilterManager] = useState(isOwnScope ? myUser : '');

  // Sync filterManager if role changes
  // (role change resets to correct user)
  const prevRoleId = useRef(role.id);
  if (prevRoleId.current !== role.id) {
    prevRoleId.current = role.id;
    setFilterManager(isOwnScope ? myUser : '');
  }

  // Compute current week's Monday
  const monday = useMemo(() => getMondayOf(DEMO_TODAY, weekOffset), [weekOffset]);

  // Build week days array
  const weekDays = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        date: d,
        dayNum: d.getDate(),
        dayShort: DAY_NAMES[i],
        isToday: isSameDay(d, DEMO_TODAY),
        dateStr: `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3).toLowerCase()}`,
      };
    }),
  [monday]);

  // Month label
  const monthLabel = useMemo(() => {
    const f = weekDays[0].date, l = weekDays[6].date;
    if (f.getMonth() === l.getMonth())
      return `${MONTH_NAMES[f.getMonth()]} ${f.getFullYear()}`;
    return `${MONTH_NAMES[f.getMonth()]} – ${MONTH_NAMES[l.getMonth()]} ${l.getFullYear()}`;
  }, [weekDays]);

  // Filtered parental tasks
  const filteredTasks = useMemo(() => parentalTasks.filter(t => {
    if (isOwnScope && t.manager !== myUser) return false;
    if (filterPhase !== 'all' && t.currentStepPhase !== filterPhase) return false;
    if (filterManager && t.manager !== filterManager) return false;
    return true;
  }), [filterPhase, filterManager, isOwnScope, myUser]);

  // Map tasks → day index for current week
  const tasksByDay = useMemo(() => {
    const map: Record<number, ParentalTask[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    filteredTasks.forEach(task => {
      const dl = parseDeadline(task.deadline);
      for (let i = 0; i < 7; i++) {
        if (isSameDay(dl, weekDays[i].date)) { map[i].push(task); break; }
      }
    });
    return map;
  }, [filteredTasks, weekDays]);

  const totalWeek = Object.values(tasksByDay).reduce((s, a) => s + a.length, 0);
  const goToday = () => setWeekOffset(0);

  return (
    <div className="flex flex-col h-full" style={{ background: '#F1F5F9' }}>

      {/* ── Header ─ */}
      <div className="flex items-center justify-between px-6 py-3 flex-shrink-0" style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekOffset(w => w - 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-all hover:bg-gray-50"
            style={{ border: '1px solid #E2E8F0', color: '#334155' }}>
            <ChevronLeft size={14} /> Назад
          </button>
          <button onClick={goToday}
            className="px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{ background: weekOffset === 0 ? '#EFF6FF' : '#F8FAFC', color: weekOffset === 0 ? '#1E4D8C' : '#64748B', border: `1px solid ${weekOffset === 0 ? '#BFDBFE' : '#E2E8F0'}` }}>
            Сегодня
          </button>
          <button onClick={() => setWeekOffset(w => w + 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-all hover:bg-gray-50"
            style={{ border: '1px solid #E2E8F0', color: '#334155' }}>
            Вперёд <ChevronRight size={14} />
          </button>
          <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>
            {totalWeek} задач на неделе
          </span>
        </div>

        <h2 className="text-base font-semibold" style={{ color: '#0F172A' }}>{monthLabel}</h2>

        <div className="flex items-center gap-2">
          {/* Phase filter */}
          <select value={filterPhase} onChange={e => setFilterPhase(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg outline-none"
            style={{ border: '1px solid #E2E8F0', color: '#64748B', background: '#FAFBFC' }}>
            <option value="all">Все фазы</option>
            <option value="lead">Лид</option>
            <option value="sales">Продажи</option>
            <option value="service">Сервис</option>
            <option value="aftercare">Постпродажа</option>
          </select>
          {/* Manager filter — only for roles with branch+ scope */}
          {!isOwnScope && (
            <select value={filterManager} onChange={e => setFilterManager(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg outline-none"
              style={{ border: '1px solid #E2E8F0', color: '#64748B', background: '#FAFBFC' }}>
              <option value="">Все менеджеры</option>
              {['Иванов А.', 'Петрова М.', 'Сидоров К.', 'Жуков Д.', 'Ким А.'].map(m =>
                <option key={m} value={m}>{m}</option>)}
            </select>
          )}
          {isOwnScope && (
            <div className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: '#EFF6FF', color: '#1E4D8C', border: '1px solid #DBEAFE' }}>
              {myUser}
            </div>
          )}
          {role.canChangeButton && (
            <button className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm text-white font-medium" style={{ background: '#1E4D8C' }}>
              <Plus size={14} /> Создать
            </button>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Time Grid ── */}
        <div className="flex-1 overflow-auto" onClick={() => { setSelectedTask(null); setQuickAdd(null); }}>

          {/* Day headers */}
          <div className="flex sticky top-0 z-20" style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
            <div className="flex-shrink-0" style={{ width: 64 }} />
            {weekDays.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-center py-2.5 text-center"
                style={{ borderLeft: '1px solid #F1F5F9', background: day.isToday ? '#EFF6FF' : 'transparent' }}>
                <span className="text-xs font-medium" style={{ color: day.isToday ? '#1E4D8C' : '#94A3B8' }}>{day.dayShort}</span>
                <span className="text-sm font-bold mt-0.5 w-7 h-7 flex items-center justify-center rounded-full"
                  style={{ color: day.isToday ? '#FFFFFF' : '#0F172A', background: day.isToday ? '#1E4D8C' : 'transparent' }}>
                  {day.dayNum}
                </span>
                {tasksByDay[i]?.length > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full mt-1 font-medium" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>
                    {tasksByDay[i].length}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex" style={{ background: '#FFFFFF', minHeight: SLOT_H * HOURS.length }}>
            {/* Time labels */}
            <div className="flex-shrink-0" style={{ width: 64 }}>
              {HOURS.map((h, i) => (
                <div key={i} className="flex items-start justify-end pr-3 text-xs" style={{ height: SLOT_H, color: '#94A3B8', paddingTop: 4 }}>
                  {h}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {weekDays.map((day, dayIdx) => {
              const dayTasks = tasksByDay[dayIdx] || [];

              // Group tasks by hour slot
              const hourBuckets: Record<number, ParentalTask[]> = {};
              dayTasks.forEach(task => {
                const h = taskHour(task);
                if (!hourBuckets[h]) hourBuckets[h] = [];
                hourBuckets[h].push(task);
              });

              return (
                <div key={dayIdx} className="flex-1 relative"
                  style={{ borderLeft: '1px solid #F1F5F9', background: day.isToday ? 'rgba(239,246,255,0.35)' : 'transparent' }}>

                  {/* Hour slots */}
                  {HOURS.map((_, hourIdx) => (
                    <div key={hourIdx} className="cursor-pointer group relative"
                      style={{ height: SLOT_H, borderTop: '1px solid #F1F5F9' }}
                      onClick={e => { e.stopPropagation(); setQuickAdd({ dayIdx, hourIdx }); setSelectedTask(null); }}>
                      {quickAdd?.dayIdx === dayIdx && quickAdd?.hourIdx === hourIdx && (
                        <div className="absolute inset-x-1 top-1 z-20 rounded-lg flex items-center gap-2 px-2 py-1.5 shadow-lg"
                          style={{ background: '#FFFFFF', border: '1px solid #1E4D8C' }}
                          onClick={e => e.stopPropagation()}>
                          <span className="text-xs" style={{ color: '#1E4D8C' }}>
                            + Задача {day.dateStr} {HOURS[hourIdx]}
                          </span>
                          <button onClick={e => { e.stopPropagation(); setQuickAdd(null); }} className="ml-auto">
                            <X size={10} style={{ color: '#94A3B8' }} />
                          </button>
                        </div>
                      )}
                      <div className="absolute inset-x-1 top-1 opacity-0 group-hover:opacity-60 transition-opacity pointer-events-none rounded text-xs flex items-center justify-center"
                        style={{ height: SLOT_H - 8, border: '1px dashed #BFDBFE', color: '#1E4D8C' }}>
                        + задача
                      </div>
                    </div>
                  ))}

                  {/* Task event cards placed absolutely */}
                  {Object.entries(hourBuckets).map(([hourStr, hTasks]) => {
                    const hour = parseInt(hourStr);
                    const top = hour * SLOT_H + 2;
                    const w = hTasks.length > 1 ? `calc(${100 / Math.min(hTasks.length, 3)}% - 2px)` : 'calc(100% - 4px)';

                    return hTasks.slice(0, 3).map((task, ti) => {
                      const ph = PHASE_STYLE[task.currentStepPhase] ?? PHASE_STYLE.sales;
                      const leftPct = ti * (100 / Math.min(hTasks.length, 3));
                      const entity = task.linkedClientName ?? task.linkedLeadName ?? '';

                      return (
                        <div key={task.id}
                          className="absolute rounded-lg px-2 py-1 cursor-pointer hover:shadow-md hover:z-10 transition-all overflow-hidden"
                          style={{
                            top,
                            left: `calc(${leftPct}% + 2px)`,
                            width: w,
                            height: SLOT_H - 4,
                            background: ph.bg,
                            border: `1px solid ${ph.border}60`,
                            borderLeft: `3px solid ${ph.border}`,
                            zIndex: selectedTask?.id === task.id ? 15 : 5,
                            outline: task.overdue ? `1px solid #DC262640` : 'none',
                          }}
                          onClick={e => { e.stopPropagation(); setSelectedTask(task); setQuickAdd(null); }}>
                          <div className="text-xs font-semibold leading-tight truncate" style={{ color: ph.color }}>
                            {task.overdue && '⚠ '}{task.name}
                          </div>
                          <div className="text-xs truncate mt-0.5" style={{ color: ph.color, opacity: 0.75 }}>
                            {entity || task.currentStepLabel}
                          </div>
                        </div>
                      );
                    });
                  })}

                  {/* Overflow badge */}
                  {Object.entries(hourBuckets).map(([hourStr, hTasks]) => {
                    if (hTasks.length <= 3) return null;
                    const hour = parseInt(hourStr);
                    return (
                      <div key={`ov-${hourStr}`}
                        className="absolute right-1 rounded-full text-xs font-bold flex items-center justify-center"
                        style={{ top: hour * SLOT_H + SLOT_H - 18, height: 16, minWidth: 16, background: '#1E4D8C', color: '#FFFFFF', padding: '0 4px' }}>
                        +{hTasks.length - 3}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Right Sidebar ── */}
        <DaySummary
          weekDays={weekDays}
          tasksByDay={tasksByDay}
          onSelectTask={t => { setSelectedTask(t); setQuickAdd(null); }}
        />
      </div>

      {/* Floating task detail overlay */}
      {selectedTask && (
        <ParentalTaskPanel key={selectedTask.id} task={selectedTask}
          onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}