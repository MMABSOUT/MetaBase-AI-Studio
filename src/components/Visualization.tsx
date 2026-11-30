import { useMemo, useState } from 'react';
import { formatCellValue } from '../engine/queryEngine';
import type { QueryResult, VisualizationType } from '../types';

const METABASE_PALETTE = [
  '#509EE3',
  '#88BF4D',
  '#A989C5',
  '#F9D45C',
  '#EF8C8C',
  '#7172AD',
  '#F2A86F',
  '#98D9D9',
];

interface VisualizationProps {
  result: QueryResult;
  type: VisualizationType;
  compact?: boolean;
}

export function Visualization({ result, type, compact = false }: VisualizationProps) {
  if (result.error) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[160px] p-6 text-center rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">Query error</p>
        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 max-w-md">{result.error}</p>
      </div>
    );
  }

  if (result.rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[160px] p-6 text-center text-slate-500 dark:text-slate-400">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No results</p>
        <p className="mt-1 text-xs">Try adjusting your filters or SQL criteria.</p>
      </div>
    );
  }

  if (type === 'scalar') {
    return <ScalarView result={result} compact={compact} />;
  }

  if (type === 'table') {
    return <TableView result={result} compact={compact} />;
  }

  // Charts expect at least 1 label column + 1 numeric metric column
  const numericCol =
    result.columns.find((c, idx) => idx > 0 && (c.type === 'number' || c.type === 'currency')) ??
    result.columns.find((c) => typeof result.rows[0]?.[c.key] === 'number') ??
    result.columns[result.columns.length - 1];

  const labelCol =
    result.columns.find((c) => c.key !== numericCol?.key) ?? result.columns[0];

  if (!numericCol || !labelCol || numericCol.key === labelCol.key) {
    return <TableView result={result} compact={compact} />;
  }

  const series = result.rows.slice(0, 36).map((row) => ({
    label: String(row[labelCol.key] ?? '—'),
    value: Number(row[numericCol.key]) || 0,
  }));

  if (type === 'bar') {
    return (
      <BarChart
        data={series}
        valueType={numericCol.type}
        metricLabel={numericCol.label}
        compact={compact}
      />
    );
  }

  if (type === 'line' || type === 'area') {
    return (
      <LineAreaChart
        data={series}
        valueType={numericCol.type}
        metricLabel={numericCol.label}
        isArea={type === 'area'}
        compact={compact}
      />
    );
  }

  if (type === 'pie') {
    return (
      <PieChart
        data={series}
        valueType={numericCol.type}
        compact={compact}
      />
    );
  }

  return <TableView result={result} compact={compact} />;
}

function ScalarView({ result, compact }: { result: QueryResult; compact: boolean }) {
  const numericCol =
    result.columns.find((c) => c.type === 'currency' || c.type === 'number') ??
    result.columns[0];
  const rawVal = result.rows[0]?.[numericCol.key];
  const formatted = formatCellValue(rawVal, numericCol.type);

  return (
    <div className={`flex flex-col justify-center h-full ${compact ? 'py-2' : 'py-10 items-center text-center'}`}>
      <div
        className={`font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums ${
          compact ? 'text-3xl' : 'text-5xl'
        }`}
      >
        {formatted}
      </div>
      <div className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
        {numericCol.label}
      </div>
    </div>
  );
}

function TableView({ result, compact }: { result: QueryResult; compact: boolean }) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const sortedRows = useMemo(() => {
    if (!sortKey) return result.rows;
    const copy = [...result.rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av ?? '').localeCompare(String(bv ?? ''))
        : String(bv ?? '').localeCompare(String(av ?? ''));
    });
    return copy;
  }, [result.rows, sortKey, sortAsc]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <div className={`w-full overflow-auto ${compact ? 'max-h-[260px]' : 'max-h-[480px]'}`}>
      <table className="w-full text-left border-collapse text-xs">
        <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
          <tr>
            {result.columns.map((col) => {
              const isNum = col.type === 'number' || col.type === 'currency';
              return (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap hover:text-[#509EE3] ${
                    isNum ? 'text-right' : 'text-left'
                  }`}
                >
                  <span>{col.label}</span>
                  {sortKey === col.key && (
                    <span className="ml-1 text-[#509EE3]">{sortAsc ? '↑' : '↓'}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {sortedRows.slice(0, 150).map((row, rIdx) => (
            <tr
              key={rIdx}
              className="hover:bg-sky-50/50 dark:hover:bg-slate-800/60 transition-colors"
            >
              {result.columns.map((col) => {
                const isNum = col.type === 'number' || col.type === 'currency';
                return (
                  <td
                    key={col.key}
                    className={`py-2 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap ${
                      isNum ? 'text-right tabular-nums font-mono text-[11.5px]' : 'max-w-[260px] truncate'
                    }`}
                    title={String(row[col.key] ?? '')}
                  >
                    {formatCellValue(row[col.key], col.type)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BarChart({
  data,
  valueType,
  metricLabel,
  compact,
}: {
  data: Array<{ label: string; value: number }>;
  valueType: 'number' | 'currency' | 'string' | 'date' | 'boolean';
  metricLabel: string;
  compact: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 640;
  const height = compact ? 220 : 320;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxVal * t);
  const barStep = plotW / Math.max(data.length, 1);
  const barWidth = Math.min(48, Math.max(8, barStep * 0.62));

  return (
    <div className="relative w-full h-full flex flex-col">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto max-h-[340px] select-none">
        {yTicks.map((tick, idx) => {
          const y = padTop + plotH - (tick / maxVal) * plotH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] tabular-nums"
              >
                {formatCompactAxis(tick, valueType)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const barH = (d.value / maxVal) * plotH;
          const x = padLeft + idx * barStep + (barStep - barWidth) / 2;
          const y = padTop + plotH - barH;
          const isHovered = hovered === idx;
          const showLabel = data.length <= 12 || idx % Math.ceil(data.length / 10) === 0;

          return (
            <g
              key={d.label + idx}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barH, 2)}
                rx={3}
                fill={isHovered ? '#2D82D4' : '#509EE3'}
                className="transition-colors duration-150"
              />
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={height - 16}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                >
                  {truncateLabel(d.label, data.length > 8 ? 8 : 14)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered !== null && data[hovered] && (
        <div className="mt-1 flex items-center justify-between px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs tabular-nums">
          <span className="font-medium truncate">{data[hovered].label}</span>
          <span className="ml-4 font-mono">
            {metricLabel}: {formatCellValue(data[hovered].value, valueType)}
          </span>
        </div>
      )}
    </div>
  );
}

function LineAreaChart({
  data,
  valueType,
  metricLabel,
  isArea,
  compact,
}: {
  data: Array<{ label: string; value: number }>;
  valueType: 'number' | 'currency' | 'string' | 'date' | 'boolean';
  metricLabel: string;
  isArea: boolean;
  compact: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 640;
  const height = compact ? 220 : 320;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxVal * t);

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (d.value / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="relative w-full h-full flex flex-col">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto max-h-[340px] select-none">
        <defs>
          <linearGradient id="mbAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#509EE3" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#509EE3" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => {
          const y = padTop + plotH - (tick / maxVal) * plotH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] tabular-nums"
              >
                {formatCompactAxis(tick, valueType)}
              </text>
            </g>
          );
        })}

        {isArea && areaPath && <path d={areaPath} fill="url(#mbAreaGrad)" />}

        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#509EE3"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, idx) => {
          const showLabel =
            points.length <= 8 ||
            idx === 0 ||
            idx === points.length - 1 ||
            idx % Math.ceil(points.length / 7) === 0;
          const isHovered = hovered === idx;
          return (
            <g
              key={pt.label + idx}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <line
                  x1={pt.x}
                  x2={pt.x}
                  y1={padTop}
                  y2={padTop + plotH}
                  stroke="#509EE3"
                  strokeOpacity={0.35}
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5 : points.length > 20 ? 2.5 : 3.5}
                fill={isHovered ? '#2D82D4' : '#509EE3'}
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                >
                  {truncateLabel(pt.label, 10)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered !== null && points[hovered] && (
        <div className="mt-1 flex items-center justify-between px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs tabular-nums">
          <span className="font-medium">{points[hovered].label}</span>
          <span className="ml-4 font-mono">
            {metricLabel}: {formatCellValue(points[hovered].value, valueType)}
          </span>
        </div>
      )}
    </div>
  );
}

function PieChart({
  data,
  valueType,
  compact,
}: {
  data: Array<{ label: string; value: number }>;
  valueType: 'number' | 'currency' | 'string' | 'date' | 'boolean';
  compact: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0) || 1;

  const slices = data.slice(0, 8).map((item, idx) => ({
    ...item,
    color: METABASE_PALETTE[idx % METABASE_PALETTE.length],
    pct: (Math.max(0, item.value) / total) * 100,
  }));

  const cx = 100;
  const cy = 100;
  const r = 78;
  const innerR = 46;

  const arcPaths = slices.reduce<Array<(typeof slices)[number] & { path: string; index: number }>>(
    (acc, slice, idx) => {
      const prevAngle =
        idx === 0
          ? -Math.PI / 2
          : -Math.PI / 2 +
            slices
              .slice(0, idx)
              .reduce((sum, s) => sum + (s.pct / 100) * Math.PI * 2, 0);
      const angle = (slice.pct / 100) * Math.PI * 2;
      const endAngle = prevAngle + angle;
      const largeArc = angle > Math.PI ? 1 : 0;

      const x1 = cx + r * Math.cos(prevAngle);
      const y1 = cy + r * Math.sin(prevAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);

      const ix1 = cx + innerR * Math.cos(endAngle);
      const iy1 = cy + innerR * Math.sin(endAngle);
      const ix2 = cx + innerR * Math.cos(prevAngle);
      const iy2 = cy + innerR * Math.sin(prevAngle);

      const path =
        slices.length === 1
          ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
          : `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;

      acc.push({ ...slice, path, index: idx });
      return acc;
    },
    [],
  );

  return (
    <div className={`flex ${compact ? 'flex-col sm:flex-row' : 'flex-col md:flex-row'} items-center justify-center gap-6 h-full py-2`}>
      <svg viewBox="0 0 200 200" className={compact ? 'w-40 h-40 shrink-0' : 'w-56 h-56 shrink-0'}>
        {arcPaths.map((s) => (
          <path
            key={s.label + s.index}
            d={s.path}
            fill={s.color}
            opacity={hovered === null || hovered === s.index ? 1 : 0.45}
            onMouseEnter={() => setHovered(s.index)}
            onMouseLeave={() => setHovered(null)}
            className="transition-opacity duration-150 cursor-pointer stroke-white dark:stroke-slate-900"
            strokeWidth={1.5}
          />
        ))}
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="fill-slate-900 dark:fill-slate-100 text-sm font-bold tabular-nums"
        >
          {hovered !== null ? `${slices[hovered].pct.toFixed(1)}%` : formatCompactAxis(total, valueType)}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400 text-[10px]"
        >
          {hovered !== null ? truncateLabel(slices[hovered].label, 12) : 'Total'}
        </text>
      </svg>

      <div className="flex flex-col gap-1.5 w-full max-w-[240px]">
        {slices.map((s, idx) => (
          <div
            key={s.label + idx}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            className={`flex items-center justify-between text-xs px-2 py-1 rounded transition-colors cursor-pointer ${
              hovered === idx ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate text-slate-700 dark:text-slate-200">{s.label}</span>
            </div>
            <span className="ml-3 tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
              {formatCellValue(s.value, valueType)} · {s.pct.toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatCompactAxis(
  val: number,
  type: 'number' | 'currency' | 'string' | 'date' | 'boolean',
): string {
  const prefix = type === 'currency' ? '$' : '';
  if (val >= 1000000) return `${prefix}${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${prefix}${(val / 1000).toFixed(1)}k`;
  return `${prefix}${Math.round(val * 10) / 10}`;
}

function truncateLabel(label: string, maxLen: number): string {
  return label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;
}
