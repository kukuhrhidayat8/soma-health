import {Check, Loader2, Save} from 'lucide-react';
import {
  LIMITS,
  PACE_OPTIONS,
  calculateKemenkesBmi,
  formatIdNumber,
  round1,
} from '../lib/bmi';
import type {Gender, ProfileDraft} from '../types';

interface ProfileFormProps {
  draft: ProfileDraft;
  onChange: (next: ProfileDraft) => void;
  onSave?: () => void;
  isSignedIn: boolean;
  isSaving: boolean;
  saveFeedback: string | null;
}

export function ProfileForm({
  draft,
  onChange,
  onSave,
  isSignedIn,
  isSaving,
  saveFeedback,
}: ProfileFormProps) {
  const bmiInfo = calculateKemenkesBmi(
    draft.currentWeightKg,
    draft.heightCm,
    draft.age,
  );

  const handleHeightChange = (raw: string) => {
    const heightCm = Number(raw);
    if (!Number.isFinite(heightCm)) return;
    const nextBmi = calculateKemenkesBmi(draft.currentWeightKg, heightCm, draft.age);
    onChange({
      ...draft,
      heightCm,
      targetWeightKg: nextBmi.recommendedTargetKg,
    });
  };

  const handleStartWeightChange = (raw: string) => {
    const weight = Number(raw);
    if (!Number.isFinite(weight)) return;
    const nextBmi = calculateKemenkesBmi(weight, draft.heightCm, draft.age);
    onChange({
      ...draft,
      startWeightKg: weight,
      currentWeightKg: weight,
      targetWeightKg: nextBmi.recommendedTargetKg,
    });
  };

  const handleAgeChange = (raw: string) => {
    const age = Number(raw);
    if (!Number.isFinite(age)) return;
    onChange({...draft, age});
  };

  const handleGenderChange = (gender: Gender) => {
    onChange({...draft, gender});
  };

  const handleTargetChange = (raw: string) => {
    const targetWeightKg = Number(raw);
    if (!Number.isFinite(targetWeightKg)) return;
    onChange({...draft, targetWeightKg: round1(targetWeightKg)});
  };

  return (
    <section
      aria-label="Data Tubuh dan Target"
      className="bg-white border border-[#E5E8E4] rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight">
          Data Tubuh &amp; Target
        </h2>
        <p className="text-xs sm:text-sm text-[#55635D] mt-1">
          Perhitungan otomatis mengikuti ambang batas IMT Kementerian Kesehatan
          RI.
        </p>
      </div>

      <div className="space-y-4">
        {/* Jenis Kelamin */}
        <div>
          <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
            Jenis kelamin
          </span>
          <div
            className="grid grid-cols-2 gap-1.5 p-1 bg-[#F1F3F0] rounded-xl"
            role="group"
            aria-label="Pilih jenis kelamin"
          >
            {(
              [
                {value: 'male', label: 'Laki-laki'},
                {value: 'female', label: 'Perempuan'},
              ] as const
            ).map((opt) => {
              const active = draft.gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleGenderChange(opt.value)}
                  className={`min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#14201C] shadow-xs'
                      : 'text-[#55635D] hover:text-[#14201C]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tinggi & Usia */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Tinggi badan (cm)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={LIMITS.heightCm.min}
              max={LIMITS.heightCm.max}
              step="1"
              value={draft.heightCm || ''}
              onChange={(e) => handleHeightChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Usia (tahun)
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={LIMITS.age.min}
              max={LIMITS.age.max}
              step="1"
              value={draft.age || ''}
              onChange={(e) => handleAgeChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
            />
          </label>
        </div>

        {/* Berat Awal & Target Berat */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Berat saat ini (kg)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={LIMITS.weightKg.min}
              max={LIMITS.weightKg.max}
              step="0.1"
              value={draft.startWeightKg || ''}
              onChange={(e) => handleStartWeightChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Target berat (kg)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={LIMITS.weightKg.min}
              max={LIMITS.weightKg.max}
              step="0.1"
              value={draft.targetWeightKg || ''}
              onChange={(e) => handleTargetChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
            />
          </label>
        </div>

        {/* Pintasan target di dalam rentang ideal */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55635D]">
          <span>Pilih cepat:</span>
          <button
            type="button"
            onClick={() =>
              onChange({...draft, targetWeightKg: bmiInfo.idealMinKg})
            }
            className="text-[#0F6B5B] font-medium hover:underline cursor-pointer whitespace-nowrap"
          >
            Batas bawah ({formatIdNumber(bmiInfo.idealMinKg)} kg)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() =>
              onChange({...draft, targetWeightKg: bmiInfo.idealMidKg})
            }
            className="text-[#0F6B5B] font-medium hover:underline cursor-pointer whitespace-nowrap"
          >
            Tengah ({formatIdNumber(bmiInfo.idealMidKg)} kg)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() =>
              onChange({...draft, targetWeightKg: bmiInfo.idealMaxKg})
            }
            className="text-[#0F6B5B] font-medium hover:underline cursor-pointer whitespace-nowrap"
          >
            Batas atas ({formatIdNumber(bmiInfo.idealMaxKg)} kg)
          </button>
        </div>

        {/* Laju perubahan mingguan yang aman (0,25 - 0,5 kg/minggu) */}
        <div className="pt-2 border-t border-[#ECEFEB]">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#3C4A44]">
              Laju perubahan aman per minggu
            </span>
            <span className="text-xs font-mono tabular-nums text-[#0B5347] font-medium">
              {formatIdNumber(draft.weeklyPaceKg, 2)} kg/mgg
            </span>
          </div>
          <div
            className="grid grid-cols-3 gap-1.5"
            role="group"
            aria-label="Pilih laju perubahan mingguan"
          >
            {PACE_OPTIONS.map((opt) => {
              const active = Math.abs(draft.weeklyPaceKg - opt.value) < 0.01;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({...draft, weeklyPaceKg: opt.value})}
                  className={`min-h-[44px] px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F6B5B] bg-[#EDF7F4] text-[#0B5347]'
                      : 'border-[#E5E8E4] bg-white text-[#55635D] hover:text-[#14201C] hover:border-[#CFD5CE]'
                  }`}
                >
                  <span className="block text-xs font-mono tabular-nums font-semibold whitespace-nowrap">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#55635D] mt-2">
            Dibatasi 0,25–0,5 kg per minggu agar perubahan lebih aman bagi
            metabolisme dan mudah dipertahankan.
          </p>
        </div>

        {/* Tombol Simpan Profil (cloud sync) */}
        {isSignedIn && onSave && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F6B5B] text-white text-sm font-semibold hover:bg-[#0B5347] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Perubahan Profil
                </>
              )}
            </button>
            {saveFeedback && (
              <p className="mt-2 text-xs text-[#0B5347] flex items-center justify-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {saveFeedback}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
