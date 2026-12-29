import React from 'react';

export interface TelemetrySeries {
  id: string;
  label: string;
  color: string;
  values: number[];
  unit?: string;
}

interface LiveTelemetryChartProps {
  title: string;
  subtitle?: string;
  series: TelemetrySeries[];
  maxY?: number;
  height?: number;
  live?: boolean;
}

export const LiveTelemetryChart: React.FC<LiveTelemetryChartProps> = ({
  title,
  subtitle,
  series,
  maxY,
  height = 148,
  live = true,
}) => {
  const width = 560;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allValues = series.flatMap((s) => s.values);
  const computedMax = Math.max(maxY ?? 10, ...allValues, 1);
  const pointsCount = Math.max(2, ...series.map((s) => s.values.length));

  const toX = (idx: number) =>
    padL + (idx / Math.max(1, pointsCount - 1)) * plotW;
  const toY = (val: number) =>
    padT + plotH - (Math.min(computedMax, Math.max(0, val)) / computedMax) * plotH;

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#1e2125] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#22252a]">
        <div className="flex items-center gap-2">
          {live && (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#45670d] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#45670d]" />
            </span>
          )}
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#212529] dark:text-white">
            {title}
          </span>
          {subtitle && (
            <span className="text-[11px] text-[#7f8c8d] hidden sm:inline">{subtitle}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
          {series.map((s) => {
            const latest = s.values[s.values.length - 1] ?? 0;
            return (
              <span key={s.id} className="inline-flex items-center gap-1.5 text-[#444444] dark:text-[#d8dce0]">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                <span>{s.label}:</span>
                <strong style={{ color: s.color }}>
                  {latest}
                  {s.unit ?? ''}
                </strong>
              </span>
            );
          })}
        </div>
      </div>

      <div className="p-2.5 bg-white dark:bg-[#1c1e21]">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
          {/* Horizontal grid lines */}
          {gridLines.map((ratio) => {
            const y = padT + plotH * (1 - ratio);
            const labelVal = Math.round(computedMax * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeOpacity={0.55}
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fontFamily="monospace"
                  fill="#94a3b8"
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          {/* Area fills + crisp lines + live end dot */}
          {series.map((s) => {
            if (s.values.length < 2) return null;
            const pts = s.values.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
            const areaPts = `${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${pts} ${toX(s.values.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`;
            const lastX = toX(s.values.length - 1);
            const lastY = toY(s.values[s.values.length - 1]);
            return (
              <g key={s.id}>
                <polygon points={areaPts} fill={s.color} fillOpacity={0.11} />
                <polyline
                  points={pts}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx={lastX} cy={lastY} r="3.6" fill={s.color} stroke="#ffffff" strokeWidth="1.4" />
              </g>
            );
          })}

          <text x={padL} y={height - 5} fontSize="9" fontFamily="monospace" fill="#94a3b8">
            -20s
          </text>
          <text x={width - padR} y={height - 5} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">
            Live (now)
          </text>
        </svg>
      </div>
    </div>
  );
};
