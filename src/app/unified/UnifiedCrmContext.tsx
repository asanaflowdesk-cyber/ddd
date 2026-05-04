import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { Deal, DealForm, DealStatus, OutcomeType, StageLog, TimelineEvent, getFunnel, initialClients, initialDeals, managers, serviceManagers, curators } from './unifiedCrmData';

type ValidationResult = { ok: boolean; missingFields: string[]; missingDocs: string[]; message?: string };

type Ctx = {
  deals: Deal[];
  clients: typeof initialClients;
  selectedDealId: string | null;
  setSelectedDealId: (id: string | null) => void;
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;
  activeTab: 'task' | 'client';
  setActiveTab: (tab: 'task' | 'client') => void;
  toast: string | null;
  clearToast: () => void;
  managers: string[];
  serviceManagers: string[];
  curators: string[];
  selectedDeal: Deal | null;
  takeDeal: (id: string) => void;
  assignDeal: (id: string, manager: string, serviceManager?: string, curator?: string) => void;
  updateDealForm: (id: string, patch: Partial<DealForm>) => void;
  updateDocument: (id: string, doc: string, checked: boolean) => void;
  applyOutcome: (id: string, outcome: OutcomeType, label: string, comment?: string) => ValidationResult;
  addMessage: (id: string, text: string, author?: string) => void;
  validateCurrentStage: (deal: Deal) => ValidationResult;
};

const UnifiedCrmContext = createContext<Ctx | null>(null);

const fieldLabels: Record<string, string> = {
  iinBin: 'ИИН/БИН', contactName: 'Контактное лицо', phone: 'Телефон', city: 'Город', product: 'Продукт', object: 'Объект страхования', amount: 'Сумма', insuranceTerm: 'Срок страхования', firstAssessment: 'Первичная оценка',
};

function now() {
  return '24.04.2026 ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function addDaysLabel(days: number) {
  const d = new Date(2026, 3, 24 + days);
  return d.toLocaleDateString('ru-RU');
}

function buildEvent(text: string, type: TimelineEvent['type'], author = 'Система'): TimelineEvent {
  return { id: `EV-${Date.now()}-${Math.random().toString(16).slice(2)}`, at: now(), author, text, type };
}

function nextLog(deal: Deal, nextIndex: number, responsible: string): StageLog {
  const stage = getFunnel(deal)[nextIndex];
  return { stageId: stage.id, stageName: stage.name, startDate: now(), deadline: addDaysLabel(nextIndex + 2), responsible };
}

export function UnifiedCrmProvider({ children }: { children: ReactNode }) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'task' | 'client'>('task');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const selectedDeal = useMemo(() => deals.find(d => d.id === selectedDealId) ?? null, [deals, selectedDealId]);

  const validateCurrentStage = (deal: Deal): ValidationResult => {
    const stage = getFunnel(deal)[deal.currentStageIndex];
    if (!stage) return { ok: true, missingFields: [], missingDocs: [] };
    const missingFields = (stage.requiredFields ?? []).filter(key => !String((deal.form as any)[key] ?? '').trim());
    const missingDocs = (stage.requiredDocs ?? []).filter(doc => !deal.form.documents[doc]);
    return {
      ok: missingFields.length === 0 && missingDocs.length === 0,
      missingFields,
      missingDocs,
      message: missingFields.length || missingDocs.length ? `Заполните обязательные поля: ${missingFields.map(f => fieldLabels[f] ?? f).join(', ')}${missingDocs.length ? `. Документы: ${missingDocs.join(', ')}` : ''}` : undefined,
    };
  };

  const takeDeal = (id: string) => {
    setDeals(prev => prev.map(deal => {
      if (deal.id !== id) return deal;
      const manager = deal.responsible === 'Не назначен' ? 'Алибек М.' : deal.responsible;
      return {
        ...deal,
        status: 'in_work',
        responsible: manager,
        form: { ...deal.form, manager, serviceManager: deal.form.serviceManager || 'Сервис-менеджер А.', curator: deal.form.curator || deal.curator },
        lastResult: 'Принят в работу. Ожидает фиксации исхода этапа «Лид».',
        stageLogs: deal.stageLogs.map((l, i) => i === deal.stageLogs.length - 1 ? { ...l, responsible: manager } : l),
        timeline: [buildEvent(`Лид взят в работу. Ответственный: ${manager}.`, 'assignment', manager), ...deal.timeline],
      };
    }));
    setSelectedDealId(id);
    setActiveTab('task');
    showToast('Лид перенесён в «В работе» и открыт как задача');
  };

  const assignDeal = (id: string, manager: string, serviceManager = 'Сервис-менеджер А.', curator = 'Мазитова С.') => {
    setDeals(prev => prev.map(deal => {
      if (deal.id !== id) return deal;
      return {
        ...deal,
        status: 'in_work',
        responsible: manager,
        curator,
        form: { ...deal.form, manager, serviceManager, curator },
        lastResult: `Назначен МП: ${manager}`,
        stageLogs: deal.stageLogs.map((l, i) => i === deal.stageLogs.length - 1 ? { ...l, responsible: manager } : l),
        timeline: [buildEvent(`Назначены участники: МП — ${manager}, СМ — ${serviceManager}, куратор — ${curator}. Лид переведён в работу.`, 'assignment', manager), ...deal.timeline],
      };
    }));
    setSelectedDealId(id);
    setActiveTab('task');
    showToast('Назначение сохранено и перенесено во все разделы');
  };

  const updateDealForm = (id: string, patch: Partial<DealForm>) => {
    setDeals(prev => prev.map(deal => deal.id === id ? {
      ...deal,
      form: { ...deal.form, ...patch },
      responsible: patch.manager ?? deal.responsible,
      lastResult: patch.firstAssessment ? `Первичная оценка: ${patch.firstAssessment}` : deal.lastResult,
      timeline: [buildEvent('Обновлены данные карточки задачи.', 'edit', deal.responsible || 'МП'), ...deal.timeline],
    } : deal));
  };

  const updateDocument = (id: string, doc: string, checked: boolean) => {
    setDeals(prev => prev.map(deal => deal.id === id ? {
      ...deal,
      form: { ...deal.form, documents: { ...deal.form.documents, [doc]: checked } },
      timeline: [buildEvent(`${checked ? 'Получен' : 'Снят'} документ: ${doc}.`, 'edit', deal.responsible || 'МП'), ...deal.timeline],
    } : deal));
  };

  const applyOutcome = (id: string, outcome: OutcomeType, label: string, comment = ''): ValidationResult => {
    const deal = deals.find(d => d.id === id);
    if (!deal) return { ok: false, missingFields: [], missingDocs: [], message: 'Задача не найдена' };

    const funnel = getFunnel(deal);
    const stage = funnel[deal.currentStageIndex];
    const validation = outcome === 'success' && stage.id !== 'lead' ? validateCurrentStage(deal) : { ok: true, missingFields: [], missingDocs: [] };
    if (!validation.ok) {
      showToast('Переход заблокирован: заполните обязательные поля и документы');
      return validation;
    }

    setDeals(prev => prev.map(current => {
      if (current.id !== id) return current;
      const currentFunnel = getFunnel(current);
      const currentStage = currentFunnel[current.currentStageIndex];
      const completedLog = current.stageLogs.map((log, index) => index === current.stageLogs.length - 1 ? {
        ...log,
        completedAt: now(),
        outcome,
        outcomeLabel: label,
        comment,
      } : log);

      if (outcome === 'repeat') {
        return {
          ...current,
          lastResult: label,
          stageLogs: [...completedLog, nextLog(current, current.currentStageIndex, current.responsible)],
          timeline: [buildEvent(`Исход этапа «${currentStage.name}»: ${label}${comment ? ` — ${comment}` : ''}`, 'outcome', current.responsible), ...current.timeline],
        };
      }

      if (outcome === 'refusal' || outcome === 'duplicate') {
        const status: DealStatus = outcome === 'duplicate' ? 'duplicate' : 'closed_lost';
        return {
          ...current,
          status,
          lastResult: label,
          stageLogs: completedLog,
          timeline: [buildEvent(`Сделка закрыта. Исход: ${label}${comment ? ` — ${comment}` : ''}`, 'outcome', current.responsible), ...current.timeline],
        };
      }

      const nextIndex = current.currentStageIndex + 1;
      if (nextIndex >= currentFunnel.length) {
        return {
          ...current,
          status: 'closed_won',
          lastResult: label || 'Сделка закрыта',
          stageLogs: completedLog,
          timeline: [buildEvent(`Финальный исход: ${label || 'Сделка закрыта'}${comment ? ` — ${comment}` : ''}`, 'outcome', current.responsible), ...current.timeline],
        };
      }

      const next = currentFunnel[nextIndex];
      return {
        ...current,
        status: 'in_work',
        currentStageIndex: nextIndex,
        lastResult: label,
        stageLogs: [...completedLog, nextLog(current, nextIndex, current.responsible)],
        timeline: [buildEvent(`Исход этапа «${currentStage.name}»: ${label}. Следующий этап: «${next.name}».${comment ? ` Комментарий: ${comment}` : ''}`, 'outcome', current.responsible), ...current.timeline],
      };
    }));
    showToast('Исход зафиксирован и перенесён во все разделы');
    return { ok: true, missingFields: [], missingDocs: [] };
  };

  const addMessage = (id: string, text: string, author = 'Алибек М.') => {
    if (!text.trim()) return;
    setDeals(prev => prev.map(deal => deal.id === id ? { ...deal, timeline: [buildEvent(text, 'message', author), ...deal.timeline] } : deal));
    showToast('Комментарий добавлен в историю задачи');
  };

  const value: Ctx = {
    deals,
    clients: initialClients,
    selectedDealId,
    setSelectedDealId,
    selectedClientId,
    setSelectedClientId,
    activeTab,
    setActiveTab,
    toast,
    clearToast: () => setToast(null),
    managers,
    serviceManagers,
    curators,
    selectedDeal,
    takeDeal,
    assignDeal,
    updateDealForm,
    updateDocument,
    applyOutcome,
    addMessage,
    validateCurrentStage,
  };

  return <UnifiedCrmContext.Provider value={value}>{children}</UnifiedCrmContext.Provider>;
}

export function useUnifiedCrm() {
  const ctx = useContext(UnifiedCrmContext);
  if (!ctx) throw new Error('useUnifiedCrm must be used inside UnifiedCrmProvider');
  return ctx;
}

export { fieldLabels };
