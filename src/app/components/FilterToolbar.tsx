import { useState, useRef, useEffect } from 'react';
import { X, Download } from 'lucide-react';

const BD = '#E2E8F0', BG = '#F1F5F9', A = '#1E4D8C', AL = '#EFF6FF', SC = '#64748B', MT = '#94A3B8', TX = '#0F172A';
const R = '#DC2626', RL = '#FEE2E2';

// ── Types ──────────────────────────────────────────────────────────
export interface FilterState {
  statuses:     Set<string>;
  products:     Set<string>;
  owner:        string;
  dueQuick:     string | null;
  attentionOnly: boolean;
  // Extended org / funnel filters
  substep:   string;
  branch:    string;
  region:    string;
  sm:        string;
  salesMgr:  string;
  dir:       string;
}

export const EMPTY_FILTER_STATE: FilterState = {
  statuses: new Set(), products: new Set(), owner: '', dueQuick: null, attentionOnly: false,
  substep: '', branch: '', region: '', sm: '', salesMgr: '', dir: '',
};

export interface SortState { by: string; dir: 'asc' | 'desc'; }
export type GroupBy =
  | 'none' | 'status' | 'priority' | 'owner' | 'product'
  | 'substep' | 'type' | 'funnelphase'
  | 'branch' | 'region' | 'sm' | 'salesMgr' | 'dir';

interface Config {
  statusOptions:   { value: string; label: string }[];
  productOptions:  { value: string; label: string }[];
  ownerOptions:    { value: string; label: string }[];
  dueLabelMap?:    Record<string, string>;
  sortOptions:     { value: string; label: string }[];
  groupOptions:    { value: string; label: string }[];
  exportFilename?: string;
  onExport?:       (rows: any[]) => void;
  // Extended
  substepOptions?:  { value: string; label: string }[];
  branchOptions?:   { value: string; label: string }[];
  regionOptions?:   { value: string; label: string }[];
  smOptions?:       { value: string; label: string }[];
  salesMgrOptions?: { value: string; label: string }[];
  dirOptions?:      { value: string; label: string }[];
}

interface Props {
  config:           Config;
  filters:          FilterState;
  sort:             SortState;
  groupBy:          GroupBy;
  onFiltersChange:  (f: FilterState) => void;
  onSortChange:     (s: SortState) => void;
  onGroupChange:    (g: GroupBy) => void;
  totalFiltered?:   number;
  currentRows?:     any[];
}

// ── Dropdown ─────────────────────────────────────────────────────────
function Dropdown({ label, open, onToggle, children, width = 540 }: {
  label: string; open: boolean; onToggle: () => void; children: React.ReactNode; width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onToggle(); };
    setTimeout(() => document.addEventListener('click', handler), 0);
    return () => document.removeEventListener('click', handler);
  }, [open, onToggle]);
  return (
    <div ref={ref} className="relative">
      <button onClick={onToggle}
        className="flex items-center gap-2 px-3 h-8 rounded-lg text-xs font-semibold transition-all"
        style={{ border: `1.5px solid ${open ? A : BD}`, color: open ? A : SC, background: open ? AL : '#FFF' }}>
        {label}
        <svg viewBox="0 0 10 6" width={10} height={10} fill="currentColor"><path d="M0 0l5 6 5-6z" /></svg>
      </button>
      {open && (
        <div className="absolute left-0 top-10 z-40 rounded-xl shadow-xl overflow-hidden"
          style={{ width, background: '#FFF', border: `1px solid ${BD}`, maxHeight: '80vh', overflowY: 'auto' }}>
          {children}
        </div>
      )}
    </div>
  );
}

// ── Chip ──────────────────────────────────────────────────────────────
function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="px-3 py-1.5 rounded-full text-xs font-bold transition-all"
      style={{ border: `1px solid ${on ? A : BD}`, background: on ? AL : BG, color: on ? A : SC }}>
      {label}
    </button>
  );
}

// ── SelectFilter ──────────────────────────────────────────────────────
function SelectFilter({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <div className="p-3 rounded-xl" style={{ border: `1px solid ${BD}` }}>
      <div className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: MT }}>{label}</div>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full h-8 rounded-lg px-2 text-xs outline-none" style={{ border: `1px solid ${BD}`, color: TX }}>
        <option value="">Любой</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// ── Export Modal ──────────────────────────────────────────────────────
function ExportModal({ onClose, rows, filename }: { onClose: () => void; rows: any[]; filename: string }) {
  const [fmt, setFmt] = useState<'xlsx' | 'csv'>('xlsx');
  const doExport = () => {
    const cols = Object.keys(rows[0] || {});
    const header = cols.join(',');
    const lines = rows.map(r =>
      cols.map(c => { const v = String(r[c] ?? '').replace(/"/g, '""'); return /[",\n]/.test(v) ? `"${v}"` : v; }).join(',')
    );
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(15,36,73,0.4)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ width: 480, background: '#FFF', border: `1px solid ${BD}` }}>
        <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFD' }}>
          <span className="font-bold text-sm" style={{ color: TX }}>Экспорт текущей выборки</span>
          <button onClick={onClose}><X size={14} style={{ color: MT }} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <div className="text-xs font-semibold mb-2" style={{ color: MT }}>Формат:</div>
            <div className="flex gap-2">
              {(['xlsx', 'csv'] as const).map(f => (
                <button key={f} onClick={() => setFmt(f)} className="px-3 py-2 rounded-lg text-xs font-bold transition-all"
                  style={{ border: `1.5px solid ${fmt === f ? A : BD}`, background: fmt === f ? AL : '#FFF', color: fmt === f ? A : SC }}>
                  {f === 'xlsx' ? 'Excel (.xlsx)' : 'CSV'}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs" style={{ color: MT }}>Экспортируется текущая выборка ({rows.length} записей).</div>
          <div className="flex justify-between items-center pt-1">
            <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-semibold" style={{ border: `1.5px solid ${BD}`, color: SC }}>Отмена</button>
            <button onClick={doExport} className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white" style={{ background: A }}>
              <Download size={13} /> Скачать ({rows.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main FilterToolbar ────────────────────────────────────────────────
export function FilterToolbar({
  config, filters, sort, groupBy,
  onFiltersChange, onSortChange, onGroupChange,
  totalFiltered = 0, currentRows = [],
}: Props) {
  const [openDD, setOpenDD] = useState<'filter' | 'sort' | 'group' | null>(null);
  const [showExport, setShowExport] = useState(false);

  const toggle = (dd: 'filter' | 'sort' | 'group') => setOpenDD(p => p === dd ? null : dd);

  const setStatus   = (v: string) => { const s = new Set(filters.statuses); s.has(v) ? s.delete(v) : s.add(v); onFiltersChange({ ...filters, statuses: s }); };
  const setProduct  = (v: string) => { const s = new Set(filters.products); s.has(v) ? s.delete(v) : s.add(v); onFiltersChange({ ...filters, products: s }); };
  const setOwner    = (v: string) => onFiltersChange({ ...filters, owner: v });
  const setDueQuick = (v: string) => onFiltersChange({ ...filters, dueQuick: filters.dueQuick === v ? null : v });
  const toggleAttention = () => onFiltersChange({ ...filters, attentionOnly: !filters.attentionOnly });
  const resetAll = () => onFiltersChange({ ...EMPTY_FILTER_STATE, statuses: new Set(), products: new Set() });

  const DUE_LABELS: Record<string, string> = config.dueLabelMap ?? {
    today: 'Сегодня', tomorrow: 'Завтра', week: 'Эта неделя', month: 'Этот месяц', overdue: 'Просроченные',
  };

  const hasExtended = !!(
    config.substepOptions?.length || config.branchOptions?.length || config.regionOptions?.length ||
    config.smOptions?.length || config.salesMgrOptions?.length || config.dirOptions?.length
  );

  const activeCount =
    filters.statuses.size + filters.products.size +
    (filters.owner ? 1 : 0) + (filters.dueQuick ? 1 : 0) + (filters.attentionOnly ? 1 : 0) +
    (filters.substep ? 1 : 0) + (filters.branch ? 1 : 0) + (filters.region ? 1 : 0) +
    (filters.sm ? 1 : 0) + (filters.salesMgr ? 1 : 0) + (filters.dir ? 1 : 0);
  const hasFilters = activeCount > 0;

  return (
    <div>
      {/* Toolbar row */}
      <div className="flex items-center gap-2 flex-wrap mb-2">

        {/* Filter */}
        <Dropdown label={`Фильтр${hasFilters ? ` (${activeCount})` : ''}`} open={openDD === 'filter'} onToggle={() => toggle('filter')} width={hasExtended ? 620 : 520}>
          <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFD' }}>
            <span className="text-xs font-bold" style={{ color: TX }}>Фильтры</span>
            <div className="ml-auto flex gap-1">
              <button onClick={e => { e.stopPropagation(); resetAll(); }} className="text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-blue-50" style={{ color: A }}>Сбросить все</button>
              <button onClick={e => { e.stopPropagation(); setOpenDD(null); }} className="text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-gray-100" style={{ color: SC }}>Закрыть</button>
            </div>
          </div>
          <div className="p-4 space-y-3">
            {/* Row 1: Status + Product */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl" style={{ border: `1px solid ${BD}` }}>
                <div className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: MT }}>Статус</div>
                <div className="flex flex-wrap gap-1.5">
                  {config.statusOptions.map(o => <Chip key={o.value} label={o.label} on={filters.statuses.has(o.value)} onClick={() => setStatus(o.value)} />)}
                </div>
              </div>
              <div className="p-3 rounded-xl" style={{ border: `1px solid ${BD}` }}>
                <div className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: MT }}>Продукт</div>
                <div className="flex flex-wrap gap-1.5">
                  {config.productOptions.map(o => <Chip key={o.value} label={o.label} on={filters.products.has(o.value)} onClick={() => setProduct(o.value)} />)}
                </div>
              </div>
            </div>

            {/* Row 2: Owner + Due */}
            <div className="grid grid-cols-2 gap-3">
              {config.ownerOptions.length > 0 && (
                <SelectFilter label="Ответственный" value={filters.owner} onChange={setOwner} options={config.ownerOptions} />
              )}
              <div className="p-3 rounded-xl" style={{ border: `1px solid ${BD}` }}>
                <div className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: MT }}>Срок / дедлайн</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(DUE_LABELS).map(([v, label]) => (
                    <Chip key={v} label={label} on={filters.dueQuick === v} onClick={() => setDueQuick(v)} />
                  ))}
                </div>
              </div>
            </div>

            {/* Extended org filters */}
            {hasExtended && (
              <>
                <div className="flex items-center gap-2 my-1">
                  <div className="flex-1 h-px" style={{ background: BD }} />
                  <span className="text-xs font-semibold px-2" style={{ color: MT }}>Расширенные фильтры</span>
                  <div className="flex-1 h-px" style={{ background: BD }} />
                </div>
                <div className={`grid gap-3 ${hasExtended ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {config.substepOptions && config.substepOptions.length > 0 && (
                    <SelectFilter label="Подшаг воронки" value={filters.substep} onChange={v => onFiltersChange({ ...filters, substep: v })} options={config.substepOptions} />
                  )}
                  {config.branchOptions && config.branchOptions.length > 0 && (
                    <SelectFilter label="Филиал" value={filters.branch} onChange={v => onFiltersChange({ ...filters, branch: v })} options={config.branchOptions} />
                  )}
                  {config.regionOptions && config.regionOptions.length > 0 && (
                    <SelectFilter label="Регион" value={filters.region} onChange={v => onFiltersChange({ ...filters, region: v })} options={config.regionOptions} />
                  )}
                  {config.salesMgrOptions && config.salesMgrOptions.length > 0 && (
                    <SelectFilter label="Менеджер продаж" value={filters.salesMgr} onChange={v => onFiltersChange({ ...filters, salesMgr: v })} options={config.salesMgrOptions} />
                  )}
                  {config.smOptions && config.smOptions.length > 0 && (
                    <SelectFilter label="Менеджер сервиса" value={filters.sm} onChange={v => onFiltersChange({ ...filters, sm: v })} options={config.smOptions} />
                  )}
                  {config.dirOptions && config.dirOptions.length > 0 && (
                    <SelectFilter label="Директор" value={filters.dir} onChange={v => onFiltersChange({ ...filters, dir: v })} options={config.dirOptions} />
                  )}
                </div>
              </>
            )}
          </div>
        </Dropdown>

        {/* Attention quick filter */}
        <button onClick={toggleAttention}
          className="flex items-center gap-2 px-3 h-8 rounded-lg text-xs font-bold transition-all"
          style={{ border: `1.5px solid ${filters.attentionOnly ? '#EF4444' : '#FECACA'}`, background: filters.attentionOnly ? RL : '#FFF', color: filters.attentionOnly ? R : '#B91C1C' }}>
          ⚠ Требуют внимания
        </button>

        <div className="w-px h-5 flex-shrink-0" style={{ background: BD }} />

        {/* Sort */}
        <Dropdown label="Сортировка" open={openDD === 'sort'} onToggle={() => toggle('sort')} width={360}>
          <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFD' }}>
            <span className="text-xs font-bold" style={{ color: TX }}>Сортировка</span>
            <button onClick={e => { e.stopPropagation(); onSortChange({ ...sort, dir: sort.dir === 'asc' ? 'desc' : 'asc' }); }}
              className="ml-auto text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-blue-50" style={{ color: A }}>
              Направление: {sort.dir === 'asc' ? '↑ По возрастанию' : '↓ По убыванию'}
            </button>
            <button onClick={e => { e.stopPropagation(); setOpenDD(null); }} className="text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-gray-100" style={{ color: SC }}>✕</button>
          </div>
          <div className="p-4 space-y-3">
            <select value={sort.by} onChange={e => onSortChange({ ...sort, by: e.target.value })}
              className="w-full h-9 rounded-lg px-3 text-sm outline-none" style={{ border: `1px solid ${BD}`, color: TX }}>
              {config.sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="text-xs" style={{ color: MT }}>Также сортируйте кликом по заголовкам таблицы.</div>
          </div>
        </Dropdown>

        {/* Group */}
        <Dropdown label="Группировка" open={openDD === 'group'} onToggle={() => toggle('group')} width={360}>
          <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: `1px solid ${BD}`, background: '#FAFBFD' }}>
            <span className="text-xs font-bold" style={{ color: TX }}>Группировка</span>
            <button onClick={e => { e.stopPropagation(); onGroupChange('none'); }} className="ml-auto text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-blue-50" style={{ color: A }}>Без группировки</button>
            <button onClick={e => { e.stopPropagation(); setOpenDD(null); }} className="text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-gray-100" style={{ color: SC }}>✕</button>
          </div>
          <div className="p-4 space-y-3">
            <select value={groupBy} onChange={e => onGroupChange(e.target.value as GroupBy)}
              className="w-full h-9 rounded-lg px-3 text-sm outline-none" style={{ border: `1px solid ${BD}`, color: TX }}>
              {config.groupOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="text-xs" style={{ color: MT }}>Секции сворачиваются кликом по заголовку.</div>
          </div>
        </Dropdown>

        {/* Export */}
        <button onClick={() => setShowExport(true)}
          className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold transition-all"
          style={{ border: `1.5px solid ${BD}`, color: SC, background: '#FFF' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = A; (e.currentTarget as HTMLElement).style.color = A; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = BD; (e.currentTarget as HTMLElement).style.color = SC; }}>
          <Download size={12} /> Экспорт
        </button>

        {totalFiltered > 0 && (
          <span className="ml-auto text-xs" style={{ color: MT }}>{totalFiltered} записей</span>
        )}
      </div>

      {/* Active filter tags */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 mb-3">
          {filters.attentionOnly && <ActiveTag label="Быстрый фильтр" value="Тре��уют внимания" onRemove={() => onFiltersChange({ ...filters, attentionOnly: false })} />}
          {[...filters.statuses].map(v => <ActiveTag key={v} label="Статус" value={config.statusOptions.find(o => o.value === v)?.label ?? v} onRemove={() => { const s = new Set(filters.statuses); s.delete(v); onFiltersChange({ ...filters, statuses: s }); }} />)}
          {[...filters.products].map(v => <ActiveTag key={v} label="Продукт" value={config.productOptions.find(o => o.value === v)?.label ?? v} onRemove={() => { const s = new Set(filters.products); s.delete(v); onFiltersChange({ ...filters, products: s }); }} />)}
          {filters.owner    && <ActiveTag label="Ответственный"     value={config.ownerOptions.find(o => o.value === filters.owner)?.label ?? filters.owner}       onRemove={() => onFiltersChange({ ...filters, owner: '' })} />}
          {filters.dueQuick && <ActiveTag label="Срок"              value={DUE_LABELS[filters.dueQuick] ?? filters.dueQuick}                                         onRemove={() => onFiltersChange({ ...filters, dueQuick: null })} />}
          {filters.substep  && <ActiveTag label="Подшаг"            value={filters.substep}   onRemove={() => onFiltersChange({ ...filters, substep: '' })} />}
          {filters.branch   && <ActiveTag label="Филиал"            value={filters.branch}    onRemove={() => onFiltersChange({ ...filters, branch: '' })} />}
          {filters.region   && <ActiveTag label="Регион"            value={filters.region}    onRemove={() => onFiltersChange({ ...filters, region: '' })} />}
          {filters.salesMgr && <ActiveTag label="Менеджер продаж"   value={filters.salesMgr}  onRemove={() => onFiltersChange({ ...filters, salesMgr: '' })} />}
          {filters.sm       && <ActiveTag label="Менеджер сервиса"  value={filters.sm}        onRemove={() => onFiltersChange({ ...filters, sm: '' })} />}
          {filters.dir      && <ActiveTag label="Директор"          value={filters.dir}       onRemove={() => onFiltersChange({ ...filters, dir: '' })} />}
          <button onClick={resetAll} className="text-xs font-semibold px-2 py-0.5 rounded-full hover:bg-red-50" style={{ color: R }}>Сбросить все</button>
        </div>
      )}

      {showExport && <ExportModal onClose={() => setShowExport(false)} rows={currentRows} filename={config.exportFilename ?? 'export'} />}
    </div>
  );
}

function ActiveTag({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  return (
    <span className="flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: '#FFF', border: `1px solid ${BD}`, color: SC, boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }}>
      <span style={{ color: MT }}>{label}</span>
      <strong style={{ color: TX }}>{value}</strong>
      <button onClick={onRemove} className="flex items-center justify-center w-4 h-4 rounded hover:bg-gray-100" style={{ color: MT }}>
        <X size={10} />
      </button>
    </span>
  );
}
