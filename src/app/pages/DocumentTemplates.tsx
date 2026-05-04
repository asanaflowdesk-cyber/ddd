import { useState } from 'react';
import { Search, FileText, ArrowUpRight, Copy, Send, Building, FileCheck, Users, BarChart2, ChevronRight } from 'lucide-react';

interface Template {
  id: string;
  title: string;
  desc: string;
  icon?: string;
}

interface Category {
  id: string;
  icon: React.ComponentType<any>;
  label: string;
  color: string;
  colorBg: string;
  templates: Template[];
}

const CATEGORIES: Category[] = [
  {
    id: 'outgoing',
    icon: Send,
    label: 'Исходящие клиенту',
    color: '#1E4D8C',
    colorBg: '#EFF6FF',
    templates: [
      { id: 'o1', title: 'Коммерческое предложение', desc: 'Персонализированное КП с тарифами и условиями' },
      { id: 'o2', title: 'Сравнительная таблица продуктов', desc: 'Сравнение нескольких страховых продуктов' },
      { id: 'o3', title: 'Презентация компании', desc: 'Корпоративная презентация для клиента' },
      { id: 'o4', title: 'Памятка при страховом случае', desc: 'Инструкция по действиям при страховом случае' },
      { id: 'o5', title: 'Welcome Letter', desc: 'Приветственное письмо новому клиенту' },
      { id: 'o6', title: 'Письмо о продлении', desc: 'Уведомление об окончании срока полиса' },
      { id: 'o7', title: 'Письмо после страхового случая', desc: 'Сопроводительное письмо после выплаты' },
    ],
  },
  {
    id: 'contracts',
    icon: FileCheck,
    label: 'Договорные и оформительские',
    color: '#4F46E5',
    colorBg: '#EEF2FF',
    templates: [
      { id: 'c1', title: 'Договор страхования', desc: 'Стандартный договор страхования' },
      { id: 'c2', title: 'Заявление на страхование', desc: 'Заявление-анкета для физлиц и юрлиц' },
      { id: 'c3', title: 'Доп. соглашение', desc: 'Дополнительное соглашение к договору' },
      { id: 'c4', title: 'Акт приёма-передачи', desc: 'Акт передачи страховой документации' },
      { id: 'c5', title: 'Согласие на обработку ПД', desc: 'Согласие на обработку персональных данных' },
      { id: 'c6', title: 'Доверенность', desc: 'Доверенность на представление интересов' },
    ],
  },
  {
    id: 'b2b',
    icon: Building,
    label: 'B2B специфика',
    color: '#0891B2',
    colorBg: '#ECFEFF',
    templates: [
      { id: 'b1', title: 'КП корпоративный ДМС', desc: 'КП для корпоративного медицинского страхования' },
      { id: 'b2', title: 'Тендерная документация', desc: 'Комплект документов для участия в тендере' },
      { id: 'b3', title: 'Письмо для руководства', desc: 'Деловое письмо директору компании' },
      { id: 'b4', title: 'Договор с юрлицом', desc: 'Договор страхования для юридических лиц' },
    ],
  },
  {
    id: 'incoming',
    icon: FileText,
    label: 'Входящие от клиента (чек-листы)',
    color: '#D97706',
    colorBg: '#FEF3C7',
    templates: [
      { id: 'i1', title: 'ОСАГО', desc: 'Чек-лист документов для оформления ОСАГО' },
      { id: 'i2', title: 'КАСКО', desc: 'Чек-лист документов для оформления КАСКО' },
      { id: 'i3', title: 'ДМС', desc: 'Чек-лист документов для ДМС' },
      { id: 'i4', title: 'Страхование имущества', desc: 'Документы для страхования имущества' },
      { id: 'i5', title: 'Страховой случай', desc: 'Документы для подачи страхового случая' },
    ],
  },
  {
    id: 'internal',
    icon: BarChart2,
    label: 'Внутренние документы',
    color: '#64748B',
    colorBg: '#F1F5F9',
    templates: [
      { id: 'n1', title: 'Служебная записка на скидку', desc: 'Запрос на согласование скидки для клиента' },
      { id: 'n2', title: 'Акт передачи клиента', desc: 'Акт при смене ответственного менеджера' },
      { id: 'n3', title: 'Отчёт по клиенту', desc: 'Аналитический отчёт по клиентской базе' },
      { id: 'n4', title: 'Бриф на андеррайтинг', desc: 'Запрос в отдел андеррайтинга' },
    ],
  },
];

function TemplateCard({ template, catColor, catBg }: { template: Template; catColor: string; catBg: string }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-3 cursor-pointer transition-all"
      style={{
        background: '#FFFFFF',
        border: hovered ? `1px solid ${catColor}40` : '1px solid #E2E8F0',
        boxShadow: hovered ? '0 4px 20px rgba(0,0,0,0.08)' : 'none',
        transform: hovered ? 'translateY(-2px)' : 'none',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="flex items-center justify-center rounded-xl flex-shrink-0"
        style={{ width: 44, height: 44, background: catBg }}
      >
        <FileText size={20} style={{ color: catColor }} />
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold leading-tight mb-1" style={{ color: '#0F172A' }}>{template.title}</div>
        <div className="text-xs leading-tight" style={{ color: '#94A3B8' }}>{template.desc}</div>
      </div>
      {hovered ? (
        <div className="flex gap-2 mt-1">
          <button
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-white transition-all"
            style={{ background: catColor }}
          >
            <ArrowUpRight size={12} /> Открыть
          </button>
          <button
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all"
            style={{ border: `1px solid ${catColor}40`, color: catColor }}
          >
            <Copy size={12} /> Скопировать
          </button>
        </div>
      ) : (
        <button
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all"
          style={{ background: catBg, color: catColor }}
        >
          <ArrowUpRight size={12} /> Открыть
        </button>
      )}
    </div>
  );
}

export function DocumentTemplates() {
  const [search, setSearch] = useState('');

  const filtered = CATEGORIES.map(cat => ({
    ...cat,
    templates: cat.templates.filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.desc.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(cat => cat.templates.length > 0);

  return (
    <div className="p-6 space-y-8" style={{ background: '#F1F5F9', minHeight: '100%' }}>
      {/* Header + Search */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: '#0F172A' }}>Шаблоны документов</h2>
          <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>Готовые шаблоны для всех этапов работы с клиентом</p>
        </div>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск шаблона..."
            className="pl-9 pr-4 py-2 rounded-xl text-sm outline-none"
            style={{ border: '1px solid #E2E8F0', width: 280, color: '#0F172A', background: '#FFFFFF' }}
          />
        </div>
      </div>

      {/* Usage Flow */}
      <div className="rounded-xl p-4 flex items-center gap-3 flex-wrap" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#94A3B8' }}>Как использовать:</span>
        {[
          'Менеджер создаёт задачу',
          'Выбирает шаблон',
          'Заполняет поля клиента',
          'Документ прикрепляется к карточке клиента',
        ].map((step, i) => (
          <div key={i} className="flex items-center gap-2">
            {i > 0 && <ChevronRight size={12} style={{ color: '#CBD5E1' }} />}
            <div className="flex items-center gap-1.5">
              <span
                className="flex items-center justify-center rounded-full text-white text-xs font-bold flex-shrink-0"
                style={{ width: 20, height: 20, background: '#1E4D8C', fontSize: 10 }}
              >
                {i + 1}
              </span>
              <span className="text-xs" style={{ color: '#334155' }}>{step}</span>
            </div>
          </div>
        ))}
        <span className="text-xs font-semibold ml-1" style={{ color: '#16A34A' }}>✓ Автоматически</span>
      </div>

      {/* Category Sections */}
      {filtered.map(cat => {
        const Icon = cat.icon;
        return (
          <div key={cat.id}>
            <div className="flex items-center gap-3 mb-4">
              <div
                className="flex items-center justify-center rounded-xl"
                style={{ width: 36, height: 36, background: cat.colorBg }}
              >
                <Icon size={18} style={{ color: cat.color }} />
              </div>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: '#0F172A' }}>{cat.label}</h3>
                <span className="text-xs" style={{ color: '#94A3B8' }}>{cat.templates.length} шаблон(а)</span>
              </div>
              <div className="flex-1 h-px ml-2" style={{ background: '#E2E8F0' }} />
            </div>
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
              {cat.templates.map(tpl => (
                <TemplateCard key={tpl.id} template={tpl} catColor={cat.color} catBg={cat.colorBg} />
              ))}
            </div>
          </div>
        );
      })}

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <Search size={32} style={{ color: '#CBD5E1' }} className="mb-3" />
          <div className="text-sm font-medium" style={{ color: '#64748B' }}>Шаблоны не найдены</div>
          <div className="text-xs mt-1" style={{ color: '#94A3B8' }}>Попробуйте изменить запрос</div>
        </div>
      )}
    </div>
  );
}
