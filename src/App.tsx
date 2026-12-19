import {useEffect, useMemo, useState} from 'react';
import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardPlus,
  Cloud,
  HeartPulse,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  SlidersHorizontal,
} from 'lucide-react';
import {BmiArcGauge} from './components/BmiArcGauge';
import {BmiScaleBar} from './components/BmiScaleBar';
import {ErrorBoundary} from './components/ErrorBoundary';
import {HealthInsightsCard} from './components/HealthInsightsCard';
import {HealthyTipsSection} from './components/HealthyTipsSection';
import {KemenkesTableCard} from './components/KemenkesTableCard';
import {ProfileForm} from './components/ProfileForm';
import {WeeklyLogCard} from './components/WeeklyLogCard';
import {WeightTrendChart} from './components/WeightTrendChart';
import {
  calculateKemenkesBmi,
  calculateProgress,
  formatIdNumber,
  getCategoryStyles,
  round1,
} from './lib/bmi';
import {
  auth,
  createWeightLog,
  fetchUserProfile,
  removeWeightLog,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  subscribeToWeightLogs,
  syncCurrentWeight,
} from './lib/firebase';
import type {ActiveTab, ProfileDraft, WeightLog} from './types';

const DEFAULT_DRAFT: ProfileDraft = {
  heightCm: 168,
  startWeightKg: 76,
  currentWeightKg: 76,
  targetWeightKg: 70.6,
  age: 29,
  gender: 'male',
  weeklyPaceKg: 0.35,
};

const LOCAL_DRAFT_KEY = 'ragaideal_draft_v1';
const LOCAL_LOGS_KEY = 'ragaideal_logs_v1';
const HERO_IMG = '/src/assets/images/soma_hero_wellness_1797645495499.jpg';

function loadLocalDraft(): ProfileDraft {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw) as Partial<ProfileDraft>;
    return {
      heightCm: Number(parsed.heightCm) || DEFAULT_DRAFT.heightCm,
      startWeightKg:
        Number(parsed.startWeightKg) || DEFAULT_DRAFT.startWeightKg,
      currentWeightKg:
        Number(parsed.currentWeightKg) || DEFAULT_DRAFT.currentWeightKg,
      targetWeightKg:
        Number(parsed.targetWeightKg) || DEFAULT_DRAFT.targetWeightKg,
      age: Number(parsed.age) || DEFAULT_DRAFT.age,
      gender: parsed.gender === 'female' ? 'female' : 'male',
      weeklyPaceKg: Number(parsed.weeklyPaceKg) || DEFAULT_DRAFT.weeklyPaceKg,
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

function loadLocalLogs(): WeightLog[] {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WeightLog[]) : [];
  } catch {
    return [];
  }
}

const NAV_ITEMS: {id: ActiveTab; label: string; shortLabel: string}[] = [
  {id: 'ringkasan', label: 'Ringkasan', shortLabel: 'Ringkasan'},
  {id: 'catat', label: 'Catat Berat', shortLabel: 'Catat'},
  {id: 'tips', label: 'Tips Sehat', shortLabel: 'Tips'},
  {id: 'profil', label: 'Profil', shortLabel: 'Profil'},
];

const MILESTONES = [0, 25, 50, 75, 100] as const;

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('ringkasan');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasRemoteProfile, setHasRemoteProfile] = useState(false);

  const [draft, setDraft] = useState<ProfileDraft>(() => loadLocalDraft());
  const [logs, setLogs] = useState<WeightLog[]>(() => loadLocalLogs());

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoggingWeight, setIsLoggingWeight] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);

  useEffect(() => {
    if (!user && authReady) {
      try {
        localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // abaikan jika storage penuh
      }
    }
  }, [draft, user, authReady]);

  useEffect(() => {
    if (!user && authReady) {
      try {
        localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs));
      } catch {
        // abaikan jika storage penuh
      }
    }
  }, [logs, user, authReady]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setHasRemoteProfile(false);
        setDraft(loadLocalDraft());
        setLogs(loadLocalLogs());
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let unsubLogs: (() => void) | undefined;
    let cancelled = false;

    const loadCloudData = async () => {
      setIsLoadingCloud(true);
      setCloudError(null);
      try {
        const remoteProfile = await fetchUserProfile(user.uid);
        if (cancelled) return;

        if (remoteProfile) {
          setHasRemoteProfile(true);
          setDraft({
            heightCm: remoteProfile.heightCm,
            startWeightKg: remoteProfile.startWeightKg,
            currentWeightKg: remoteProfile.currentWeightKg,
            targetWeightKg: remoteProfile.targetWeightKg,
            age: remoteProfile.age,
            gender: remoteProfile.gender,
            weeklyPaceKg: remoteProfile.weeklyPaceKg,
          });
        } else {
          const initialLocal = loadLocalDraft();
          await saveUserProfile(user.uid, initialLocal, false);
          if (cancelled) return;
          setHasRemoteProfile(true);
          setDraft(initialLocal);

          const localLogs = loadLocalLogs().slice(0, 10);
          for (const item of localLogs) {
            await createWeightLog(user.uid, {
              weightKg: item.weightKg,
              date: item.date,
              note: item.note,
            });
          }
          localStorage.removeItem(LOCAL_LOGS_KEY);
        }

        unsubLogs = subscribeToWeightLogs(
          user.uid,
          (items) => {
            setLogs(items);
          },
          () => {
            setCloudError(
              'Tidak dapat memuat riwayat catatan dari awan saat ini.',
            );
          },
        );
      } catch {
        if (!cancelled) {
          setCloudError(
            'Terjadi kendala saat menyinkronkan data dengan awan.',
          );
        }
      } finally {
        if (!cancelled) setIsLoadingCloud(false);
      }
    };

    void loadCloudData();

    return () => {
      cancelled = true;
      if (unsubLogs) unsubLogs();
    };
  }, [authReady, user]);

  const latestLogWeight = useMemo(() => {
    if (logs.length === 0) return draft.currentWeightKg;
    const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0].weightKg;
  }, [logs, draft.currentWeightKg]);

  const effectiveWeight =
    logs.length > 0 ? latestLogWeight : draft.currentWeightKg;

  const bmiResult = useMemo(
    () => calculateKemenkesBmi(effectiveWeight, draft.heightCm, draft.age),
    [effectiveWeight, draft.heightCm, draft.age],
  );

  const progress = useMemo(
    () =>
      calculateProgress(
        draft.startWeightKg,
        effectiveWeight,
        draft.targetWeightKg,
        draft.weeklyPaceKg,
      ),
    [
      draft.startWeightKg,
      effectiveWeight,
      draft.targetWeightKg,
      draft.weeklyPaceKg,
    ],
  );

  // Rata-rata laju perubahan aktual dari riwayat (jika >= 2 catatan)
  const actualWeeklyRate = useMemo(() => {
    if (logs.length < 2) return null;
    const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const days = Math.max(
      1,
      Math.round(
        (new Date(last.date).getTime() - new Date(first.date).getTime()) /
          (1000 * 60 * 60 * 24),
      ),
    );
    if (days < 3) return null;
    const rate = ((last.weightKg - first.weightKg) / days) * 7;
    return Math.round(rate * 100) / 100;
  }, [logs]);

  const categoryStyles = getCategoryStyles(bmiResult.category);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Gagal masuk dengan Google. Silakan coba lagi.');
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSavingProfile(true);
    setSaveFeedback(null);
    setCloudError(null);
    try {
      await saveUserProfile(
        user.uid,
        {...draft, currentWeightKg: effectiveWeight},
        hasRemoteProfile,
      );
      setHasRemoteProfile(true);
      setSaveFeedback('Profil berhasil disimpan ke awan');
      window.setTimeout(() => setSaveFeedback(null), 3000);
    } catch {
      setCloudError('Gagal menyimpan perubahan profil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAddLog = async (entry: {
    weightKg: number;
    date: string;
    note?: string;
  }) => {
    setIsLoggingWeight(true);
    setCloudError(null);
    try {
      if (user) {
        if (!hasRemoteProfile) {
          await saveUserProfile(user.uid, draft, false);
          setHasRemoteProfile(true);
        }
        await createWeightLog(user.uid, entry);
        const newestExistingDate = logs[0]?.date ?? '';
        if (entry.date >= newestExistingDate) {
          await syncCurrentWeight(user.uid, entry.weightKg);
          setDraft((prev) => ({...prev, currentWeightKg: entry.weightKg}));
        }
      } else {
        const localItem: WeightLog = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ownerId: 'local',
          weightKg: entry.weightKg,
          date: entry.date,
          note: entry.note,
        };
        const updatedLogs = [localItem, ...logs].sort((a, b) =>
          b.date.localeCompare(a.date),
        );
        setLogs(updatedLogs);
        setDraft((prev) => ({
          ...prev,
          currentWeightKg: updatedLogs[0].weightKg,
        }));
      }
    } finally {
      setIsLoggingWeight(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    setCloudError(null);
    const remaining = logs
      .filter((l) => l.id !== logId)
      .sort((a, b) => b.date.localeCompare(a.date));
    const nextCurrent =
      remaining.length > 0 ? remaining[0].weightKg : draft.startWeightKg;

    if (user) {
      await removeWeightLog(user.uid, logId);
      if (hasRemoteProfile) {
        await syncCurrentWeight(user.uid, nextCurrent);
      }
      setDraft((prev) => ({...prev, currentWeightKg: nextCurrent}));
    } else {
      setLogs(remaining);
      setDraft((prev) => ({...prev, currentWeightKg: nextCurrent}));
    }
  };

  const handleDraftChange = (next: ProfileDraft) => {
    setDraft(next);
    setSaveFeedback(null);
  };

  const bmiHeroCard = (
    <section
      aria-label="Hasil BMI Standar Kemenkes"
      className="bg-white border border-[#E5E8E4] rounded-2xl p-5 sm:p-6"
    >
      {/* Baris meta tanpa pill statis */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#55635D] mb-4">
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
          <span>
            {draft.gender === 'male' ? 'Laki-laki' : 'Perempuan'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{draft.age} tahun</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{draft.heightCm} cm</span>
        </div>
        <span>Standar Kemenkes RI</span>
      </div>

      {/* Busur pengukur IMT + Ringkasan Target */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pb-5 border-b border-[#ECEFEB]">
        <div className="sm:col-span-6 flex justify-center">
          <BmiArcGauge
            bmi={bmiResult.bmi}
            category={bmiResult.category}
            categoryLabel={bmiResult.categoryLabel}
          />
        </div>

        <div className="sm:col-span-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#55635D]">
              Rentang berat badan ideal
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0B5347] mt-0.5">
              {formatIdNumber(bmiResult.idealMinKg)}–
              {formatIdNumber(bmiResult.idealMaxKg)}
              <span className="text-sm font-sans font-medium text-[#55635D] ml-1.5">
                kg
              </span>
            </p>
            <p className="text-xs text-[#55635D] mt-1">{bmiResult.subLabel}</p>
          </div>

          <div className="pt-3 border-t border-[#ECEFEB] flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${categoryStyles.bg} ${categoryStyles.text}`}
              aria-hidden="true"
            >
              {bmiResult.goal === 'gain' ? (
                <ArrowUpRight className="w-5 h-5" />
              ) : bmiResult.goal === 'lose' ? (
                <ArrowDownRight className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#14201C]">
                {bmiResult.goalLabel}
              </h3>
              <p className="text-xs text-[#55635D] mt-0.5 leading-relaxed">
                {bmiResult.summary}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Skala linear Kemenkes RI */}
      <div className="pt-5">
        <BmiScaleBar bmi={bmiResult.bmi} />
      </div>
    </section>
  );

  const progressCard = (
    <section
      aria-label="Progres Menuju Target"
      className="bg-white border border-[#E5E8E4] rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#14201C] tracking-tight">
            Peta Progres Menuju Target
          </h2>
          <p className="text-xs text-[#55635D] mt-0.5">
            Laju aman{' '}
            <span className="font-mono tabular-nums font-medium text-[#14201C]">
              {formatIdNumber(draft.weeklyPaceKg, 2)} kg/minggu
            </span>
            {progress.estimatedWeeks > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>
                  Estimasi {progress.estimatedWeeks} minggu (
                  {progress.estimatedDateLabel})
                </span>
              </>
            )}
          </p>
        </div>
        <span className="text-2xl font-bold font-mono tabular-nums text-[#0F6B5B]">
          {progress.percent}%
        </span>
      </div>

      {/* Bar progres dengan penanda milestone */}
      <div className="relative pt-1 pb-6">
        <div
          className="w-full h-3.5 rounded-full bg-[#ECEFEB] overflow-hidden"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase progres menuju berat target"
        >
          <div
            className="h-full rounded-full bg-[#0F6B5B] transition-all duration-300"
            style={{width: `${progress.percent}%`}}
          />
        </div>

        {/* Titik checkpoint 0%, 25%, 50%, 75%, 100% */}
        <div className="flex justify-between mt-2">
          {MILESTONES.map((step) => {
            const reached = progress.percent >= step;
            return (
              <div key={step} className="flex flex-col items-center">
                <span
                  className={`w-1.5 h-1.5 rounded-full mb-1 ${
                    reached ? 'bg-[#0F6B5B]' : 'bg-[#D6DBD4]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    reached
                      ? 'text-[#0B5347] font-semibold'
                      : 'text-[#6E7B76]'
                  }`}
                >
                  {step}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Angka kunci: Awal, Terkini, Target, Sisa */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#ECEFEB]">
        <div>
          <span className="block text-xs text-[#55635D]">Berat awal</span>
          <span className="block text-base font-bold font-mono tabular-nums text-[#14201C] mt-0.5">
            {formatIdNumber(draft.startWeightKg)} kg
          </span>
        </div>
        <div>
          <span className="block text-xs text-[#55635D]">Berat terkini</span>
          <span className="block text-base font-bold font-mono tabular-nums text-[#14201C] mt-0.5">
            {formatIdNumber(effectiveWeight)} kg
          </span>
        </div>
        <div>
          <span className="block text-xs text-[#55635D]">Target berat</span>
          <span className="block text-base font-bold font-mono tabular-nums text-[#0B5347] mt-0.5">
            {formatIdNumber(round1(draft.targetWeightKg))} kg
          </span>
        </div>
        <div>
          <span className="block text-xs text-[#55635D]">
            {progress.isAchieved
              ? 'Status'
              : progress.direction === 'gain'
                ? 'Perlu naik'
                : 'Perlu turun'}
          </span>
          <span className="block text-base font-bold font-mono tabular-nums text-[#14201C] mt-0.5">
            {progress.isAchieved
              ? 'Tercapai'
              : `${formatIdNumber(progress.remainingKg)} kg`}
          </span>
        </div>
      </div>

      {actualWeeklyRate !== null && (
        <div className="mt-3 text-xs text-[#55635D] flex flex-wrap items-center justify-between gap-2">
          <span>Rata-rata laju aktual dari riwayat</span>
          <span className="font-mono tabular-nums font-semibold text-[#14201C]">
            {actualWeeklyRate > 0 ? '+' : ''}
            {formatIdNumber(actualWeeklyRate, 2)} kg/minggu
          </span>
        </div>
      )}

      {/* Grafik tren mingguan */}
      <div className="mt-5 pt-5 border-t border-[#ECEFEB]">
        <h3 className="text-sm font-semibold text-[#14201C] mb-3">
          Tren Berat Badan Mingguan
        </h3>
        <WeightTrendChart
          logs={logs}
          idealMinKg={bmiResult.idealMinKg}
          idealMaxKg={bmiResult.idealMaxKg}
          targetWeightKg={draft.targetWeightKg}
        />
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#14201C] flex flex-col">
      {/* Top Bar: 3 zona bersih, satu baris */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E8E4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('ringkasan')}
            className="text-lg font-extrabold tracking-tight text-[#14201C] whitespace-nowrap shrink-0 cursor-pointer"
            style={{fontFamily: 'var(--font-display)'}}
          >
            Soma
          </button>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#0F6B5B] text-[#14201C]'
                      : 'border-transparent text-[#55635D] hover:text-[#14201C]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {!authReady ? (
              <div className="h-9 w-24 rounded-lg bg-[#ECEFEB] animate-pulse" />
            ) : user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#D6DBD4] bg-white text-xs sm:text-sm font-semibold text-[#14201C] hover:bg-[#F1F3F0] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-[#0F6B5B] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B5347] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Masuk Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Konten utama */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-12">
        {/* Hero Editorial Strip khusus Ringkasan */}
        {activeTab === 'ringkasan' ? (
          <div className="mb-6 rounded-2xl overflow-hidden border border-[#E5E8E4] bg-[#14201C] relative">
            {!heroImgFailed && (
              <img
                src={HERO_IMG}
                alt="Suasana pagi sehat dengan air jeruk nipis, alpukat, dan sayuran segar"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#14201C]/90 via-[#14201C]/70 to-[#14201C]/35" />

            <div className="relative p-5 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="max-w-xl">
                <p className="text-xs font-medium text-white/80 mb-1.5">
                  {user ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5 text-[#7CE0C8]" />
                      Tersimpan di akun {user.displayName || user.email}
                    </span>
                  ) : (
                    'Standar IMT Kemenkes RI · Masuk Google untuk sinkronisasi awan'
                  )}
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white text-balance leading-tight">
                  Pantau berat ideal Anda dengan langkah aman dan terukur
                </h1>
              </div>

              {/* Strip ringkasan cepat */}
              <div className="flex items-center gap-5 sm:gap-7 text-white shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/15">
                <div>
                  <span className="block text-[11px] text-white/75">
                    IMT Saat Ini
                  </span>
                  <span className="block text-xl sm:text-2xl font-bold font-mono tabular-nums mt-0.5">
                    {formatIdNumber(bmiResult.bmi)}
                  </span>
                </div>
                <div className="w-px h-8 bg-white/20" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] text-white/75">
                    Target
                  </span>
                  <span className="block text-xl sm:text-2xl font-bold font-mono tabular-nums mt-0.5">
                    {formatIdNumber(round1(draft.targetWeightKg))} kg
                  </span>
                </div>
                <div className="w-px h-8 bg-white/20" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] text-white/75">
                    Progres
                  </span>
                  <span className="block text-xl sm:text-2xl font-bold font-mono tabular-nums mt-0.5 text-[#8EEAD4]">
                    {progress.percent}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14201C] text-balance">
                {activeTab === 'catat' && 'Catatan Berat Badan Mingguan'}
                {activeTab === 'tips' && 'Panduan & Tips Sehat'}
                {activeTab === 'profil' && 'Profil & Target Berat Badan'}
              </h1>
              <p className="text-sm text-[#55635D] mt-1">
                {user ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-[#0F6B5B]" />
                    Tersimpan di akun {user.displayName || user.email}
                  </span>
                ) : (
                  'Perhitungan instan tersedia langsung · Masuk Google untuk sinkronisasi antar perangkat'
                )}
              </p>
            </div>
            {isLoadingCloud && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#55635D]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F6B5B]" />
                Memuat data...
              </span>
            )}
          </div>
        )}

        {(authError || cloudError) && (
          <div className="mb-5 rounded-xl border border-[#ECC6C2] bg-[#FDF2F1] px-4 py-3 text-xs sm:text-sm text-[#962E23]">
            {authError || cloudError}
          </div>
        )}

        {activeTab === 'ringkasan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              {bmiHeroCard}
              {progressCard}
              <HealthInsightsCard
                weightKg={effectiveWeight}
                heightCm={draft.heightCm}
                age={draft.age}
                gender={draft.gender}
                weeklyPaceKg={draft.weeklyPaceKg}
                category={bmiResult.category}
              />
              <HealthyTipsSection
                category={bmiResult.category}
                categoryLabel={bmiResult.categoryLabel}
                isMinor={bmiResult.isMinor}
                showBanner
              />
            </div>

            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              <ProfileForm
                draft={draft}
                onChange={handleDraftChange}
                onSave={user ? handleSaveProfile : undefined}
                isSignedIn={Boolean(user)}
                isSaving={isSavingProfile}
                saveFeedback={saveFeedback}
              />
              <WeeklyLogCard
                logs={logs}
                defaultWeightKg={effectiveWeight}
                onAddLog={handleAddLog}
                onDeleteLog={handleDeleteLog}
                isSubmitting={isLoggingWeight}
              />
              <KemenkesTableCard
                heightCm={draft.heightCm}
                currentBmi={bmiResult.bmi}
              />
            </div>
          </div>
        )}

        {activeTab === 'catat' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-5">
              <WeeklyLogCard
                logs={logs}
                defaultWeightKg={effectiveWeight}
                onAddLog={handleAddLog}
                onDeleteLog={handleDeleteLog}
                isSubmitting={isLoggingWeight}
              />
            </div>
            <div className="lg:col-span-7">{progressCard}</div>
          </div>
        )}

        {activeTab === 'tips' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <HealthyTipsSection
                category={bmiResult.category}
                categoryLabel={bmiResult.categoryLabel}
                isMinor={bmiResult.isMinor}
              />
            </div>
            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              <HealthInsightsCard
                weightKg={effectiveWeight}
                heightCm={draft.heightCm}
                age={draft.age}
                gender={draft.gender}
                weeklyPaceKg={draft.weeklyPaceKg}
                category={bmiResult.category}
              />
            </div>
          </div>
        )}

        {activeTab === 'profil' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-5">
              <ProfileForm
                draft={draft}
                onChange={handleDraftChange}
                onSave={user ? handleSaveProfile : undefined}
                isSignedIn={Boolean(user)}
                isSaving={isSavingProfile}
                saveFeedback={saveFeedback}
              />
            </div>
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              {bmiHeroCard}
              <KemenkesTableCard
                heightCm={draft.heightCm}
                currentBmi={bmiResult.bmi}
              />
              <aside className="rounded-2xl border border-[#E5E8E4] bg-white p-5 flex items-start gap-3">
                <Activity className="w-5 h-5 text-[#0F6B5B] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[#55635D] leading-relaxed">
                  <p className="font-semibold text-[#14201C] mb-1">
                    Tentang Ambang Batas Kemenkes RI
                  </p>
                  <p>
                    Standar Indeks Massa Tubuh (IMT) Kementerian Kesehatan
                    Republik Indonesia membagi kategori menjadi: Kurus (&lt;
                    18,5), Normal (18,5–25,0), Gemuk (25,1–27,0), dan Obesitas
                    (&gt; 27,0). Rentang berat ideal dihitung dari tinggi badan
                    pada IMT 18,5–25,0.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      <footer className="hidden md:block border-t border-[#E5E8E4] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[#55635D]">
          <span>Soma · Kalkulator IMT &amp; Pemantau Berat Badan</span>
          <span>Acuan: Standar IMT Kementerian Kesehatan RI</span>
        </div>
      </footer>

      <nav
        aria-label="Navigasi Bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E8E4] pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon =
              item.id === 'ringkasan'
                ? LayoutDashboard
                : item.id === 'catat'
                  ? ClipboardPlus
                  : item.id === 'tips'
                    ? HeartPulse
                    : SlidersHorizontal;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#0F6B5B]' : 'text-[#687570]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[11px] font-medium leading-none">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
