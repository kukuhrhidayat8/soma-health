import {useState, type FormEvent} from 'react';
import {AlertTriangle, Loader2, Plus, Trash2} from 'lucide-react';
import {
  LIMITS,
  NOTE_MAX_LENGTH,
  formatDateId,
  formatIdNumber,
  getTodayIso,
  round1,
} from '../lib/bmi';
import type {WeightLog} from '../types';

interface WeeklyLogCardProps {
  logs: WeightLog[];
  defaultWeightKg: number;
  onAddLog: (entry: {
    weightKg: number;
    date: string;
    note?: string;
  }) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  isSubmitting: boolean;
}

export function WeeklyLogCard({
  logs,
  defaultWeightKg,
  onAddLog,
  onDeleteLog,
  isSubmitting,
}: WeeklyLogCardProps) {
  const [date, setDate] = useState<string>(getTodayIso());
  const [weightInput, setWeightInput] = useState<string>(
    String(round1(defaultWeightKg)),
  );
  const [note, setNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedWeight = Number(weightInput.replace(',', '.'));
    if (
      !Number.isFinite(parsedWeight) ||
      parsedWeight < LIMITS.weightKg.min ||
      parsedWeight > LIMITS.weightKg.max
    ) {
      setErrorMsg(
        `Masukkan berat badan antara ${LIMITS.weightKg.min}–${LIMITS.weightKg.max} kg.`,
      );
      return;
    }

    if (!date) {
      setErrorMsg('Pilih tanggal penimbangan terlebih dahulu.');
      return;
    }

    try {
      await onAddLog({
        weightKg: round1(parsedWeight),
        date,
        note: note.trim().slice(0, NOTE_MAX_LENGTH),
      });
      setNote('');
      setWeightInput(String(round1(parsedWeight)));
    } catch {
      setErrorMsg('Gagal menyimpan catatan. Silakan coba lagi.');
    }
  };

  const handleDelete = async (logId: string) => {
    setDeletingId(logId);
    try {
      await onDeleteLog(logId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  // Urutan dari terbaru ke terlama untuk daftar riwayat
  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  // Cek apakah perubahan mingguan terbaru melebihi batas aman 0,5 kg/minggu
  let fastChangeWarning: string | null = null;
  if (sortedLogs.length >= 2) {
    const latest = sortedLogs[0];
    const prev = sortedLogs[1];
    const daysDiff = Math.max(
      1,
      Math.round(
        (new Date(latest.date).getTime() - new Date(prev.date).getTime()) /
          (1000 * 60 * 60 * 24),
      ),
    );
    const weightDelta = Math.abs(latest.weightKg - prev.weightKg);
    const weeklyRate = (weightDelta / daysDiff) * 7;
    if (daysDiff >= 3 && weeklyRate > 0.7) {
      fastChangeWarning = `Rata-rata perubahan terakhir sekitar ${formatIdNumber(weeklyRate, 2)} kg/minggu. Usahakan tetap bertahap di kisaran 0,25–0,5 kg/minggu agar lebih aman.`;
    }
  }

  return (
    <section
      id="catat-berat"
      aria-label="Catat Berat Mingguan"
      className="bg-white border border-[#E5E8E4] rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight">
          Catat Berat Mingguan
        </h2>
        <p className="text-xs sm:text-sm text-[#55635D] mt-1">
          Timbang seminggu sekali pada waktu yang sama (misalnya pagi hari
          sebelum sarapan).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Tanggal
            </span>
            <input
              type="date"
              value={date}
              max={getTodayIso()}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
              required
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
              Berat badan (kg)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={LIMITS.weightKg.min}
              max={LIMITS.weightKg.max}
              step="0.1"
              placeholder="Contoh: 64.5"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm font-mono tabular-nums focus:border-[#0F6B5B] outline-none"
              required
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-[#3C4A44] mb-1.5">
            Catatan singkat (opsional)
          </span>
          <input
            type="text"
            maxLength={NOTE_MAX_LENGTH}
            placeholder="Misal: rutin jalan pagi 3x minggu ini"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D6DBD4] bg-white text-[#14201C] text-sm placeholder:text-[#8A9691] focus:border-[#0F6B5B] outline-none"
          />
        </label>

        {errorMsg && (
          <p className="text-xs text-[#962E23] font-medium">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F6B5B] text-white text-sm font-semibold hover:bg-[#0B5347] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Simpan Catatan Mingguan
            </>
          )}
        </button>
      </form>

      {fastChangeWarning && (
        <div className="mt-4 rounded-xl bg-[#FEF7EC] border border-[#F0D5AD] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#915100] leading-relaxed">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{fastChangeWarning}</span>
        </div>
      )}

      {/* Riwayat catatan mingguan */}
      <div className="mt-6 pt-5 border-t border-[#ECEFEB]">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-sm font-semibold text-[#14201C]">
            Riwayat Penimbangan
          </h3>
          <span className="text-xs text-[#55635D] font-mono tabular-nums">
            {sortedLogs.length} catatan
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <p className="text-xs text-[#55635D] py-4 text-center">
            Belum ada catatan. Mulai catat berat mingguan Anda di atas.
          </p>
        ) : (
          <ul className="divide-y divide-[#ECEFEB] max-h-[320px] overflow-y-auto pr-1">
            {sortedLogs.map((log, idx) => {
              const prev = sortedLogs[idx + 1];
              const diff = prev ? round1(log.weightKg - prev.weightKg) : null;
              const isConfirming = confirmDeleteId === log.id;
              const isDeleting = deletingId === log.id;

              return (
                <li
                  key={log.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-mono tabular-nums font-semibold text-[#14201C]">
                        {formatIdNumber(log.weightKg)} kg
                      </span>
                      {diff !== null && (
                        <span className="text-xs font-mono tabular-nums text-[#55635D]">
                          {diff > 0
                            ? `+${formatIdNumber(diff)} kg`
                            : diff < 0
                              ? `${formatIdNumber(diff)} kg`
                              : 'Tetap'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#55635D] mt-0.5 truncate">
                      <span>{formatDateId(log.date)}</span>
                      {log.note && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{log.note}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(log.id)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#B03A2E] text-white text-xs font-medium hover:bg-[#962E23] cursor-pointer whitespace-nowrap"
                      >
                        {isDeleting ? 'Hapus...' : 'Ya, hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#D6DBD4] text-[#3C4A44] text-xs font-medium hover:bg-[#F1F3F0] cursor-pointer whitespace-nowrap"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(log.id)}
                      aria-label={`Hapus catatan tanggal ${formatDateId(log.date)}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6D7B75] hover:text-[#B03A2E] hover:bg-[#FDF2F1] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
