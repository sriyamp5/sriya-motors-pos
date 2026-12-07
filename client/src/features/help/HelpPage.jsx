import { useMemo, useState } from 'react';
import { BookOpen, Lightbulb, Info, AlertTriangle, Languages, SearchX } from 'lucide-react';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROLES } from '@shared/constants.js';
import { PageHeader, Segmented, SearchInput, Badge, EmptyState } from '@/components/ui/index.js';
import { GUIDE_GROUPS, GUIDE_SECTIONS } from './guideContent.js';

/**
 * Help → User guide. Cashiers see only the cashier topics; admins see
 * everything and can switch to "Cashier guide" to see what their staff see.
 * English by default, with a Sinhala switch that is remembered on this computer.
 */

const LANG_KEY = 'sriya-pos-guide-language';

const UI = {
  en: {
    title: 'User guide',
    forCashier: 'How to use the system at the counter.',
    forAdmin: 'How to use the system: the counter and everything admins manage.',
    search: 'Search the guide…',
    contents: 'Contents',
    everything: 'Full guide',
    cashierOnly: 'Cashier guide',
    adminOnly: 'Admin only',
    noResults: 'Nothing found',
    noResultsText: 'Try another word.',
    tip: 'Tip',
    note: 'Note',
    warning: 'Important',
  },
  si: {
    title: 'පරිශීලක මාර්ගෝපදේශය',
    forCashier: 'කවුන්ටරයේදී පද්ධතිය භාවිතා කරන ආකාරය.',
    forAdmin: 'පද්ධතිය භාවිතා කරන ආකාරය: කවුන්ටරය සහ පරිපාලකයින් කළමනාකරණය කරන සියල්ල.',
    search: 'මාර්ගෝපදේශයේ සොයන්න…',
    contents: 'පටුන',
    everything: 'සම්පූර්ණ මාර්ගෝපදේශය',
    cashierOnly: 'අයකැමි මාර්ගෝපදේශය',
    adminOnly: 'පරිපාලකයින්ට පමණි',
    noResults: 'කිසිවක් හමු නොවීය',
    noResultsText: 'වෙනත් වචනයක් උත්සාහ කරන්න.',
    tip: 'ඉඟිය',
    note: 'සටහන',
    warning: 'වැදගත්',
  },
};

const readLang = () => {
  try {
    return localStorage.getItem(LANG_KEY) === 'si' ? 'si' : 'en';
  } catch {
    return 'en';
  }
};

/** **bold** → <strong>, everything else as plain text. */
function Rich({ text }) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) => (/^\*\*[^*]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

/** All words of a section in both languages, for the search box. */
function sectionText(section) {
  const parts = [];
  const add = (v) => v && parts.push(v.en, v.si);
  add(section.title);
  add(section.intro);
  for (const b of section.blocks) {
    add(b.text);
    b.items?.forEach((item) => (item.key ? (parts.push(item.key), add(item.text)) : add(item)));
    b.head?.forEach(add);
    b.rows?.flat().forEach(add);
  }
  return parts.join(' ').replace(/\*\*/g, '').toLowerCase();
}

const CALLOUT = { tip: Lightbulb, note: Info, warning: AlertTriangle };

function Block({ block, lang, ui }) {
  switch (block.type) {
    case 'steps':
      return (
        <ol className="guide-steps">
          {block.items.map((item, i) => (
            <li key={i}>
              <span className="guide-step-no">{i + 1}</span>
              <span>
                <Rich text={item[lang]} />
              </span>
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className="guide-list">
          {block.items.map((item, i) => (
            <li key={i}>
              <Rich text={item[lang]} />
            </li>
          ))}
        </ul>
      );
    case 'keys':
      return (
        <div className="guide-keys">
          {block.items.map((item) => (
            <div key={item.key} className="guide-key">
              <kbd>{item.key}</kbd>
              <span>{item.text[lang]}</span>
            </div>
          ))}
        </div>
      );
    case 'table':
      return (
        <div className="guide-table-wrap">
          <table className="guide-table">
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i}>{h[lang]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      <Rich text={cell[lang]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default: {
      const Icon = CALLOUT[block.type] ?? Info;
      return (
        <div className={`guide-callout guide-callout-${block.type}`}>
          <Icon size={17} />
          <div>
            <strong>{ui[block.type] ?? ui.note}</strong>
            <p>
              <Rich text={block.text[lang]} />
            </p>
          </div>
        </div>
      );
    }
  }
}

export function HelpPage() {
  const { isAdmin, can } = useAuth();
  const [lang, setLangState] = useState(readLang);
  const [view, setView] = useState('all');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(null);
  const ui = UI[lang];

  const setLang = (value) => {
    setLangState(value);
    try {
      localStorage.setItem(LANG_KEY, value);
    } catch {
      // Storage blocked: the choice simply is not remembered.
    }
  };

  // Staff see the topics for what their role allows; admins can preview the cashier guide.
  const role = isAdmin && view === 'all' ? ROLES.ADMIN : ROLES.CASHIER;
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = (s) => {
      if (role === ROLES.ADMIN) return s.roles.includes(ROLES.ADMIN);
      if (isAdmin) return s.roles.includes(ROLES.CASHIER);
      if (s.permission) return [].concat(s.permission).some((key) => can(key));
      return s.roles.includes(ROLES.CASHIER);
    };
    return GUIDE_SECTIONS.filter(visible).filter((s) => !q || sectionText(s).includes(q));
  }, [role, query, isAdmin, can]);
  const groups = GUIDE_GROUPS.map((g) => ({ ...g, sections: sections.filter((s) => s.group === g.id) })).filter(
    (g) => g.sections.length,
  );

  const jump = (id) => {
    setActive(id);
    document.getElementById(`guide-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`page guide lang-${lang}`}>
      <PageHeader
        title={
          <span className="row">
            <BookOpen size={24} className="text-accent" /> {ui.title}
          </span>
        }
        description={role === ROLES.ADMIN ? ui.forAdmin : ui.forCashier}
        actions={
          <div className="row-wrap">
            {isAdmin && (
              <Segmented
                value={view}
                onChange={setView}
                options={[
                  { value: 'all', label: ui.everything },
                  { value: 'cashier', label: ui.cashierOnly },
                ]}
              />
            )}
            <Segmented
              value={lang}
              onChange={setLang}
              options={[
                { value: 'en', label: 'English', icon: Languages },
                { value: 'si', label: 'සිංහල' },
              ]}
            />
          </div>
        }
      />

      <div className="guide-layout">
        <aside className="guide-toc">
          <SearchInput value={query} onChange={setQuery} placeholder={ui.search} />
          <nav>
            <div className="guide-toc-title">{ui.contents}</div>
            {groups.map((g) => (
              <div key={g.id} className="guide-toc-group">
                <div className="guide-toc-group-title">{g.title[lang]}</div>
                {g.sections.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={active === s.id ? 'guide-toc-link active' : 'guide-toc-link'}
                    onClick={() => jump(s.id)}
                  >
                    <s.icon size={15} />
                    <span>{s.title[lang]}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <div className="guide-content">
          {!sections.length && <EmptyState icon={SearchX} title={ui.noResults} message={ui.noResultsText} />}
          {groups.map((g) => (
            <div key={g.id} className="guide-group">
              <h2 className="guide-group-title">{g.title[lang]}</h2>
              {g.sections.map((s) => (
                <section key={s.id} id={`guide-${s.id}`} className="guide-section card">
                  <header className="guide-section-head">
                    <span className="guide-section-icon">
                      <s.icon size={20} />
                    </span>
                    <div>
                      <h3>
                        {s.title[lang]}
                        {role === ROLES.ADMIN && !s.roles.includes(ROLES.CASHIER) && !s.permission && (
                          <Badge tone="info">{ui.adminOnly}</Badge>
                        )}
                      </h3>
                      {s.intro && <p>{s.intro[lang]}</p>}
                    </div>
                  </header>
                  {s.blocks.map((b, i) => (
                    <Block key={i} block={b} lang={lang} ui={ui} />
                  ))}
                </section>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
