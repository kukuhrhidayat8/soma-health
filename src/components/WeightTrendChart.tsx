import {useState} from 'react';
import {formatDateId, formatIdNumber} from '../lib/bmi';
import type {WeightLog} from '../types';

interface WeightTrendChartProps {
  logs: WeightLog[];
  idealMinKg: number;
  idealMaxKg: number;
  targetWeightKg: number;
}

export function WeightTrendChart({
  logs,
  idealMinKg,
  idealMaxKg,
  targetWeightKg,
}: WeightTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Urutkan kronologis (lama -> baru) untuk sumbu X
  const points = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D6DBD4] bg-[#FAFBF9] px-5 py-8 text-center">
        <p className="text-sm font-medium text-[#14201C]">
          Belum ada catatan mingguan untuk digambar
        </p>
        <p className="text-xs text-[#55635D] mt-1">
          Tambahkan catatan berat badan pertama Anda untuk melihat tren menuju
          rentang ideal.
        </p>
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const pad = {top: 22, right: 20, bottom: 34, left: 48};
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = [
    ...points.map((p) => p.weightKg),
    targetWeightKg,
    idealMinKg,
    idealMaxKg,
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const margin = Math.max(2, (rawMax - rawMin) * 0.14);
  const yMin = Math.floor(rawMin - margin);
  const yMax = Math.ceil(rawMax + margin);
  const yRange = Math.max(1, yMax - yMin);

  const getX = (idx: number) =>
    points.length === 1
      ? pad.left + plotW / 2
      : pad.left + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) =>
    pad.top + plotH - ((val - yMin) / yRange) * plotH;

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.weightKg)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${getX(points.length - 1)} ${pad.top + plotH} L ${getX(0)} ${pad.top + plotH} Z`
      : '';

  const idealBandTop = getY(idealMaxKg);
  const idealBandHeight = Math.max(2, getY(idealMinKg) - idealBandTop);
  const targetY = getY(targetWeightKg);

  const yTicks = [yMin, yMin + yRange / 2, yMax].map((v) => Math.round(v));

  const inspected =
    activeIndex !== null && points[activeIndex]
      ? points[activeIndex]
      : points[points.length - 1];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div className="text-xs text-[#55635D]">
          <span>Menampilkan </span>
          <span className="font-mono tabular-nums font-medium text-[#14201C]">
            {points.length}
          </span>
          <span> catatan · Pita hijau = rentang ideal Kemenkes</span>
        </div>
        {inspected && (
          <div className="text-xs text-[#55635D] font-mono tabular-nums">
            <span className="text-[#14201C] font-semibold">
              {formatIdNumber(inspected.weightKg)} kg
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{formatDateId(inspected.date)}</span>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[240px] block"
          role="img"
          aria-label="Grafik tren berat badan mingguan"
          onMouseLeave={() => setActiveIndex(null)}
        >
          {/* Pita rentang berat ideal */}
          <rect
            x={pad.left}
            y={idealBandTop}
            width={plotW}
            height={idealBandHeight}
            fill="#0F6B5B"
            fillOpacity="0.09"
          />

          {/* Garis bantu horizontal */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + plotW}
                  y2={y}
                  stroke="#E5E8E4"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#55635D] text-[11px]"
                  style={{fontFamily: 'var(--font-mono)'}}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Garis target berat */}
          <line
            x1={pad.left}
            y1={targetY}
            x2={pad.left + plotW}
            y2={targetY}
            stroke="#0F6B5B"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            strokeOpacity="0.7"
          />
          <text
            x={pad.left + plotW}
            y={Math.max(pad.top + 10, targetY - 5)}
            textAnchor="end"
            className="fill-[#0B5347] text-[10px] font-medium"
          >
            Target {formatIdNumber(targetWeightKg)} kg
          </text>

          {/* Area & garis tren */}
          {areaPath && (
            <path d={areaPath} fill="#0F6B5B" fillOpacity="0.08" />
          )}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#0F6B5B"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Titik data */}
          {points.map((p, idx) => {
            const cx = getX(idx);
            const cy = getY(p.weightKg);
            const isActive =
              activeIndex === idx ||
              (activeIndex === null && idx === points.length - 1);
            return (
              <g
                key={p.id}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className="cursor-pointer"
              >
                <circle cx={cx} cy={cy} r={14} fill="transparent" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 5.5 : 4}
                  fill={isActive ? '#0F6B5B' : '#FFFFFF'}
                  stroke="#0F6B5B"
                  strokeWidth="2.2"
                />
              </g>
            );
          })}

          {/* Label tanggal awal & akhir */}
          <text
            x={getX(0)}
            y={height - 10}
            textAnchor={points.length === 1 ? 'middle' : 'start'}
            className="fill-[#55635D] text-[10px]"
          >
            {formatDateId(points[0].date)}
          </text>
          {points.length > 1 && (
            <text
              x={getX(points.length - 1)}
              y={height - 10}
              textAnchor="end"
              className="fill-[#55635D] text-[10px]"
            >
              {formatDateId(points[points.length - 1].date)}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}
