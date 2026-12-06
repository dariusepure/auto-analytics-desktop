import { useMemo, useState } from 'react';
import type { MileageLog } from '../models/CarDetails';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';

interface MileageChartProps {
  logs: MileageLog[];
}

function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
}

export default function MileageChart({ logs }: MileageChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { t } = useLanguage();
  const { convertDistance, formatDistance } = useUnits();

  const sorted = useMemo(
    () => [...logs].sort((a, b) => a.date.getTime() - b.date.getTime()),
    [logs]
  );

  if (sorted.length === 0) {
    return null;
  }

  const latestKm = sorted[sorted.length - 1].km;
  const firstKm = sorted[0].km;
  const totalDelta = Math.max(0, latestKm - firstKm);

  const width = 680;
  const height = 220;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minKm = Math.min(...sorted.map((l) => convertDistance(l.km)));
  const maxKm = Math.max(...sorted.map((l) => convertDistance(l.km)));
  const range = maxKm - minKm || Math.max(1000, maxKm * 0.1);
  const yMin = Math.max(0, minKm - range * 0.1);
  const yMax = maxKm + range * 0.1;
  const ySpan = yMax - yMin || 1;

  const points = sorted.map((log, i) => {
    const x =
      sorted.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (sorted.length - 1)) * plotW;
    const y = padTop + plotH - ((convertDistance(log.km) - yMin) / ySpan) * plotH;
    return { x, y, log };
  });

  const linePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${padTop + plotH} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(' L ')} L ${points[points.length - 1].x},${padTop + plotH} Z`
      : '';

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = yMin + t * ySpan;
    const y = padTop + plotH - t * plotH;
    return { val: Math.round(val), y };
  });

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-input)',
        border: '1px solid var(--border-color)',
        borderRadius: '14px',
        padding: '16px',
        marginBottom: '14px',
      }}
    >
      {/* Summary Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '10px',
          marginBottom: '14px',
        }}
      >
        <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('latestMileage')}</div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {formatDistance(latestKm)}
          </div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('trackedDistance')}</div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--accent-text)' }}>
            +{formatDistance(totalDelta)}
          </div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t('records')}</div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {sorted.length}
          </div>
        </div>
      </div>

      {/* SVG Line / Area Chart */}
      <div style={{ position: 'relative', width: '100%' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="mileageAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent-bright)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines + Y Labels */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="var(--border-color)"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {tick.val.toLocaleString()}
              </text>
            </g>
          ))}

          {/* Area Fill */}
          {areaPath && <path d={areaPath} fill="url(#mileageAreaGrad)" />}

          {/* Line */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--accent-bright)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePoints}
            />
          )}

          {/* Data Points & X Labels */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            const showXLabel =
              points.length <= 6 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx === Math.floor(points.length / 2);

            return (
              <g key={pt.log.id}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill="var(--bg-surface)"
                  stroke="var(--accent-bright)"
                  strokeWidth="2.5"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                {showXLabel && (
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--text-muted)"
                  >
                    {formatDateShort(pt.log.date)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Hover Tooltip */}
          {hovered && (
            <g transform={`translate(${Math.min(Math.max(hovered.x, 80), width - 90)}, ${Math.max(hovered.y - 36, 8)})`}>
              <rect
                x="-62"
                y="-14"
                width="124"
                height="30"
                rx="8"
                fill="var(--bg-surface)"
                stroke="var(--accent-bright)"
              />
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="var(--text-primary)"
              >
                {formatDistance(hovered.log.km)}
              </text>
              <text
                x="0"
                y="12"
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--text-muted)"
              >
                {formatDateShort(hovered.log.date)}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
