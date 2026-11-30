import { useMemo, useState } from 'react';
import { BarChart3, Database, Search } from 'lucide-react';
import { getTableSchema, SAMPLE_TABLES, TABLE_DATA } from '../data/sampleDatabase';
import { formatCellValue } from '../engine/queryEngine';
import type { TableId } from '../types';

interface BrowseDataViewProps {
  initialTable: TableId;
  onExploreTable: (table: TableId) => void;
}

export function BrowseDataView({ initialTable, onExploreTable }: BrowseDataViewProps) {
  const [selectedTable, setSelectedTable] = useState<TableId>(initialTable);
  const [searchTerm, setSearchTerm] = useState('');

  const schema = useMemo(() => getTableSchema(selectedTable), [selectedTable]);
  const rows = TABLE_DATA[selectedTable];

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q)),
    );
  }, [rows, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-7 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sample Database
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect tables, column types, and raw records before querying.
          </p>
        </div>

        <button
          onClick={() => onExploreTable(selectedTable)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#509EE3] text-white hover:bg-[#3A8CD6] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Explore {schema.name}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {SAMPLE_TABLES.map((table) => {
          const active = table.id === selectedTable;
          return (
            <button
              key={table.id}
              onClick={() => {
                setSelectedTable(table.id);
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[#509EE3] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#509EE3]'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{table.name}</span>
              <span className="opacity-75 tabular-nums">({TABLE_DATA[table.id].length})</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{schema.name}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{schema.description}</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter rows..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#509EE3]"
            />
          </div>
        </div>

        <div className="overflow-auto max-h-[540px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                {schema.columns.map((col) => {
                  const isNum = col.type === 'number' || col.type === 'currency';
                  return (
                    <th
                      key={col.name}
                      className={`py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap ${
                        isNum ? 'text-right' : 'text-left'
                      }`}
                    >
                      <div>{col.label}</div>
                      <div className="text-[10px] font-normal font-mono text-slate-400">
                        {col.type}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={schema.columns.length}
                    className="py-10 text-center text-slate-500 dark:text-slate-400"
                  >
                    No matching rows found in {schema.name}.
                  </td>
                </tr>
              ) : (
                filteredRows.slice(0, 120).map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-sky-50/50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    {schema.columns.map((col) => {
                      const isNum = col.type === 'number' || col.type === 'currency';
                      return (
                        <td
                          key={col.name}
                          className={`py-2 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap ${
                            isNum
                              ? 'text-right tabular-nums font-mono text-[11.5px]'
                              : 'max-w-[260px] truncate'
                          }`}
                        >
                          {formatCellValue(row[col.name], col.type)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
