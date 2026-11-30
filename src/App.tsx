import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Database,
  Folder,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { BrowseDataView } from './components/BrowseDataView';
import { DashboardView } from './components/DashboardView';
import { HomeView } from './components/HomeView';
import { MetabaseLogo } from './components/MetabaseLogo';
import { QueryBuilderView } from './components/QueryBuilderView';
import { INITIAL_COLLECTIONS, INITIAL_DASHBOARDS, INITIAL_QUESTIONS } from './data/initialContent';
import type { Dashboard, Question, TableId } from './types';

type ActiveRoute =
  | { view: 'home' }
  | { view: 'dashboard'; dashboardId: string }
  | { view: 'question'; question: Question; sessionKey: string }
  | { view: 'browse'; table: TableId }
  | { view: 'collection'; collectionId: string };

const STORAGE_KEYS = {
  questions: 'metabase_demo_questions_v1',
  dashboards: 'metabase_demo_dashboards_v1',
  theme: 'metabase_demo_theme_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [questions, setQuestions] = useState<Question[]>(() =>
    loadStored(STORAGE_KEYS.questions, INITIAL_QUESTIONS),
  );
  const [dashboards, setDashboards] = useState<Dashboard[]>(() =>
    loadStored(STORAGE_KEYS.dashboards, INITIAL_DASHBOARDS),
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });
  const [route, setRoute] = useState<ActiveRoute>({ view: 'home' });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
    } catch {
      // ignore
    }
  }, [questions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dashboards, JSON.stringify(dashboards));
    } catch {
      // ignore
    }
  }, [dashboards]);

  const startNewQuestion = (mode: 'visual' | 'sql' = 'visual', table: TableId = 'orders') => {
    const blank: Question = {
      id: `q-${Date.now()}`,
      name: mode === 'sql' ? 'New SQL query' : 'New question',
      description: 'Custom analysis on Sample Database.',
      collectionId: 'our-analytics',
      mode,
      visualQuery: {
        table,
        filters: [],
        aggregation: 'raw',
        aggregationColumn: 'total',
        timeGranularity: 'month',
        limit: 100,
      },
      sqlQuery: `SELECT * FROM ${table} LIMIT 25;`,
      visualization: 'table',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setRoute({ view: 'question', question: blank, sessionKey: `${blank.id}-${Date.now()}` });
    setSidebarOpen(false);
  };

  const openSavedQuestion = (questionId: string) => {
    const found = questions.find((q) => q.id === questionId);
    if (!found) return;
    setRoute({
      view: 'question',
      question: found,
      sessionKey: `${found.id}-${Date.now()}`,
    });
    setSidebarOpen(false);
  };

  const handleSaveQuestion = (saved: Question, addToDashboardId?: string) => {
    setQuestions((prev) => {
      const exists = prev.some((q) => q.id === saved.id);
      if (exists) {
        return prev.map((q) => (q.id === saved.id ? saved : q));
      }
      return [saved, ...prev];
    });

    if (addToDashboardId) {
      setDashboards((prev) =>
        prev.map((d) =>
          d.id === addToDashboardId
            ? {
                ...d,
                cards: [
                  ...d.cards,
                  {
                    id: `c-${Date.now()}`,
                    questionId: saved.id,
                    colSpan: saved.visualization === 'scalar' ? 1 : 2,
                  },
                ],
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : d,
        ),
      );
    }
  };

  const handleAddCardToDashboard = (
    dashboardId: string,
    questionId: string,
    colSpan: 1 | 2 | 3,
  ) => {
    setDashboards((prev) =>
      prev.map((d) =>
        d.id === dashboardId
          ? {
              ...d,
              cards: [...d.cards, { id: `c-${Date.now()}`, questionId, colSpan }],
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : d,
      ),
    );
  };

  const handleRemoveCardFromDashboard = (dashboardId: string, cardId: string) => {
    setDashboards((prev) =>
      prev.map((d) =>
        d.id === dashboardId
          ? {
              ...d,
              cards: d.cards.filter((c) => c.id !== cardId),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : d,
      ),
    );
  };

  const handleResetWorkspace = () => {
    setQuestions(INITIAL_QUESTIONS);
    setDashboards(INITIAL_DASHBOARDS);
    setRoute({ view: 'home' });
  };

  const breadcrumb = useMemo(() => {
    switch (route.view) {
      case 'home':
        return ['Home'];
      case 'dashboard': {
        const dash = dashboards.find((d) => d.id === route.dashboardId);
        return ['Home', 'Dashboards', dash?.name ?? 'Dashboard'];
      }
      case 'question':
        return ['Home', 'Questions', route.question.name];
      case 'browse':
        return ['Home', 'Browse Data', route.table];
      case 'collection': {
        const col = INITIAL_COLLECTIONS.find((c) => c.id === route.collectionId);
        return ['Home', 'Collections', col?.name ?? 'Collection'];
      }
    }
  }, [route, dashboards]);

  const activeDashboard =
    route.view === 'dashboard'
      ? dashboards.find((d) => d.id === route.dashboardId) ?? dashboards[0]
      : null;

  return (
    <div className="min-h-screen flex bg-[#F9FBFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[240px] shrink-0 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => {
              setRoute({ view: 'home' });
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <MetabaseLogo className="w-6 h-6 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Metabase
            </span>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-700 lg:hidden cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <button
              onClick={() => {
                setRoute({ view: 'home' });
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                route.view === 'home'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-[#509EE3]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Home</span>
            </button>

            <button
              onClick={() => {
                setRoute({ view: 'browse', table: 'orders' });
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                route.view === 'browse'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-[#509EE3]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span>Browse data</span>
            </button>

            <button
              onClick={() => startNewQuestion('visual')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                route.view === 'question'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-[#509EE3]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Question builder</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="px-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Dashboards
            </div>
            {dashboards.map((dash) => {
              const active = route.view === 'dashboard' && route.dashboardId === dash.id;
              return (
                <button
                  key={dash.id}
                  onClick={() => {
                    setRoute({ view: 'dashboard', dashboardId: dash.id });
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-950/60 text-[#509EE3]'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dash.name}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="px-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Collections
            </div>
            {INITIAL_COLLECTIONS.map((col) => {
              const active = route.view === 'collection' && route.collectionId === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => {
                    setRoute({ view: 'collection', collectionId: col.id });
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-950/60 text-[#509EE3]'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">{col.name}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            onClick={() => setDarkMode((d) => !d)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
          </button>

          <button
            onClick={handleResetWorkspace}
            title="Reset sample data and dashboards"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              {breadcrumb.map((part, idx) => (
                <span key={idx} className="flex items-center gap-2 truncate">
                  {idx > 0 && <span aria-hidden="true">/</span>}
                  <span
                    className={
                      idx === breadcrumb.length - 1
                        ? 'font-semibold text-slate-900 dark:text-slate-100 truncate'
                        : 'truncate'
                    }
                  >
                    {part}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => startNewQuestion('visual')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New question</span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">
          {route.view === 'home' && (
            <HomeView
              dashboards={dashboards}
              questions={questions}
              collections={INITIAL_COLLECTIONS}
              onOpenDashboard={(id) => setRoute({ view: 'dashboard', dashboardId: id })}
              onOpenQuestion={openSavedQuestion}
              onNewQuestion={startNewQuestion}
              onBrowseTable={(table) => setRoute({ view: 'browse', table })}
            />
          )}

          {route.view === 'dashboard' && activeDashboard && (
            <DashboardView
              dashboard={activeDashboard}
              questions={questions}
              onOpenQuestion={openSavedQuestion}
              onAddCard={handleAddCardToDashboard}
              onRemoveCard={handleRemoveCardFromDashboard}
            />
          )}

          {route.view === 'question' && (
            <QueryBuilderView
              key={route.sessionKey}
              initialQuestion={route.question}
              collections={INITIAL_COLLECTIONS}
              dashboards={dashboards}
              onSaveQuestion={handleSaveQuestion}
            />
          )}

          {route.view === 'browse' && (
            <BrowseDataView
              key={route.table}
              initialTable={route.table}
              onExploreTable={(table) => startNewQuestion('visual', table)}
            />
          )}

          {route.view === 'collection' && (
            <CollectionView
              collectionId={route.collectionId}
              dashboards={dashboards}
              questions={questions}
              onOpenDashboard={(id) => setRoute({ view: 'dashboard', dashboardId: id })}
              onOpenQuestion={openSavedQuestion}
              onNewQuestion={() => startNewQuestion('visual')}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function CollectionView({
  collectionId,
  dashboards,
  questions,
  onOpenDashboard,
  onOpenQuestion,
  onNewQuestion,
}: {
  collectionId: string;
  dashboards: Dashboard[];
  questions: Question[];
  onOpenDashboard: (id: string) => void;
  onOpenQuestion: (id: string) => void;
  onNewQuestion: () => void;
}) {
  const collection =
    INITIAL_COLLECTIONS.find((c) => c.id === collectionId) ?? INITIAL_COLLECTIONS[0];
  const colDashboards = dashboards.filter((d) => d.collectionId === collection.id);
  const colQuestions = questions.filter((q) => q.collectionId === collection.id);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {collection.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {collection.description}
          </p>
        </div>
        <button
          onClick={onNewQuestion}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New question</span>
        </button>
      </div>

      {colDashboards.length === 0 && colQuestions.length === 0 ? (
        <div className="p-10 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            This collection is empty
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Save a question into {collection.name} to organize your team&apos;s metrics.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {colDashboards.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dashboards
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {colDashboards.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onOpenDashboard(d.id)}
                    className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#509EE3] cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {d.name}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {d.cards.length} cards · Updated {d.updatedAt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {colQuestions.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Questions
              </h2>
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                {colQuestions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => onOpenQuestion(q.id)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {q.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {q.description}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#509EE3] capitalize">
                      {q.visualization}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
