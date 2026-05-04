export type DealStatus = 'new' | 'in_work' | 'closed_won' | 'closed_lost' | 'duplicate';
export type OutcomeType = 'success' | 'repeat' | 'refusal' | 'duplicate';

export type Stage = {
  id: string;
  name: string;
  role: string;
  description: string;
  requiredFields?: string[];
  requiredDocs?: string[];
  successLabel: string;
  repeatLabel?: string;
  refusalLabel?: string;
};

export type StageLog = {
  stageId: string;
  stageName: string;
  startDate: string;
  deadline: string;
  completedAt?: string;
  responsible: string;
  outcome?: OutcomeType;
  outcomeLabel?: string;
  comment?: string;
};

export type TimelineEvent = {
  id: string;
  at: string;
  author: string;
  text: string;
  type: 'system' | 'assignment' | 'outcome' | 'edit' | 'message';
};

export type DealForm = {
  clientType: 'Физ. лицо' | 'Юр. лицо' | 'ИП';
  iinBin: string;
  contactName: string;
  phone: string;
  email: string;
  messenger: string;
  city: string;
  address: string;
  product: string;
  productVariant: string;
  source: string;
  object: string;
  amount: string;
  insuranceTerm: string;
  urgency: string;
  firstAssessment: string;
  manager: string;
  serviceManager: string;
  curator: string;
  documents: Record<string, boolean>;
};

export type Deal = {
  id: string;
  title: string;
  clientId?: string;
  clientName: string;
  leadType: 'new' | 'repeat' | 'client';
  status: DealStatus;
  product: string;
  amount: number;
  source: string;
  createdAt: string;
  deadline: string;
  priority: 'high' | 'medium' | 'low';
  currentStageIndex: number;
  lastResult: string;
  responsible: string;
  observer: string;
  curator: string;
  form: DealForm;
  stageLogs: StageLog[];
  timeline: TimelineEvent[];
};

export type ClientProfile = {
  id: string;
  name: string;
  segment: string;
  status: string;
  phone: string;
  email: string;
  city: string;
  iinBin: string;
  manager: string;
  policies: Array<{ number: string; product: string; period: string; premium: string; status: string }>;
  claims: Array<{ date: string; product: string; payout: string; status: string; lossRatio: string }>;
};

export const managers = ['Алибек М.', 'Анастасия К.', 'Иванов А.', 'Петрова М.', 'Ким А.', 'Сидоров К.'];
export const serviceManagers = ['Сервис-менеджер А.', 'Сервис-менеджер Б.', 'Сервис-менеджер В.'];
export const curators = ['Мазитова С.', 'Светлана М.', 'РОП Алматы', 'Куратор региона'];

const commonQualificationFields = ['iinBin', 'contactName', 'phone', 'city', 'product', 'object', 'amount', 'insuranceTerm', 'firstAssessment'];

export const funnelByProduct: Record<string, Stage[]> = {
  'КАСКО': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Лид создан. Продукт определён. Назначен менеджер.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Квалификация', role: 'МП', description: 'Тип ТС, год, стоимость, ФЛ/ЮЛ, залог, потребность клиента.', requiredFields: commonQualificationFields, requiredDocs: ['Удостоверение / ИИН', 'Техпаспорт / СТС', 'Фото или данные ТС'], successLabel: 'Целевой — перейти к осмотру/расчёту', repeatLabel: 'Повтор: уточнить данные', refusalLabel: 'Отказ: не подходит / нецелевой' },
    { id: 'inspection', name: 'Осмотр / данные ТС', role: 'МП', description: 'Акт осмотра, фото ТС, особые отметки.', requiredDocs: ['Фото ТС', 'Акт осмотра'], successLabel: 'Осмотр пройден — расчёт', repeatLabel: 'Повтор: ожидание осмотра', refusalLabel: 'Отказ от осмотра' },
    { id: 'calculation', name: 'Расчёт тарифа', role: 'МП', description: 'Расчёт по марке, году, стоимости, франшизе и программе.', successLabel: 'Тариф согласован — КП', repeatLabel: 'Повтор: андеррайтинг', refusalLabel: 'Отказ: стоп-лист / цена' },
    { id: 'proposal', name: 'КП отправлено', role: 'МП', description: 'КП с условиями, тарифом и программой отправлено клиенту или банку.', successLabel: 'Клиент согласен — документы', repeatLabel: 'Возражение — переговоры', refusalLabel: 'Отказ клиента' },
    { id: 'documents', name: 'Согласие и документы', role: 'МП + СМ', description: 'Пакет документов для оформления.', requiredDocs: ['Права', 'СТС', 'Доверенность / банк, если применимо'], successLabel: 'Пакет полный — договор', repeatLabel: 'Задержка документов', refusalLabel: 'Отказ в последний момент' },
    { id: 'contract', name: 'Оформление договора', role: 'СМ', description: 'Договор подготовлен, согласован, подписан сторонами.', successLabel: 'Договор подписан — оплата', repeatLabel: 'Правки по договору', refusalLabel: 'Срыв договора' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Счёт выставлен. Оплата единовременно или по графику.', successLabel: 'Оплата получена — полис', repeatLabel: 'Задержка оплаты', refusalLabel: 'Отказ от оплаты' },
    { id: 'policy', name: 'Полис выдан', role: 'СМ', description: 'Полис оформлен в АИС. Данные переданы в карточку клиента.', successLabel: 'Сделка закрыта' },
  ],
  'ОСАГО': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Лид создан: сайт, звонок, WhatsApp. Назначен менеджер.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Данные авто', role: 'МП', description: 'Госномер, ИИН/БИН владельца. Данные ТС подтягиваются автоматически.', requiredFields: commonQualificationFields, requiredDocs: ['ИИН/БИН владельца', 'Госномер / техпаспорт'], successLabel: 'Данные получены — расчёт', repeatLabel: 'Повтор: нет данных', refusalLabel: 'Отказ / дубль' },
    { id: 'calculation', name: 'Расчёт', role: 'МП', description: 'Фиксированный тариф по закону. Стоимость озвучена клиенту.', successLabel: 'Клиент согласен — оплата', repeatLabel: 'Уточнить данные', refusalLabel: 'Отказ по цене' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Онлайн или касса. Оплата одним платежом.', successLabel: 'Оплата получена — полис', repeatLabel: 'Задержка оплаты', refusalLabel: 'Отказ' },
    { id: 'policy', name: 'Полис выдан', role: 'СМ', description: 'Электронный полис сформирован и отправлен клиенту.', successLabel: 'Сделка закрыта' },
  ],
  'ГПО поставщика': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Запрос от участника тендера. Источник: прямой, партнёр, портал госзакупок.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Квалификация тендера', role: 'МП', description: 'Сумма договора, вид закупки, сроки подачи, ИИН/БИН.', requiredFields: commonQualificationFields, requiredDocs: ['ИИН/БИН', 'Данные договора госзакупки', 'Срок подачи заявки'], successLabel: 'Целевой — расчёт', repeatLabel: 'Неполные данные', refusalLabel: 'Сумма ниже порога' },
    { id: 'calculation', name: 'Расчёт премии', role: 'МП', description: 'Премия как процент от суммы договора. Срок покрытия = срок исполнения.', successLabel: 'Стоимость согласована — КП', repeatLabel: 'Уточнить условия', refusalLabel: 'Дорого' },
    { id: 'proposal', name: 'КП / гарантийное письмо', role: 'МП', description: 'КП или письмо-подтверждение для участия в тендере отправлено клиенту.', successLabel: 'Согласен — документы', repeatLabel: 'Уточнения по условиям', refusalLabel: 'Отказ' },
    { id: 'documents', name: 'Документы', role: 'МП + СМ', description: 'Реквизиты компании, данные договора, доверенность.', requiredDocs: ['Реквизиты компании', 'Договор госзакупки', 'Доверенность'], successLabel: 'Пакет полный — оформление', repeatLabel: 'Нет данных по тендеру', refusalLabel: 'Не успеваем' },
    { id: 'contract', name: 'Оформление', role: 'СМ', description: 'Договор оформлен, подписан. Полис готов до даты тендера.', successLabel: 'Подписан — оплата', repeatLabel: 'Ускоренный режим', refusalLabel: 'Отказ' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Оплата до получения полиса. Дедлайн жёсткий — дата тендера.', successLabel: 'Оплата — полис выдан', repeatLabel: 'Контроль оплаты', refusalLabel: 'Не успели — клиент потерян' },
    { id: 'policy', name: 'Полис выдан', role: 'СМ', description: 'Полис передан клиенту до подачи заявки на тендер.', successLabel: 'Сделка закрыта' },
  ],
  'Имущество': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Лид создан. Объект: квартира, дом, залоговое или корпоративное имущество.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Данные объекта', role: 'МП', description: 'Адрес, площадь, тип, стоимость, ФЛ/ЮЛ, залоговый статус.', requiredFields: commonQualificationFields, requiredDocs: ['ИИН/БИН', 'Адрес объекта', 'Правоустанавливающий документ'], successLabel: 'Данные получены — оценка/расчёт', repeatLabel: 'Данные неполные', refusalLabel: 'Объект не подходит' },
    { id: 'inspection', name: 'Оценка / осмотр', role: 'МП', description: 'Осмотр имущества, фото, акт оценки, оценщик при необходимости.', requiredDocs: ['Фото объекта', 'Акт оценки'], successLabel: 'Оценка готова — андеррайтинг', repeatLabel: 'Задержка оценщика', refusalLabel: 'Отказ от осмотра' },
    { id: 'calculation', name: 'Андеррайтинг / расчёт', role: 'Андеррайтер', description: 'Согласование тарифа и условий.', successLabel: 'Тариф согласован — КП', repeatLabel: 'Требуется доработка', refusalLabel: 'Отказ в страховании' },
    { id: 'proposal', name: 'КП отправлено', role: 'МП', description: 'КП с тарифом, условиями, покрытием.', successLabel: 'Согласен — документы', repeatLabel: 'Переговоры', refusalLabel: 'Отказ' },
    { id: 'documents', name: 'Документы', role: 'МП + СМ', description: 'Правоустанавливающие, реквизиты, данные банка при залоге.', requiredDocs: ['Правоустанавливающие', 'Реквизиты', 'Данные банка'], successLabel: 'Пакет полный — договор', repeatLabel: 'Задержка', refusalLabel: 'Нет документов' },
    { id: 'contract', name: 'Договор', role: 'СМ', description: 'Договор согласован и подписан обеими сторонами.', successLabel: 'Подписан — оплата', repeatLabel: 'Правки', refusalLabel: 'Отказ' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Единовременно или по графику.', successLabel: 'Оплата — полис', repeatLabel: 'Задержка оплаты', refusalLabel: 'Отказ от оплаты' },
    { id: 'policy', name: 'Полис выдан', role: 'СМ', description: 'Полис в АИС. Данные в карточку.', successLabel: 'Сделка закрыта' },
  ],
  'ВЗР': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Запрос на страхование выезжающих за рубеж.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Квалификация', role: 'МП', description: 'Страна, даты поездки, количество застрахованных, покрытие.', requiredFields: commonQualificationFields, requiredDocs: ['Паспортные данные', 'Даты поездки'], successLabel: 'Данные получены — КП', repeatLabel: 'Уточнить поездку', refusalLabel: 'Нецелевой' },
    { id: 'proposal', name: 'КП / счёт', role: 'МП', description: 'Стоимость и условия отправлены клиенту.', successLabel: 'Согласен — оплата', repeatLabel: 'Изменить покрытие', refusalLabel: 'Отказ' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Оплата онлайн или через кассу.', successLabel: 'Оплата — полис', repeatLabel: 'Задержка оплаты', refusalLabel: 'Отказ от оплаты' },
    { id: 'policy', name: 'Полис выдан', role: 'СМ', description: 'Полис отправлен клиенту.', successLabel: 'Сделка закрыта' },
  ],
  'ОСНС': [
    { id: 'lead', name: 'Новый лид', role: 'МП', description: 'Запрос от работодателя по обязательному страхованию работников.', successLabel: 'Успешно: принят в работу' },
    { id: 'qualification', name: 'Квалификация', role: 'МП', description: 'Количество сотрудников, вид деятельности, ФОТ, срок.', requiredFields: commonQualificationFields, requiredDocs: ['БИН компании', 'ОКЭД / класс риска', 'ФОТ / список сотрудников'], successLabel: 'Целевой — сбор данных', repeatLabel: 'Неполные данные', refusalLabel: 'Нецелевой' },
    { id: 'documents', name: 'Сбор данных', role: 'МП', description: 'Список сотрудников: ФИО, ИИН, должность, оклад.', requiredDocs: ['Список сотрудников', 'Реквизиты компании'], successLabel: 'Данные получены — расчёт', repeatLabel: 'Список неполный', refusalLabel: 'Отказ' },
    { id: 'calculation', name: 'Расчёт', role: 'МП / Андеррайтер', description: 'Расчёт премии по классу риска и ФОТ.', successLabel: 'Расчёт согласован — КП', repeatLabel: 'Андеррайтинг', refusalLabel: 'Отказ' },
    { id: 'proposal', name: 'КП отправлено', role: 'МП', description: 'КП с разбивкой по сотрудникам и общей суммой.', successLabel: 'Согласен — договор', repeatLabel: 'Переговоры', refusalLabel: 'Отказ' },
    { id: 'contract', name: 'Договор', role: 'СМ', description: 'Коллективный договор. Согласование и подписание.', successLabel: 'Подписан — оплата', repeatLabel: 'Правки', refusalLabel: 'Отказ' },
    { id: 'payment', name: 'Оплата', role: 'СМ', description: 'Единовременно или по кварталам.', successLabel: 'Оплата — сертификаты', repeatLabel: 'Рассрочка / контроль', refusalLabel: 'Отказ' },
    { id: 'policy', name: 'Сертификаты выданы', role: 'СМ', description: 'Сертификаты на каждого сотрудника. Данные в карточку.', successLabel: 'Сделка закрыта' },
  ],
};

export const defaultFunnel = funnelByProduct['КАСКО'];

const docMap: Record<string, Record<string, boolean>> = {
  'КАСКО': { 'Удостоверение / ИИН': false, 'Техпаспорт / СТС': false, 'Фото или данные ТС': false, 'Фото ТС': false, 'Акт осмотра': false, 'Права': false, 'Доверенность / банк, если применимо': false },
  'ОСАГО': { 'ИИН/БИН владельца': false, 'Госномер / техпаспорт': false },
  'ГПО поставщика': { 'ИИН/БИН': false, 'Данные договора госзакупки': false, 'Срок подачи заявки': false, 'Реквизиты компании': false, 'Доверенность': false },
  'Имущество': { 'ИИН/БИН': false, 'Адрес объекта': false, 'Правоустанавливающий документ': false, 'Фото объекта': false, 'Акт оценки': false, 'Реквизиты': false, 'Данные банка': false },
  'ВЗР': { 'Паспортные данные': false, 'Даты поездки': false },
  'ОСНС': { 'БИН компании': false, 'ОКЭД / класс риска': false, 'ФОТ / список сотрудников': false, 'Список сотрудников': false, 'Реквизиты компании': false },
};

function buildForm(data: Partial<DealForm> & { product: string }): DealForm {
  return {
    clientType: data.clientType ?? 'Физ. лицо',
    iinBin: data.iinBin ?? '',
    contactName: data.contactName ?? '',
    phone: data.phone ?? '',
    email: data.email ?? '',
    messenger: data.messenger ?? 'WhatsApp',
    city: data.city ?? 'Алматы',
    address: data.address ?? '',
    product: data.product,
    productVariant: data.productVariant ?? '',
    source: data.source ?? '',
    object: data.object ?? '',
    amount: data.amount ?? '',
    insuranceTerm: data.insuranceTerm ?? '',
    urgency: data.urgency ?? 'Средняя',
    firstAssessment: data.firstAssessment ?? '',
    manager: data.manager ?? '',
    serviceManager: data.serviceManager ?? '',
    curator: data.curator ?? '',
    documents: { ...(docMap[data.product] ?? {}) },
  };
}

function initialLog(product: string, responsible = 'Не назначен'): StageLog {
  const stage = (funnelByProduct[product] ?? defaultFunnel)[0];
  return { stageId: stage.id, stageName: stage.name, startDate: '24.04.2026 10:15', deadline: '24.04.2026 18:00', responsible };
}

export const initialClients: ClientProfile[] = [
  {
    id: 'CLT-880512', name: 'Сериков Асхат Бауржанович', segment: 'Физ. лицо', status: 'Клиент', phone: '+7 707 000 45 45', email: 'a.serikov@mail.kz', city: 'Алматы', iinBin: '880512123456', manager: 'Алибек М.',
    policies: [
      { number: '2025-0847', product: 'ОСАГО', period: '30.06.2025–30.06.2026', premium: '38 900 ₸', status: 'Истекает 30.06.2026' },
      { number: '2024-1203', product: 'КАСКО', period: '2024–2025', premium: '410 000 ₸', status: 'Закрыт' },
      { number: '2024-0598', product: 'ВЗР', period: '2024', premium: '24 500 ₸', status: 'Закрыт' },
    ],
    claims: [{ date: '08.11.2024', product: 'КАСКО', payout: '1 250 000 ₸', status: 'Выплачено', lossRatio: '42%' }],
  },
  {
    id: 'CLT-ALTYN', name: 'ТОО «АлтынТранс»', segment: 'Юр. лицо', status: 'Новый', phone: '+7 727 222 10 10', email: 'info@altyntrans.kz', city: 'Алматы', iinBin: '990440003211', manager: 'Не назначен',
    policies: [], claims: [],
  },
  {
    id: 'CLT-MUSINA', name: 'Мусина Зарина Д.', segment: 'Физ. лицо', status: 'Клиент', phone: '+7 701 222 33 44', email: 'z.musina@mail.kz', city: 'Алматы', iinBin: '910214654321', manager: 'Анастасия К.',
    policies: [{ number: '2025-1433', product: 'КАСКО', period: '2025–2026', premium: '355 000 ₸', status: 'Активен' }], claims: [],
  },
  {
    id: 'CLT-0001', name: 'Аблаев Ерлан', segment: 'Физ. лицо', status: 'Активный', phone: '+7 701 111 22 33', email: 'ablayev@mail.kz', city: 'Алматы', iinBin: '870101300111', manager: 'Иванов А.',
    policies: [{ number: 'POL-3120', product: 'Имущество', period: '2025–2026', premium: '312 000 ₸', status: 'Активен' }], claims: [],
  },
  {
    id: 'CLT-0002', name: 'ТОО «МегаТех»', segment: 'Юр. лицо', status: 'На продлении', phone: '+7 727 222 33 44', email: 'info@megatech.kz', city: 'Алматы', iinBin: '010540001000', manager: 'Петрова М.',
    policies: [{ number: 'B2B-1850', product: 'ОСНС', period: '2025–2026', premium: '1 850 000 ₸', status: 'На продлении' }], claims: [],
  },
];

export const initialDeals: Deal[] = [
  {
    id: 'L-2026-0087', title: 'КАСКО — Mercedes GLE 350', clientName: 'Жаксыбеков Нурлан А.', leadType: 'new', status: 'new', product: 'КАСКО', amount: 28000000, source: 'Входящий звонок', createdAt: '24.04.2026 10:15', deadline: '24.04.2026 18:00', priority: 'high', currentStageIndex: 0, lastResult: 'Новый лид', responsible: 'Не назначен', observer: 'Аяна Серикова', curator: 'Мазитова С.',
    form: buildForm({ clientType: 'Физ. лицо', product: 'КАСКО', productVariant: 'Полное КАСКО', source: 'Входящий звонок', contactName: 'Жаксыбеков Нурлан А.', phone: '+7 701 555 88 89', city: 'Алматы', object: 'Mercedes GLE 350 2023', amount: '28 000 000', insuranceTerm: '12 месяцев', urgency: 'Высокая', firstAssessment: '' }),
    stageLogs: [initialLog('КАСКО')], timeline: [{ id: 'EV-1', at: '24.04.2026 10:15', author: 'Аяна Серикова', text: 'Создан входящий лид: клиент готов приехать сегодня, интересует КАСКО с GAP и эвакуатором.', type: 'system' }],
  },
  {
    id: 'L-2026-0091', title: 'ОСАГО — продление', clientId: 'CLT-880512', clientName: 'Сериков Асхат Бауржанович', leadType: 'client', status: 'new', product: 'ОСАГО', amount: 38900, source: 'Авто-уведомление системы', createdAt: '24.04.2026 09:00', deadline: '30.06.2026', priority: 'medium', currentStageIndex: 0, lastResult: 'Продление найдено', responsible: 'Не назначен', observer: 'Система', curator: 'Мазитова С.',
    form: buildForm({ clientType: 'Физ. лицо', product: 'ОСАГО', productVariant: 'ОГПО ВТС WEB', source: 'Авто-уведомление системы', iinBin: '880512123456', contactName: 'Сериков Асхат Бауржанович', phone: '+7 707 000 45 45', email: 'a.serikov@mail.kz', city: 'Алматы', object: 'Toyota Camry, договор 2025-0847', amount: '38 900', insuranceTerm: '12 месяцев', urgency: 'Средняя', firstAssessment: 'Клиент действующий, продление за 60 дней.' }),
    stageLogs: [initialLog('ОСАГО')], timeline: [{ id: 'EV-2', at: '24.04.2026 09:00', author: 'Система', text: 'Автоматически создан лид на продление ОСАГО по договору 2025-0847.', type: 'system' }],
  },
  {
    id: 'L-2026-0092', title: 'ГПО перевозчика — автопарк', clientId: 'CLT-ALTYN', clientName: 'ТОО «АлтынТранс»', leadType: 'new', status: 'new', product: 'ГПО поставщика', amount: 80000000, source: 'Email из брокерской заявки', createdAt: '23.04.2026 16:40', deadline: '26.04.2026', priority: 'high', currentStageIndex: 0, lastResult: 'Новый лид', responsible: 'Не назначен', observer: 'Брокер', curator: 'РОП Алматы',
    form: buildForm({ clientType: 'Юр. лицо', product: 'ГПО поставщика', productVariant: 'ГПО / тендер', source: 'Email', contactName: 'ТОО «АлтынТранс»', phone: '+7 727 222 10 10', email: 'info@altyntrans.kz', city: 'Алматы', object: 'Договор перевозчика / автопарк 12 ед.', amount: '80 000 000', insuranceTerm: 'Срок исполнения контракта', urgency: 'Высокая', firstAssessment: '' }),
    stageLogs: [initialLog('ГПО поставщика')], timeline: [{ id: 'EV-3', at: '23.04.2026 16:40', author: 'Брокер', text: 'Получена заявка на ГПО по автопарку. Требуется быстрый расчёт.', type: 'system' }],
  },
  {
    id: 'L-2026-0093', title: 'Имущество — квартира 78 м²', clientName: 'Дюсенова Айгерим К.', leadType: 'repeat', status: 'new', product: 'Имущество', amount: 42000000, source: 'WhatsApp', createdAt: '24.04.2026 11:20', deadline: '27.04.2026', priority: 'medium', currentStageIndex: 0, lastResult: 'Клиент с историей', responsible: 'Не назначен', observer: 'WhatsApp', curator: 'Мазитова С.',
    form: buildForm({ clientType: 'Физ. лицо', product: 'Имущество', productVariant: 'Квартира', source: 'WhatsApp', contactName: 'Дюсенова Айгерим К.', phone: '+7 702 333 44 55', city: 'Алматы', object: 'Квартира 78 м², новостройка', amount: '42 000 000', insuranceTerm: '12 месяцев', urgency: 'Средняя', firstAssessment: '' }),
    stageLogs: [initialLog('Имущество')], timeline: [{ id: 'EV-4', at: '24.04.2026 11:20', author: 'WhatsApp', text: 'Прямой запрос на страхование квартиры.', type: 'system' }],
  },
  {
    id: 'L-2026-0094', title: 'ВЗР — Франция, 2 человека', clientName: 'Байжанова Гульнара С.', leadType: 'new', status: 'new', product: 'ВЗР', amount: 49000, source: 'Форма на сайте', createdAt: '24.04.2026 06:30', deadline: '25.04.2026', priority: 'medium', currentStageIndex: 0, lastResult: 'Новый лид', responsible: 'Не назначен', observer: 'Сайт', curator: 'Мазитова С.',
    form: buildForm({ clientType: 'Физ. лицо', product: 'ВЗР', productVariant: 'Стандарт', source: 'Сайт', contactName: 'Байжанова Гульнара С.', phone: '+7 700 404 20 20', email: 'g.baizhanova@mail.kz', city: 'Астана', object: 'Франция, Париж, 2 человека, 10 дней', amount: '49 000', insuranceTerm: '10 дней', urgency: 'Средняя', firstAssessment: '' }),
    stageLogs: [initialLog('ВЗР')], timeline: [{ id: 'EV-5', at: '24.04.2026 06:30', author: 'Сайт', text: 'Заявка из онлайн-формы на ВЗР.', type: 'system' }],
  },
  {
    id: 'L-2026-0095', title: 'ОСНС — 140 сотрудников', clientName: 'ТОО «СтройГрупп KZ»', leadType: 'new', status: 'new', product: 'ОСНС', amount: 12500000, source: 'Холодный звонок МП', createdAt: '21.04.2026 15:15', deadline: '30.04.2026', priority: 'low', currentStageIndex: 0, lastResult: 'Новый лид', responsible: 'Не назначен', observer: 'Иванов А.', curator: 'Куратор региона',
    form: buildForm({ clientType: 'Юр. лицо', product: 'ОСНС', productVariant: 'Обязательное страхование работников', source: 'Холодный звонок', contactName: 'ТОО «СтройГрупп KZ»', phone: '+7 717 555 11 22', city: 'Астана', object: '140 сотрудников, строительство', amount: '12 500 000', insuranceTerm: '12 месяцев', urgency: 'Низкая', firstAssessment: '' }),
    stageLogs: [initialLog('ОСНС')], timeline: [{ id: 'EV-6', at: '21.04.2026 15:15', author: 'Иванов А.', text: 'Создан лид по ОСНС для строительной компании.', type: 'system' }],
  },
];

export function getFunnel(deal: Pick<Deal, 'product'>): Stage[] {
  return funnelByProduct[deal.product] ?? defaultFunnel;
}

export function formatMoney(value: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(value)} ₸`;
}
