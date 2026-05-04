// ── Sales-funnel step definitions (mirrors sales-funnel-flowchart.html) ────────

export interface FunnelOutcome {
  color: 'green' | 'orange' | 'red';
  title: string;          // what happened
  nextLabel: string;      // label for the next task / action
  nextCode: string;       // step code that follows
}

export interface FunnelStep {
  code: string;
  label: string;          // e.g. "3.1 Первый контакт МП"
  shortLabel: string;     // used in "Шаг X / Y" pill
  role: string;
  phase: 'lead' | 'sales' | 'service' | 'aftercare';
  outcomes: FunnelOutcome[];
}

export const FUNNEL_STEPS: Record<string, FunnelStep> = {
  S11: {
    code: 'S11', label: '1.1 Получение лида', shortLabel: '1.1', role: 'Маркетинг', phase: 'lead',
    outcomes: [
      { color: 'green',  title: 'Горячий лид — передать менеджеру',  nextLabel: '3.1 Первый контакт МП',     nextCode: 'S31' },
      { color: 'orange', title: 'Холодный — первый контакт',          nextLabel: '2.1 Первый контакт',        nextCode: 'S21' },
      { color: 'red',    title: 'Дубликат / Спам — закрыть',          nextLabel: 'Лид закрыт (дубль)',        nextCode: 'END_DUP' },
    ],
  },
  S21: {
    code: 'S21', label: '2.1 Первый контакт', shortLabel: '2.1', role: 'Лидоруб', phase: 'lead',
    outcomes: [
      { color: 'green',  title: 'Дозвонился — переход к квалификации', nextLabel: '2.2 Квалификация',          nextCode: 'S22' },
      { color: 'orange', title: 'Недозвон — назначить перезвон',        nextLabel: 'Повторный звонок',          nextCode: 'S21' },
      { color: 'red',    title: 'Отказ от общения — архив',             nextLabel: 'Архивный лид',              nextCode: 'END_ARCH' },
    ],
  },
  S22: {
    code: 'S22', label: '2.2 Квалификация', shortLabel: '2.2', role: 'Лидоруб', phase: 'lead',
    outcomes: [
      { color: 'green',  title: 'Целевой — передать МП',               nextLabel: '3.1 Первый контакт МП',    nextCode: 'S31' },
      { color: 'orange', title: 'Тайм-аут — повторить квалификацию',   nextLabel: 'Повторная квалификация',    nextCode: 'S22' },
      { color: 'red',    title: 'Нецелевой — закрыть лид',             nextLabel: 'Нецелевой лид',             nextCode: 'END_NT' },
    ],
  },
  S31: {
    code: 'S31', label: '3.1 Первый контакт МП', shortLabel: '3.1', role: 'МП', phase: 'sales',
    outcomes: [
      { color: 'green',  title: 'Контакт + встреча назначена',          nextLabel: '3.2 Консультация',          nextCode: 'S32' },
      { color: 'orange', title: 'Недозвон — перезвонить',               nextLabel: 'Повторный звонок',          nextCode: 'S31' },
      { color: 'red',    title: 'Отказ клиента',                        nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S32: {
    code: 'S32', label: '3.2 Консультация', shortLabel: '3.2', role: 'МП', phase: 'sales',
    outcomes: [
      { color: 'green',  title: 'Готов к КП — подготовить и отправить', nextLabel: '3.3 КП и реакция',         nextCode: 'S33' },
      { color: 'orange', title: 'Перенести консультацию',               nextLabel: 'Перенос встречи',           nextCode: 'S32' },
      { color: 'red',    title: 'Отказ клиента',                        nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S33: {
    code: 'S33', label: '3.3 КП и реакция', shortLabel: '3.3', role: 'МП', phase: 'sales',
    outcomes: [
      { color: 'green',  title: 'Согласен с условиями',                 nextLabel: '3.4 Согласие и документы', nextCode: 'S34' },
      { color: 'orange', title: 'Возражение — работа с возражением',    nextLabel: '3.3A Работа с возражением', nextCode: 'S33A' },
      { color: 'red',    title: 'Без ответа — архив',                   nextLabel: 'Архивный лид',              nextCode: 'END_ARCH' },
    ],
  },
  S33A: {
    code: 'S33A', label: '3.3A Работа с возражением', shortLabel: '3.3A', role: 'МП', phase: 'sales',
    outcomes: [
      { color: 'green',  title: 'Возражение снято',                     nextLabel: '3.3 КП и реакция',         nextCode: 'S33' },
      { color: 'orange', title: 'Думает — новое КП',                    nextLabel: 'Повторная работа с КП',     nextCode: 'S33' },
      { color: 'red',    title: 'Категорический отказ',                  nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S34: {
    code: 'S34', label: '3.4 Согласие и документы', shortLabel: '3.4', role: 'МП', phase: 'sales',
    outcomes: [
      { color: 'green',  title: 'Пакет документов полный',              nextLabel: '4.1 Принят в оформление',  nextCode: 'S41' },
      { color: 'orange', title: 'Задержка — ожидание документов',       nextLabel: 'Напомнить о документах',    nextCode: 'S34' },
      { color: 'red',    title: 'Отказ в последний момент',             nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S41: {
    code: 'S41', label: '4.1 Принят в оформление', shortLabel: '4.1', role: 'Сервис-менеджер', phase: 'service',
    outcomes: [
      { color: 'green',  title: 'Документы проверены — всё ок',         nextLabel: '4.2 ЛС и андеррайтеры',    nextCode: 'S42' },
      { color: 'orange', title: 'Не хватает документов',                nextLabel: 'Запросить документы',       nextCode: 'S41' },
      { color: 'red',    title: 'Нестыковка — вернуть МП',              nextLabel: '3.4 Согласие и документы', nextCode: 'S34' },
    ],
  },
  S42: {
    code: 'S42', label: '4.2 ЛС и андеррайтеры', shortLabel: '4.2', role: 'Сервис-менеджер', phase: 'service',
    outcomes: [
      { color: 'green',  title: 'Согласовано андеррайтерами',           nextLabel: '4.3 Договор',               nextCode: 'S43' },
      { color: 'orange', title: 'Требуется доработка',                  nextLabel: 'Повторное согласование',    nextCode: 'S42' },
      { color: 'red',    title: 'Отказ страховой компании',             nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S43: {
    code: 'S43', label: '4.3 Договор', shortLabel: '4.3', role: 'Сервис-менеджер', phase: 'service',
    outcomes: [
      { color: 'green',  title: 'Договор согласован',                   nextLabel: '4.4 Подписание и оплата',  nextCode: 'S44' },
      { color: 'orange', title: 'Требуются правки',                     nextLabel: 'Доработка договора',        nextCode: 'S43' },
      { color: 'red',    title: 'Срок > 5 дней — эскалация руководителю', nextLabel: 'Эскалация',              nextCode: 'ESC' },
    ],
  },
  S44: {
    code: 'S44', label: '4.4 Подписание и оплата', shortLabel: '4.4', role: 'Сервис-менеджер', phase: 'service',
    outcomes: [
      { color: 'green',  title: 'Оплата получена — сделка закрыта',     nextLabel: '✅ Сделка закрыта (L-10)',  nextCode: 'END_OK' },
      { color: 'orange', title: 'Задержка оплаты',                      nextLabel: 'Напомнить об оплате',       nextCode: 'S44' },
      { color: 'red',    title: 'Отказ от оплаты',                      nextLabel: 'Потерянный лид',            nextCode: 'END_LOST' },
    ],
  },
  S51: {
    code: 'S51', label: '5.1 Сопровождение', shortLabel: '5.1', role: 'МП', phase: 'aftercare',
    outcomes: [
      { color: 'green',  title: 'Клиент доволен — к продлению',         nextLabel: '5.2 Продление и развитие', nextCode: 'S52' },
      { color: 'orange', title: 'Выявлена проблема',                    nextLabel: '5.1P Решение проблемы',     nextCode: 'S51P' },
      { color: 'red',    title: 'Риск оттока — удержание',              nextLabel: '5.3 Удержание',             nextCode: 'S53' },
    ],
  },
  S51P: {
    code: 'S51P', label: '5.1P Решение проблемы', shortLabel: '5.1P', role: 'МП', phase: 'aftercare',
    outcomes: [
      { color: 'green',  title: 'Проблема решена',                      nextLabel: '5.1 Сопровождение',        nextCode: 'S51' },
      { color: 'orange', title: 'Частично решено',                      nextLabel: 'Продолжить работу',         nextCode: 'S51P' },
      { color: 'red',    title: 'Клиент недоволен',                     nextLabel: '5.3 Удержание',             nextCode: 'S53' },
    ],
  },
  S52: {
    code: 'S52', label: '5.2 Продление и развитие', shortLabel: '5.2', role: 'МП', phase: 'aftercare',
    outcomes: [
      { color: 'green',  title: 'Продление подтверждено',               nextLabel: '5.1 Сопровождение',        nextCode: 'S51' },
      { color: 'orange', title: 'Апселл — новый продукт',               nextLabel: '3.2 Консультация',          nextCode: 'S32' },
      { color: 'red',    title: 'Отказ от продления',                   nextLabel: 'Реактивация 6 мес',         nextCode: 'S24' },
    ],
  },
  S53: {
    code: 'S53', label: '5.3 Удержание', shortLabel: '5.3', role: 'МП', phase: 'aftercare',
    outcomes: [
      { color: 'green',  title: 'Клиент удержан',                       nextLabel: '5.1 Сопровождение',        nextCode: 'S51' },
      { color: 'orange', title: 'Частичное удержание',                  nextLabel: 'Повторная попытка',         nextCode: 'S53' },
      { color: 'red',    title: 'Клиент не удержан',                    nextLabel: 'Реактивация 6 мес',         nextCode: 'S24' },
    ],
  },
  S24: {
    code: 'S24', label: 'Реактивация 6 мес', shortLabel: 'R6', role: 'МП', phase: 'aftercare',
    outcomes: [
      { color: 'green',  title: 'Реактивирован — в воронку',            nextLabel: '2.2 Квалификация',          nextCode: 'S22' },
      { color: 'orange', title: 'Не актуально — ожидание',              nextLabel: 'Повторная реактивация',     nextCode: 'S24' },
      { color: 'red',    title: 'Окончательный отказ — архив',          nextLabel: 'Архивный лид',              nextCode: 'END_ARCH' },
    ],
  },
};

// ── Map task.type → funnel step code ─────────────────────────────────────────
export const TASK_TYPE_TO_STEP: Record<string, string> = {
  'Звонок':              'S31',
  'Встреча':             'S32',
  'Email':               'S33',
  'Расчёт':              'S33',
  'Оформление':          'S34',
  'Продление':           'S52',
  'Другое':              'S51',
};

// Map lead stage → funnel step
export const STAGE_TO_STEP: Record<string, string> = {
  'Входящий поток':      'S11',
  'Квалификация':        'S22',
  'Работа с клиентом':   'S32',
  'Возражения':          'S33A',
  'Оформление сделки':   'S34',
  'Постпродажа':         'S51',
};

export function getStepForTask(taskType: string, stage?: string): FunnelStep {
  const code = TASK_TYPE_TO_STEP[taskType] ?? (stage ? STAGE_TO_STEP[stage] : undefined) ?? 'S31';
  return FUNNEL_STEPS[code] ?? FUNNEL_STEPS['S31'];
}

// Total funnel steps in order (for "Шаг X / Y" display)
export const FUNNEL_STEP_ORDER = [
  'S11','S21','S22','S31','S32','S33','S33A','S34',
  'S41','S42','S43','S44','S51','S51P','S52','S53','S24',
];
export const FUNNEL_TOTAL = FUNNEL_STEP_ORDER.length;
