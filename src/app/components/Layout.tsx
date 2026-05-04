import { useState, useRef, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard, Calendar, CheckSquare, Filter, Users, FileText,
  Shield, Plus, Bell, Settings, Search, X, LogOut, BarChart2, UsersRound,
  ChevronDown, Check,
} from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { NotificationPanel } from './NotificationPanel';
import { useRole, ROLES, ROLE_ORDER, type RoleId, RoleProvider } from '../contexts/RoleContext';
import { PanelWidthProvider } from '../contexts/PanelWidthContext';

// ── Nav definition ────────────────────────────────────────────────────────────
const ALL_NAV_ITEMS = [
  { path: '/',              icon: LayoutDashboard, labelKey: 'dashboard'      as const, badge: 0,  alwaysShow: true },
  { path: '/leads',         icon: Filter,          labelKey: 'leads'          as const, badge: 6,  alwaysShow: true },
  { path: '/tasks',         icon: CheckSquare,     labelKey: 'tasks'          as const, badge: 0,  alwaysShow: true },
  { path: '/clients',       icon: Users,           labelKey: 'clients'        as const, badge: 5,  alwaysShow: true },
  { path: '/counterparties',icon: UsersRound,      labelKey: 'counterparties' as const, badge: 12, alwaysShow: true },
  { path: '/calendar',      icon: Calendar,        labelKey: 'calendar'       as const, badge: 0,  alwaysShow: true },
  { path: '/templates',     icon: FileText,        labelKey: 'templates'      as const, badge: 0,  alwaysShow: true },
];

const PAGE_TITLE_KEYS: Record<string, string> = {
  '/':               'dashboard',
  '/calendar':       'calendar',
  '/tasks':          'tasks',
  '/counterparties': 'counterparties',
  '/leads':          'leads',
  '/clients':        'clients',
  '/templates':      'templates',
  '/search':         'searchResults',
  '/settings':       'settings',
};

// ── Role picker dropdown ───────────────────────────────────────────────────────
function RolePicker() {
  const { role, setRole } = useRole();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  const handleOutside = useCallback((e: MouseEvent) => {
    if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
  }, []);
  useState(() => {
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  });

  return (
    <div ref={ref} className="relative w-full">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all"
        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.85)' }}
      >
        {/* Avatar */}
        <div
          className="flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
          style={{ width: 30, height: 30, background: role.avatarBg, fontSize: 10 }}
        >
          {role.initials}
        </div>
        <div className="flex-1 min-w-0 text-left">
          <div className="text-white text-xs font-semibold truncate">Иванов Алексей</div>
          <div className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.45)', fontSize: 10 }}>{role.shortLabel}</div>
        </div>
        <ChevronDown size={12} style={{ color: 'rgba(255,255,255,0.4)', flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>

      {open && (
        <div
          className="absolute bottom-full left-0 mb-2 rounded-xl overflow-hidden py-1"
          style={{ width: 220, background: '#0F2449', border: '1px solid rgba(255,255,255,0.14)', boxShadow: '0 -8px 32px rgba(0,0,0,.45)', zIndex: 9999 }}
        >
          <div className="px-3 pt-2 pb-1.5">
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
              Demo: смена роли
            </span>
          </div>
          {ROLE_ORDER.map(rid => {
            const r = ROLES[rid];
            const isActive = role.id === rid;
            return (
              <button
                key={rid}
                onClick={() => { setRole(rid as RoleId); setOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left transition-all"
                style={{ background: isActive ? 'rgba(30,77,140,0.6)' : 'transparent' }}
                onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'; }}
                onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >
                <div
                  className="flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
                  style={{ width: 26, height: 26, background: r.avatarBg, fontSize: 9 }}
                >
                  {r.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: isActive ? '#93C5FD' : 'rgba(255,255,255,0.8)' }}>{r.label}</div>
                  <div className="text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {r.scope === 'own' ? 'Свои данные' : r.scope === 'branch' ? 'Филиал' : r.scope === 'region' ? 'Регион' : r.scope === 'department' ? 'Отдел' : 'Компания'}
                  </div>
                </div>
                {isActive && <Check size={12} style={{ color: '#60A5FA', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Layout ─────────────────────────────────────────────────────────────────────
function LayoutContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, toggle: toggleLang, t } = useLang();
  const { role } = useRole();

  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifUnread, setNotifUnread] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

  const notifPanelRef = useRef<HTMLDivElement>(null);
  const notifBtnRef = useRef<HTMLButtonElement>(null);

  const handleUnreadChange = useCallback((n: number) => setNotifUnread(n), []);

  const currentPath = location.pathname;
  const titleKey = PAGE_TITLE_KEYS[currentPath] || 'dashboard';

  // Filter nav based on role permissions
  const navItems = ALL_NAV_ITEMS;

  const handleSearchSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const isKZ = lang === 'kz';

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: '#F1F5F9' }}>
      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className="flex flex-col h-full flex-shrink-0 select-none" style={{ width: 224, background: '#0F2449', borderRight: '1px solid rgba(255,255,255,0.06)' }}>

        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center justify-center rounded-lg" style={{ width: 36, height: 36, background: '#1E4D8C' }}>
            <Shield size={20} className="text-white" />
          </div>
          <div>
            <div className="text-white font-semibold text-sm leading-tight">InsurCRM</div>
            <div className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>Страхование</div>
          </div>
        </div>

        {/* Role scope badge */}
        <div className="mx-3 mt-3 mb-1 px-3 py-1.5 rounded-lg flex items-center gap-2" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: role.avatarBg }} />
          <span className="text-xs font-semibold truncate" style={{ color: 'rgba(255,255,255,0.55)', fontSize: 10, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {role.scope === 'own' ? 'Только свои данные' : role.scope === 'branch' ? 'Уровень: Филиал' : role.scope === 'region' ? 'Уровень: Регион' : role.scope === 'department' ? 'Уровень: Отдел' : 'Уровень: Компания'}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = currentPath === item.path;
            const Icon = item.icon;
            return (
              <button key={item.path} onClick={() => navigate(item.path)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150"
                style={{ background: isActive ? '#1E4D8C' : 'transparent', color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.65)' }}
                onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.9)'; } }}
                onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.65)'; } }}>
                <Icon size={18} className="flex-shrink-0" />
                <span className="text-sm flex-1" style={{ fontWeight: isActive ? 600 : 400 }}>{t(item.labelKey)}</span>
                {item.badge > 0 && (
                  <span className="flex items-center justify-center rounded-full text-white text-xs" style={{ minWidth: 20, height: 20, background: '#EF4444', fontSize: 11, fontWeight: 600, padding: '0 5px' }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }} className="px-3 py-3 space-y-2">
          <button onClick={() => navigate('/settings')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all"
            style={{ color: currentPath === '/settings' ? '#FFFFFF' : 'rgba(255,255,255,0.5)', background: currentPath === '/settings' ? '#1E4D8C' : 'transparent' }}
            onMouseEnter={e => { if (currentPath !== '/settings') { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.8)'; } }}
            onMouseLeave={e => { if (currentPath !== '/settings') { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.5)'; } }}>
            <Settings size={16} />
            <span className="text-sm">{t('settings')}</span>
          </button>

          {/* Role switcher / user card */}
          <RolePicker />
        </div>
      </aside>

      {/* ── Main Area ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 h-full">

        {/* Top Bar */}
        <header className="flex items-center justify-between px-6 flex-shrink-0" style={{ height: 56, background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' }}>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold" style={{ color: '#0F172A' }}>{t(titleKey as any)}</h1>
            {currentPath === '/leads'    && <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>247</span>}
            {currentPath === '/clients'  && <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>83</span>}
            {currentPath === '/tasks'    && <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#1E4D8C' }}>142</span>}
            {/* Role badge in header */}
            <span className="ml-2 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: role.avatarBg + '18', color: role.avatarBg, border: `1px solid ${role.avatarBg}30` }}>
              {role.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search */}
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
              <input placeholder={t('quickSearch')}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchSubmit}
                className="pl-8 pr-4 py-1.5 rounded-lg text-sm outline-none"
                style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', width: 200, color: '#0F172A' }} />
            </div>

            {/* RU/KZ Language Toggle */}
            <button onClick={toggleLang}
              className="flex items-center gap-2 px-2.5 h-[34px] rounded-lg transition-all flex-shrink-0"
              style={{ border: '1px solid #E2E8F0', background: '#FFF', color: '#64748B' }}>
              <span className="text-xs font-black tracking-wide px-1.5 py-0.5 rounded" style={{ background: isKZ ? '#E0F2FE' : '#DBEAFE', color: isKZ ? '#0369A1' : '#1E4D8C', letterSpacing: '0.05em' }}>
                {isKZ ? 'KZ' : 'RU'}
              </span>
              <div className="relative flex-shrink-0 transition-all" style={{ width: 34, height: 18 }}>
                <div className="w-full h-full rounded-full transition-all" style={{ background: isKZ ? '#1E4D8C' : '#E5E7EB' }} />
                <div className="absolute top-0.5 rounded-full bg-white shadow-sm transition-all" style={{ width: 14, height: 14, left: isKZ ? 18 : 2 }} />
              </div>
            </button>

            {/* Notifications */}
            <div className="relative flex-shrink-0">
              <button ref={notifBtnRef}
                onClick={(e) => { e.stopPropagation(); setNotifOpen(o => !o); }}
                className="relative flex items-center justify-center rounded-lg transition-all"
                style={{ width: 36, height: 36, background: notifOpen ? '#EFF6FF' : '#F1F5F9', color: '#64748B', border: `1px solid ${notifOpen ? '#1E4D8C' : '#E2E8F0'}` }}>
                <Bell size={17} />
                {notifUnread > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: '#EF4444', border: '1.5px solid #FFF' }} />
                )}
              </button>
              <NotificationPanel
                ref={notifPanelRef}
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
                onUnreadChange={handleUnreadChange}
              />
            </div>

            {/* Create Button — hidden for read-only roles */}
            {(role.canChangeButton || role.canAddComments) && (
              <div className="relative flex-shrink-0">
                <button onClick={() => setCreateMenuOpen(!createMenuOpen)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm text-white font-medium transition-all"
                  style={{ background: '#1E4D8C' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#1a4278'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#1E4D8C'}>
                  <Plus size={16} />
                  {t('create')}
                </button>
                {createMenuOpen && (
                  <div className="absolute right-0 top-10 z-50 rounded-xl shadow-xl overflow-hidden py-1" style={{ width: 200, background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                    {[
                      { icon: Filter,      label: t('createLead'),   path: '/leads' },
                      { icon: Users,       label: t('createClient'), path: '/clients' },
                      { icon: CheckSquare, label: t('createTask'),   path: '/tasks' },
                      { icon: Calendar,    label: t('createEvent'),  path: '/calendar' },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button key={item.label} onClick={() => { navigate(item.path); setCreateMenuOpen(false); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 transition-all text-left"
                          style={{ color: '#334155' }}>
                          <Icon size={15} style={{ color: '#1E4D8C' }} />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Exported Layout wraps content with all providers so they live inside the
// router tree (RouterProvider creates an isolated context scope in this env).
export function Layout() {
  return (
    <RoleProvider>
      <PanelWidthProvider>
        <LayoutContent />
      </PanelWidthProvider>
    </RoleProvider>
  );
}