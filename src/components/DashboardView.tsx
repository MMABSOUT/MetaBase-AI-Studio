import { useMemo, useState } from 'react';
import { ExternalLink, Filter, Plus, Trash2, X } from 'lucide-react';
import { runSqlQuery, runVisualQuery } from '../engine/queryEngine';
import type { Dashboard, DashboardFilters, Question } from '../types';
import { Visualization } from './Visualization';

interface DashboardViewProps {
  dashboard: Dashboard;
  questions: Question[];
  onOpenQuestion: (questionId: string) => void;
  onAddCard: (dashboardId: string, questionId: string, colSpan: 1 | 2 | 3) => void;
  onRemoveCard: (dashboardId: string, cardId: string) => void;
}

export function DashboardView({
  dashboard,
  questions,
  onOpenQuestion,
  onAddCard,
  onRemoveCard,
}: DashboardViewProps) {
  const [filters, setFilters] = useState<DashboardFilters>({
    category: 'all',
    year: 'all',
    source: 'all',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState(questions[0]?.id ?? '');
  const [selectedSpan, setSelectedSpan] = useState<1 | 2 | 3>(1);

  const hasActiveFilter =
    filters.category !== 'all' || filters.year !== 'all' || filters.source !== 'all';

  const cardResults = useMemo(() => {
    return dashboard.cards.map((card) => {
      const question = questions.find((q) => q.id === card.questionId);
      if (!question) {
        return { card, question: null, result: null };
      }
      const result =
        question.mode === 'sql'
          ? runSqlQuery(question.sqlQuery, filters)
          : runVisualQuery(question.visualQuery, filters);
      return { card, question, result };
    });
  }, [dashboard.cards, questions, filters]);

  const handleConfirmAdd = () => {
    if (!selectedQuestionId) return;
    onAddCard(dashboard.id, selectedQuestionId, selectedSpan);
    setShowAddModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {dashboard.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {dashboard.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add question</span>
          </button>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isEditing
                ? 'bg-[#509EE3] text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {isEditing ? 'Done editing' : 'Edit layout'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 pr-2">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters</span>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Category</span>
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-[#509EE3]"
          >
            <option value="all">All categories</option>
            <option value="Gizmo">Gizmo</option>
            <option value="Gadget">Gadget</option>
            <option value="Widget">Widget</option>
            <option value="Doohickey">Doohickey</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Year</span>
          <select
            value={filters.year}
            onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-[#509EE3]"
          >
            <option value="all">All years</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Source</span>
          <select
            value={filters.source}
            onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value }))}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:border-[#509EE3]"
          >
            <option value="all">All channels</option>
            <option value="Organic">Organic</option>
            <option value="Google">Google</option>
            <option value="Affiliate">Affiliate</option>
            <option value="Facebook">Facebook</option>
            <option value="Twitter">Twitter</option>
          </select>
        </label>

        {hasActiveFilter && (
          <button
            onClick={() => setFilters({ category: 'all', year: 'all', source: 'all' })}
            className="ml-auto text-xs font-medium text-[#509EE3] hover:underline whitespace-nowrap cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {cardResults.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            This dashboard has no cards yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add a saved question to visualize metrics here.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] cursor-pointer"
          >
            Add first question
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {cardResults.map(({ card, question, result }) => {
            if (!question || !result) return null;
            const spanClass =
              card.colSpan === 3
                ? 'lg:col-span-3'
                : card.colSpan === 2
                  ? 'lg:col-span-2'
                  : 'lg:col-span-1';

            return (
              <div
                key={card.id}
                className={`${spanClass} flex flex-col p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <button
                      onClick={() => onOpenQuestion(question.id)}
                      className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-[#509EE3] truncate block max-w-full cursor-pointer"
                    >
                      {question.name}
                    </button>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {question.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onOpenQuestion(question.id)}
                      title="Open in Question Builder"
                      className="p-1.5 rounded-md text-slate-400 hover:text-[#509EE3] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    {isEditing && (
                      <button
                        onClick={() => onRemoveCard(dashboard.id, card.id)}
                        title="Remove card"
                        className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-h-[120px]">
                  <Visualization result={result} type={question.visualization} compact />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add question to dashboard
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Saved question
                <select
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  {questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name} ({q.visualization})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Card width
                <select
                  value={selectedSpan}
                  onChange={(e) => setSelectedSpan(Number(e.target.value) as 1 | 2 | 3)}
                  className="mt-1.5 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value={1}>One-third width (1 column)</option>
                  <option value={2}>Two-thirds width (2 columns)</option>
                  <option value={3}>Full width (3 columns)</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAdd}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] cursor-pointer"
              >
                Add card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
