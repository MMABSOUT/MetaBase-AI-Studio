export type ColumnType = 'number' | 'currency' | 'string' | 'date' | 'boolean';

export interface ColumnSchema {
  name: string;
  label: string;
  type: ColumnType;
  description?: string;
}

export type TableId = 'orders' | 'products' | 'people' | 'reviews';

export interface TableSchema {
  id: TableId;
  name: string;
  description: string;
  columns: ColumnSchema[];
}

export type FilterOperator = '=' | '!=' | '>' | '<' | '>=' | '<=' | 'contains';

export interface QueryFilter {
  id: string;
  column: string;
  operator: FilterOperator;
  value: string;
}

export type AggregationType = 'raw' | 'count' | 'sum' | 'avg' | 'min' | 'max';
export type TimeGranularity = 'none' | 'month' | 'quarter' | 'year';

export interface VisualQuery {
  table: TableId;
  filters: QueryFilter[];
  aggregation: AggregationType;
  aggregationColumn?: string;
  groupByColumn?: string;
  timeGranularity?: TimeGranularity;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  limit?: number;
}

export type VisualizationType = 'table' | 'bar' | 'line' | 'area' | 'pie' | 'scalar';

export interface Question {
  id: string;
  name: string;
  description: string;
  collectionId: string;
  mode: 'visual' | 'sql';
  visualQuery: VisualQuery;
  sqlQuery: string;
  visualization: VisualizationType;
  updatedAt: string;
}

export interface DashboardCard {
  id: string;
  questionId: string;
  colSpan: 1 | 2 | 3;
}

export interface Dashboard {
  id: string;
  name: string;
  description: string;
  collectionId: string;
  cards: DashboardCard[];
  updatedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
}

export interface DashboardFilters {
  category: string;
  year: string;
  source: string;
}

export type DataRow = Record<string, string | number | boolean | null>;

export interface QueryResultColumn {
  key: string;
  label: string;
  type: ColumnType;
}

export interface QueryResult {
  columns: QueryResultColumn[];
  rows: DataRow[];
  executionMs: number;
  error?: string;
}
