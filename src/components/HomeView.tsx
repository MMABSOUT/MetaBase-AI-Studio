import { ArrowRight, BarChart3, Code2, Database, LayoutDashboard } from 'lucide-react';
import { SAMPLE_TABLES, TABLE_DATA } from '../data/sampleDatabase';
import type { Collection, Dashboard, Question, TableId } from '../types';

interface HomeViewProps {
  dashboards: Dashboard[];
  questions: Question[];
  collections: Collection[];
  onOpenDashboard: (id: string) => void;
  onOpenQuestion: (id: string) => void;
  onNewQuestion: (mode: 'visual' | 'sql', table?: TableId) => void;
  onBrowseTable: (table: TableId) => void;
}

export function HomeView({
  dashboards,
  questions,
  collections,
  onOpenDashboard,
  onOpenQuestion,
  onNewQuestion,
  onBrowseTable,
}: HomeViewProps) {
  const getCollectionName = (id: string) =>
    collections.find((c) => c.id === id)?.name ?? 'Our Analytics';

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Good afternoon, Alex
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Explore the Sample Database, write SQL queries, or open a team dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNewQuestion('visual')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Ask a question</span>
          </button>
          <button
            onClick={() => onNewQuestion('sql')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            <span>SQL query</span>
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Dashboards
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {dashboards.length} dashboards
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dashboards.map((dash) => (
            <button
              key={dash.id}
              onClick={() => onOpenDashboard(dash.id)}
              className="group text-left p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#509EE3] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-[#509EE3] flex items-center justify-center shrink-0">
                    <LayoutDashboard className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#509EE3] truncate">
                      {dash.name}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{getCollectionName(dash.collectionId)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{dash.cards.length} cards</span>
                      <span aria-hidden="true">·</span>
                      <span>Updated {dash.updatedAt}</span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#509EE3] shrink-0 mt-1" />
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                {dash.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Sample Database tables
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click a table to explore rows or start a question
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SAMPLE_TABLES.map((table) => {
            const rowCount = TABLE_DATA[table.id].length;
            return (
              <div
                key={table.id}
                className="flex flex-col justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <Database className="w-4 h-4 text-[#509EE3] shrink-0" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {table.name}
                    </h3>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {rowCount} rows · {table.columns.length} columns
                  </div>
                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {table.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onBrowseTable(table.id)}
                    className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#509EE3] whitespace-nowrap cursor-pointer"
                  >
                    Browse rows
                  </button>
                  <button
                    onClick={() => onNewQuestion('visual', table.id)}
                    className="text-xs font-medium text-[#509EE3] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Explore →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Saved questions
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {questions.length} saved
          </span>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {questions.map((q) => (
            <button
              key={q.id}
              onClick={() => onOpenQuestion(q.id)}
              className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {q.name}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{getCollectionName(q.collectionId)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.mode === 'sql' ? 'Native SQL' : 'Visual query'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{q.visualization}</span>
                </div>
              </div>
              <span className="text-xs font-medium text-[#509EE3] whitespace-nowrap shrink-0">
                Open
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
