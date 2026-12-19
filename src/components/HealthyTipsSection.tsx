import {useState} from 'react';
import {Stethoscope} from 'lucide-react';
import {getCategoryStyles, getHealthyTipsByCategory} from '../lib/bmi';
import type {BmiCategory} from '../types';

interface HealthyTipsSectionProps {
  category: BmiCategory;
  categoryLabel: string;
  isMinor: boolean;
  showBanner?: boolean;
}

const WELLNESS_IMG = '/src/assets/images/soma_hero_wellness_1797645495499.jpg';

export function HealthyTipsSection({
  category,
  categoryLabel,
  isMinor,
  showBanner = false,
}: HealthyTipsSectionProps) {
  const {heading, subtitle, tips} = getHealthyTipsByCategory(category);
  const styles = getCategoryStyles(category);
  const [imgFailed, setImgFailed] = useState(false);

  const shouldRenderBanner = showBanner && !imgFailed;

  return (
    <section
      id="tips-sehat"
      aria-label="Tips Sehat Sesuai Kondisi"
      className="space-y-4"
    >
      <div className="bg-white border border-[#E5E8E4] rounded-2xl overflow-hidden">
        {/* Header visual editorial singkat */}
        {shouldRenderBanner && (
          <div className="relative h-36 sm:h-44 w-full bg-[#E8ECE9] overflow-hidden">
            <img
              src={WELLNESS_IMG}
              alt="Hidangan sehat pagi hari dengan air jeruk nipis, alpukat, dan sayuran hijau"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14201C]/80 via-[#14201C]/35 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5">
              <p className="text-xs font-medium text-white/85">
                Disesuaikan untuk kategori {categoryLabel}
              </p>
              <h2 className="text-base sm:text-xl font-bold text-white tracking-tight mt-0.5">
                {heading}
              </h2>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6">
          {!shouldRenderBanner && (
            <div className="mb-4">
              <p className="text-xs font-medium text-[#55635D]">
                Disesuaikan untuk kategori{' '}
                <span className={`font-semibold ${styles.text}`}>
                  {categoryLabel}
                </span>
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight mt-1">
                {heading}
              </h2>
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#55635D] mb-4">{subtitle}</p>

          <ol className="divide-y divide-[#ECEFEB]">
            {tips.map((tip, index) => (
              <li
                key={tip.id}
                className="py-3.5 first:pt-0 last:pb-0 flex gap-3.5"
              >
                <span
                  className="font-mono tabular-nums text-xs font-semibold text-[#0F6B5B] shrink-0 pt-0.5 w-6"
                  aria-hidden="true"
                >
                  0{index + 1}.
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#14201C] leading-snug">
                    {tip.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#55635D] mt-1 leading-relaxed">
                    {tip.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Catatan konsultasi dokter atau ahli gizi */}
      <aside
        aria-label="Catatan Konsultasi Medis"
        className="rounded-2xl border border-[#DCE4E1] bg-[#F2F6F4] p-4 sm:p-5 flex items-start gap-3"
      >
        <Stethoscope className="w-5 h-5 text-[#0F6B5B] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#31413B] leading-relaxed space-y-1.5">
          <p className="font-semibold text-[#14201C]">
            Catatan penting: konsultasikan ke dokter atau ahli gizi
          </p>
          <p>
            Soma adalah alat bantu pemantauan umum berdasarkan standar IMT
            Kementerian Kesehatan RI. Untuk rencana makan, olahraga, atau
            kondisi kesehatan khusus (seperti kehamilan, menyusui, lansia,
            diabetes, atau gangguan tiroid), sebaiknya berkonsultasi langsung
            dengan dokter atau ahli gizi terdaftar.
          </p>
          {isMinor && (
            <p className="font-medium text-[#915100]">
              Karena usia di bawah 18 tahun, penilaian berat badan ideal
              sebaiknya menggunakan kurva pertumbuhan IMT/U bersama dokter anak
              atau ahli gizi.
            </p>
          )}
        </div>
      </aside>
    </section>
  );
}
