import { getTableSchema, peopleData, TABLE_DATA } from '../data/sampleDatabase';
import type {
  ColumnType,
  DashboardFilters,
  DataRow,
  QueryFilter,
  QueryResult,
  QueryResultColumn,
  TableId,
  TimeGranularity,
  VisualQuery,
} from '../types';

function matchesFilter(row: DataRow, filter: QueryFilter): boolean {
  const rawVal = row[filter.column];
  const filterVal = filter.value.trim();
  if (!filterVal) return true;

  if (rawVal === null || rawVal === undefined) {
    return filter.operator === '!=';
  }

  const numRow = typeof rawVal === 'number' ? rawVal : Number(rawVal);
  const numFilter = Number(filterVal);
  const bothNumeric =
    typeof rawVal === 'number' && !Number.isNaN(numFilter) && filterVal !== '';

  switch (filter.operator) {
    case '=':
      return bothNumeric
        ? numRow === numFilter
        : String(rawVal).toLowerCase() === filterVal.toLowerCase();
    case '!=':
      return bothNumeric
        ? numRow !== numFilter
        : String(rawVal).toLowerCase() !== filterVal.toLowerCase();
    case '>':
      return bothNumeric ? numRow > numFilter : String(rawVal) > filterVal;
    case '<':
      return bothNumeric ? numRow < numFilter : String(rawVal) < filterVal;
    case '>=':
      return bothNumeric ? numRow >= numFilter : String(rawVal) >= filterVal;
    case '<=':
      return bothNumeric ? numRow <= numFilter : String(rawVal) <= filterVal;
    case 'contains':
      return String(rawVal).toLowerCase().includes(filterVal.toLowerCase());
    default:
      return true;
  }
}

function formatDateBucket(dateStr: string, granularity: TimeGranularity): string {
  if (!dateStr || granularity === 'none') return dateStr;
  const [year, month] = dateStr.split('-');
  if (!year) return dateStr;
  if (granularity === 'year') return year;
  if (granularity === 'quarter') {
    const m = Number(month || '1');
    const q = Math.ceil(m / 3);
    return `${year}-Q${q}`;
  }
  return `${year}-${month || '01'}`;
}

function applyDashboardFilters(
  rows: DataRow[],
  tableId: TableId,
  dashboardFilters?: DashboardFilters,
): DataRow[] {
  if (!dashboardFilters) return rows;
  const peopleById = new Map(peopleData.map((p) => [Number(p.id), p]));

  return rows.filter((row) => {
    if (dashboardFilters.category && dashboardFilters.category !== 'all') {
      const cat =
        tableId === 'products'
          ? row.category
          : row.product_category;
      if (cat && String(cat) !== dashboardFilters.category) {
        return false;
      }
    }

    if (dashboardFilters.year && dashboardFilters.year !== 'all') {
      const createdAt = String(row.created_at ?? '');
      if (createdAt && !createdAt.startsWith(dashboardFilters.year)) {
        return false;
      }
    }

    if (dashboardFilters.source && dashboardFilters.source !== 'all') {
      if (tableId === 'people') {
        if (String(row.source) !== dashboardFilters.source) return false;
      } else if (tableId === 'orders') {
        const person = peopleById.get(Number(row.user_id));
        if (person && String(person.source) !== dashboardFilters.source) return false;
      }
    }

    return true;
  });
}

export function runVisualQuery(
  query: VisualQuery,
  dashboardFilters?: DashboardFilters,
): QueryResult {
  const start = performance.now();
  const schema = getTableSchema(query.table);
  const rawRows = TABLE_DATA[query.table] ?? [];

  let filtered = applyDashboardFilters(rawRows, query.table, dashboardFilters);
  for (const filter of query.filters) {
    if (filter.value.trim() !== '') {
      filtered = filtered.filter((row) => matchesFilter(row, filter));
    }
  }

  if (query.aggregation === 'raw') {
    const rows = [...filtered];
    if (query.sortBy) {
      const dir = query.sortDirection === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const av = a[query.sortBy!];
        const bv = b[query.sortBy!];
        if (typeof av === 'number' && typeof bv === 'number') {
          return (av - bv) * dir;
        }
        return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
      });
    }
    const limited = query.limit ? rows.slice(0, query.limit) : rows;
    return {
      columns: schema.columns.map((c) => ({ key: c.name, label: c.label, type: c.type })),
      rows: limited,
      executionMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  // Aggregation mode
  const aggCol = query.aggregationColumn || 'total';
  const aggColSchema = schema.columns.find((c) => c.name === aggCol);
  const metricLabel =
    query.aggregation === 'count'
      ? 'Count'
      : `${query.aggregation.toUpperCase()} of ${aggColSchema?.label ?? aggCol}`;
  const metricType: ColumnType =
    query.aggregation === 'count'
      ? 'number'
      : aggColSchema?.type === 'currency'
        ? 'currency'
        : 'number';

  if (!query.groupByColumn) {
    const value = computeAggregation(filtered, query.aggregation, aggCol);
    return {
      columns: [{ key: 'metric', label: metricLabel, type: metricType }],
      rows: [{ metric: value }],
      executionMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  const groupSchema = schema.columns.find((c) => c.name === query.groupByColumn);
  const granularity =
    groupSchema?.type === 'date' ? query.timeGranularity ?? 'month' : 'none';

  const groups = new Map<string, DataRow[]>();
  for (const row of filtered) {
    const rawKey = String(row[query.groupByColumn] ?? 'Unknown');
    const bucket = granularity !== 'none' ? formatDateBucket(rawKey, granularity) : rawKey;
    const list = groups.get(bucket);
    if (list) list.push(row);
    else groups.set(bucket, [row]);
  }

  const aggregatedRows: DataRow[] = Array.from(groups.entries()).map(([groupKey, groupRows]) => ({
    [query.groupByColumn!]: groupKey,
    metric: computeAggregation(groupRows, query.aggregation, aggCol),
  }));

  const sortBy = query.sortBy || (groupSchema?.type === 'date' ? query.groupByColumn : 'metric');
  const sortDir =
    query.sortDirection ?? (groupSchema?.type === 'date' ? 'asc' : 'desc');
  const mult = sortDir === 'desc' ? -1 : 1;

  aggregatedRows.sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    if (typeof av === 'number' && typeof bv === 'number') {
      return (av - bv) * mult;
    }
    return String(av ?? '').localeCompare(String(bv ?? '')) * mult;
  });

  const limited = query.limit ? aggregatedRows.slice(0, query.limit) : aggregatedRows;

  return {
    columns: [
      {
        key: query.groupByColumn,
        label: groupSchema?.label ?? query.groupByColumn,
        type: 'string',
      },
      { key: 'metric', label: metricLabel, type: metricType },
    ],
    rows: limited,
    executionMs: Math.max(1, Math.round(performance.now() - start)),
  };
}

function computeAggregation(rows: DataRow[], agg: string, col: string): number {
  if (agg === 'count') return rows.length;
  const nums = rows
    .map((r) => Number(r[col]))
    .filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;

  switch (agg) {
    case 'sum':
      return Number(nums.reduce((acc, n) => acc + n, 0).toFixed(2));
    case 'avg':
      return Number((nums.reduce((acc, n) => acc + n, 0) / nums.length).toFixed(2));
    case 'min':
      return Number(Math.min(...nums).toFixed(2));
    case 'max':
      return Number(Math.max(...nums).toFixed(2));
    default:
      return rows.length;
  }
}

// Lightweight client-side SQL executor for Orders, Products, People, Reviews
export function runSqlQuery(
  rawSql: string,
  dashboardFilters?: DashboardFilters,
): QueryResult {
  const start = performance.now();
  const sql = rawSql.trim().replace(/;+\s*$/, '');
  if (!sql) {
    return { columns: [], rows: [], executionMs: 0, error: 'Enter a SQL query to run.' };
  }

  try {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    const match = normalized.match(
      /^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0-9_]*))?(.*)$/i,
    );
    if (!match) {
      return {
        columns: [],
        rows: [],
        executionMs: 0,
        error: 'SQL syntax must start with SELECT ... FROM <table>.',
      };
    }

    const selectPart = match[1].trim();
    const tableName = match[2].toLowerCase() as TableId;
    const baseAlias = match[3] && !/^(JOIN|INNER|LEFT|WHERE|GROUP|ORDER|LIMIT)$/i.test(match[3])
      ? match[3].toLowerCase()
      : tableName;
    let remainder = match[3] && /^(JOIN|INNER|LEFT|WHERE|GROUP|ORDER|LIMIT)$/i.test(match[3])
      ? `${match[3]} ${match[4]}`.trim()
      : (match[4] ?? '').trim();

    if (!(tableName in TABLE_DATA)) {
      return {
        columns: [],
        rows: [],
        executionMs: 0,
        error: `Unknown table "${tableName}". Available tables: orders, products, people, reviews.`,
      };
    }

    let rows: DataRow[] = applyDashboardFilters(
      TABLE_DATA[tableName],
      tableName,
      dashboardFilters,
    ).map((r) => {
      const prefixed: DataRow = { ...r };
      for (const [k, v] of Object.entries(r)) {
        prefixed[`${baseAlias}.${k}`] = v;
        prefixed[`${tableName}.${k}`] = v;
      }
      return prefixed;
    });

    // Optional single JOIN support
    const joinMatch = remainder.match(
      /^(?:INNER\s+|LEFT\s+)?JOIN\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0-9_]*))?\s+ON\s+([a-zA-Z0-9_.]+)\s*=\s*([a-zA-Z0-9_.]+)(.*)$/i,
    );
    if (joinMatch) {
      const joinTable = joinMatch[1].toLowerCase() as TableId;
      const joinAlias =
        joinMatch[2] && !/^(WHERE|GROUP|ORDER|LIMIT)$/i.test(joinMatch[2])
          ? joinMatch[2].toLowerCase()
          : joinTable;
      const leftKey = joinMatch[3].toLowerCase();
      const rightKey = joinMatch[4].toLowerCase();
      remainder =
        joinMatch[2] && /^(WHERE|GROUP|ORDER|LIMIT)$/i.test(joinMatch[2])
          ? `${joinMatch[2]} ${joinMatch[5]}`.trim()
          : (joinMatch[5] ?? '').trim();

      if (!(joinTable in TABLE_DATA)) {
        return {
          columns: [],
          rows: [],
          executionMs: 0,
          error: `Unknown joined table "${joinTable}".`,
        };
      }

      const joinRows = TABLE_DATA[joinTable];
      const joined: DataRow[] = [];
      for (const baseRow of rows) {
        const leftVal = resolveColumnValue(baseRow, leftKey) ?? resolveColumnValue(baseRow, rightKey);
        for (const jRow of joinRows) {
          const jPrefixed: DataRow = {};
          for (const [k, v] of Object.entries(jRow)) {
            jPrefixed[`${joinAlias}.${k}`] = v;
            jPrefixed[`${joinTable}.${k}`] = v;
            if (!(k in baseRow)) {
              jPrefixed[k] = v;
            }
          }
          const rightVal =
            resolveColumnValue(jPrefixed, rightKey) ?? resolveColumnValue(jPrefixed, leftKey);
          if (leftVal !== undefined && rightVal !== undefined && leftVal === rightVal) {
            joined.push({ ...baseRow, ...jPrefixed });
          }
        }
      }
      rows = joined;
    }

    // Parse WHERE, GROUP BY, ORDER BY, LIMIT
    let whereClause = '';
    let groupByClause = '';
    let orderByClause = '';
    let limitCount: number | undefined;

    const limitMatch = remainder.match(/\bLIMIT\s+(\d+)\s*$/i);
    if (limitMatch) {
      limitCount = Number(limitMatch[1]);
      remainder = remainder.slice(0, limitMatch.index).trim();
    }

    const orderMatch = remainder.match(/\bORDER\s+BY\s+(.+)$/i);
    if (orderMatch) {
      orderByClause = orderMatch[1].trim();
      remainder = remainder.slice(0, orderMatch.index).trim();
    }

    const groupMatch = remainder.match(/\bGROUP\s+BY\s+(.+)$/i);
    if (groupMatch) {
      groupByClause = groupMatch[1].trim();
      remainder = remainder.slice(0, groupMatch.index).trim();
    }

    const whereMatch = remainder.match(/\bWHERE\s+(.+)$/i);
    if (whereMatch) {
      whereClause = whereMatch[1].trim();
    }

    if (whereClause) {
      rows = rows.filter((row) => evaluateWhere(row, whereClause));
    }

    const selectItems = splitTopLevelCommas(selectPart);
    const hasAggregate = selectItems.some((item) =>
      /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(item),
    );

    let resultRows: DataRow[] = [];
    let resultColumns: QueryResultColumn[] = [];

    if (groupByClause || hasAggregate) {
      const groupKeys = groupByClause ? splitTopLevelCommas(groupByClause) : [];
      const buckets = new Map<string, { groupValues: Record<string, string | number | boolean | null>; items: DataRow[] }>();

      for (const row of rows) {
        const keyParts: string[] = [];
        const groupValues: Record<string, string | number | boolean | null> = {};
        for (const gk of groupKeys) {
          const val = evaluateSelectExpression(row, gk);
          keyParts.push(String(val ?? 'NULL'));
          groupValues[gk] = val;
        }
        const composite = keyParts.join('||');
        const entry = buckets.get(composite);
        if (entry) entry.items.push(row);
        else buckets.set(composite, { groupValues, items: [row] });
      }

      if (buckets.size === 0 && groupKeys.length === 0) {
        buckets.set('__all__', { groupValues: {}, items: [] });
      }

      const parsedSelects = selectItems.map((rawItem) => parseSelectItem(rawItem));
      resultColumns = parsedSelects.map((s) => ({
        key: s.alias,
        label: s.alias,
        type: inferColumnType(s.expr, tableName),
      }));

      resultRows = Array.from(buckets.values()).map(({ items }) => {
        const out: DataRow = {};
        for (const s of parsedSelects) {
          out[s.alias] = evaluateAggExpression(items, s.expr);
        }
        return out;
      });
    } else if (selectPart === '*') {
      const schema = getTableSchema(tableName);
      resultColumns = schema.columns.map((c) => ({
        key: c.name,
        label: c.label,
        type: c.type,
      }));
      resultRows = rows.map((r) => {
        const clean: DataRow = {};
        for (const col of resultColumns) {
          clean[col.key] = r[col.key] ?? null;
        }
        return clean;
      });
    } else {
      const parsedSelects = selectItems.map((rawItem) => parseSelectItem(rawItem));
      resultColumns = parsedSelects.map((s) => ({
        key: s.alias,
        label: s.alias,
        type: inferColumnType(s.expr, tableName),
      }));
      resultRows = rows.map((row) => {
        const out: DataRow = {};
        for (const s of parsedSelects) {
          out[s.alias] = evaluateSelectExpression(row, s.expr);
        }
        return out;
      });
    }

    if (orderByClause) {
      const orderSpecs = splitTopLevelCommas(orderByClause).map((part) => {
        const m = part.trim().match(/^(.+?)(?:\s+(ASC|DESC))?$/i);
        return {
          key: (m?.[1] ?? part).trim(),
          dir: (m?.[2]?.toUpperCase() === 'DESC' ? -1 : 1) as 1 | -1,
        };
      });
      resultRows.sort((a, b) => {
        for (const spec of orderSpecs) {
          const av = resolveColumnValue(a, spec.key);
          const bv = resolveColumnValue(b, spec.key);
          if (typeof av === 'number' && typeof bv === 'number') {
            if (av !== bv) return (av - bv) * spec.dir;
          } else {
            const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return cmp * spec.dir;
          }
        }
        return 0;
      });
    }

    if (limitCount !== undefined) {
      resultRows = resultRows.slice(0, limitCount);
    }

    return {
      columns: resultColumns,
      rows: resultRows,
      executionMs: Math.max(1, Math.round(performance.now() - start)),
    };
  } catch (err) {
    return {
      columns: [],
      rows: [],
      executionMs: 0,
      error: err instanceof Error ? err.message : 'Unable to execute SQL query.',
    };
  }
}

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let current = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "'" && input[i - 1] !== '\\') inSingle = !inSingle;
    else if (!inSingle && ch === '(') depth++;
    else if (!inSingle && ch === ')') depth = Math.max(0, depth - 1);
    else if (!inSingle && depth === 0 && ch === ',') {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseSelectItem(raw: string): { expr: string; alias: string } {
  const asMatch = raw.match(/^(.+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*|"[^"]+")$/i);
  if (asMatch) {
    return {
      expr: asMatch[1].trim(),
      alias: asMatch[2].replace(/^"|"$/g, ''),
    };
  }
  const cleanExpr = raw.trim();
  const simpleName = cleanExpr.includes('.') ? cleanExpr.split('.').pop()! : cleanExpr;
  return { expr: cleanExpr, alias: simpleName };
}

function resolveColumnValue(row: DataRow, key: string): string | number | boolean | null {
  const clean = key.trim().toLowerCase();
  if (clean in row) return row[clean];
  for (const [k, v] of Object.entries(row)) {
    if (k.toLowerCase() === clean) return v;
  }
  if (clean.includes('.')) {
    const bare = clean.split('.').pop()!;
    if (bare in row) return row[bare];
  }
  return null;
}

function evaluateSelectExpression(row: DataRow, expr: string): string | number | boolean | null {
  const truncMatch = expr.match(
    /^DATE_TRUNC\s*\(\s*'([^']+)'\s*,\s*([a-zA-Z0-9_.]+)\s*\)$/i,
  );
  if (truncMatch) {
    const unit = truncMatch[1].toLowerCase() as TimeGranularity;
    const val = String(resolveColumnValue(row, truncMatch[2]) ?? '');
    return formatDateBucket(val, unit === 'quarter' || unit === 'year' ? unit : 'month');
  }

  const substrMatch = expr.match(
    /^SUBSTR(?:ING)?\s*\(\s*([a-zA-Z0-9_.]+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i,
  );
  if (substrMatch) {
    const val = String(resolveColumnValue(row, substrMatch[1]) ?? '');
    const startIdx = Math.max(0, Number(substrMatch[2]) - 1);
    const len = Number(substrMatch[3]);
    return val.slice(startIdx, startIdx + len);
  }

  return resolveColumnValue(row, expr);
}

function evaluateAggExpression(rows: DataRow[], expr: string): string | number | boolean | null {
  const aggMatch = expr.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*(.+?)\s*\)$/i);
  if (aggMatch) {
    const fn = aggMatch[1].toLowerCase();
    const inner = aggMatch[2].trim();
    if (fn === 'count') {
      if (inner === '*') return rows.length;
      const distinctMatch = inner.match(/^DISTINCT\s+(.+)$/i);
      if (distinctMatch) {
        const set = new Set(rows.map((r) => String(evaluateSelectExpression(r, distinctMatch[1]))));
        return set.size;
      }
      return rows.filter((r) => evaluateSelectExpression(r, inner) !== null).length;
    }
    const colKey = inner.includes('.') ? inner.split('.').pop()! : inner;
    return computeAggregation(rows, fn, colKey);
  }
  if (rows.length === 0) return null;
  return evaluateSelectExpression(rows[0], expr);
}

function evaluateWhere(row: DataRow, whereClause: string): boolean {
  const orParts = whereClause.split(/\s+OR\s+/i);
  return orParts.some((orPart) => {
    const andParts = orPart.split(/\s+AND\s+/i);
    return andParts.every((cond) => evaluateCondition(row, cond.trim()));
  });
}

function evaluateCondition(row: DataRow, cond: string): boolean {
  const likeMatch = cond.match(/^([a-zA-Z0-9_.]+)\s+(NOT\s+)?LIKE\s+'([^']*)'$/i);
  if (likeMatch) {
    const val = String(resolveColumnValue(row, likeMatch[1]) ?? '').toLowerCase();
    const pattern = likeMatch[3].toLowerCase().replace(/%/g, '');
    const matched = val.includes(pattern);
    return likeMatch[2] ? !matched : matched;
  }

  const opMatch = cond.match(/^([a-zA-Z0-9_.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
  if (!opMatch) return true;
  const colVal = resolveColumnValue(row, opMatch[1]);
  const op = opMatch[2] === '<>' ? '!=' : opMatch[2];
  const rawLiteral = opMatch[3].trim().replace(/^'|'$/g, '');

  const numCol = typeof colVal === 'number' ? colVal : Number(colVal);
  const numLit = Number(rawLiteral);
  const isNumeric = typeof colVal === 'number' && !Number.isNaN(numLit);

  switch (op) {
    case '=':
      return isNumeric
        ? numCol === numLit
        : String(colVal ?? '').toLowerCase() === rawLiteral.toLowerCase();
    case '!=':
      return isNumeric
        ? numCol !== numLit
        : String(colVal ?? '').toLowerCase() !== rawLiteral.toLowerCase();
    case '>':
      return isNumeric ? numCol > numLit : String(colVal ?? '') > rawLiteral;
    case '<':
      return isNumeric ? numCol < numLit : String(colVal ?? '') < rawLiteral;
    case '>=':
      return isNumeric ? numCol >= numLit : String(colVal ?? '') >= rawLiteral;
    case '<=':
      return isNumeric ? numCol <= numLit : String(colVal ?? '') <= rawLiteral;
    default:
      return true;
  }
}

function inferColumnType(expr: string, tableId: TableId): ColumnType {
  const lower = expr.toLowerCase();
  if (lower.startsWith('count(')) return 'number';
  if (/(total|subtotal|tax|discount|price|revenue|sales)/.test(lower)) return 'currency';
  if (/(avg\(|sum\(|min\(|max\(|rating|quantity|\bid\b)/.test(lower)) return 'number';
  const schema = getTableSchema(tableId);
  const col = schema.columns.find((c) => lower.endsWith(c.name));
  return col?.type ?? 'string';
}

export function formatCellValue(value: unknown, type: ColumnType): string {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'currency' && typeof value === 'number') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  }
  if (type === 'number' && typeof value === 'number') {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 2,
    }).format(value);
  }
  return String(value);
}

export function exportResultToCsv(result: QueryResult, filename: string): void {
  const header = result.columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
  const lines = result.rows.map((row) =>
    result.columns
      .map((col) => {
        const val = row[col.key] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(','),
  );
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename.replace(/[^a-z0-9-_]/gi, '_').toLowerCase()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
