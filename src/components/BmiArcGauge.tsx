import {formatIdNumber} from '../lib/bmi';
import type {BmiCategory} from '../types';

interface BmiArcGaugeProps {
  bmi: number;
  category: BmiCategory;
  categoryLabel: string;
}

const MIN_VAL = 14;
const MAX_VAL = 34;

// Sudut busur dari kiri (180°) ke kanan (0°)
function valueToAngleDeg(val: number): number {
  const clamped = Math.min(MAX_VAL, Math.max(MIN_VAL, val));
  const ratio = (clamped - MIN_VAL) / (MAX_VAL - MIN_VAL);
  return 180 - ratio * 180;
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number,
) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy - radius * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startVal: number,
  endVal: number,
): string {
  const startAngle = valueToAngleDeg(startVal);
  const endAngle = valueToAngleDeg(endVal);
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArc = Math.abs(startAngle - endAngle) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const ARC_SEGMENTS: {
  key: BmiCategory;
  label: string;
  from: number;
  to: number;
  color: string;
}[] = [
  {key: 'kurus', label: 'Kurus', from: 14, to: 18.4, color: '#4C92C3'},
  {key: 'normal', label: 'Normal', from: 18.6, to: 24.9, color: '#0F6B5B'},
  {key: 'gemuk', label: 'Gemuk', from: 25.1, to: 26.9, color: '#D48A1C'},
  {key: 'obesitas', label: 'Obesitas', from: 27.1, to: 34, color: '#C44D40'},
];

const CATEGORY_TEXT_COLOR: Record<BmiCategory, string> = {
  kurus: 'text-[#1D5F8A]',
  normal: 'text-[#0B5347]',
  gemuk: 'text-[#915100]',
  obesitas: 'text-[#962E23]',
};

export function BmiArcGauge({
  bmi,
  category,
  categoryLabel,
}: BmiArcGaugeProps) {
  const cx = 140;
  const cy = 128;
  const radius = 98;
  const pointerAngle = valueToAngleDeg(bmi);
  const tip = polarToCartesian(cx, cy, radius, pointerAngle);
  const innerTick = polarToCartesian(cx, cy, radius - 14, pointerAngle);

  const labelTicks = [
    {val: 18.5, text: '18,5'},
    {val: 25.0, text: '25'},
    {val: 27.0, text: '27'},
  ];

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        viewBox="0 0 280 156"
        className="w-full max-w-[280px] h-auto block"
        role="img"
        aria-label={`Pengukur IMT Kemenkes: ${formatIdNumber(bmi)} termasuk kategori ${categoryLabel}`}
      >
        {/* Busur latar lembut */}
        <path
          d={describeArc(cx, cy, radius, MIN_VAL, MAX_VAL)}
          fill="none"
          stroke="#ECEFEB"
          strokeWidth="16"
          strokeLinecap="round"
        />

        {/* Segmen kategori Kemenkes */}
        {ARC_SEGMENTS.map((seg) => (
          <path
            key={seg.key}
            d={describeArc(cx, cy, radius, seg.from, seg.to)}
            fill="none"
            stroke={seg.color}
            strokeWidth={seg.key === category ? 18 : 14}
            strokeLinecap="butt"
            opacity={seg.key === category ? 1 : 0.35}
            className="transition-opacity duration-200"
          />
        ))}

        {/* Label angka ambang batas */}
        {labelTicks.map((t) => {
          const pos = polarToCartesian(
            cx,
            cy,
            radius + 19,
            valueToAngleDeg(t.val),
          );
          return (
            <text
              key={t.text}
              x={pos.x}
              y={pos.y + 3}
              textAnchor="middle"
              className="fill-[#55635D] text-[10px] font-medium"
              style={{fontFamily: 'var(--font-mono)'}}
            >
              {t.text}
            </text>
          );
        })}

        {/* Penanda posisi IMT saat ini */}
        <line
          x1={innerTick.x}
          y1={innerTick.y}
          x2={tip.x}
          y2={tip.y}
          stroke="#14201C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle
          cx={tip.x}
          cy={tip.y}
          r="6"
          fill="#FFFFFF"
          stroke="#14201C"
          strokeWidth="3"
        />

        {/* Nilai tengah */}
        <text
          x={cx}
          y={cy - 22}
          textAnchor="middle"
          className="fill-[#55635D] text-[11px] font-medium"
        >
          IMT Anda
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          className="fill-[#14201C] text-[40px] font-bold"
          style={{
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatIdNumber(bmi)}
        </text>
      </svg>

      <div className="-mt-3 text-center">
        <span
          className={`text-sm font-bold tracking-tight ${CATEGORY_TEXT_COLOR[category]}`}
        >
          Kategori: {categoryLabel}
        </span>
      </div>
    </div>
  );
}
