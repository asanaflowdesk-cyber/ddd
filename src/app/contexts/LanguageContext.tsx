import { createContext, useContext, useState, ReactNode } from 'react';

type Lang = 'ru' | 'kz';

export const T = {
  ru: {
    dashboard: 'Панель', calendar: 'Календарь', tasks: 'Задачи', leads: 'Лиды',
    clients: 'Клиенты', analytics: 'Аналитика', templates: 'Шаблоны документов',
    settings: 'Настройки', search: 'Поиск', create: 'Создать',
    quickSearch: 'Быстрый поиск...', filter: 'Фильтр', sort: 'Сортировка',
    group: 'Группировка', export: 'Экспорт', save: 'Сохранить', cancel: 'Отмена',
    all: 'Все', notifications: 'Уведомления', markAllRead: 'Отметить все прочитанными',
    searchResults: 'Результаты поиска', createLead: 'Создать лид',
    createClient: 'Создать клиента', createTask: 'Создать задачу', createEvent: 'Создать событие',
    needsAttention: 'Требуют внимания', resetAll: 'Сбросить все',
    counterparties: 'Контрагенты',
  },
  kz: {
    dashboard: 'Панель', calendar: 'Күнтізбе', tasks: 'Тапсырмалар', leads: 'Лидтер',
    clients: 'Клиенттер', analytics: 'Аналитика', templates: 'Құжат үлгілері',
    settings: 'Баптаулар', search: 'Іздеу', create: 'Құру',
    quickSearch: 'Жылдам іздеу...', filter: 'Сүзгі', sort: 'Сұрыптау',
    group: 'Топтау', export: 'Экспорт', save: 'Сақтау', cancel: 'Бас тарту',
    all: 'Барлығы', notifications: 'Хабарландырулар', markAllRead: 'Барлығын оқылды деп белгілеу',
    searchResults: 'Іздеу нәтижелері', createLead: 'Лид жасау',
    createClient: 'Клиент жасау', createTask: 'Тапсырма жасау', createEvent: 'Оқиға жасау',
    needsAttention: 'Назар аудару', resetAll: 'Барлығын тазалау',
    counterparties: 'Контрагенттер',
  },
} as const;

type TransKey = keyof typeof T.ru;

interface LangCtx { lang: Lang; toggle: () => void; t: (k: TransKey) => string; }

const Ctx = createContext<LangCtx>({ lang: 'ru', toggle: () => {}, t: k => k });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('ui_lang') as Lang) || 'ru');
  const toggle = () => {
    const nl: Lang = lang === 'ru' ? 'kz' : 'ru';
    setLang(nl);
    localStorage.setItem('ui_lang', nl);
  };
  const t = (k: TransKey): string => (T[lang] as Record<string, string>)[k] ?? (T.ru as Record<string, string>)[k] ?? k;
  return <Ctx.Provider value={{ lang, toggle, t }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);