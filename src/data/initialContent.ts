import type { Collection, Dashboard, Question } from '../types';

export const INITIAL_COLLECTIONS: Collection[] = [
  {
    id: 'our-analytics',
    name: 'Our Analytics',
    description: 'Company-wide dashboards and verified business metrics.',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Acquisition channels, customer sources, and conversion trends.',
  },
  {
    id: 'product',
    name: 'Product',
    description: 'Catalog performance, pricing tiers, and customer reviews.',
  },
];

export const INITIAL_QUESTIONS: Question[] = [
  {
    id: 'q-total-revenue',
    name: 'Total Revenue',
    description: 'Cumulative order total across the sample database.',
    collectionId: 'our-analytics',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'sum',
      aggregationColumn: 'total',
    },
    sqlQuery: 'SELECT SUM(total) AS total_revenue FROM orders;',
    visualization: 'scalar',
    updatedAt: '2026-11-28',
  },
  {
    id: 'q-order-count',
    name: 'Total Orders',
    description: 'Count of completed customer orders.',
    collectionId: 'our-analytics',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'count',
    },
    sqlQuery: 'SELECT COUNT(*) AS total_orders FROM orders;',
    visualization: 'scalar',
    updatedAt: '2026-11-28',
  },
  {
    id: 'q-avg-order-value',
    name: 'Average Order Value',
    description: 'Mean order total per transaction.',
    collectionId: 'our-analytics',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'avg',
      aggregationColumn: 'total',
    },
    sqlQuery: 'SELECT AVG(total) AS avg_order_value FROM orders;',
    visualization: 'scalar',
    updatedAt: '2026-11-28',
  },
  {
    id: 'q-revenue-by-month',
    name: 'Monthly Revenue Trend',
    description: 'Order revenue aggregated by month.',
    collectionId: 'our-analytics',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'sum',
      aggregationColumn: 'total',
      groupByColumn: 'created_at',
      timeGranularity: 'month',
      sortBy: 'created_at',
      sortDirection: 'asc',
    },
    sqlQuery:
      "SELECT DATE_TRUNC('month', created_at) AS month, SUM(total) AS revenue FROM orders GROUP BY DATE_TRUNC('month', created_at) ORDER BY month ASC;",
    visualization: 'area',
    updatedAt: '2026-11-29',
  },
  {
    id: 'q-revenue-by-category',
    name: 'Revenue by Product Category',
    description: 'Total sales split across product categories.',
    collectionId: 'our-analytics',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'sum',
      aggregationColumn: 'total',
      groupByColumn: 'product_category',
      sortBy: 'metric',
      sortDirection: 'desc',
    },
    sqlQuery:
      'SELECT product_category AS category, SUM(total) AS revenue FROM orders GROUP BY product_category ORDER BY revenue DESC;',
    visualization: 'bar',
    updatedAt: '2026-11-29',
  },
  {
    id: 'q-customers-by-source',
    name: 'Customers by Acquisition Source',
    description: 'Breakdown of registered people by marketing channel.',
    collectionId: 'marketing',
    mode: 'visual',
    visualQuery: {
      table: 'people',
      filters: [],
      aggregation: 'count',
      groupByColumn: 'source',
      sortBy: 'metric',
      sortDirection: 'desc',
    },
    sqlQuery:
      'SELECT source, COUNT(*) AS customers FROM people GROUP BY source ORDER BY customers DESC;',
    visualization: 'pie',
    updatedAt: '2026-11-27',
  },
  {
    id: 'q-top-products-sql',
    name: 'Top Products by Sales',
    description: 'SQL query joining orders and products to rank catalog revenue.',
    collectionId: 'product',
    mode: 'sql',
    visualQuery: {
      table: 'products',
      filters: [],
      aggregation: 'raw',
      sortBy: 'rating',
      sortDirection: 'desc',
      limit: 10,
    },
    sqlQuery:
      'SELECT products.title AS Product, products.category AS Category, COUNT(*) AS Orders, SUM(orders.total) AS Revenue FROM orders JOIN products ON orders.product_id = products.id GROUP BY products.title, products.category ORDER BY Revenue DESC LIMIT 8;',
    visualization: 'table',
    updatedAt: '2026-11-29',
  },
  {
    id: 'q-rating-by-category',
    name: 'Average Rating by Category',
    description: 'Mean buyer rating across product categories from verified reviews.',
    collectionId: 'product',
    mode: 'visual',
    visualQuery: {
      table: 'reviews',
      filters: [],
      aggregation: 'avg',
      aggregationColumn: 'rating',
      groupByColumn: 'product_category',
      sortBy: 'metric',
      sortDirection: 'desc',
    },
    sqlQuery:
      'SELECT product_category AS category, AVG(rating) AS avg_rating FROM reviews GROUP BY product_category ORDER BY avg_rating DESC;',
    visualization: 'bar',
    updatedAt: '2026-11-26',
  },
  {
    id: 'q-orders-by-quarter',
    name: 'Orders by Quarter',
    description: 'Quarterly order volume trajectory.',
    collectionId: 'marketing',
    mode: 'visual',
    visualQuery: {
      table: 'orders',
      filters: [],
      aggregation: 'count',
      groupByColumn: 'created_at',
      timeGranularity: 'quarter',
      sortBy: 'created_at',
      sortDirection: 'asc',
    },
    sqlQuery:
      "SELECT DATE_TRUNC('quarter', created_at) AS quarter, COUNT(*) AS orders FROM orders GROUP BY DATE_TRUNC('quarter', created_at) ORDER BY quarter ASC;",
    visualization: 'line',
    updatedAt: '2026-11-25',
  },
];

export const INITIAL_DASHBOARDS: Dashboard[] = [
  {
    id: 'dash-ecommerce',
    name: 'E-Commerce Overview',
    description: 'Core revenue, order volume, and category performance across the Sample Database.',
    collectionId: 'our-analytics',
    cards: [
      { id: 'c-1', questionId: 'q-total-revenue', colSpan: 1 },
      { id: 'c-2', questionId: 'q-order-count', colSpan: 1 },
      { id: 'c-3', questionId: 'q-avg-order-value', colSpan: 1 },
      { id: 'c-4', questionId: 'q-revenue-by-month', colSpan: 2 },
      { id: 'c-5', questionId: 'q-revenue-by-category', colSpan: 1 },
      { id: 'c-6', questionId: 'q-customers-by-source', colSpan: 1 },
      { id: 'c-7', questionId: 'q-top-products-sql', colSpan: 2 },
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'dash-product-insights',
    name: 'Product & Customer Insights',
    description: 'Quarterly growth, channel acquisition, and catalog satisfaction scores.',
    collectionId: 'product',
    cards: [
      { id: 'c-8', questionId: 'q-orders-by-quarter', colSpan: 2 },
      { id: 'c-9', questionId: 'q-rating-by-category', colSpan: 1 },
      { id: 'c-10', questionId: 'q-top-products-sql', colSpan: 3 },
    ],
    updatedAt: '2026-11-28',
  },
];

export const SQL_SNIPPETS: Array<{ label: string; sql: string; viz: 'table' | 'bar' | 'line' | 'pie' | 'scalar' }> = [
  {
    label: 'Monthly revenue',
    sql: "SELECT DATE_TRUNC('month', created_at) AS month, SUM(total) AS revenue FROM orders GROUP BY DATE_TRUNC('month', created_at) ORDER BY month ASC;",
    viz: 'line',
  },
  {
    label: 'Top products (JOIN)',
    sql: 'SELECT products.title AS Product, products.category AS Category, COUNT(*) AS Orders, SUM(orders.total) AS Revenue FROM orders JOIN products ON orders.product_id = products.id GROUP BY products.title, products.category ORDER BY Revenue DESC LIMIT 10;',
    viz: 'table',
  },
  {
    label: 'Customers by state',
    sql: 'SELECT state, COUNT(*) AS customers FROM people GROUP BY state ORDER BY customers DESC LIMIT 10;',
    viz: 'bar',
  },
  {
    label: 'Reviews rating breakdown',
    sql: 'SELECT rating, COUNT(*) AS reviews FROM reviews GROUP BY rating ORDER BY rating DESC;',
    viz: 'pie',
  },
];
