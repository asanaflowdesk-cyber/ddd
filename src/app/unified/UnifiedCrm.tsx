import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronRight, ClipboardCheck, FileText, Filter, MessageSquare, Search, UserPlus, X } from 'lucide-react';
import { Deal, OutcomeType, formatMoney, getFunnel } from './unifiedCrmData';
import { fieldLabels, useUnifiedCrm } from './UnifiedCrmContext';

type PageMode = 'leads' | 'tasks' | 'clients';

type ValidationState = { missingFields: string[]; missingDocs: string[]; message?: string };

const statusLabels: Record<string, string> = {
  new: 'Новые', in_work: 'В работе', closed_won: 'Закрыто: продажа', closed_lost: 'Закрыто: отказ', duplicate: 'Дубль',
};

const outcomeStyles: Record<OutcomeType, string> = {
  success: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  repeat: 'border-orange-300 bg-orange-50 text-orange-800',
  refusal: 'border-red-300 bg-red-50 text-red-800',
  duplicate: 'border-slate-300 bg-slate-50 text-slate-700',
};

function Badge({ children, tone = 'blue' }: { children: string; tone?: 'blue' | 'green' | 'orange' | 'red' | 'gray' | 'purple' }) {
  const map = {
    blue: 'bg-blue-50 text-blue-800 border-blue-100',
    green: 'bg-emerald-50 text-emerald-800 border-emerald-100',
    orange: 'bg-orange-50 text-orange-800 border-orange-100',
    red: 'bg-red-50 text-red-800 border-red-100',
    gray: 'bg-slate-50 text-slate-700 border-slate-100',
    purple: 'bg-violet-50 text-violet-800 border-violet-100',
  };
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}

function DealCard({ deal, compact = false }: { deal: Deal; compact?: boolean }) {
  const { setSelectedDealId, setActiveTab, takeDeal, assignDeal } = useUnifiedCrm();
  const funnel = getFunnel(deal);
  const stage = funnel[deal.currentStageIndex];
  const priorityTone = deal.priority === 'high' ? 'red' : deal.priority === 'medium' ? 'orange' : 'gray';

  const open = () => {
    setSelectedDealId(deal.id);
    setActiveTab('task');
  };

  return (
    <div className="rounded-2xl border bg-white shadow-sm transition hover:shadow-md" style={{ borderColor: deal.priority === 'high' ? '#FCA5A5' : '#E2E8F0' }}>
      <button onClick={open} className="w-full text-left p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-slate-950 truncate">{deal.clientName}</span>
              <Badge tone={deal.leadType === 'client' ? 'green' : deal.leadType === 'repeat' ? 'orange' : 'blue'}>{deal.leadType === 'client' ? 'Клиент' : deal.leadType === 'repeat' ? 'Повторный' : 'Новый'}</Badge>
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">{deal.id} · {deal.title}</div>
          </div>
          <Badge tone={priorityTone}>{deal.priority === 'high' ? 'Срочно' : deal.priority === 'medium' ? 'Средний' : 'Низкий'}</Badge>
        </div>
        <div className="mt-3 flex items-center gap-2 flex-wrap text-xs">
          <Badge tone="purple">{deal.product}</Badge>
          <span className="text-slate-500">{deal.source}</span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-600 font-medium">{formatMoney(deal.amount)}</span>
        </div>
        <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Текущий этап</div>
              <div className="text-sm font-semibold text-slate-800">{stage?.name ?? '—'}</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">Ответственный</div>
              <div className="text-sm font-semibold text-slate-800">{deal.responsible}</div>
            </div>
          </div>
          {!compact && <div className="mt-2 text-xs text-slate-500">Результат: {deal.lastResult}</div>}
        </div>
      </button>
      <div className="border-t border-slate-100 px-4 py-3 flex items-center gap-2 flex-wrap bg-slate-50/60 rounded-b-2xl">
        {deal.status === 'new' ? (
          <>
            <button onClick={() => takeDeal(deal.id)} className="rounded-full bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">Взять в работу</button>
            <button onClick={() => assignDeal(deal.id, 'Алибек М.')} className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50">Назначить МП</button>
          </>
        ) : (
          <>
            <button onClick={open} className="rounded-full bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800">Открыть задачу</button>
            <button onClick={() => assignDeal(deal.id, deal.responsible === 'Не назначен' ? 'Алибек М.' : deal.responsible)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">Назначить / сменить МП</button>
          </>
        )}
      </div>
    </div>
  );
}

function KpiRow({ mode }: { mode: PageMode }) {
  const { deals, clients } = useUnifiedCrm();
  const newCount = deals.filter(d => d.status === 'new').length;
  const inWork = deals.filter(d => d.status === 'in_work').length;
  const won = deals.filter(d => d.status === 'closed_won').length;
  const high = deals.filter(d => d.priority === 'high' && d.status !== 'closed_won' && d.status !== 'closed_lost').length;
  const cards = mode === 'clients' ? [
    ['Клиентов', clients.length, 'из архивной базы'], ['Активных сделок', inWork, 'единая карточка задачи'], ['На продлении', deals.filter(d => d.leadType === 'client').length, 'связаны с клиентом'], ['Закрыто продаж', won, 'после полиса'],
  ] : [
    ['Новых лидов', newCount, 'ожидают взятия'], ['В работе', inWork, 'назначены МП'], ['Срочных', high, 'жёсткий дедлайн'], ['Закрыто продаж', won, 'финальный исход'],
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
      {cards.map(([label, value, sub]) => (
        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</div>
          <div className="text-2xl font-bold text-slate-950 mt-1">{value}</div>
          <div className="text-xs text-slate-500 mt-1">{sub}</div>
        </div>
      ))}
    </div>
  );
}

function LeadsBoard() {
  const { deals } = useUnifiedCrm();
  const [search, setSearch] = useState('');
  const filtered = deals.filter(d => [d.clientName, d.title, d.product, d.source, d.responsible].join(' ').toLowerCase().includes(search.toLowerCase()));
  const columns = [
    { key: 'new', title: 'Новые', items: filtered.filter(d => d.status === 'new') },
    { key: 'in_work', title: 'В работе', items: filtered.filter(d => d.status === 'in_work') },
    { key: 'closed', title: 'Закрытые', items: filtered.filter(d => d.status === 'closed_won' || d.status === 'closed_lost' || d.status === 'duplicate') },
  ];
  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-950">Биржа лидов</h1>
          <p className="text-sm text-slate-500">Единая логика: лид = задача = сделка. Кнопки меняют реальные данные.</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="Поиск по клиенту, продукту, МП…" />
        </div>
      </div>
      <KpiRow mode="leads" />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {columns.map(col => (
          <section key={col.key} className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between">
              <div className="font-semibold text-slate-800">{col.title}</div>
              <span className="rounded-full bg-slate-100 text-slate-600 text-xs px-2 py-0.5">{col.items.length}</span>
            </div>
            <div className="p-3 space-y-3 min-h-[220px]">
              {col.items.map(d => <DealCard key={d.id} deal={d} />)}
              {col.items.length === 0 && <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-400">Нет карточек</div>}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function TasksBoard() {
  const { deals } = useUnifiedCrm();
  const active = deals.filter(d => d.status === 'in_work');
  const mine = active.filter(d => d.responsible === 'Алибек М.');
  const others = active.filter(d => d.responsible !== 'Алибек М.');
  return (
    <div className="p-6">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-slate-950">Мои задачи</h1>
        <p className="text-sm text-slate-500">Это те же карточки, которые были взяты с биржи. Назначение, исход и этап синхронизируются.</p>
      </div>
      <KpiRow mode="tasks" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900 mb-3">Назначены мне</h2>
          <div className="space-y-3">{mine.length ? mine.map(d => <DealCard key={d.id} deal={d} compact />) : <div className="text-sm text-slate-400 border border-dashed rounded-xl p-6 text-center">Пока нет задач на Алибек М.</div>}</div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900 mb-3">В работе у других МП</h2>
          <div className="space-y-3">{others.length ? others.map(d => <DealCard key={d.id} deal={d} compact />) : <div className="text-sm text-slate-400 border border-dashed rounded-xl p-6 text-center">Нет активных задач у других менеджеров</div>}</div>
        </section>
      </div>
    </div>
  );
}

function ClientsBoard() {
  const { clients, deals, setSelectedClientId, setActiveTab } = useUnifiedCrm();
  return (
    <div className="p-6">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-slate-950">Клиенты</h1>
        <p className="text-sm text-slate-500">Архивные клиенты адаптированы под новую карточку: активные задачи подтягиваются из общей сущности сделки.</p>
      </div>
      <KpiRow mode="clients" />
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="text-left p-3">Клиент</th><th className="text-left p-3">Сегмент</th><th className="text-left p-3">Статус</th><th className="text-left p-3">Активные задачи</th><th className="text-left p-3">МП</th><th className="text-right p-3">Действие</th></tr>
          </thead>
          <tbody>
            {clients.map(client => {
              const active = deals.filter(d => d.clientId === client.id && d.status === 'in_work');
              return (
                <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-3"><div className="font-semibold text-slate-900">{client.name}</div><div className="text-xs text-slate-500">{client.iinBin} · {client.phone}</div></td>
                  <td className="p-3"><Badge tone={client.segment === 'Юр. лицо' ? 'purple' : 'green'}>{client.segment}</Badge></td>
                  <td className="p-3"><Badge tone={client.status === 'Клиент' || client.status === 'Активный' ? 'green' : 'orange'}>{client.status}</Badge></td>
                  <td className="p-3 text-slate-700">{active.length}</td>
                  <td className="p-3 text-slate-700">{client.manager}</td>
                  <td className="p-3 text-right"><button onClick={() => { setSelectedClientId(client.id); setActiveTab('client'); }} className="rounded-full bg-blue-700 text-white text-xs font-semibold px-3 py-1.5">Открыть карточку</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FieldInput({ label, value, onChange, error, textarea = false }: { label: string; value: string; onChange: (v: string) => void; error?: boolean; textarea?: boolean }) {
  const className = `w-full rounded-xl border px-3 py-2 text-sm outline-none ${error ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white focus:border-blue-500'}`;
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      {textarea ? <textarea value={value} onChange={e => onChange(e.target.value)} className={className + ' min-h-[74px] resize-none'} /> : <input value={value} onChange={e => onChange(e.target.value)} className={className} />}
    </label>
  );
}

function AssignmentModal({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const { assignDeal, managers, serviceManagers, curators } = useUnifiedCrm();
  const [manager, setManager] = useState(deal.responsible === 'Не назначен' ? 'Алибек М.' : deal.responsible);
  const [service, setService] = useState(deal.form.serviceManager || serviceManagers[0]);
  const [curator, setCurator] = useState(deal.curator || curators[0]);
  return (
    <div className="fixed inset-0 bg-slate-950/40 z-[90] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="p-5 border-b border-slate-100 flex items-start justify-between">
          <div><div className="font-bold text-slate-950">Назначить участников</div><div className="text-sm text-slate-500 mt-1">Назначение сразу переводит лид в «В работе».</div></div>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          {[['Менеджер по продажам', manager, setManager, managers], ['Сервис-менеджер', service, setService, serviceManagers], ['Куратор / РОП', curator, setCurator, curators]].map(([label, value, setter, options]) => (
            <label key={String(label)} className="block">
              <span className="text-xs font-semibold text-slate-500">{String(label)}</span>
              <select value={String(value)} onChange={e => (setter as (v: string) => void)(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500">
                {(options as string[]).map(o => <option key={o}>{o}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="p-5 border-t border-slate-100 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Отмена</button>
          <button onClick={() => { assignDeal(deal.id, manager, service, curator); onClose(); }} className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Сохранить</button>
        </div>
      </div>
    </div>
  );
}

function TaskPanel({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const { updateDealForm, updateDocument, applyOutcome, addMessage, validateCurrentStage, setSelectedClientId, setActiveTab } = useUnifiedCrm();
  const [validation, setValidation] = useState<ValidationState>({ missingFields: [], missingDocs: [] });
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const funnel = getFunnel(deal);
  const stage = funnel[deal.currentStageIndex];
  const currentLog = deal.stageLogs[deal.stageLogs.length - 1];
  const form = deal.form;
  const isClosed = deal.status === 'closed_won' || deal.status === 'closed_lost' || deal.status === 'duplicate';

  const saveOutcome = (outcome: OutcomeType, label: string) => {
    const res = applyOutcome(deal.id, outcome, label, comment);
    setValidation({ missingFields: res.missingFields, missingDocs: res.missingDocs, message: res.message });
    if (res.ok) setComment('');
  };

  const runValidation = () => {
    const res = validateCurrentStage(deal);
    setValidation({ missingFields: res.missingFields, missingDocs: res.missingDocs, message: res.message });
  };

  const fields = [
    ['clientType', 'Тип клиента'], ['iinBin', 'ИИН/БИН'], ['contactName', 'Контактное лицо'], ['phone', 'Телефон'], ['email', 'Email'], ['messenger', 'Мессенджер'], ['city', 'Город'], ['address', 'Адрес'], ['productVariant', 'Вид продукта'], ['object', 'Объект страхования'], ['amount', 'Сумма / стоимость'], ['insuranceTerm', 'Срок страхования'], ['urgency', 'Срочность'], ['firstAssessment', 'Результат первичной оценки'],
  ] as const;

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/30 flex justify-end">
      <div className="h-full w-full max-w-6xl bg-slate-50 shadow-2xl overflow-hidden flex flex-col">
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone={deal.status === 'in_work' ? 'blue' : deal.status === 'closed_won' ? 'green' : deal.status === 'new' ? 'orange' : 'gray'}>{statusLabels[deal.status]}</Badge>
              <Badge tone="purple">{deal.product}</Badge>
              <span className="text-xs text-slate-400">{deal.id}</span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-950">{deal.title}</h2>
            <div className="text-sm text-slate-500">{deal.clientName} · ответственный: <b className="text-slate-700">{deal.responsible}</b> · дедлайн: {deal.deadline}</div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAssignmentOpen(true)} className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 flex items-center gap-2"><UserPlus size={15} /> Назначить</button>
            {deal.clientId && <button onClick={() => { setSelectedClientId(deal.clientId ?? null); setActiveTab('client'); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Карточка клиента</button>}
            <button onClick={onClose} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500"><X size={18} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 space-y-5">
          <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div><h3 className="font-bold text-slate-950">Воронка продаж</h3><p className="text-xs text-slate-500">Каждый шаг фиксирует дату начала, дедлайн, завершение, ответственного и исход.</p></div>
              <div className="text-xs text-slate-500">Шаг {Math.min(deal.currentStageIndex + 1, funnel.length)} из {funnel.length}</div>
            </div>
            <div className="flex overflow-x-auto pb-2">
              {funnel.map((s, idx) => (
                <div key={s.id + idx} className="flex items-center min-w-[150px]">
                  <div className={`rounded-xl border px-3 py-2 w-[132px] ${idx < deal.currentStageIndex ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : idx === deal.currentStageIndex ? 'bg-blue-700 border-blue-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                    <div className="text-xs font-bold">{s.name}</div>
                    <div className="text-[10px] opacity-75 mt-0.5">{s.role}</div>
                  </div>
                  {idx < funnel.length - 1 && <ChevronRight size={18} className="text-slate-300 mx-1" />}
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-5">
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-slate-950">Текущий этап: {stage?.name}</h3>
                  <p className="text-sm text-slate-500 mt-1">{stage?.description}</p>
                </div>
                <Badge tone={currentLog?.deadline === '24.04.2026 18:00' ? 'red' : 'orange'}>Дедлайн: {currentLog?.deadline}</Badge>
              </div>

              {validation.message && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex gap-2">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <div>{validation.message}</div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {fields.map(([key, label]) => (
                  <FieldInput key={key} label={label} value={String((form as any)[key] ?? '')} error={validation.missingFields.includes(key)} textarea={key === 'firstAssessment'} onChange={v => updateDealForm(deal.id, { [key]: v } as any)} />
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-3"><FileText size={16} className="text-blue-700" /><h4 className="font-semibold text-slate-900">Документы по сделке</h4></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {Object.keys(form.documents).map(doc => {
                    const error = validation.missingDocs.includes(doc);
                    return (
                      <label key={doc} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${error ? 'border-red-300 bg-red-50 text-red-800' : 'border-slate-200 bg-white text-slate-700'}`}>
                        <input type="checkbox" checked={!!form.documents[doc]} onChange={e => updateDocument(deal.id, doc, e.target.checked)} />
                        <span>{doc}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>

            <aside className="space-y-5">
              <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                <h3 className="font-bold text-slate-950 mb-1">Исход этапа</h3>
                <p className="text-xs text-slate-500 mb-3">Комментарий можно оставить пустым. На этапе «Лид» доступен только один успешный исход.</p>
                <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Комментарий к исходу — необязательно" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[72px] resize-none outline-none focus:border-blue-500" />
                <div className="mt-3 space-y-2">
                  {!isClosed && stage?.id === 'lead' && <button onClick={() => saveOutcome('success', stage.successLabel)} className="w-full rounded-xl border px-3 py-2 text-sm font-semibold border-emerald-300 bg-emerald-50 text-emerald-800">✅ {stage.successLabel}</button>}
                  {!isClosed && stage?.id !== 'lead' && (
                    <>
                      <button onClick={() => saveOutcome('success', stage.successLabel)} className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold ${outcomeStyles.success}`}>✅ {stage.successLabel}</button>
                      {stage.repeatLabel && <button onClick={() => saveOutcome('repeat', stage.repeatLabel ?? 'Повтор')} className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold ${outcomeStyles.repeat}`}>🔁 {stage.repeatLabel}</button>}
                      {stage.refusalLabel && <button onClick={() => saveOutcome('refusal', stage.refusalLabel ?? 'Отказ')} className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold ${outcomeStyles.refusal}`}>✕ {stage.refusalLabel}</button>}
                    </>
                  )}
                  {!isClosed && <button onClick={runValidation} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Проверить обязательные поля</button>}
                  {isClosed && <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-600">Задача закрыта. Финальный результат: {deal.lastResult}</div>}
                </div>
              </section>

              <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                <h3 className="font-bold text-slate-950 mb-3">Участники</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-slate-500">МП</span><b>{deal.responsible}</b></div>
                  <div className="flex justify-between gap-3"><span className="text-slate-500">СМ</span><b>{form.serviceManager || '—'}</b></div>
                  <div className="flex justify-between gap-3"><span className="text-slate-500">Куратор</span><b>{form.curator || deal.curator}</b></div>
                  <div className="flex justify-between gap-3"><span className="text-slate-500">Наблюдатель</span><b>{deal.observer}</b></div>
                </div>
              </section>
            </aside>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3"><ClipboardCheck size={16} className="text-blue-700" /><h3 className="font-bold text-slate-950">История шагов</h3></div>
              <div className="space-y-2">
                {deal.stageLogs.map((log, i) => (
                  <div key={`${log.stageId}-${i}`} className="rounded-xl border border-slate-200 p-3 text-sm">
                    <div className="flex items-start justify-between gap-3"><div className="font-semibold text-slate-900">{log.stageName}</div>{log.outcomeLabel && <Badge tone={log.outcome === 'success' ? 'green' : log.outcome === 'repeat' ? 'orange' : 'red'}>{log.outcomeLabel}</Badge>}</div>
                    <div className="mt-1 text-xs text-slate-500">Старт: {log.startDate} · Дедлайн: {log.deadline} · Ответственный: {log.responsible}</div>
                    {log.completedAt && <div className="text-xs text-slate-500">Завершение: {log.completedAt}</div>}
                    {log.comment && <div className="mt-2 text-xs text-slate-700 bg-slate-50 rounded-lg p-2">{log.comment}</div>}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3"><MessageSquare size={16} className="text-blue-700" /><h3 className="font-bold text-slate-950">История взаимодействий</h3></div>
              <div className="flex gap-2 mb-3">
                <input value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { addMessage(deal.id, message); setMessage(''); } }} className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500" placeholder="Добавить заметку в карточку…" />
                <button onClick={() => { addMessage(deal.id, message); setMessage(''); }} className="rounded-xl bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Добавить</button>
              </div>
              <div className="space-y-2 max-h-[340px] overflow-auto">
                {deal.timeline.map(event => (
                  <div key={event.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                    <div className="flex items-center justify-between gap-3"><b className="text-slate-900">{event.author}</b><span className="text-xs text-slate-400">{event.at}</span></div>
                    <div className="mt-1 text-slate-600">{event.text}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
      {assignmentOpen && <AssignmentModal deal={deal} onClose={() => setAssignmentOpen(false)} />}
    </div>
  );
}

function ClientPanel({ clientId, onClose }: { clientId: string; onClose: () => void }) {
  const { clients, deals, setSelectedDealId, setActiveTab } = useUnifiedCrm();
  const client = clients.find(c => c.id === clientId);
  if (!client) return null;
  const linkedDeals = deals.filter(d => d.clientId === client.id || d.clientName === client.name);
  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/30 flex justify-end">
      <div className="h-full w-full max-w-5xl bg-slate-50 shadow-2xl overflow-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between">
          <div><h2 className="text-xl font-bold text-slate-950">{client.name}</h2><p className="text-sm text-slate-500">{client.iinBin} · {client.phone} · {client.city}</p></div>
          <button onClick={onClose} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap gap-2 mb-4"><Badge tone="green">{client.status}</Badge><Badge tone="purple">{client.segment}</Badge><Badge tone="blue">МП: {client.manager}</Badge></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div><span className="text-slate-500">Email:</span> <b>{client.email}</b></div>
              <div><span className="text-slate-500">Город:</span> <b>{client.city}</b></div>
              <div><span className="text-slate-500">Телефон:</span> <b>{client.phone}</b></div>
              <div><span className="text-slate-500">ИИН/БИН:</span> <b>{client.iinBin}</b></div>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-slate-950 mb-3">Активные задачи и сделки</h3>
            <div className="space-y-3">{linkedDeals.map(deal => <button key={deal.id} onClick={() => { setSelectedDealId(deal.id); setActiveTab('task'); }} className="w-full rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50"><div className="font-semibold text-slate-900">{deal.title}</div><div className="text-xs text-slate-500">{deal.id} · {deal.product} · {statusLabels[deal.status]} · результат: {deal.lastResult}</div></button>)}{!linkedDeals.length && <div className="text-sm text-slate-400 border border-dashed rounded-xl p-6 text-center">Активных задач нет</div>}</div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-slate-950 mb-3">История договоров</h3>
            <table className="w-full text-sm"><thead className="text-xs uppercase text-slate-400 border-b"><tr><th className="text-left py-2">Договор</th><th className="text-left py-2">Продукт</th><th className="text-left py-2">Период</th><th className="text-left py-2">Премия</th><th className="text-left py-2">Статус</th></tr></thead><tbody>{client.policies.map(p => <tr key={p.number} className="border-b border-slate-100"><td className="py-2">{p.number}</td><td>{p.product}</td><td>{p.period}</td><td>{p.premium}</td><td>{p.status}</td></tr>)}</tbody></table>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-slate-950 mb-3">Страховые случаи</h3>
            {client.claims.length ? <table className="w-full text-sm"><tbody>{client.claims.map(c => <tr key={c.date} className="border-b border-slate-100"><td className="py-2">{c.date}</td><td>{c.product}</td><td>{c.payout}</td><td>{c.status}</td><td>{c.lossRatio}</td></tr>)}</tbody></table> : <div className="text-sm text-slate-400">Нет страховых случаев</div>}
          </section>
        </div>
      </div>
    </div>
  );
}

function UnifiedShell({ mode }: { mode: PageMode }) {
  const { selectedDeal, selectedDealId, setSelectedDealId, selectedClientId, setSelectedClientId, activeTab, toast } = useUnifiedCrm();
  return (
    <div className="min-h-full bg-slate-100">
      {mode === 'leads' && <LeadsBoard />}
      {mode === 'tasks' && <TasksBoard />}
      {mode === 'clients' && <ClientsBoard />}
      {selectedDeal && selectedDealId && activeTab === 'task' && <TaskPanel deal={selectedDeal} onClose={() => setSelectedDealId(null)} />}
      {selectedClientId && activeTab === 'client' && <ClientPanel clientId={selectedClientId} onClose={() => setSelectedClientId(null)} />}
      {toast && <div className="fixed bottom-5 right-5 z-[120] rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-2xl flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-300" />{toast}</div>}
    </div>
  );
}

export function UnifiedLeadsPage() { return <UnifiedShell mode="leads" />; }
export function UnifiedTasksPage() { return <UnifiedShell mode="tasks" />; }
export function UnifiedClientsPage() { return <UnifiedShell mode="clients" />; }
