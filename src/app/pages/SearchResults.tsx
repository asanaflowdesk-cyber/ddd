import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AlertTriangle, Search, X, Users, Filter, CheckSquare, ChevronRight } from 'lucide-react';
import {
  leads as allLeads,
  clients as allClients,
  tasks as allTasks,
  Lead, Client, Task,
  LEAD_STATUSES_MAP,
  CLIENT_STATUSES_MAP,
  SEGMENTS_MAP,
  TASK_STATUSES_MAP,
  PRIORITY_MAP,
} from '../data/mockData';

// ── Colour shortcuts ──────────────────────────────────────────────────────────
const A = '#1E4D8C', AL = '#EFF6FF';
const G = '#16A34A', GL = '#DCFCE7';
const MT = '#94A3B8', TX = '#0F172A', SC = '#64748B';
const BD = '#E2E8F0', BG = '#F1F5F9';
const R = '#DC2626';

// ── Highlight matching text ───────────────────────────────────────────────────
function Hl({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === query.toLowerCase()
          ? <mark key={i} className="rounded-sm px-0.5" style={{ background: '#FEF08A', color: 'inherit' }}>{p}</mark>
          : p
      )}
    </>
  );
}

function Tag({ color, bg, children }: { color: string; bg: string; children: React.ReactNode }) {
  return (
    <span className="text-xs px-2 py-0.5 rounded font-semibold whitespace-nowrap" style={{ color, background: bg }}>
      {children}
    </span>
  );
}

// ── Search helpers ────────────────────────────────────────────────────────────
const matchAll = (haystack: string[], needle: string) =>
  haystack.some(s => s.toLowerCase().includes(needle));

function filterLeads(q: string): Lead[] {
  if (!q) return [];
  return allLeads.filter(l => matchAll([
    l.name, l.id, l.phone.replace(/\s/g, ''),
    l.email, l.product, l.stage, l.manager,
    LEAD_STATUSES_MAP[l.status]?.label ?? '',
    l.source, l.budget, l.deadline,
    l.linkedClientId ?? '',
  ], q));
}

function filterClients(q: string): Client[] {
  if (!q) return [];
  return allClients.filter(c => matchAll([
    c.name, c.id, c.phone.replace(/\s/g, ''),
    c.email, c.city, c.manager,
    CLIENT_STATUSES_MAP[c.status]?.label ?? '',
    SEGMENTS_MAP[c.segment]?.label ?? '',
    String(c.policies), c.nextRenewal,
    String(c.amount),
  ], q));
}

function filterTasks(q: string): Task[] {
  if (!q) return [];
  return allTasks.filter(t => matchAll([
    t.name, t.id, t.type, t.manager,
    t.product, t.deadline,
    TASK_STATUSES_MAP[t.status]?.label ?? '',
    PRIORITY_MAP[t.priority]?.label ?? '',
    t.linkedLeadId ?? '', t.linkedLeadName ?? '',
    t.linkedClientId ?? '', t.linkedClientName ?? '',
  ], q));
}

// ── Manager avatar colour (consistent per name) ───────────────────────────────
const MGR_COLORS: Record<string, string> = {
  'Иванов А.': '#1E4D8C',
  'Петрова М.': '#16A34A',
  'Сидоров К.': '#4F46E5',
  'Жуков Д.': '#D97706',
  'Ким А.': '#0891B2',
};
function MgrAvatar({ name }: { name: string }) {
  const parts = name.split(' ');
  const initials = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  const bg = MGR_COLORS[name] ?? '#64748B';
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
        style={{ width: 22, height: 22, background: bg, fontSize: 9 }}>
        {initials}
      </div>
      <span className="text-xs" style={{ color: SC }}>{name}</span>
    </div>
  );
}

type Section = 'all' | 'leads' | 'clients' | 'tasks';

const MAX_ROWS = 15; // rows per section before "show more"

export function SearchResults() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQ = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(urlQ);
  const [section, setSection] = useState<Section>('all');
  const [showMoreLeads,   setShowMoreLeads]   = useState(false);
  const [showMoreClients, setShowMoreClients] = useState(false);
  const [showMoreTasks,   setShowMoreTasks]   = useState(false);

  // Sync input → URL (debounced 200ms so URL updates as you type)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) setSearchParams({ q: query.trim() }, { replace: true });
    }, 200);
    return () => clearTimeout(timer);
  }, [query, setSearchParams]);

  // Reset "show more" when query changes
  useEffect(() => {
    setShowMoreLeads(false);
    setShowMoreClients(false);
    setShowMoreTasks(false);
  }, [query]);

  const q = query.toLowerCase().trim();

  const matchedLeads   = useMemo(() => filterLeads(q),   [q]);
  const matchedClients = useMemo(() => filterClients(q), [q]);
  const matchedTasks   = useMemo(() => filterTasks(q),   [q]);

  const showLeads   = section === 'all' || section === 'leads';
  const showClients = section === 'all' || section === 'clients';
  const showTasks   = section === 'all' || section === 'tasks';

  const visLeads   = showMoreLeads   ? matchedLeads   : matchedLeads.slice(0, MAX_ROWS);
  const visClients = showMoreClients ? matchedClients : matchedClients.slice(0, MAX_ROWS);
  const visTasks   = showMoreTasks   ? matchedTasks   : matchedTasks.slice(0, MAX_ROWS);

  const totalCount =
    (showLeads ? matchedLeads.length : 0) +
    (showClients ? matchedClients.length : 0) +
    (showTasks ? matchedTasks.length : 0);

  const tabs: { id: Section; label: string; count: number; color: string; bg: string }[] = [
    { id: 'all',     label: 'Все',      count: matchedLeads.length + matchedClients.length + matchedTasks.length, color: TX,      bg: BG },
    { id: 'leads',   label: 'Лиды',     count: matchedLeads.length,   color: '#0284C7', bg: '#E0F2FE' },
    { id: 'clients', label: 'Клиенты',  count: matchedClients.length, color: G,         bg: GL },
    { id: 'tasks',   label: 'Задачи',   count: matchedTasks.length,   color: '#4F46E5', bg: '#EEF2FF' },
  ];

  return (
    <div className="flex flex-col h-full" style={{ background: BG }}>

      {/* ── Search bar ─────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-4" style={{ background: '#FFF', borderBottom: `1px solid ${BD}` }}>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Input */}
          <div className="relative" style={{ flex: '1', maxWidth: 520 }}>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: A }} />
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Поиск по именам, ID, телефонам, городам, статусам, менеджерам..."
              className="w-full h-9 rounded-lg pl-9 pr-9 text-sm outline-none"
              style={{ border: `1.5px solid ${A}`, background: '#F0F5FF', boxShadow: '0 0 0 3px rgba(30,77,140,0.10)', color: TX }}
            />
            {query && (
              <button onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center rounded hover:bg-gray-100"
                style={{ color: MT }}>
                <X size={13} />
              </button>
            )}
          </div>

          {/* Result summary */}
          {q && (
            <div className="text-sm" style={{ color: SC }}>
              По запросу <strong style={{ color: TX }}>«{query}»</strong> найдено{' '}
              <strong style={{ color: TX }}>{totalCount}</strong> записей
            </div>
          )}

          {/* Section tabs */}
          <div className="flex gap-1 ml-auto flex-wrap">
            {tabs.map(tab => {
              const active = section === tab.id;
              return (
                <button key={tab.id} onClick={() => setSection(tab.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{
                    border: `1px solid ${active ? '#0F2449' : BD}`,
                    background: active ? '#0F2449' : '#FFF',
                    color: active ? '#FFF' : SC,
                  }}>
                  {tab.label}
                  <span className="px-1.5 py-0.5 rounded-full text-xs font-bold"
                    style={{
                      background: active ? 'rgba(255,255,255,0.2)' : tab.bg,
                      color: active ? '#FFF' : tab.color,
                    }}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Results ────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Empty state */}
        {!q && (
          <div className="flex flex-col items-center justify-center py-24" style={{ color: MT }}>
            <Search size={48} strokeWidth={1} style={{ color: '#CBD5E1', marginBottom: 16 }} />
            <p className="text-sm">Начните вводить текст — поиск работает по всем полям</p>
            <p className="text-xs mt-1" style={{ color: '#CBD5E1' }}>имена, ID, телефоны, города, статусы, менеджеры, email…</p>
          </div>
        )}

        {q && totalCount === 0 && (
          <div className="flex flex-col items-center justify-center py-24" style={{ color: MT }}>
            <Search size={48} strokeWidth={1} style={{ color: '#CBD5E1', marginBottom: 16 }} />
            <p className="text-sm">Ничего не найдено по запросу <strong style={{ color: TX }}>«{query}»</strong></p>
            <p className="text-xs mt-1" style={{ color: '#CBD5E1' }}>Попробуйте другое слово или часть слова</p>
          </div>
        )}

        {/* ── LEADS ─────────────────────────────────────────────────────────── */}
        {showLeads && matchedLeads.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center justify-center rounded" style={{ width: 20, height: 20, background: '#E0F2FE', color: '#0284C7' }}>
                <Filter size={11} />
              </div>
              <span className="text-sm font-bold" style={{ color: TX }}>Лиды</span>
              <span className="text-xs" style={{ color: MT }}>{matchedLeads.length} совпадений</span>
              <button className="ml-auto text-xs font-semibold hover:underline" style={{ color: A }}
                onClick={() => navigate('/leads')}>
                Смотреть все в разделе →
              </button>
            </div>

            <div className="rounded-xl overflow-hidden" style={{ background: '#FFF', border: `1px solid ${BD}` }}>
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#FAFBFD', borderBottom: `1px solid ${BD}` }}>
                    {['ID', 'ИМЯ / КОМПАНИЯ', 'ТЕЛЕФОН', 'ПРОДУКТ', 'СТАТУС', 'ЭТАП ВОРОНКИ', 'ОТВЕТСТВЕННЫЙ', 'ДЕДЛАЙН'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: MT }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visLeads.map(lead => {
                    const st = LEAD_STATUSES_MAP[lead.status] ?? { label: lead.status, bg: BG, color: MT };
                    return (
                      <tr key={lead.id} className="hover:bg-blue-50 transition-all cursor-pointer"
                        style={{ borderBottom: `1px solid ${BD}` }}
                        onClick={() => navigate('/leads')}>
                        <td className="px-3 py-2.5 text-xs font-mono" style={{ color: MT }}>
                          <Hl text={lead.id} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-sm font-semibold whitespace-nowrap" style={{ color: TX }}>
                          <Hl text={lead.name} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-xs" style={{ color: SC }}>
                          <Hl text={lead.phone} query={q} />
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={A} bg={AL}>{lead.product}</Tag>
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={st.color} bg={st.bg}>{st.label}</Tag>
                        </td>
                        <td className="px-3 py-2.5 text-xs" style={{ color: SC }}>
                          <Hl text={lead.stage} query={q} />
                        </td>
                        <td className="px-3 py-2.5">
                          <MgrAvatar name={lead.manager} />
                        </td>
                        <td className="px-3 py-2.5">
                          {lead.overdue
                            ? <span className="flex items-center gap-1 text-xs font-bold" style={{ color: R }}><AlertTriangle size={11} />{lead.deadline}</span>
                            : <span className="text-xs" style={{ color: SC }}>{lead.deadline}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {matchedLeads.length > MAX_ROWS && !showMoreLeads && (
                <button onClick={() => setShowMoreLeads(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition-all hover:bg-blue-50"
                  style={{ color: A, borderTop: `1px solid ${BD}` }}>
                  <ChevronRight size={13} /> Показать ещё {matchedLeads.length - MAX_ROWS} лидов
                </button>
              )}
            </div>
          </section>
        )}

        {/* ── CLIENTS ───────────────────────────────────────────────────────── */}
        {showClients && matchedClients.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center justify-center rounded" style={{ width: 20, height: 20, background: GL, color: G }}>
                <Users size={11} />
              </div>
              <span className="text-sm font-bold" style={{ color: TX }}>Клиенты</span>
              <span className="text-xs" style={{ color: MT }}>{matchedClients.length} совпадений</span>
              <button className="ml-auto text-xs font-semibold hover:underline" style={{ color: A }}
                onClick={() => navigate('/clients')}>
                Смотреть все в разделе →
              </button>
            </div>

            <div className="rounded-xl overflow-hidden" style={{ background: '#FFF', border: `1px solid ${BD}` }}>
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#FAFBFD', borderBottom: `1px solid ${BD}` }}>
                    {['ID', 'ИМЯ / КОМПАНИЯ', 'ТЕЛЕФОН', 'EMAIL', 'ГОРОД', 'СЕГМЕНТ', 'СТАТУС', 'ПОЛИСОВ', 'СЛЕД. ПРОДЛЕНИЕ', 'ОТВЕТСТВЕННЫЙ'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: MT }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visClients.map(c => {
                    const st  = CLIENT_STATUSES_MAP[c.status]   ?? { label: c.status,   bg: BG, color: MT };
                    const seg = SEGMENTS_MAP[c.segment]          ?? { label: c.segment,  bg: BG, color: MT };
                    const isOverdue = (() => {
                      const [d, m, y] = c.nextRenewal.split('.').map(Number);
                      return new Date(y, m - 1, d) < new Date(2026, 1, 20);
                    })();
                    return (
                      <tr key={c.id} className="hover:bg-blue-50 transition-all cursor-pointer"
                        style={{ borderBottom: `1px solid ${BD}` }}
                        onClick={() => navigate('/clients')}>
                        <td className="px-3 py-2.5 text-xs font-mono" style={{ color: MT }}>
                          <Hl text={c.id} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-sm font-semibold whitespace-nowrap" style={{ color: TX }}>
                          <Hl text={c.name} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-xs" style={{ color: SC }}>
                          <Hl text={c.phone} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-xs" style={{ color: SC }}>
                          <Hl text={c.email} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-xs" style={{ color: SC }}>
                          <Hl text={c.city} query={q} />
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={seg.color} bg={seg.bg}>{seg.label}</Tag>
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={st.color} bg={st.bg}>{st.label}</Tag>
                        </td>
                        <td className="px-3 py-2.5 text-sm text-center font-semibold" style={{ color: TX }}>{c.policies}</td>
                        <td className="px-3 py-2.5">
                          {isOverdue
                            ? <span className="flex items-center gap-1 text-xs font-bold" style={{ color: R }}><AlertTriangle size={11} />{c.nextRenewal}</span>
                            : <span className="text-xs" style={{ color: SC }}>{c.nextRenewal}</span>}
                        </td>
                        <td className="px-3 py-2.5">
                          <MgrAvatar name={c.manager} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {matchedClients.length > MAX_ROWS && !showMoreClients && (
                <button onClick={() => setShowMoreClients(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition-all hover:bg-green-50"
                  style={{ color: G, borderTop: `1px solid ${BD}` }}>
                  <ChevronRight size={13} /> Показать ещё {matchedClients.length - MAX_ROWS} клиентов
                </button>
              )}
            </div>
          </section>
        )}

        {/* ── TASKS ─────────────────────────────────────────────────────────── */}
        {showTasks && matchedTasks.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center justify-center rounded" style={{ width: 20, height: 20, background: '#EEF2FF', color: '#4F46E5' }}>
                <CheckSquare size={11} />
              </div>
              <span className="text-sm font-bold" style={{ color: TX }}>Задачи</span>
              <span className="text-xs" style={{ color: MT }}>{matchedTasks.length} совпадений</span>
              <button className="ml-auto text-xs font-semibold hover:underline" style={{ color: A }}
                onClick={() => navigate('/tasks')}>
                Смотреть все в разделе →
              </button>
            </div>

            <div className="rounded-xl overflow-hidden" style={{ background: '#FFF', border: `1px solid ${BD}` }}>
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#FAFBFD', borderBottom: `1px solid ${BD}` }}>
                    {['ID', 'ЗАДАЧА', 'ТИП', 'КЛИЕНТ / ЛИД', 'ПРОДУКТ', 'СТАТУС', 'ПРИОРИТЕТ', 'ДЕДЛАЙН', 'ОТВЕТСТВЕННЫЙ'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: MT }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visTasks.map(t => {
                    const st  = TASK_STATUSES_MAP[t.status]   ?? { label: t.status,   bg: BG, color: MT };
                    const pri = PRIORITY_MAP[t.priority]       ?? { label: t.priority, bg: BG, color: MT };
                    const ref = t.linkedClientId || t.linkedLeadId || '—';
                    return (
                      <tr key={t.id} className="hover:bg-blue-50 transition-all cursor-pointer"
                        style={{ borderBottom: `1px solid ${BD}` }}
                        onClick={() => navigate('/tasks')}>
                        <td className="px-3 py-2.5 text-xs font-mono" style={{ color: MT }}>
                          <Hl text={t.id} query={q} />
                        </td>
                        <td className="px-3 py-2.5 text-sm font-semibold" style={{ color: TX }}>
                          <Hl text={t.name} query={q} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5 text-xs" style={{ color: SC }}>
                            <div className="w-2 h-2 rounded-full" style={{ background: A }} />
                            <Hl text={t.type} query={q} />
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs font-medium" style={{ color: A, cursor: 'pointer' }}>
                          <Hl text={ref} query={q} />
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={A} bg={AL}>{t.product}</Tag>
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={st.color} bg={st.bg}>{st.label}</Tag>
                        </td>
                        <td className="px-3 py-2.5">
                          <Tag color={pri.color} bg={pri.bg}>{pri.label}</Tag>
                        </td>
                        <td className="px-3 py-2.5">
                          {t.overdue
                            ? <span className="flex items-center gap-1 text-xs font-bold" style={{ color: R }}><AlertTriangle size={11} />{t.deadline}</span>
                            : <span className="text-xs" style={{ color: SC }}>{t.deadline}</span>}
                        </td>
                        <td className="px-3 py-2.5">
                          <MgrAvatar name={t.manager} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {matchedTasks.length > MAX_ROWS && !showMoreTasks && (
                <button onClick={() => setShowMoreTasks(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold transition-all hover:bg-indigo-50"
                  style={{ color: '#4F46E5', borderTop: `1px solid ${BD}` }}>
                  <ChevronRight size={13} /> Показать ещё {matchedTasks.length - MAX_ROWS} задач
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
