// ── Parental Task data generator ─────────────────────────────────────────────
// Generates 60 realistic parental tasks with full step histories
import { FUNNEL_STEPS } from './funnelSteps';
import { clients, leads, MANAGERS, PRODUCTS, type ParentalTask, type StepRecord, type StepAttempt } from './mockData';

const TODAY = new Date(2026, 1, 20);

function relDate(daysOffset: number): string {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + daysOffset);
  return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
}
function parseDate(s: string): Date {
  const [dd,mm,yyyy] = s.split('.').map(Number);
  return new Date(yyyy, mm-1, dd);
}

// Main sales funnel + post-sale extension
const SALES_FUNNEL    = ['S21','S22','S31','S32','S33','S33A','S34','S41','S42','S43','S44'];
const POSTSALE_FUNNEL = ['S51','S51P','S52','S53'];

// Step code → task action type for dashboard task card
const STEP_TASK_TYPE: Record<string, string> = {
  S21: 'Звонок', S22: 'Звонок',     S31: 'Звонок',
  S32: 'Встреча', S33: 'Расчёт',    S33A: 'Расчёт',
  S34: 'Оформление', S41: 'Оформление', S42: 'Оформление',
  S43: 'Оформление', S44: 'Офо��мление',
  S51: 'Звонок', S51P: 'Продление', S52: 'Продление', S53: 'Звонок',
};
const TASK_TIMES = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','13:00','14:00','15:00','15:30','16:00','17:00'];

// Steps that can self-loop (orange → same code)
const SELF_LOOP_STEPS = new Set(['S21','S22','S31','S32','S34','S41','S42','S43','S44','S51P','S53','S24']);

const STEP_COMMENTS: Record<string, string[]> = {
  S21: ['Дозвонился, клиент заинтересован', 'Оставил сообщение, жду ответа', 'Клиент перезвонит в пятницу'],
  S22: ['Квалифицирован как целевой', 'Потребность подтверждена, переводим к МП', 'Уточнил бюджет — в рамках'],
  S31: ['Встреча назначена на среду', 'Первый контакт успешен, клиент позитивен', 'Готов к консультации на следующей неделе'],
  S32: ['Консультация прошла хорошо, готов к КП', 'Все вопросы закрыты, клиент ждёт расчёт', 'Клиент попросил время до пятницы'],
  S33: ['КП принято, условия устраивают', 'Клиент просит небольшую скидку 5–8%', 'Возражение по сроку, прорабатываем'],
  S33A: ['Клиент согласен с условиями КП', 'Клиент просит небольшую скидку 5–8%', 'Возражение по сроку, прорабатываем'],
  S34: ['Пакет документов получен полностью', 'Ожидаем подпись директора, задержка 2 дня', 'Документы в проверке'],
  S41: ['Документы проверены, всё ок', 'Запрошены доп. документы по объекту', 'Всё принято, передаём андеррайтерам'],
  S42: ['Андеррайтеры согласовали', 'Требуется уточнение по объекту страхования', 'ЛС одобрено, переходим к договору'],
  S43: ['Договор согласован обеими сторонами', 'Внесены правки, ждём финальную версию', 'Договор готов к подписанию'],
  S44: ['Оплата получена, сделка закрыта!', 'Счёт выставлен, ждём оплату 1–2 дня', 'Задержка со стороны банка'],
  S51: ['Клиент доволен сервисом', 'Плановый контакт выполнен, всё хорошо', 'Получена положительная обратная связь'],
  S51P: ['Клиент доволен сервисом', 'Плановый контакт выполнен, всё хорошо', 'Получена положительная обратная связь'],
  S52: ['Клиент подтвердил продление', 'Обсудили условия, небольшой апселл', 'Продление оформлено на тех же условиях'],
  S53: ['Клиент доволен сервисом', 'Плановый контакт выполнен, всё хорошо', 'Получена положительная обратная связь'],
};

// Retry comments per step — realistic descriptions of failed/partial attempts
const RETRY_COMMENTS: Record<string, string[]> = {
  S21: ['Телефон недоступен, оставил сообщение', 'Клиент сбросил звонок', 'Автоответчик, перезвоню позже', 'Занята линия'],
  S22: ['Клиент попросил перезвонить через неделю', 'Не смог дать ответ, думает', 'Уточняет бюджет с партнёром'],
  S31: ['Не берёт трубку, отправил SMS', 'Клиент на встрече, перенёс на завтра', 'Недозвон, оставил голосовое'],
  S32: ['Клиент перенёс встречу на следующую неделю', 'Форс-мажор, встреча отменена', 'Попросил время для изучения условий'],
  S34: ['Ждём подпись от юридического отдела', 'Документы ещё на согласовании', 'Бухгалтер в отпуске, задержка'],
  S41: ['Запрошена доверенность', 'Нужна копия техпаспорта', 'Отправлен запрос на доп. документы'],
  S42: ['Андеррайтер запросил оценку', 'Доработка расчёта по тарифу', 'Нужна экспертиза объекта'],
  S43: ['Юрист клиента вносит правки', 'Правка по пункту 4.3 договора', 'Клиент не согласен с условием расторжения'],
  S44: ['Ждём поступление средств', 'Платёж завис на стороне банка', 'Задержка из-за выходных'],
};

function comment(code: string, seed: number) {
  const pool = STEP_COMMENTS[code] ?? ['Выполнено'];
  return pool[Math.abs(seed) % pool.length];
}
function retryComment(code: string, seed: number) {
  const pool = RETRY_COMMENTS[code] ?? ['Повтор — без результата'];
  return pool[Math.abs(seed) % pool.length];
}

/** Build retry attempt records for a step that eventually succeeded */
function buildRetries(code: string, numRetries: number, daysAgo: number, n: number, i: number): StepAttempt[] {
  if (numRetries === 0 || !SELF_LOOP_STEPS.has(code)) return [];
  const fs = FUNNEL_STEPS[code];
  if (!fs) return [];
  const orangeOutcome = fs.outcomes.find(o => o.color === 'orange' && o.nextCode === code);
  if (!orangeOutcome) return [];

  const attempts: StepAttempt[] = [];
  for (let r = 0; r < numRetries; r++) {
    // Spread attempts evenly before the step's done date
    const attemptOffset = -(daysAgo + (numRetries - r) * 2 + 2);
    const nextOffset = attemptOffset + 2;
    attempts.push({
      date:         relDate(attemptOffset),
      outcome:      orangeOutcome.title,
      outcomeColor: 'orange',
      nextDate:     relDate(nextOffset),
      comment:      retryComment(code, n + i + r),
    });
  }
  return attempts;
}

function genTask(idx: number, clientEnt: (typeof clients)[0] | null, leadEnt: (typeof leads)[0] | null): ParentalTask {
  const n = idx + 1;
  const product  = PRODUCTS[n % PRODUCTS.length];
  const priority = (['high','medium','low'] as const)[n % 3];
  const manager  = MANAGERS[n % MANAGERS.length];

  const useClient   = clientEnt !== null;
  const usePostSale = useClient && (n % 5 === 0);
  const FUNNEL = usePostSale ? POSTSALE_FUNNEL : SALES_FUNNEL;

  const entityName = clientEnt?.name ?? leadEnt?.name ?? '—';

  const doneSoFar  = (n * 3 + idx) % FUNNEL.length;
  const currentIdx = doneSoFar;

  const steps: StepRecord[] = FUNNEL.map((code, i) => {
    const fs = FUNNEL_STEPS[code];
    if (!fs) return null as unknown as StepRecord;

    if (i < currentIdx) {
      // Completed step — mostly success (green), occasional non-green
      const ocIdx = ((n + i) % 5 === 0) ? 1 : 0;
      const oc = fs.outcomes[Math.min(ocIdx, fs.outcomes.length - 1)];
      const daysAgo = (currentIdx - i) * 5 + 3;

      // Deterministically decide how many retry attempts this step had before completing
      // ~40% of self-loop steps get 1 retry, ~20% get 2, ~5% get 3
      const retryChance = (n * 7 + i * 13) % 10;
      const numRetries = SELF_LOOP_STEPS.has(code)
        ? retryChance <= 1 ? 3
        : retryChance <= 3 ? 2
        : retryChance <= 6 ? 1
        : 0
        : 0;

      const retries = buildRetries(code, numRetries, daysAgo, n, i);

      return {
        code, label: fs.label, shortLabel: fs.shortLabel, role: fs.role, phase: fs.phase,
        startDate: relDate(-daysAgo - 4 - numRetries * 2), // pushed earlier to account for retries
        doneDate:  relDate(-daysAgo),
        deadline:  relDate(-daysAgo + 2),
        outcome: oc.title, outcomeColor: oc.color, nextCode: oc.nextCode,
        comment: comment(code, n + i),
        status: 'done',
        retries: retries.length > 0 ? retries : undefined,
      };
    } else if (i === currentIdx) {
      // Active step — some have accumulated retries in progress
      const dlDays = ((n * 7 + idx * 3) % 14) - 3;

      // Active step retries (already logged attempts before current session)
      const activeRetryChance = (n * 11 + i * 7) % 10;
      const numActiveRetries = SELF_LOOP_STEPS.has(code)
        ? activeRetryChance <= 2 ? 2
        : activeRetryChance <= 5 ? 1
        : 0
        : 0;
      const activeRetries = buildRetries(code, numActiveRetries, 3, n + 100, i);

      return {
        code, label: fs.label, shortLabel: fs.shortLabel, role: fs.role, phase: fs.phase,
        startDate: relDate(-3 - numActiveRetries * 2), doneDate: null,
        deadline: relDate(dlDays),
        outcome: null, outcomeColor: null, nextCode: null,
        comment: comment(code, n),
        status: 'active',
        retries: activeRetries.length > 0 ? activeRetries : undefined,
      };
    } else {
      return {
        code, label: fs.label, shortLabel: fs.shortLabel, role: fs.role, phase: fs.phase,
        startDate: null, doneDate: null, deadline: null,
        outcome: null, outcomeColor: null, nextCode: null,
        comment: '', status: 'pending',
      };
    }
  }).filter(Boolean);

  const active  = steps[currentIdx];
  const overdue = active.deadline ? parseDate(active.deadline) < TODAY : false;

  const linkedAmount = clientEnt?.amount ?? leadEnt?.amount;
  const taskType = STEP_TASK_TYPE[active.code] ?? 'Звонок';
  const taskTime = overdue ? 'вчера' : TASK_TIMES[(n * 3 + idx) % TASK_TIMES.length];

  return {
    id:   `PT-${String(n).padStart(4,'0')}`,
    name: `${product} — ${entityName}`,
    product, priority, manager,
    linkedClientId:   clientEnt?.id,
    linkedClientName: clientEnt?.name,
    linkedLeadId:     leadEnt?.id,
    linkedLeadName:   leadEnt?.name,
    currentStepCode:  active.code,
    currentStepLabel: active.label,
    currentStepPhase: active.phase,
    deadline:  active.deadline ?? relDate(5),
    overdue,
    steps,
    comment: active.comment,
    createdAt: relDate(-(15 + (n % 30))),
    status: 'active',
    taskType,
    taskTime,
    linkedAmount,
  };
}

export const parentalTasks: ParentalTask[] = [
  // One task per client (covers all 57 clients)
  ...clients.map((c, i) => genTask(i, c, null)),
  // One task per lead (covers all 108 leads)
  ...leads.map((l, i) => genTask(clients.length + i, null, l)),
];