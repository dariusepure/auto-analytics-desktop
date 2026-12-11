import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import type { FuelLogWithConsumption } from '../utils/fuelConsumption';

interface FuelChartProps {
  logs: FuelLogWithConsumption[];
}

function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
}

export default function FuelChart({ logs }: FuelChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { language } = useLanguage();
  const { consumptionLabel, formatConsumption, unitSystem } = useUnits();

  const pointsData = useMemo(() => {
    return logs
      .filter((item): item is { log: FuelLogWithConsumption['log']; consumptionLPer100km: number } =>
        item.consumptionLPer100km !== null && item.consumptionLPer100km > 0
      )
      .slice()
      .sort((a, b) => a.log.date.getTime() - b.log.date.getTime())
      .map((item) => {
        const displayVal =
          unitSystem === 'imperial'
            ? 235.215 / item.consumptionLPer100km
            : item.consumptionLPer100km;
        return {
          log: item.log,
          lPer100km: item.consumptionLPer100km,
          displayVal,
        };
      });
  }, [logs, unitSystem]);

  if (pointsData.length < 2) {
    return null;
  }

  const width = 680;
  const height = 190;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const vals = pointsData.map((p) => p.displayVal);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = maxVal - minVal || Math.max(1, maxVal * 0.2);
  const yMin = Math.max(0, minVal - range * 0.15);
  const yMax = maxVal + range * 0.15;
  const ySpan = yMax - yMin || 1;

  const points = pointsData.map((item, i) => {
    const x = padLeft + (i / (pointsData.length - 1)) * plotW;
    const y = padTop + plotH - ((item.displayVal - yMin) / ySpan) * plotH;
    return { x, y, ...item };
  });

  const linePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath = `M ${points[0].x},${padTop + plotH} L ${points
    .map((p) => `${p.x},${p.y}`)
    .join(' L ')} L ${points[points.length - 1].x},${padTop + plotH} Z`;

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = yMin + t * ySpan;
    const y = padTop + plotH - t * plotH;
    return { val: val.toFixed(1), y };
  });

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-input)',
        border: '1px solid var(--border-color)',
        borderRadius: '14px',
        padding: '14px 16px',
      }}
    >
      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
        {language === 'ro' ? `Evoluție Consum (${consumptionLabel})` : `Consumption Trend (${consumptionLabel})`}
      </div>

      <div style={{ position: 'relative', width: '100%' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="fuelGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent-bright)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke="var(--border-color)"
                strokeDasharray="3 4"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="var(--text-muted)"
              >
                {tick.val}
              </text>
            </g>
          ))}

          <path d={areaPath} fill="url(#fuelGrad)" />
          <polyline
            fill="none"
            stroke="var(--accent-bright)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />

          {points.map((p, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={p.log.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 4}
                  fill={isHovered ? '#ffffff' : 'var(--accent-bright)'}
                  stroke="var(--accent-bright)"
                  strokeWidth={2}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={14}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                {(idx === 0 || idx === points.length - 1) && (
                  <text
                    x={p.x}
                    y={height - 8}
                    textAnchor={idx === 0 ? 'start' : 'end'}
                    fontSize="10.5"
                    fill="var(--text-muted)"
                  >
                    {formatDateShort(p.log.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div
            style={{
              position: 'absolute',
              top: '8px',
              right: '10px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '10px',
              padding: '6px 10px',
              fontSize: '12px',
              boxShadow: 'var(--card-shadow)',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--accent-text)' }}>
              {formatConsumption(Number(hovered.lPer100km.toFixed(2)))}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
              {formatDateShort(hovered.log.date)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
