import type { DataRow, TableId, TableSchema } from '../types';

export const SAMPLE_TABLES: TableSchema[] = [
  {
    id: 'orders',
    name: 'Orders',
    description: 'Customer purchase transactions with totals, tax, discounts, and order dates.',
    columns: [
      { name: 'id', label: 'ID', type: 'number', description: 'Unique order identifier' },
      { name: 'user_id', label: 'User ID', type: 'number', description: 'Customer reference' },
      { name: 'product_id', label: 'Product ID', type: 'number', description: 'Purchased product reference' },
      { name: 'product_category', label: 'Category', type: 'string', description: 'Joined product category' },
      { name: 'subtotal', label: 'Subtotal', type: 'currency', description: 'Order subtotal before tax' },
      { name: 'tax', label: 'Tax', type: 'currency', description: 'Calculated sales tax' },
      { name: 'discount', label: 'Discount', type: 'currency', description: 'Applied discount amount' },
      { name: 'total', label: 'Total', type: 'currency', description: 'Final charged order total' },
      { name: 'quantity', label: 'Quantity', type: 'number', description: 'Units ordered' },
      { name: 'created_at', label: 'Created At', type: 'date', description: 'Order timestamp' },
    ],
  },
  {
    id: 'products',
    name: 'Products',
    description: 'Catalog of physical and digital items across four core product categories.',
    columns: [
      { name: 'id', label: 'ID', type: 'number', description: 'Unique product identifier' },
      { name: 'title', label: 'Title', type: 'string', description: 'Product display name' },
      { name: 'category', label: 'Category', type: 'string', description: 'Product line classification' },
      { name: 'vendor', label: 'Vendor', type: 'string', description: 'Manufacturer or supplier' },
      { name: 'price', label: 'Price', type: 'currency', description: 'Unit retail price' },
      { name: 'rating', label: 'Rating', type: 'number', description: 'Average customer rating (1-5)' },
      { name: 'created_at', label: 'Created At', type: 'date', description: 'Catalog launch date' },
    ],
  },
  {
    id: 'people',
    name: 'People',
    description: 'Registered customer profiles with acquisition channel and geographic state.',
    columns: [
      { name: 'id', label: 'ID', type: 'number', description: 'Unique customer identifier' },
      { name: 'name', label: 'Name', type: 'string', description: 'Full customer name' },
      { name: 'email', label: 'Email', type: 'string', description: 'Primary contact email' },
      { name: 'city', label: 'City', type: 'string', description: 'Customer city' },
      { name: 'state', label: 'State', type: 'string', description: 'Two-letter US state code' },
      { name: 'source', label: 'Source', type: 'string', description: 'Acquisition channel' },
      { name: 'created_at', label: 'Created At', type: 'date', description: 'Account signup date' },
    ],
  },
  {
    id: 'reviews',
    name: 'Reviews',
    description: 'Verified buyer ratings and qualitative feedback linked to catalog products.',
    columns: [
      { name: 'id', label: 'ID', type: 'number', description: 'Unique review identifier' },
      { name: 'product_id', label: 'Product ID', type: 'number', description: 'Reviewed product ID' },
      { name: 'product_category', label: 'Category', type: 'string', description: 'Product category' },
      { name: 'reviewer', label: 'Reviewer', type: 'string', description: 'Author name' },
      { name: 'rating', label: 'Rating', type: 'number', description: 'Star rating from 1 to 5' },
      { name: 'body', label: 'Review Text', type: 'string', description: 'Written review summary' },
      { name: 'created_at', label: 'Created At', type: 'date', description: 'Submission date' },
    ],
  },
];

function createSeededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const rand = createSeededRandom(4207);

const PRODUCTS_SEED: Array<{ title: string; category: string; vendor: string; price: number; rating: number }> = [
  { title: 'Aerodynamic Brass Gizmo', category: 'Gizmo', vendor: 'Northstar Precision', price: 84.5, rating: 4.7 },
  { title: 'Precision Optical Gadget', category: 'Gadget', vendor: 'Kestrel Labs', price: 129.0, rating: 4.8 },
  { title: 'Modular Steel Widget', category: 'Widget', vendor: 'Forge & Co', price: 42.0, rating: 4.3 },
  { title: 'Acoustic Carbon Doohickey', category: 'Doohickey', vendor: 'Vanguard Works', price: 67.25, rating: 4.5 },
  { title: 'Thermal Flux Gizmo', category: 'Gizmo', vendor: 'Northstar Precision', price: 96.0, rating: 4.6 },
  { title: 'Compact Field Gadget', category: 'Gadget', vendor: 'Helios Hardware', price: 112.5, rating: 4.9 },
  { title: 'Anodized Alloy Widget', category: 'Widget', vendor: 'Forge & Co', price: 38.75, rating: 4.1 },
  { title: 'Micro-Geared Doohickey', category: 'Doohickey', vendor: 'Cobalt Supply', price: 54.0, rating: 4.4 },
  { title: 'Harmonic Copper Gizmo', category: 'Gizmo', vendor: 'Vanguard Works', price: 78.0, rating: 4.2 },
  { title: 'Telemetry Pocket Gadget', category: 'Gadget', vendor: 'Kestrel Labs', price: 145.0, rating: 4.8 },
  { title: 'Dual-Axis Bench Widget', category: 'Widget', vendor: 'Meridian Tooling', price: 61.5, rating: 4.5 },
  { title: 'Spring-Loaded Doohickey', category: 'Doohickey', vendor: 'Cobalt Supply', price: 29.9, rating: 3.9 },
  { title: 'Calibrated Quartz Gizmo', category: 'Gizmo', vendor: 'Helios Hardware', price: 118.0, rating: 4.7 },
  { title: 'Wireless Relay Gadget', category: 'Gadget', vendor: 'Northstar Precision', price: 164.0, rating: 4.6 },
  { title: 'Knurled Titanium Widget', category: 'Widget', vendor: 'Meridian Tooling', price: 52.0, rating: 4.4 },
  { title: 'Magnetic Latch Doohickey', category: 'Doohickey', vendor: 'Forge & Co', price: 44.5, rating: 4.2 },
  { title: 'Low-Friction Bearing Gizmo', category: 'Gizmo', vendor: 'Cobalt Supply', price: 71.0, rating: 4.3 },
  { title: 'Solar Sensor Gadget', category: 'Gadget', vendor: 'Helios Hardware', price: 138.0, rating: 4.8 },
  { title: 'Quick-Lock Rail Widget', category: 'Widget', vendor: 'Vanguard Works', price: 47.25, rating: 4.0 },
  { title: 'Vernier Scale Doohickey', category: 'Doohickey', vendor: 'Kestrel Labs', price: 59.0, rating: 4.6 },
];

export const productsData: DataRow[] = PRODUCTS_SEED.map((item, index) => {
  const month = String((index % 12) + 1).padStart(2, '0');
  const day = String(((index * 3) % 27) + 1).padStart(2, '0');
  return {
    id: index + 1,
    title: item.title,
    category: item.category,
    vendor: item.vendor,
    price: item.price,
    rating: item.rating,
    created_at: `2024-${month}-${day}`,
  };
});

const FIRST_NAMES = [
  'Clara', 'Marcus', 'Elena', 'Devon', 'Nadia', 'Julian', 'Hannah', 'Owen',
  'Priya', 'Samuel', 'Tessa', 'Lucas', 'Maya', 'Victor', 'Sonia', 'Arthur',
  'Liam', 'Nora', 'Caleb', 'Iris',
];
const LAST_NAMES = [
  'Vance', 'Chen', 'Patel', 'Mercer', 'Kowalski', 'Alvarez', 'Bennett', 'Okafor',
  'Lindqvist', 'Sato', 'Moreau', 'Gallagher', 'Reeves', 'Cho', 'Navarro', 'Park',
];
const CITIES: Array<{ city: string; state: string }> = [
  { city: 'Seattle', state: 'WA' },
  { city: 'Austin', state: 'TX' },
  { city: 'Chicago', state: 'IL' },
  { city: 'Brooklyn', state: 'NY' },
  { city: 'Denver', state: 'CO' },
  { city: 'Boston', state: 'MA' },
  { city: 'Portland', state: 'OR' },
  { city: 'Atlanta', state: 'GA' },
  { city: 'Minneapolis', state: 'MN' },
  { city: 'San Diego', state: 'CA' },
];
const SOURCES = ['Organic', 'Google', 'Affiliate', 'Facebook', 'Twitter'];

export const peopleData: DataRow[] = Array.from({ length: 48 }, (_, index) => {
  const first = FIRST_NAMES[index % FIRST_NAMES.length];
  const last = LAST_NAMES[(index * 5) % LAST_NAMES.length];
  const loc = CITIES[index % CITIES.length];
  const sourceWeights = [0, 0, 1, 1, 1, 2, 2, 3, 4];
  const source = SOURCES[sourceWeights[Math.floor(rand() * sourceWeights.length)]];
  const year = rand() > 0.45 ? 2025 : 2024;
  const month = String(Math.floor(rand() * 12) + 1).padStart(2, '0');
  const day = String(Math.floor(rand() * 27) + 1).padStart(2, '0');
  return {
    id: index + 1,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
    city: loc.city,
    state: loc.state,
    source,
    created_at: `${year}-${month}-${day}`,
  };
});

export const ordersData: DataRow[] = Array.from({ length: 180 }, (_, index) => {
  const product = productsData[Math.floor(rand() * productsData.length)];
  const person = peopleData[Math.floor(rand() * peopleData.length)];
  const quantity = Math.floor(rand() * 4) + 1;
  const unitPrice = Number(product.price);
  const subtotal = Number((unitPrice * quantity).toFixed(2));
  const hasDiscount = rand() > 0.72;
  const discount = hasDiscount ? Number((subtotal * (0.08 + rand() * 0.1)).toFixed(2)) : 0;
  const tax = Number(((subtotal - discount) * 0.0825).toFixed(2));
  const total = Number((subtotal - discount + tax).toFixed(2));

  // Spread across 2024, 2025, and 2026 with organic upward volume trend
  const bucket = rand();
  let year = 2025;
  let monthNum = Math.floor(rand() * 12) + 1;
  if (bucket < 0.25) {
    year = 2024;
    monthNum = Math.floor(rand() * 6) + 7; // 2024 H2
  } else if (bucket > 0.78) {
    year = 2026;
    monthNum = Math.floor(rand() * 10) + 1; // 2026 Jan-Oct
  }
  const month = String(monthNum).padStart(2, '0');
  const day = String(Math.floor(rand() * 27) + 1).padStart(2, '0');

  return {
    id: 1001 + index,
    user_id: Number(person.id),
    product_id: Number(product.id),
    product_category: String(product.category),
    subtotal,
    tax,
    discount,
    total,
    quantity,
    created_at: `${year}-${month}-${day}`,
  };
}).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));

const REVIEW_SNIPPETS: Record<number, string[]> = {
  5: [
    'Rock-solid machining tolerances and arrived well packaged.',
    'Exceeded expectations in daily bench testing.',
    'Worth every dollar—zero play in the main assembly.',
    'Best in its class for precision field work.',
  ],
  4: [
    'Works reliably, though the mounting instructions could be clearer.',
    'Very sturdy build quality and consistent output.',
    'Solid upgrade over our previous generation hardware.',
  ],
  3: [
    'Does the job as described, nothing flashy.',
    'Good value for the price, minor finish blemishes.',
  ],
  2: [
    'Required recalibration out of the box before passing QA.',
  ],
  1: [
    'Unit arrived with a loose fastener; waiting on replacement.',
  ],
};

export const reviewsData: DataRow[] = Array.from({ length: 72 }, (_, index) => {
  const product = productsData[index % productsData.length];
  const person = peopleData[(index * 3) % peopleData.length];
  const ratingRoll = rand();
  const rating =
    ratingRoll > 0.55 ? 5 : ratingRoll > 0.25 ? 4 : ratingRoll > 0.1 ? 3 : ratingRoll > 0.04 ? 2 : 1;
  const snippets = REVIEW_SNIPPETS[rating];
  const body = snippets[index % snippets.length];
  const year = rand() > 0.4 ? 2026 : 2025;
  const month = String(Math.floor(rand() * 10) + 1).padStart(2, '0');
  const day = String(Math.floor(rand() * 27) + 1).padStart(2, '0');

  return {
    id: index + 1,
    product_id: Number(product.id),
    product_category: String(product.category),
    reviewer: String(person.name),
    rating,
    body,
    created_at: `${year}-${month}-${day}`,
  };
});

export const TABLE_DATA: Record<TableId, DataRow[]> = {
  orders: ordersData,
  products: productsData,
  people: peopleData,
  reviews: reviewsData,
};

export function getTableSchema(tableId: TableId): TableSchema {
  return SAMPLE_TABLES.find((t) => t.id === tableId) ?? SAMPLE_TABLES[0];
}
