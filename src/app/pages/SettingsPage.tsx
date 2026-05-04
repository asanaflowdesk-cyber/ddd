import { useState } from 'react';
import { User, Bell, Lock, Database, Layout, Users, Shield, ChevronRight, Save, Plus, Trash2, Edit2, X, GripVertical, CheckCircle, AlertCircle, Check } from 'lucide-react';
import { useRole, ROLES, ROLE_ORDER, type RoleId } from '../contexts/RoleContext';

const BD = '#E2E8F0', BG = '#F1F5F9', A = '#1E4D8C', AL = '#EFF6FF';
const G = '#16A34A', GL = '#DCFCE7', R = '#DC2626', MT = '#94A3B8', TX = '#0F172A', SC = '#64748B';

type Section = 'profile' | 'notifications' | 'security' | 'directories' | 'interface' | 'users' | 'roles';

const NAV = [
  { section: 'personal' as const, label: 'Личное', items: [
    { id: 'profile' as Section, icon: User, label: 'Мой профиль' },
    { id: 'notifications' as Section, icon: Bell, label: 'Уведомления' },
    { id: 'security' as Section, icon: Lock, label: 'Безопасность' },
  ]},
  { section: 'system' as const, label: 'Система', items: [
    { id: 'directories' as Section, icon: Database, label: 'Справочники' },
    { id: 'interface' as Section, icon: Layout, label: 'Интерфейс и фильтры' },
  ]},
  { section: 'admin' as const, label: 'Администрирование', items: [
    { id: 'users' as Section, icon: Users, label: 'Пользователи' },
    { id: 'roles' as Section, icon: Shield, label: 'Роли и права' },
  ]},
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className="relative flex-shrink-0 transition-all" style={{ width: 40, height: 22 }}>
      <div className="w-full h-full rounded-full transition-all" style={{ background: checked ? A : '#D1D9E0' }} />
      <div className="absolute top-1 rounded-full bg-white shadow transition-all" style={{ width: 14, height: 14, left: checked ? 22 : 4 }} />
    </button>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl overflow-hidden ${className}`} style={{ background: '#FFF', border: `1px solid ${BD}` }}>{children}</div>;
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 px-6 py-4" style={{ borderBottom: `1px solid ${BD}` }}>{children}</div>;
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold" style={{ color: SC }}>{label}</label>
      {children}
    </div>
  );
}

function Input({ value, type = 'text', placeholder }: { value?: string; type?: string; placeholder?: string }) {
  const [v, setV] = useState(value ?? '');
  return (
    <input value={v} type={type} placeholder={placeholder} onChange={e => setV(e.target.value)}
      className="h-9 rounded-lg px-3 text-sm outline-none transition-all"
      style={{ border: `1.5px solid ${BD}`, color: TX }}
      onFocus={e => (e.target.style.borderColor = A)}
      onBlur={e => (e.target.style.borderColor = BD)} />
  );
}

function Select({ options, defaultValue }: { options: string[]; defaultValue?: string }) {
  const [v, setV] = useState(defaultValue ?? options[0]);
  return (
    <select value={v} onChange={e => setV(e.target.value)} className="h-9 rounded-lg px-3 text-sm outline-none" style={{ border: `1.5px solid ${BD}`, color: TX }}>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  );
}

// ── Section: Profile ───────────────────────────────────────────────
function ProfileSection() {
  return (
    <div className="space-y-6">
      <Card>
        {/* Avatar row */}
        <div className="flex items-center gap-5 p-6" style={{ borderBottom: `1px solid ${BD}` }}>
          <div className="relative flex-shrink-0">
            <div className="flex items-center justify-center rounded-full text-white font-bold" style={{ width: 72, height: 72, background: `linear-gradient(135deg, ${A}, #7C8EF7)`, fontSize: 24 }}>ИА</div>
            <button className="absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-white shadow" style={{ width: 24, height: 24, border: `1.5px solid ${BD}` }}>
              <Edit2 size={11} style={{ color: SC }} />
            </button>
          </div>
          <div className="flex-1">
            <div className="text-lg font-bold" style={{ color: TX }}>Иванов Алексей Сергеевич</div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full" style={{ background: AL, color: A }}>Менеджер</span>
            <div className="text-xs mt-1.5" style={{ color: MT }}>Алматы, КЗ · Добавлен 12.01.2025</div>
          </div>
          <button className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold transition-all" style={{ border: `1.5px solid ${BD}`, color: SC }}>
            <Edit2 size={12} /> Редактировать фото
          </button>
        </div>

        <FormRow>
          <FormField label="Имя"><Input value="Алексей" /></FormField>
          <FormField label="Фамилия"><Input value="Иванов" /></FormField>
        </FormRow>
        <FormRow>
          <FormField label="Email"><Input value="ivanov@insurcrm.kz" type="email" /></FormField>
          <FormField label="Телефон"><Input value="+7 (701) 111-22-33" /></FormField>
        </FormRow>
        <div className="grid grid-cols-3 gap-4 px-6 py-4" style={{ borderBottom: `1px solid ${BD}` }}>
          <FormField label="Язык интерфейса">
            <Select options={['Русский', 'English', 'Қазақша']} defaultValue="Русский" />
          </FormField>
          <FormField label="Часовой пояс">
            <Select options={['UTC+5 (Алматы)', 'UTC+6 (Омск)', 'UTC+3 (Москва)']} />
          </FormField>
          <FormField label="Филиал">
            <Select options={['Алматы — Главный', 'Астана', 'Шымкент']} />
          </FormField>
        </div>

        <div className="flex gap-3 px-6 py-4" style={{ background: '#FAFBFE' }}>
          <button className="flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-semibold text-white" style={{ background: A }}>
            <Save size={14} /> Сохранить изменения
          </button>
          <button className="px-4 h-9 rounded-lg text-sm font-semibold" style={{ border: `1.5px solid ${BD}`, color: SC }}>Отмена</button>
        </div>
      </Card>
    </div>
  );
}

// ── Section: Notifications ─────────────────────────────────────────
function NotificationsSection() {
  const channels = [
    { icon: '✉', label: 'Email', iconBg: '#EBF8FF', iconColor: '#2B6CB0', enabled: true },
    { icon: '🔔', label: 'Push (браузер)', iconBg: '#F0FFF4', iconColor: G, enabled: true },
    { icon: '📱', label: 'SMS', iconBg: '#FAF5FF', iconColor: '#6B46C1', enabled: false },
  ];
  const [ch, setCh] = useState(channels.map(c => c.enabled));

  const events = [
    { title: 'Новый лид назначен мне', desc: 'Получать уведомление при назначении нового лида', on: true },
    { title: 'Задача просрочена', desc: 'Уведомление, когда дедлайн задачи истёк', on: true },
    { title: 'Напоминание о задаче (за 1 час)', desc: 'Предварительное уведомление перед дедлайном', on: true },
    { title: 'Полис требует продления (за 30 дней)', desc: 'Автоматическое уведомление о приближающемся продлении', on: true },
    { title: 'Клиент перешёл в статус «Риск оттока»', desc: 'Системное уведомление об изменении статуса клиента', on: false },
    { title: 'Новый комментарий в карточке', desc: 'Кто-то оставил комментарий в карточке вашего клиента/лида', on: false },
    { title: 'Обязательные (системные) уведомления', desc: 'Нельзя отключить — критически важные события системы', on: true, locked: true },
  ];
  const [ev, setEv] = useState(events.map(e => e.on));

  return (
    <div className="space-y-6">
      {/* Channels */}
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}>
          <Bell size={16} style={{ color: A }} /> Каналы уведомлений
        </h3>
        <Card>
          <div className="grid grid-cols-3" style={{ gap: 1, background: BD }}>
            {channels.map((c, i) => (
              <div key={i} className="flex items-center justify-between p-4" style={{ background: '#FFF' }}>
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center rounded-lg text-base" style={{ width: 32, height: 32, background: c.iconBg }}>{c.icon}</div>
                  <span className="text-sm font-semibold" style={{ color: TX }}>{c.label}</span>
                </div>
                <Toggle checked={ch[i]} onChange={() => setCh(p => p.map((v, j) => j === i ? !v : v))} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Events */}
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}>
          <Bell size={16} style={{ color: A }} /> События
        </h3>
        <Card>
          {events.map((e, i) => (
            <div key={i} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 transition-all" style={{ borderBottom: i < events.length - 1 ? `1px solid ${BD}` : 'none' }}>
              <div className="flex-1">
                <div className="text-sm font-semibold" style={{ color: TX }}>{e.title}</div>
                <div className="text-xs mt-0.5" style={{ color: MT }}>{e.desc}</div>
              </div>
              {e.locked ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs" style={{ color: MT }}>Всегда вкл.</span>
                  <Toggle checked={true} onChange={() => {}} />
                </div>
              ) : (
                <Toggle checked={ev[i]} onChange={() => setEv(p => p.map((v, j) => j === i ? !v : v))} />
              )}
            </div>
          ))}
          <div className="px-6 py-3.5" style={{ background: '#FAFBFE' }}>
            <button className="flex items-center gap-2 px-4 h-8 rounded-lg text-sm font-semibold text-white" style={{ background: A }}>
              <Save size={13} /> Сохранить
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── Section: Security ──────────────────────────────────────────────
function SecuritySection() {
  const logs = [
    { ok: true,  title: 'Успешный вход',              meta: 'Chrome 121 · Windows 10 · 185.45.12.33 (Алматы)', time: 'Сегодня, 09:14' },
    { ok: true,  title: 'Успешный вход',              meta: 'Safari · iPhone 15 · 185.45.12.33 (Алматы)',      time: 'Вчера, 18:32'   },
    { ok: false, title: 'Неудачная попытка входа',    meta: 'Chrome · Windows · 91.234.56.78 (Москва)',         time: '19.02.2026, 11:05' },
    { ok: true,  title: 'Успешный вход',              meta: 'Chrome 121 · Windows 10 · 185.45.12.33 (Алматы)', time: '18.02.2026, 08:50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}><Lock size={16} style={{ color: A }} /> Смена пароля</h3>
        <Card>
          <div className="px-6 py-4" style={{ borderBottom: `1px solid ${BD}` }}>
            <FormField label="Текущий пароль"><Input type="password" placeholder="••••••••" /></FormField>
          </div>
          <FormRow>
            <FormField label="Новый пароль"><Input type="password" placeholder="••••••••" /></FormField>
            <FormField label="Подтвердите пароль"><Input type="password" placeholder="••••••••" /></FormField>
          </FormRow>
          <div className="px-6 py-3.5" style={{ background: '#FAFBFE' }}>
            <button className="flex items-center gap-2 px-4 h-8 rounded-lg text-sm font-semibold text-white" style={{ background: A }}>
              <Lock size={13} /> Изменить пароль
            </button>
          </div>
        </Card>
      </div>
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}><Shield size={16} style={{ color: A }} /> История входов</h3>
        <Card>
          {logs.map((l, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: i < logs.length - 1 ? `1px solid ${BD}` : 'none' }}>
              <div className="flex items-center justify-center rounded-lg flex-shrink-0" style={{ width: 32, height: 32, background: l.ok ? AL : '#FFF5F5', color: l.ok ? A : R }}>
                {l.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold" style={{ color: l.ok ? TX : R }}>{l.title}</div>
                <div className="text-xs mt-0.5" style={{ color: MT }}>{l.meta}</div>
              </div>
              <div className="text-xs" style={{ color: MT }}>{l.time}</div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── Section: Directories ───────────────────────────────────────────
type DirTab = 'lead_statuses' | 'client_statuses' | 'products' | 'sources' | 'task_types' | 'segments' | 'reasons';

const DIR_TABS: { id: DirTab; label: string }[] = [
  { id: 'lead_statuses', label: 'Статусы лидов' },
  { id: 'client_statuses', label: 'Статусы клиентов' },
  { id: 'products', label: 'Продукты' },
  { id: 'sources', label: 'Источники' },
  { id: 'task_types', label: 'Типы задач' },
  { id: 'segments', label: 'Сегменты' },
  { id: 'reasons', label: 'Причины отказа' },
];

const LEAD_STATUSES = [
  { label: 'Новый',          color: '#38A169', bg: '#F0FFF4', text: '#276749' },
  { label: 'В работе',       color: '#D69E2E', bg: '#FFFFF0', text: '#975A16' },
  { label: 'Ожидает ответа', color: '#4F6EF7', bg: '#EBF4FF', text: '#2B6CB0' },
  { label: 'Отказ',          color: '#E53E3E', bg: '#FFF5F5', text: '#C53030' },
];

function DirectoriesSection() {
  const [activeTab, setActiveTab] = useState<DirTab>('lead_statuses');
  const [statuses, setStatuses] = useState(LEAD_STATUSES);

  return (
    <div>
      <Card>
        {/* Tab bar */}
        <div className="flex gap-0 overflow-x-auto" style={{ borderBottom: `1px solid ${BD}`, background: '#FFF' }}>
          {DIR_TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className="px-4 py-3 text-xs font-semibold whitespace-nowrap transition-all"
              style={{
                color: activeTab === t.id ? A : MT,
                borderBottom: activeTab === t.id ? `2px solid ${A}` : '2px solid transparent',
                background: activeTab === t.id ? AL : 'transparent',
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Lead statuses content */}
        {activeTab === 'lead_statuses' && (
          <>
            <div className="flex justify-end px-5 py-3" style={{ borderBottom: `1px solid ${BD}` }}>
              <button className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold text-white" style={{ background: A }}>
                <Plus size={12} /> Добавить статус
              </button>
            </div>
            <table className="w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${BD}` }}>
                  <th style={{ width: 40 }} />
                  {['Название', 'Цвет', 'Порядок', ''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide" style={{ color: MT }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {statuses.map((s, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-all" style={{ borderBottom: `1px solid ${BD}` }}>
                    <td className="px-4 py-3 cursor-grab" style={{ color: MT }}>
                      <GripVertical size={14} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold w-fit" style={{ background: s.bg, color: s.text }}>
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                        {s.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input type="color" defaultValue={s.color} className="rounded cursor-pointer" style={{ width: 32, height: 22, border: 'none', padding: 0 }} />
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: SC }}>{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        <button className="flex items-center justify-center rounded-lg transition-all" style={{ width: 28, height: 28, border: `1.5px solid ${BD}`, color: MT }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = A; (e.currentTarget as HTMLElement).style.color = A; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = BD; (e.currentTarget as HTMLElement).style.color = MT; }}>
                          <Edit2 size={12} />
                        </button>
                        <button className="flex items-center justify-center rounded-lg transition-all" style={{ width: 28, height: 28, border: `1.5px solid #FCD5D5`, color: R }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FFF5F5'}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                          onClick={() => setStatuses(p => p.filter((_, j) => j !== i))}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {activeTab !== 'lead_statuses' && (
          <div className="py-12 text-center" style={{ color: MT }}>
            <Database size={36} className="mx-auto mb-3 opacity-30" />
            <div className="text-sm">{DIR_TABS.find(t => t.id === activeTab)?.label}</div>
            <div className="text-xs mt-1">Аналогично справочнику статусов лидов</div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ── Section: Interface ─────────────────────────────────────────────
function InterfaceSection() {
  const filterToggles = [
    { title: 'Сохранять фильтры при переходе межд разделами', desc: 'По умолчанию фильтры сбрасываются при уходе из раздела', on: false },
    { title: 'Показывать теги активных фильтров под панелью', desc: 'Применённые фильтры отображаются тегами, каждый снимается крестиком', on: true },
    { title: 'Быстрый фильтр «Требуют внимания» по умолчанию', desc: 'Открывать разделы с включённым фильтром проблемных записей', on: false },
  ];
  const viewToggles = [
    { title: 'Запоминать выбранный вид (Список / Канбан / Календарь)', desc: 'Система запоминает последний выбранный вид для каждого раздела', on: true },
    { title: 'Подсветка строки при наведении', desc: 'Серый фон при наведении курсора на строку таблицы', on: true },
    { title: 'Инлайн-редактирование полей в списке', desc: 'Изменение статуса и приоритета без захода в карточку', on: true },
    { title: 'Открывать карточку в боковой панели', desc: 'Карточка выдвигается справа при клике на строку', on: true },
  ];
  const [ft, setFt] = useState(filterToggles.map(t => t.on));
  const [vt, setVt] = useState(viewToggles.map(t => t.on));

  const ToggleList = ({ items, state, setState }: { items: typeof filterToggles; state: boolean[]; setState: (s: boolean[]) => void }) => (
    <Card>
      {items.map((t, i) => (
        <div key={i} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 transition-all" style={{ borderBottom: i < items.length - 1 ? `1px solid ${BD}` : 'none' }}>
          <div className="flex-1">
            <div className="text-sm font-semibold" style={{ color: TX }}>{t.title}</div>
            <div className="text-xs mt-0.5" style={{ color: MT }}>{t.desc}</div>
          </div>
          <Toggle checked={state[i]} onChange={() => setState(state.map((v, j) => j === i ? !v : v))} />
        </div>
      ))}
      <div className="px-6 py-3.5" style={{ background: '#FAFBFE' }}>
        <button className="flex items-center gap-2 px-4 h-8 rounded-lg text-sm font-semibold text-white" style={{ background: A }}><Save size={13} /> Сохранить</button>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}><Layout size={16} style={{ color: A }} /> Поведение фильтров</h3>
        <ToggleList items={filterToggles} state={ft} setState={setFt} />
      </div>
      <div>
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3" style={{ color: TX }}><Layout size={16} style={{ color: A }} /> Вид и таблица</h3>
        <ToggleList items={viewToggles} state={vt} setState={setVt} />
      </div>
    </div>
  );
}

// ── Section: Users ─────────────────────────────────────────────────
function UsersSection() {
  const users = [
    { initials: 'ИА', bg: A,         name: 'Иванов Алексей',   phone: '+7 701 111-22-33', email: 'ivanov@insurcrm.kz',  role: 'Менеджер',  roleColor: A,         roleBg: AL,          branch: 'Алматы — Главный', active: true },
    { initials: 'ПМ', bg: '#276749', name: 'Петрова Мария',    phone: '+7 702 222-33-44', email: 'petrova@insurcrm.kz', role: 'СМ',        roleColor: G,         roleBg: GL,          branch: 'Алматы — Главный', active: true },
    { initials: 'СК', bg: '#6B46C1', name: 'Сидоров К.',       phone: '+7 703 333-44-55', email: 'sidorov@insurcrm.kz', role: 'РФ',        roleColor: '#6D28D9', roleBg: '#EDE9FE',   branch: 'Астана',          active: true },
    { initials: 'КА', bg: '#C05621', name: 'Ким Андрей',       phone: '+7 704 444-55-66', email: 'kim@insurcrm.kz',     role: 'КД',        roleColor: '#C2410C', roleBg: '#FFEDD5',   branch: 'Шымкент',         active: false },
  ];

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="flex items-center gap-1.5 px-4 h-9 rounded-lg text-sm font-semibold text-white" style={{ background: A }}>
          <Plus size={14} /> Добавить пользователя
        </button>
      </div>
      <Card>
        <table className="w-full" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#F8FAFC', borderBottom: `1px solid ${BD}` }}>
              {['Пользователь', 'Email', 'Роль', 'Филиал', 'Статус', ''].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide" style={{ color: MT }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr key={i} className="group hover:bg-gray-50 transition-all" style={{ borderBottom: `1px solid ${BD}` }}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center justify-center rounded-full text-white font-bold" style={{ width: 30, height: 30, background: u.bg, fontSize: 10 }}>{u.initials}</div>
                    <div>
                      <div className="text-sm font-semibold" style={{ color: TX }}>{u.name}</div>
                      <div className="text-xs" style={{ color: MT }}>{u.phone}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm" style={{ color: SC }}>{u.email}</td>
                <td className="px-4 py-3"><span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: u.roleBg, color: u.roleColor }}>{u.role}</span></td>
                <td className="px-4 py-3 text-sm" style={{ color: SC }}>{u.branch}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full" style={{ background: u.active ? G : MT }} />
                    <span style={{ color: u.active ? G : MT }}>{u.active ? 'Активен' : 'Заблокирован'}</span>
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                    <button className="flex items-center justify-center rounded-lg" style={{ width: 28, height: 28, border: `1.5px solid ${BD}`, color: MT }}>
                      <Edit2 size={12} />
                    </button>
                    <button className="flex items-center justify-center rounded-lg" style={{ width: 28, height: 28, border: `1.5px solid ${u.active ? '#FCD5D5' : '#C6F6D5'}`, color: u.active ? R : G }}>
                      {u.active ? <X size={12} /> : <CheckCircle size={12} />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ── Section: Roles ─────────────────────────────────────────────────
function RolesSection() {
  const { role, setRole } = useRole();

  const PERMISSION_LABELS: { key: keyof typeof ROLES['ceo']; label: string }[] = [
    { key: 'canImportExport', label: 'Импорт / Эк��порт' },
    { key: 'canChangeButton', label: 'Кнопка «Изменить»' },
    { key: 'canReassign', label: 'Переназначение задач' },
    { key: 'showResponsibleColumn', label: 'Колонка «Ответственный»' },
    { key: 'canFilterByOwner', label: 'Фильтр по ответственному' },
    { key: 'canGroupByOwner', label: 'Группировка по ответственному' },
    { key: 'showAnalytics', label: 'Раздел «Аналитика»' },
    { key: 'canEditDictionaries', label: 'Редактирование справочников' },
    { key: 'canAddComments', label: 'Добавление комментариев' },
  ];

  return (
    <div className="space-y-6">
      {/* Demo Role Switcher */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${BD}`, background: '#FFF' }}>
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFE' }}>
          <div className="flex items-center gap-2 mb-0.5">
            <Shield size={15} style={{ color: A }} />
            <span className="text-sm font-bold" style={{ color: TX }}>Демо-переключение роли</span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: MT }}>
            Переключитесь между ролями, чтобы увидеть соответствующие права доступа и интерфейс
          </p>
        </div>
        <div className="p-4 grid grid-cols-4 gap-3">
          {ROLE_ORDER.map(rid => {
            const r = ROLES[rid];
            const isActive = role.id === rid;
            return (
              <button
                key={rid}
                onClick={() => setRole(rid as RoleId)}
                className="flex flex-col items-center gap-2 p-3 rounded-xl transition-all text-left"
                style={{
                  background: isActive ? '#EFF6FF' : '#FAFBFC',
                  border: `1.5px solid ${isActive ? A : BD}`,
                  outline: 'none',
                }}
              >
                <div
                  className="flex items-center justify-center rounded-full text-white font-bold"
                  style={{ width: 36, height: 36, background: r.avatarBg, fontSize: 12 }}
                >
                  {r.initials}
                </div>
                <div className="text-center">
                  <div className="text-xs font-semibold leading-tight" style={{ color: isActive ? A : TX }}>{r.label}</div>
                  <div className="text-xs mt-0.5" style={{ color: MT, fontSize: 10 }}>
                    {r.scope === 'own' ? 'Свои данные' : r.scope === 'branch' ? 'Филиал' : r.scope === 'region' ? 'Регион' : r.scope === 'department' ? 'Отдел' : 'Компания'}
                  </div>
                </div>
                {isActive && (
                  <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: A }}>
                    <Check size={11} /> Активна
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${BD}`, background: '#FFF' }}>
        <div className="px-6 py-3.5" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFC' }}>
          <span className="text-sm font-bold" style={{ color: TX }}>Матрица прав доступа</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 700 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${BD}`, background: '#F8FAFC' }}>
                <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide" style={{ color: MT, minWidth: 180 }}>Право / Роль</th>
                {ROLE_ORDER.map(rid => {
                  const r = ROLES[rid];
                  return (
                    <th key={rid} className="px-3 py-2.5 text-center text-xs font-bold" style={{ color: role.id === rid ? A : MT, minWidth: 88 }}>
                      <div className="flex flex-col items-center gap-1">
                        <div
                          className="flex items-center justify-center rounded-full text-white font-bold"
                          style={{ width: 22, height: 22, background: r.avatarBg, fontSize: 8 }}
                        >
                          {r.initials}
                        </div>
                        <span style={{ fontSize: 9, lineHeight: 1.3, textAlign: 'center' }}>{r.shortLabel}</span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_LABELS.map(({ key, label }, i) => (
                <tr key={key} className="hover:bg-blue-50 transition-all" style={{ borderBottom: `1px solid #F8FAFC` }}>
                  <td className="px-4 py-2.5 text-xs font-semibold" style={{ color: SC, background: i % 2 ? '#FAFBFC' : '#FFF' }}>{label}</td>
                  {ROLE_ORDER.map(rid => {
                    const r = ROLES[rid];
                    const val = r[key as keyof typeof r];
                    const allowed = val === true;
                    return (
                      <td key={rid} className="px-3 py-2.5 text-center" style={{ background: i % 2 ? '#FAFBFC' : '#FFF' }}>
                        {allowed
                          ? <span className="inline-flex items-center justify-center w-5 h-5 rounded-full" style={{ background: '#DCFCE7', color: G }}>✓</span>
                          : <span className="inline-flex items-center justify-center w-5 h-5 rounded-full" style={{ background: '#FEE2E2', color: R }}>✗</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────
export function SettingsPage() {
  const [active, setActive] = useState<Section>('profile');

  const BREADCRUMBS: Record<Section, string> = {
    profile: 'Мой профиль', notifications: 'Уведомления', security: 'Безопасность',
    directories: 'Справочники', interface: 'Интерфейс и фильтры', users: 'Пользователи', roles: 'Роли и права',
  };

  const CONTENT: Record<Section, React.ReactNode> = {
    profile: <ProfileSection />,
    notifications: <NotificationsSection />,
    security: <SecuritySection />,
    directories: <DirectoriesSection />,
    interface: <InterfaceSection />,
    users: <UsersSection />,
    roles: <RolesSection />,
  };

  return (
    <div className="flex h-full" style={{ background: BG }}>
      {/* Settings left nav */}
      <nav className="flex-shrink-0 overflow-y-auto" style={{ width: 232, background: '#FFF', borderRight: `1px solid ${BD}` }}>
        <div className="px-5 py-5 text-base font-bold" style={{ color: TX, borderBottom: `1px solid ${BD}` }}>Настройки</div>
        <div className="p-2">
          {NAV.map(group => (
            <div key={group.section} className="mb-3">
              <div className="px-3 py-1.5 text-xs font-bold uppercase tracking-wide" style={{ color: MT }}>{group.label}</div>
              {group.items.map(item => {
                const Icon = item.icon;
                const isActive = active === item.id;
                return (
                  <button key={item.id} onClick={() => setActive(item.id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-all"
                    style={{ background: isActive ? AL : 'transparent', color: isActive ? A : SC, fontWeight: isActive ? 600 : 400 }}>
                    <Icon size={15} className="flex-shrink-0" />
                    {item.label}
                    {isActive && <ChevronRight size={13} className="ml-auto" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </nav>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        {/* Section header */}
        <div className="sticky top-0 z-10 flex items-center px-7 h-14" style={{ background: '#FFF', borderBottom: `1px solid ${BD}` }}>
          <span className="text-xs" style={{ color: MT }}>Настройки / <strong style={{ color: TX }}>{BREADCRUMBS[active]}</strong></span>
          {active === 'users' && (
            <button className="ml-auto flex items-center gap-1.5 px-4 h-8 rounded-lg text-xs font-semibold text-white" style={{ background: A }}>
              <Plus size={12} /> Добавить пользователя
            </button>
          )}
        </div>

        <div className="px-7 py-6" style={{ maxWidth: 900 }}>
          {CONTENT[active]}
        </div>
      </div>
    </div>
  );
}