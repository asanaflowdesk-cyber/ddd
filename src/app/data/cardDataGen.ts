// ── Deterministic card-data generator ────────────────────────────────────────
// Given an entity id like "CLT-0042" or "LID-0017", produces consistent but
// realistically varied supplementary data so every detail panel looks unique.

const idNum = (id: string) => parseInt(id.replace(/\D/g, '')) || 1;

// Simple LCG – always returns 0-based index < mod
const rng = (seed: number, mod: number) =>
  Math.abs(((seed * 1664525 + 1013904223) | 0)) % mod;

const pick = <T>(arr: readonly T[], seed: number): T => arr[rng(seed, arr.length)];

// ── Addresses per city ────────────────────────────────────────────────────────
const STREETS: Record<string, string[]> = {
  'Алматы':              ['ул. Абая', 'пр. Достык', 'ул. Тимирязева', 'пр. Назарбаева', 'ул. Фурманова', 'мкр. Самал-2'],
  'Астана':              ['пр. Республики', 'ул. Сарыарка', 'ул. Қабанбай батыра', 'пр. Мангилик Ел', 'ул. Иманова'],
  'Шымкент':             ['пр. Аль-Фараби', 'ул. Байтурсынова', 'пр. Республики', 'ул. Желтоқсан'],
  'Атырау':              ['пр. Азаттық', 'ул. Сатпаева', 'ул. Молдагулова'],
  'Усть-Каменогорск':    ['пр. Независимости', 'ул. Ворошилова', 'ул. Орджоникидзе'],
  'Актобе':              ['пр. Абилкайыр хана', 'ул. Алматинская', 'ул. Некрасова'],
  'Костанай':            ['пр. Аль-Фараби', 'ул. Тарана', 'ул. Баймагамбетова'],
  'Павлодар':            ['ул. Академика Сатпаева', 'пр. Казыбек Би', 'ул. Ленина'],
  'Актау':               ['мкр. 14', 'мкр. 9', 'пр. Нурсая'],
  'Семей':               ['ул. Шакарима', 'пр. Ауэзова', 'ул. Абая'],
};
const DEFAULT_STREETS = ['ул. Центральная', 'пр. Независимости', 'ул. Абая'];

export const genAddress = (city: string, seed: number) => {
  const streets = STREETS[city] || DEFAULT_STREETS;
  const street = pick(streets, seed);
  const num = (rng(seed * 7, 150) + 1);
  const apt = rng(seed * 13, 2) === 0 ? `, оф. ${rng(seed * 19, 99) + 1}` : '';
  return `г. ${city}, ${street} ${num}${apt}`;
};

// ── Creation dates ────────────────────────────────────────────────────────────
const MONTHS_BACK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 24];
export const genCreatedDate = (id: string): string => {
  const n = idNum(id);
  const monthsAgo = MONTHS_BACK[rng(n, MONTHS_BACK.length)];
  const d = new Date(2026, 1, 20); // demo today
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(rng(n * 3, 28) + 1);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};

export const genCreatedDateTime = (id: string): string => {
  const h = rng(idNum(id) * 11, 9) + 9;   // 09–17
  const m = rng(idNum(id) * 7, 12) * 5;    // 00,05,10…55
  return `${genCreatedDate(id)} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

// ── IIN generation (dummy, structurally plausible) ───────────────────────────
export const genIIN = (id: string): string => {
  const n = idNum(id);
  const yy = String(60 + rng(n, 36)).padStart(2, '0');
  const mm = String(rng(n * 3, 12) + 1).padStart(2, '0');
  const dd = String(rng(n * 7, 28) + 1).padStart(2, '0');
  const tail = String(rng(n * 13, 900000)).padStart(6, '0');
  return `${yy}${mm}${dd}${tail}`;
};

// ── Contact channels ──────────────────────────────────────────────────────────
const MESSENGERS = ['WhatsApp', 'Telegram', 'Viber', 'WhatsApp', 'Telegram'] as const;
export const genMessenger = (source: string, id: string): string => {
  if (source === 'WhatsApp') return 'WhatsApp';
  if (source === 'Соцсети')  return 'Telegram';
  return pick(MESSENGERS, idNum(id));
};

// ── Cities for leads ──────────────────────────────────────────────────────────
const LEAD_CITIES = ['Алматы', 'Алматы', 'Алматы', 'Астана', 'Астана', 'Шымкент', 'Атырау', 'Павлодар', 'Актобе', 'Костанай'] as const;
export const genCity = (id: string): string => pick(LEAD_CITIES, idNum(id));

// ── Policy generation for clients ────────────────────────────────────────────
const POLICY_PRODUCTS = ['КАСКО', 'ОСАГО', 'ДМС', 'Страхование жизни', 'Имущество', 'КМС'] as const;
const POLICY_YEARS = [2023, 2024, 2025] as const;

export interface PolicyRow {
  num: string; product: string; period: string; amount: string; statusKey: string;
}

export const genPolicies = (clientId: string, count: number, totalAmount: number, nextRenewal: string, status: string): PolicyRow[] => {
  const n = idNum(clientId);
  return Array.from({ length: count }, (_, i) => {
    const s = n * 31 + i * 17;
    const product = pick(POLICY_PRODUCTS, s + i);
    const year = pick(POLICY_YEARS, s + i * 3);
    const mo   = (rng(s * 5, 12) + 1);
    const day  = (rng(s * 7, 28) + 1);
    const dd   = String(day).padStart(2, '0');
    const mm   = String(mo).padStart(2, '0');
    const startStr = `${dd}.${mm}.${year}`;
    const endStr   = `${dd}.${mm}.${year + 1}`;
    const share = (0.6 + rng(s, 8) / 10);
    const rawAmt = Math.round((totalAmount / count) * share / 1000) * 1000;
    const polNum = `POL-${year}-${String((rng(s * 11, 9000) + 1000))}`;
    const isRenewal = i === count - 1 && status === 'renewal';
    const isDone    = i < count - 2 && rng(s, 4) === 0;
    return {
      num: polNum,
      product,
      period: `${startStr} – ${endStr}`,
      amount: `${rawAmt.toLocaleString('ru')} ₸`,
      statusKey: isDone ? 'lost' : isRenewal ? 'renewal' : 'active',
    };
  });
};

// ── Tasks for client/lead detail panel ───────────────────────────────────────
const TASK_NAMES_BY_STATUS: Record<string, string[]> = {
  active:   ['Продление полиса', 'Допродажа продукта', 'Проверка контактов', 'Отправить КП'],
  renewal:  ['Позвонить по продлению', 'Согласовать условия', 'Отправить счёт на продление'],
  churn:    ['Удержание клиента', 'Выявить причину оттока', 'Предложить скидку'],
  conflict: ['Разрешить конфликт', 'Связаться с руководством', 'Проверить полис'],
  lost:     ['Попытка реактивации', 'Отправить предложение'],
};
const TASK_STATUSES_LABELS = [
  { label: 'В работе', bg: '#FEF3C7', color: '#D97706' },
  { label: 'К выполнению', bg: '#DBEAFE', color: '#1E4D8C' },
  { label: 'Завершена', bg: '#DCFCE7', color: '#16A34A' },
];
const DEADLINE_DAYS = [3, 5, 7, 10, 14, 21] as const;

export interface TaskRow { name: string; status: { label: string; bg: string; color: string }; deadline: string }

export const genTasksForCard = (id: string, entityStatus: string, count = 2): TaskRow[] => {
  const n = idNum(id);
  const pool = TASK_NAMES_BY_STATUS[entityStatus] || TASK_NAMES_BY_STATUS.active;
  const today = new Date(2026, 1, 20);
  return Array.from({ length: Math.min(count, pool.length) }, (_, i) => {
    const s = n * 23 + i * 11;
    const daysAhead = DEADLINE_DAYS[rng(s, DEADLINE_DAYS.length)];
    const dl = new Date(today); dl.setDate(dl.getDate() + daysAhead);
    return {
      name: pool[rng(s, pool.length)],
      status: TASK_STATUSES_LABELS[rng(s * 3, TASK_STATUSES_LABELS.length)],
      deadline: `${String(dl.getDate()).padStart(2,'0')}.${String(dl.getMonth()+1).padStart(2,'0')}.${dl.getFullYear()}`,
    };
  });
};

// ── Insurance case generation ────────────────────────────────────────────────
const INSURANCE_PRODUCTS_CASES = ['КАСКО', 'ОСАГО', 'Имущество', 'ДМС'] as const;
const INSURANCE_CASE_STATUSES = [
  { label: 'Выплачено', bg: '#DCFCE7', color: '#16A34A' },
  { label: 'В рассмотрении', bg: '#FEF3C7', color: '#D97706' },
  { label: 'Отказ', bg: '#FEE2E2', color: '#DC2626' },
] as const;

export interface InsuranceCase { date: string; product: string; statusLabel: string; statusBg: string; statusColor: string; amount: string; lossRatio: string }

export const genInsuranceCases = (id: string, totalAmount: number, clientStatus: string): InsuranceCase[] => {
  const n = idNum(id);
  // churn/conflict clients more likely to have cases
  const hasCases = clientStatus === 'churn' || clientStatus === 'conflict' || rng(n, 3) < 2;
  if (!hasCases) return [];
  const count = rng(n * 3, 2) + 1;
  return Array.from({ length: count }, (_, i) => {
    const s = n * 41 + i * 19;
    const product = pick(INSURANCE_PRODUCTS_CASES, s);
    const st = INSURANCE_CASE_STATUSES[rng(s * 7, INSURANCE_CASE_STATUSES.length)];
    const year = 2024 + rng(s, 2);
    const mo = rng(s * 3, 12) + 1;
    const dd = rng(s * 5, 28) + 1;
    const caseAmt = Math.round(totalAmount * (0.1 + rng(s, 30) / 100) / 1000) * 1000;
    const ratio = ((caseAmt / (totalAmount || 1)) * 100).toFixed(1);
    return {
      date: `${String(dd).padStart(2,'0')}.${String(mo).padStart(2,'0')}.${year}`,
      product,
      statusLabel: st.label, statusBg: st.bg, statusColor: st.color,
      amount: `${caseAmt.toLocaleString('ru')} ₸`,
      lossRatio: `${ratio}%`,
    };
  });
};

// ── Loyalty ───────────────────────────────────────────────────────────────────
const LOYALTY_LEVELS: Record<string, string> = {
  vip: 'Gold', b2b_large: 'Silver', b2b_small: 'Bronze', individual: 'Standard',
};
export const genLoyalty = (id: string, segment: string, amount: number) => {
  const n = idNum(id);
  const level = LOYALTY_LEVELS[segment] || 'Standard';
  const hasProgram = segment === 'vip' || segment === 'b2b_large' || rng(n, 2) === 0;
  const points = Math.round(amount * (0.005 + rng(n, 10) / 1000) / 10) * 10;
  const referrals = rng(n * 7, 6);
  const nps = 5 + rng(n * 13, 6);
  return { hasProgram, level, points: points.toLocaleString('ru'), referrals, nps };
};

// ── History entries ───────────────────────────────────────────────────────────
const HISTORY_TYPES = ['Звонок', 'Email', 'Встреча', 'WhatsApp', 'Входящий запрос'] as const;
const HISTORY_COMMENTS: Record<string, string[]> = {
  active:   ['Обсудили условия продления, клиент готов', 'Отправили КП на новый продукт', 'Клиент доволен сервисом, продление подтверждено', 'Звонок по допродаже ДМС, интерес есть'],
  renewal:  ['Клиент запросил расчёт на следующий год', 'Согласовали условия продления', 'Отправили счёт, ожидаем оплаты', 'Напомнили о продлении, клиент подтвердил'],
  churn:    ['Клиент недоволен стоимостью', 'Рассматривает другие предложения', 'Жалоба на качество обслуживания', 'Отказался от продления по цене'],
  conflict: ['Претензия по страховому случаю', 'Требует пересмотра условий', 'Конфликт по выплате — передан на рассмотрение'],
  lost:     ['Клиент ушёл к конкуренту', 'Не ответил на 3 попытки связи', 'Полис не продлён'],
};
const ALL_MANAGERS = ['Иванов А.', 'Петрова М.', 'Сидоров К.', 'Жуков Д.', 'Ким А.'] as const;

export interface HistoryEntry { date: string; type: string; manager: string; comment: string }

export const genHistory = (id: string, status: string, manager: string): HistoryEntry[] => {
  const n = idNum(id);
  const count = rng(n, 3) + 2;
  const comments = HISTORY_COMMENTS[status] || HISTORY_COMMENTS.active;
  const today = new Date(2026, 1, 20);
  return Array.from({ length: count }, (_, i) => {
    const s = n * 53 + i * 23;
    const daysAgo = i * (rng(s, 7) + 3);
    const d = new Date(today); d.setDate(d.getDate() - daysAgo);
    const mgr = i === 0 ? manager : pick(ALL_MANAGERS, s);
    return {
      date: `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`,
      type: pick(HISTORY_TYPES, s),
      manager: mgr,
      comment: comments[rng(s, comments.length)],
    };
  });
};

// ── Lead-specific: vehicle/object per product ────────────────────────────────
const OBJECTS_BY_PRODUCT: Record<string, string[]> = {
  'КАСКО':               ['Toyota Camry 2022', 'Hyundai Sonata 2021', 'Kia K5 2023', 'Chevrolet Malibu 2020', 'Toyota Land Cruiser 2022', 'Lexus RX 2023'],
  'ОСАГО':               ['Toyota Corolla 2020', 'Lada Vesta 2021', 'Hyundai Accent 2019', 'Nissan Almera 2018', 'Kia Rio 2022'],
  'ДМС':                 ['Сотрудники компании (15 чел.)', 'Семейный полис (4 чел.)', 'Индивидуальный полис', 'Корпоративный полис (30 чел.)'],
  'Страхование жизни':   ['Накопительное, срок 10 лет', 'Рисковое — ФЛ', 'Накопительное + НС', 'Пенсионное'],
  'Имущество':           ['Квартира, 3-к, 95 м²', 'Частный дом, 180 м²', 'Коммерческое помещение 300 м²', 'Дача'],
  'КМС':                 ['Путешествие в Европу', 'Командировка в РФ', 'Отдых в ОАЭ', 'Туристическая поездка'],
};
export const genObject = (product: string, id: string): string =>
  pick(OBJECTS_BY_PRODUCT[product] || ['Объект страхования'], idNum(id));

const URGENCIES = ['До конца месяца', 'В течение 2 недель', 'Срочно (до 3 дней)', 'Нет чёткого срока', 'До конца квартала'] as const;
export const genUrgency = (id: string): string => pick(URGENCIES, idNum(id));

// ── Lead history ──────────────────────────────────────────────────────────────
const LEAD_COMMENTS: Record<string, string[]> = {
  cold:       ['Входящая заявка с сайта, ожидает обработки', 'Запрос по телефону, оставил контакты'],
  warm:       ['Проявил интерес, запросил расчёт', 'Обсудили продукт, отправили КП'],
  qualifying: ['Звонок для квалификации — клиент подходит', 'Уточнены детали объекта страхования'],
  targeted:   ['Целевой клиент — высокая вероятность сделки', 'Готов рассмотреть предложение'],
  consulting: ['Проведена консультация, вопросы по тарифу', 'Встреча прошла успешно, жд. решения'],
  thinking:   ['Взял паузу, перезвонит через неделю', 'Рассматривает несколько предложений'],
  agreed:     ['Согласен на условия, ожидает счёт', 'Готов подписать договор'],
  closed:     ['Полис оформлен', 'Сделка закрыта успешно'],
};
export const genLeadHistory = (id: string, status: string, source: string, manager: string): HistoryEntry[] => {
  const n = idNum(id);
  const comments = LEAD_COMMENTS[status] || LEAD_COMMENTS.warm;
  const today = new Date(2026, 1, 20);
  const entries: HistoryEntry[] = [];
  const count = rng(n, 3) + 2;
  for (let i = 0; i < count; i++) {
    const s = n * 61 + i * 29;
    const daysAgo = i * (rng(s, 5) + 2);
    const d = new Date(today); d.setDate(d.getDate() - daysAgo);
    entries.push({
      date: `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`,
      type: i === count - 1 ? (source === 'Сайт' ? 'Входящий запрос' : source) : pick(HISTORY_TYPES, s),
      manager: i === count - 1 ? '' : pick(ALL_MANAGERS, s),
      comment: comments[rng(s, comments.length)],
    });
  }
  return entries;
};
