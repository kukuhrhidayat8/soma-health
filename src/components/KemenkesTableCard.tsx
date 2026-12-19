import {formatIdNumber, getKemenkesWeightTable} from '../lib/bmi';

interface KemenkesTableCardProps {
  heightCm: number;
  currentBmi: number;
}

export function KemenkesTableCard({
  heightCm,
  currentBmi,
}: KemenkesTableCardProps) {
  const rows = getKemenkesWeightTable(heightCm);

  return (
    <section
      aria-label="Tabel Kategori Berat Badan Kemenkes untuk Tinggi Anda"
      className="bg-white border border-[#E5E8E4] rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight">
          Batas Berat untuk Tinggi{' '}
          <span className="font-mono tabular-nums">{heightCm} cm</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#55635D] mt-1">
          Dihitung langsung dari ambang IMT resmi Kementerian Kesehatan RI.
        </p>
      </div>

      <div className="divide-y divide-[#ECEFEB]">
        <div className="pb-2 grid grid-cols-12 text-xs font-medium text-[#55635D]">
          <span className="col-span-5">Kategori Kemenkes</span>
          <span className="col-span-3 text-right">IMT</span>
          <span className="col-span-4 text-right">Berat (kg)</span>
        </div>

        {rows.map((row) => {
          const isCurrent = row.matches(currentBmi);
          return (
            <div
              key={row.id}
              className={`py-2.5 grid grid-cols-12 items-center text-xs sm:text-sm transition-colors ${
                isCurrent
                  ? 'bg-[#EDF7F4] -mx-3 px-3 rounded-lg font-semibold text-[#0B5347]'
                  : 'text-[#3C4A44]'
              }`}
            >
              <div className="col-span-5 pr-2">
                <span className="block">{row.label}</span>
                {isCurrent && (
                  <span className="block text-[11px] font-medium text-[#0F6B5B]">
                    Posisi Anda ({formatIdNumber(currentBmi)})
                  </span>
                )}
              </div>
              <span className="col-span-3 text-right font-mono tabular-nums">
                {row.bmiRange}
              </span>
              <span className="col-span-4 text-right font-mono tabular-nums">
                {row.weightRange}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
