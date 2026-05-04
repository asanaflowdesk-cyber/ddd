import { useState, useEffect, useRef, forwardRef } from 'react';

const INIT_NOTIFS = [
  { id: 'n1',  type: 'Задача просрочена',          ico: '!',  cls: 'overdue',  text: 'TASK-0077: Продление полиса Иванова',                sub: 'Дедлайн: 15.02.2026 • Ответственный: Иванов А.',           time: 'сегодня', unread: true  },
  { id: 'n2',  type: 'Новый лид назначен',          ico: '+',  cls: 'newlead',  text: 'LID-0092: Смагулов Ержан • КАСКО',                     sub: 'Назначен на: Иванов А. • Этап: Квалификация',             time: '1ч',      unread: true  },
  { id: 'n3',  type: 'Статус изменён',              ico: '↻',  cls: 'status',   text: 'LID-0031: Иванова Марина',                             sub: 'Статус: «На квалификации» → «Работа с клиентом»',         time: '2ч',      unread: true  },
  { id: 'n4',  type: 'Полис истекает',              ico: '⏳', cls: 'expire',   text: 'CLT-0019: Иванова Наталья • ОСАГО',                   sub: 'Истекает через: 14 дней • Дата: 01.03.2026',              time: '14 дн.',  unread: true  },
  { id: 'n5',  type: 'Документ без ответа',         ico: '📄', cls: 'doc',      text: 'DOC-112: КП по ДМС для Ивановой М.',                   sub: 'Нет ответа клиента > 3 дней • Отправлено: 16.02.2026',    time: '3+ дн.',  unread: true  },
  { id: 'n6',  type: 'Ставка согласована',          ico: '₸',  cls: 'rate',     text: 'LID-0047: ООО «Иванов-Групп»',                        sub: 'Решение: согласована • Комментарий: «Ок на условиях»',    time: 'вчера',   unread: true  },
  { id: 'n7',  type: 'Задача изменена рук-лем',     ico: '★',  cls: 'boss',     text: 'TASK-0063: Договор ТОО «Иванов-Строй»',                sub: 'Дедлайн → 22.02.2026 • Приоритет повышен',               time: 'вчера',   unread: true  },
  { id: 'n8',  type: '@упоминание',                 ico: '@',  cls: 'mention',  text: 'Комментарий в LID-0012',                               sub: 'Петрова М.: «@Иванов А. уточни VIN и дату ОС.»',          time: 'вчера',   unread: true  },
  { id: 'n9',  type: 'Страховой случай без кур.',   ico: '⚑',  cls: 'claim',    text: 'CLM-009: ДТП • Клиент: Асанов Руслан',                sub: 'Куратор не назначен • Требуется распределение',           time: '2 дн.',   unread: true  },
  { id: 'n10', type: 'Риск оттока',                 ico: '⚠',  cls: 'churn',    text: 'CLT-0051: Асанов Руслан получил статус «Риск оттока»', sub: 'Причина: нет контакта 10 дней • Полисов: 7',             time: '2 дн.',   unread: true  },
  { id: 'n11', type: 'Статус изменён',              ico: '✓',  cls: 'status',   text: 'CLT-0008: Иванов Алексей Петрович',                   sub: 'Статус клиента: «На продлении» → «Активный»',             time: '3 дн.',   unread: false },
];

const ICO: Record<string, { bg: string; color: string }> = {
  overdue: { bg: '#FEE2E2', color: '#B91C1C' },
  newlead: { bg: '#DCFCE7', color: '#15803D' },
  status:  { bg: '#DBEAFE', color: '#1D4ED8' },
  expire:  { bg: '#FEF9C3', color: '#A16207' },
  doc:     { bg: '#FFEDD5', color: '#C2410C' },
  rate:    { bg: '#EDE9FE', color: '#6D28D9' },
  boss:    { bg: '#E0F2FE', color: '#0369A1' },
  mention: { bg: '#FCE7F3', color: '#BE185D' },
  claim:   { bg: '#F1F5F9', color: '#475569' },
  churn:   { bg: '#FEE2E2', color: '#B91C1C' },
};

interface Props { open: boolean; onClose: () => void; onUnreadChange: (n: number) => void; }

export const NotificationPanel = forwardRef<HTMLDivElement, Props>(({ open, onClose, onUnreadChange }, ref) => {
  const [notifs, setNotifs] = useState(INIT_NOTIFS);

  const unread = notifs.filter(n => n.unread).length;

  useEffect(() => { onUnreadChange(unread); }, [unread, onUnreadChange]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const el = (ref as React.RefObject<HTMLDivElement>)?.current;
      if (el?.contains(e.target as Node)) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    setTimeout(() => document.addEventListener('click', handler), 0);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('click', handler); document.removeEventListener('keydown', key); };
  }, [open, onClose, ref]);

  const toggle = (id: string) => setNotifs(p => p.map(n => n.id === id ? { ...n, unread: !n.unread } : n));
  const markAll = () => setNotifs(p => p.map(n => ({ ...n, unread: false })));

  if (!open) return null;

  return (
    <div ref={ref} className="absolute right-0 top-11 z-50 overflow-hidden rounded-xl shadow-xl" style={{ width: 390, background: '#FFF', border: '1px solid #E2E8F0' }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid #E2E8F0', background: '#FAFBFD' }}>
        <span className="text-sm font-bold" style={{ color: '#0F172A' }}>Уведомления</span>
        {unread > 0 && <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: '#FEE2E2', color: '#DC2626' }}>{unread}</span>}
        <button onClick={markAll} className="ml-auto text-xs font-semibold px-2 py-1.5 rounded-lg hover:bg-blue-50 transition-all" style={{ color: '#2563EB' }}>
          Отметить все прочитанными
        </button>
      </div>

      {/* List */}
      <div className="overflow-y-auto" style={{ maxHeight: 380 }}>
        {notifs.map(n => {
          const ico = ICO[n.cls] ?? { bg: '#F1F5F9', color: '#64748B' };
          return (
            <div key={n.id} onClick={() => toggle(n.id)}
              className="flex gap-2.5 px-3 py-2.5 cursor-pointer border-b last:border-b-0 transition-all hover:bg-blue-50"
              style={{ borderColor: '#F8FAFC', background: n.unread ? '#FAFBFE' : '#FFF' }}>
              {/* Dot */}
              <div className="flex-shrink-0 flex items-start justify-center pt-2" style={{ width: 9 }}>
                {n.unread && <div className="w-2 h-2 rounded-full" style={{ background: '#2563EB' }} />}
              </div>
              {/* Icon */}
              <div className="flex items-center justify-center rounded-lg flex-shrink-0 font-bold text-xs" style={{ width: 26, height: 26, background: ico.bg, color: ico.color, marginTop: 1 }}>
                {n.ico}
              </div>
              {/* Body */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide truncate" style={{ color: '#94A3B8' }}>{n.type}</span>
                  <span className="ml-auto text-xs flex-shrink-0" style={{ color: '#94A3B8' }}>{n.time}</span>
                </div>
                <div className="text-xs font-semibold mt-0.5 truncate" style={{ color: '#0F172A' }}>{n.text}</div>
                <div className="text-xs mt-0.5 truncate" style={{ color: '#64748B' }}>{n.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-2.5" style={{ borderTop: '1px solid #E2E8F0', background: '#FAFBFD' }}>
        <span className="text-xs" style={{ color: '#94A3B8' }}>Клик — прочитано / непрочитано</span>
        <button onClick={onClose} className="text-xs font-semibold px-2 py-1 rounded-lg hover:bg-blue-50 transition-all" style={{ color: '#2563EB' }}>Закрыть</button>
      </div>
    </div>
  );
});
NotificationPanel.displayName = 'NotificationPanel';
