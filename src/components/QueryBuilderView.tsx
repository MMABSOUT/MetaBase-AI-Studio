import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Code2,
  Download,
  Hash,
  LineChart,
  PieChart,
  Play,
  Plus,
  Save,
  SlidersHorizontal,
  Table as TableIcon,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { SQL_SNIPPETS } from '../data/initialContent';
import { getTableSchema, SAMPLE_TABLES } from '../data/sampleDatabase';
import { exportResultToCsv, runSqlQuery, runVisualQuery } from '../engine/queryEngine';
import type {
  AggregationType,
  Collection,
  Dashboard,
  FilterOperator,
  Question,
  QueryFilter,
  TableId,
  TimeGranularity,
  VisualizationType,
  VisualQuery,
} from '../types';
import { Visualization } from './Visualization';

interface QueryBuilderViewProps {
  initialQuestion: Question;
  collections: Collection[];
  dashboards: Dashboard[];
  onSaveQuestion: (question: Question, addToDashboardId?: string) => void;
}

const VIZ_OPTIONS: Array<{ id: VisualizationType; label: string; icon: typeof TableIcon }> = [
  { id: 'table', label: 'Table', icon: TableIcon },
  { id: 'bar', label: 'Bar', icon: BarChart3 },
  { id: 'line', label: 'Line', icon: LineChart },
  { id: 'area', label: 'Area', icon: TrendingUp },
  { id: 'pie', label: 'Pie', icon: PieChart },
  { id: 'scalar', label: 'Number', icon: Hash },
];

export function QueryBuilderView({
  initialQuestion,
  collections,
  dashboards,
  onSaveQuestion,
}: QueryBuilderViewProps) {
  const [name, setName] = useState(initialQuestion.name);
  const [description, setDescription] = useState(initialQuestion.description);
  const [mode, setMode] = useState<'visual' | 'sql'>(initialQuestion.mode);
  const [visualQuery, setVisualQuery] = useState<VisualQuery>(initialQuestion.visualQuery);
  const [sqlDraft, setSqlDraft] = useState(initialQuestion.sqlQuery);
  const [executedSql, setExecutedSql] = useState(initialQuestion.sqlQuery);
  const [visualization, setVisualization] = useState<VisualizationType>(
    initialQuestion.visualization,
  );
  const [showSchemaRef, setShowSchemaRef] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveCollectionId, setSaveCollectionId] = useState(initialQuestion.collectionId);
  const [saveDashboardId, setSaveDashboardId] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const activeSchema = useMemo(() => getTableSchema(visualQuery.table), [visualQuery.table]);
  const numericColumns = useMemo(
    () => activeSchema.columns.filter((c) => c.type === 'number' || c.type === 'currency'),
    [activeSchema],
  );

  const result = useMemo(() => {
    if (mode === 'sql') {
      return runSqlQuery(executedSql);
    }
    return runVisualQuery(visualQuery);
  }, [mode, executedSql, visualQuery]);

  const handleTableChange = (table: TableId) => {
    const schema = getTableSchema(table);
    const firstNum = schema.columns.find((c) => c.type === 'currency' || c.type === 'number');
    setVisualQuery({
      table,
      filters: [],
      aggregation: 'raw',
      aggregationColumn: firstNum?.name,
      groupByColumn: undefined,
      timeGranularity: 'month',
      limit: 100,
    });
  };

  const handleAddFilter = () => {
    const firstCol = activeSchema.columns[0]?.name ?? 'id';
    const nextFilter: QueryFilter = {
      id: `f-${Date.now()}`,
      column: firstCol,
      operator: '=',
      value: '',
    };
    setVisualQuery((q) => ({ ...q, filters: [...q.filters, nextFilter] }));
  };

  const handleUpdateFilter = (id: string, patch: Partial<QueryFilter>) => {
    setVisualQuery((q) => ({
      ...q,
      filters: q.filters.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleRemoveFilter = (id: string) => {
    setVisualQuery((q) => ({
      ...q,
      filters: q.filters.filter((f) => f.id !== id),
    }));
  };

  const handleRunSql = () => {
    setExecutedSql(sqlDraft);
  };

  const handleSave = () => {
    const saved: Question = {
      id: initialQuestion.id || `q-${Date.now()}`,
      name: name.trim() || 'Untitled question',
      description: description.trim() || 'Custom query on Sample Database.',
      collectionId: saveCollectionId,
      mode,
      visualQuery,
      sqlQuery: sqlDraft,
      visualization,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveQuestion(saved, saveDashboardId || undefined);
    setShowSaveModal(false);
    setSaveNotice('Question saved');
    setTimeout(() => setSaveNotice(null), 2500);
  };

  const groupColumnSchema = activeSchema.columns.find(
    (c) => c.name === visualQuery.groupByColumn,
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Question title"
            className="w-full max-w-xl text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-[#509EE3] focus:outline-none py-0.5"
          />
          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Sample Database</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{result.rows.length} rows</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{result.executionMs} ms</span>
            {saveNotice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  {saveNotice}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              onClick={() => setMode('visual')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                mode === 'visual'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Visual Builder</span>
            </button>
            <button
              onClick={() => setMode('sql')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                mode === 'sql'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>SQL Editor</span>
            </button>
          </div>

          <button
            onClick={() => exportResultToCsv(result, name || 'query-results')}
            disabled={result.rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {mode === 'visual' ? (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Data table
              <select
                value={visualQuery.table}
                onChange={(e) => handleTableChange(e.target.value as TableId)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                {SAMPLE_TABLES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Summarize
              <select
                value={visualQuery.aggregation}
                onChange={(e) => {
                  const agg = e.target.value as AggregationType;
                  setVisualQuery((q) => ({
                    ...q,
                    aggregation: agg,
                    aggregationColumn:
                      q.aggregationColumn || numericColumns[0]?.name || 'id',
                  }));
                }}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="raw">Raw data (all columns)</option>
                <option value="count">Count of rows</option>
                <option value="sum">Sum of column</option>
                <option value="avg">Average of column</option>
                <option value="min">Minimum of column</option>
                <option value="max">Maximum of column</option>
              </select>
            </label>

            {visualQuery.aggregation !== 'raw' && visualQuery.aggregation !== 'count' ? (
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Metric column
                <select
                  value={visualQuery.aggregationColumn || numericColumns[0]?.name || ''}
                  onChange={(e) =>
                    setVisualQuery((q) => ({ ...q, aggregationColumn: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  {numericColumns.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Row limit
                <select
                  value={visualQuery.limit ?? 100}
                  onChange={(e) =>
                    setVisualQuery((q) => ({ ...q, limit: Number(e.target.value) }))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value={10}>10 rows</option>
                  <option value={25}>25 rows</option>
                  <option value={50}>50 rows</option>
                  <option value={100}>100 rows</option>
                  <option value={500}>500 rows</option>
                </select>
              </label>
            )}

            {visualQuery.aggregation !== 'raw' ? (
              <div className="flex gap-2">
                <label className="block flex-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Group by
                  <select
                    value={visualQuery.groupByColumn ?? ''}
                    onChange={(e) =>
                      setVisualQuery((q) => ({
                        ...q,
                        groupByColumn: e.target.value || undefined,
                      }))
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="">No grouping</option>
                    {activeSchema.columns.map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </label>

                {groupColumnSchema?.type === 'date' && (
                  <label className="block w-28 text-xs font-medium text-slate-600 dark:text-slate-400">
                    Period
                    <select
                      value={visualQuery.timeGranularity ?? 'month'}
                      onChange={(e) =>
                        setVisualQuery((q) => ({
                          ...q,
                          timeGranularity: e.target.value as TimeGranularity,
                        }))
                      }
                      className="mt-1 w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="month">Month</option>
                      <option value="quarter">Quarter</option>
                      <option value="year">Year</option>
                    </select>
                  </label>
                )}
              </div>
            ) : (
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Sort by
                <select
                  value={visualQuery.sortBy ?? ''}
                  onChange={(e) =>
                    setVisualQuery((q) => ({
                      ...q,
                      sortBy: e.target.value || undefined,
                    }))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="">Default order</option>
                  {activeSchema.columns.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Filters ({visualQuery.filters.length})
              </span>
              <button
                onClick={handleAddFilter}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#509EE3] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add filter</span>
              </button>
            </div>

            {visualQuery.filters.map((filter) => (
              <div key={filter.id} className="flex flex-wrap items-center gap-2">
                <select
                  value={filter.column}
                  onChange={(e) => handleUpdateFilter(filter.id, { column: e.target.value })}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                >
                  {activeSchema.columns.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.label}
                    </option>
                  ))}
                </select>

                <select
                  value={filter.operator}
                  onChange={(e) =>
                    handleUpdateFilter(filter.id, { operator: e.target.value as FilterOperator })
                  }
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                >
                  <option value="=">is (=)</option>
                  <option value="!=">is not (!=)</option>
                  <option value="contains">contains</option>
                  <option value=">">&gt;</option>
                  <option value="<">&lt;</option>
                  <option value=">=">&gt;=</option>
                  <option value="<=">&lt;=</option>
                </select>

                <input
                  type="text"
                  value={filter.value}
                  placeholder="Enter value..."
                  onChange={(e) => handleUpdateFilter(filter.id, { value: e.target.value })}
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#509EE3]"
                />

                <button
                  onClick={() => handleRemoveFilter(filter.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                  aria-label="Remove filter"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div
            className={`${
              showSchemaRef ? 'lg:col-span-3' : 'lg:col-span-4'
            } rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Snippets:
                </span>
                {SQL_SNIPPETS.map((snippet) => (
                  <button
                    key={snippet.label}
                    onClick={() => {
                      setSqlDraft(snippet.sql);
                      setExecutedSql(snippet.sql);
                      setVisualization(snippet.viz);
                    }}
                    className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-[#509EE3] hover:text-[#509EE3] whitespace-nowrap cursor-pointer"
                  >
                    {snippet.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSchemaRef(!showSchemaRef)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Data reference</span>
                </button>
                <button
                  onClick={handleRunSql}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#509EE3] text-white hover:bg-[#3A8CD6] whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run query</span>
                </button>
              </div>
            </div>

            <textarea
              value={sqlDraft}
              onChange={(e) => setSqlDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleRunSql();
                }
              }}
              rows={6}
              spellCheck={false}
              className="w-full p-4 font-mono text-xs leading-relaxed bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none resize-y"
              placeholder="SELECT * FROM orders LIMIT 25;"
            />
          </div>

          {showSchemaRef && (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[260px] overflow-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Tables & Columns
                </span>
                <button
                  onClick={() => setShowSchemaRef(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {SAMPLE_TABLES.map((t) => (
                <div key={t.id} className="space-y-1">
                  <div className="text-xs font-semibold text-[#509EE3]">{t.id}</div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t.columns.map((c) => c.name).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {VIZ_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = visualization === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setVisualization(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#509EE3] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {result.rows.length} {result.rows.length === 1 ? 'result' : 'results'}
          </span>
        </div>

        <div className="min-h-[300px]">
          <Visualization result={result} type={visualization} />
        </div>
      </div>

      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Save question
              </h2>
              <button
                onClick={() => setShowSaveModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Description
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Collection
                <select
                  value={saveCollectionId}
                  onChange={(e) => setSaveCollectionId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Add to dashboard (optional)
                <select
                  value={saveDashboardId}
                  onChange={(e) => setSaveDashboardId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="">Do not add to dashboard</option>
                  {dashboards.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] cursor-pointer"
              >
                Save question
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
