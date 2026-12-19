import {useState} from 'react';
import {Droplets, Flame, Utensils} from 'lucide-react';
import {
  ACTIVITY_LEVELS,
  calculateMetabolismInsights,
  formatIdNumber,
  type ActivityKey,
} from '../lib/bmi';
import type {BmiCategory, Gender} from '../types';

interface HealthInsightsCardProps {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  weeklyPaceKg: number;
  category: BmiCategory;
}

const BALANCED_MEAL_IMG =
  '/src/assets/images/soma_balanced_meal_1797645496112.jpg';

export function HealthInsightsCard({
  weightKg,
  heightCm,
  age,
  gender,
  weeklyPaceKg,
  category,
}: HealthInsightsCardProps) {
  const [activity, setActivity] = useState<ActivityKey>('light');
  const [imgFailed, setImgFailed] = useState(false);

  const insights = calculateMetabolismInsights(
    weightKg,
    heightCm,
    age,
    gender,
    weeklyPaceKg,
    category,
    activity,
  );

  const selectedActivity =
    ACTIVITY_LEVELS.find((a) => a.key === activity) ?? ACTIVITY_LEVELS[1];

  return (
    <section
      aria-label="Estimasi Kalori dan Panduan Piring Harian"
      className="bg-white border border-[#E5E8E4] rounded-2xl overflow-hidden"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight">
            Kebutuhan Energi &amp; Hidrasi Harian
          </h2>
          <p className="text-xs sm:text-sm text-[#55635D] mt-1">
            Estimasi menggunakan rumus Mifflin-St Jeor berdasarkan data tubuh
            dan laju target Anda.
          </p>
        </div>

        {/* Pilihan aktivitas fisik */}
        <div className="mb-5">
          <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
            Aktivitas fisik mingguan
          </span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#F1F3F0] rounded-xl"
            role="group"
            aria-label="Pilih tingkat aktivitas fisik"
          >
            {ACTIVITY_LEVELS.map((lvl) => {
              const active = activity === lvl.key;
              return (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => setActivity(lvl.key)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#14201C] shadow-xs'
                      : 'text-[#55635D] hover:text-[#14201C]'
                  }`}
                >
                  {lvl.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#55635D] mt-1.5">
            {selectedActivity.detail}
          </p>
        </div>

        {/* Grid 3 metrik energi & air */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#ECEFEB]">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#55635D]">
              <Flame className="w-3.5 h-3.5 text-[#0F6B5B]" />
              <span>Target asupan</span>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#0B5347] mt-1">
              {insights.recommendedCalories.toLocaleString('id-ID')}
              <span className="text-xs font-sans font-medium text-[#55635D] ml-1">
                kkal/hari
              </span>
            </p>
            <p className="text-xs text-[#55635D] mt-0.5">
              {insights.dailyDelta > 0
                ? `+${insights.dailyDelta} kkal surplus bertahap`
                : insights.dailyDelta < 0
                  ? `${insights.dailyDelta} kkal defisit ringan`
                  : 'Seimbang untuk pemeliharaan'}
            </p>
          </div>

          <div>
            <div className="text-xs text-[#55635D]">BMR · TDEE dasar</div>
            <p className="text-lg font-bold font-mono tabular-nums text-[#14201C] mt-1.5">
              {insights.bmr.toLocaleString('id-ID')}
              <span className="text-xs font-sans font-normal text-[#55635D] mx-1">
                ·
              </span>
              {insights.tdee.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-[#55635D] mt-0.5">
              Istirahat · Total harian (kkal)
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#55635D]">
              <Droplets className="w-3.5 h-3.5 text-[#1D6FA5]" />
              <span>Kebutuhan air</span>
            </div>
            <p className="text-lg font-bold font-mono tabular-nums text-[#14201C] mt-1.5">
              {formatIdNumber(insights.waterLiters)} L
              <span className="text-xs font-sans font-normal text-[#55635D] ml-1.5">
                (±{insights.waterGlasses} gelas)
              </span>
            </p>
            <p className="text-xs text-[#55635D] mt-0.5">
              Ukuran standar 250 ml/gelas
            </p>
          </div>
        </div>

        {insights.cappedBySafeFloor && (
          <p className="mt-3 text-xs text-[#915100] bg-[#FEF7EC] border border-[#F0D5AD] rounded-xl px-3.5 py-2.5 leading-relaxed">
            Asupan harian dijaga pada batas aman minimum{' '}
            <span className="font-mono tabular-nums font-semibold">
              {insights.safeFloor.toLocaleString('id-ID')} kkal/hari
            </span>
            . Pertimbangkan laju lebih santai (0,25 kg/minggu) atau konsultasi
            dengan ahli gizi.
          </p>
        )}

        {/* Panduan visual Isi Piringku Kemenkes RI */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-5">
            {!imgFailed ? (
              <div className="rounded-xl overflow-hidden bg-[#F1F3F0] aspect-[4/3]">
                <img
                  src={BALANCED_MEAL_IMG}
                  alt="Contoh piring makan seimbang Isi Piringku: setengah sayur dan buah, seperempat karbohidrat, seperempat lauk protein"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-xl bg-[#EDF7F4] border border-[#C1E0D7] aspect-[4/3] flex flex-col items-center justify-center p-4 text-center">
                <Utensils className="w-7 h-7 text-[#0F6B5B] mb-2" />
                <span className="text-xs font-semibold text-[#0B5347]">
                  Isi Piringku Kemenkes
                </span>
              </div>
            )}
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#14201C]">
                Proporsi Piring Seimbang (Isi Piringku)
              </h3>
              <p className="text-xs text-[#55635D] mt-0.5 leading-relaxed">
                Panduan Kemenkes RI agar kebutuhan gizi mikro, serat, dan
                protein terpenuhi dalam setiap kali makan.
              </p>
            </div>

            {/* Segmented proportion bar */}
            <div className="flex h-3 w-full overflow-hidden rounded-full gap-0.5">
              <div
                className="bg-[#0F6B5B] h-full"
                style={{width: '50%'}}
                title="Sayur dan Buah 50%"
              />
              <div
                className="bg-[#D48A1C] h-full"
                style={{width: '25%'}}
                title="Karbohidrat Kompleks 25%"
              />
              <div
                className="bg-[#1D6FA5] h-full"
                style={{width: '25%'}}
                title="Lauk Berprotein 25%"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="font-mono tabular-nums font-bold text-[#0B5347]">
                  50%
                </span>
                <span className="block text-[#3C4A44] mt-0.5">
                  Sayur &amp; buah
                </span>
              </div>
              <div>
                <span className="font-mono tabular-nums font-bold text-[#915100]">
                  25%
                </span>
                <span className="block text-[#3C4A44] mt-0.5">
                  Karbohidrat
                </span>
              </div>
              <div>
                <span className="font-mono tabular-nums font-bold text-[#1D5F8A]">
                  25%
                </span>
                <span className="block text-[#3C4A44] mt-0.5">
                  Lauk protein
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
