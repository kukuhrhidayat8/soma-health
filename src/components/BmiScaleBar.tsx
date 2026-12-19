import {formatIdNumber} from '../lib/bmi';

interface BmiScaleBarProps {
  bmi: number;
}

// Skala visual 14 sampai 34 agar semua kategori Kemenkes proporsional & mudah dibaca
const MIN_BMI = 14;
const MAX_BMI = 34;

function toPercent(value: number): number {
  const clamped = Math.min(MAX_BMI, Math.max(MIN_BMI, value));
  return ((clamped - MIN_BMI) / (MAX_BMI - MIN_BMI)) * 100;
}

const SEGMENTS = [
  {
    key: 'kurus',
    label: 'Kurus',
    range: '< 18,5',
    start: 14,
    end: 18.5,
    color: 'bg-[#4C92C3]',
    textColor: 'text-[#1D5F8A]',
  },
  {
    key: 'normal',
    label: 'Normal',
    range: '18,5–25,0',
    start: 18.5,
    end: 25.0,
    color: 'bg-[#0F6B5B]',
    textColor: 'text-[#0B5347]',
  },
  {
    key: 'gemuk',
    label: 'Gemuk',
    range: '25,1–27,0',
    start: 25.0,
    end: 27.0,
    color: 'bg-[#D48A1C]',
    textColor: 'text-[#915100]',
  },
  {
    key: 'obesitas',
    label: 'Obesitas',
    range: '> 27,0',
    start: 27.0,
    end: 34,
    color: 'bg-[#C44D40]',
    textColor: 'text-[#962E23]',
  },
] as const;

export function BmiScaleBar({bmi}: BmiScaleBarProps) {
  const markerPos = toPercent(bmi);

  return (
    <div className="w-full" aria-label={`Posisi IMT Anda ${formatIdNumber(bmi)}`}>
      <div className="flex items-center justify-between text-xs text-[#55635D] mb-2">
        <span>Skala IMT Kemenkes RI</span>
        <span className="font-mono tabular-nums text-[#14201C]">
          {formatIdNumber(bmi)} kg/m²
        </span>
      </div>

      {/* Bar visual + penanda posisi */}
      <div className="relative pt-3 pb-1">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#ECEFEB] gap-0.5">
          {SEGMENTS.map((seg) => {
            const widthPct = ((seg.end - seg.start) / (MAX_BMI - MIN_BMI)) * 100;
            return (
              <div
                key={seg.key}
                className={`${seg.color} h-full transition-opacity`}
                style={{width: `${widthPct}%`}}
                title={`${seg.label}: ${seg.range}`}
              />
            );
          })}
        </div>

        {/* Penanda posisi IMT */}
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-transform duration-200"
          style={{left: `${markerPos}%`}}
        >
          <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[7px] border-l-transparent border-r-transparent border-t-[#14201C]" />
          <div className="w-1 h-4 bg-[#14201C] rounded-full mt-0.5" />
        </div>
      </div>

      {/* Label teks eksplisit (aksesibel tanpa mengandalkan warna saja) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5 mt-3 text-xs">
        {SEGMENTS.map((seg) => (
          <div key={seg.key} className="flex items-baseline justify-between sm:block">
            <span className={`font-semibold ${seg.textColor}`}>{seg.label}</span>
            <span className="text-[#55635D] font-mono tabular-nums sm:block sm:mt-0.5">
              {seg.range}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
