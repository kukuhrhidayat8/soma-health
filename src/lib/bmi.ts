import type {
  BmiCategory,
  BmiGoal,
  BmiResult,
  Gender,
  HealthyTip,
  ProgressMetrics,
} from '../types';

export type ActivityKey = 'sedentary' | 'light' | 'moderate' | 'active';

export const ACTIVITY_LEVELS: {
  key: ActivityKey;
  label: string;
  shortLabel: string;
  multiplier: number;
  detail: string;
}[] = [
  {
    key: 'sedentary',
    label: 'Jarang olahraga',
    shortLabel: 'Ringan',
    multiplier: 1.2,
    detail: 'Aktivitas meja atau duduk sebagian besar hari',
  },
  {
    key: 'light',
    label: '1–3x seminggu',
    shortLabel: '1–3x',
    multiplier: 1.375,
    detail: 'Jalan kaki santai atau olahraga ringan 1–3 hari/mgg',
  },
  {
    key: 'moderate',
    label: '3–5x seminggu',
    shortLabel: '3–5x',
    multiplier: 1.55,
    detail: 'Olahraga teratur dengan intensitas sedang 3–5 hari/mgg',
  },
  {
    key: 'active',
    label: '6–7x seminggu',
    shortLabel: 'Aktif',
    multiplier: 1.725,
    detail: 'Aktivitas fisik tinggi atau latihan hampir setiap hari',
  },
];

// Validation constants synchronized verbatim with firebase-blueprint.json
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ID_MAX_LENGTH = 128;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const NOTE_MAX_LENGTH = 200;

export const LIMITS = {
  heightCm: {min: 100, max: 250},
  weightKg: {min: 20, max: 350},
  age: {min: 5, max: 120},
  weeklyPaceKg: {min: 0.25, max: 0.5},
} as const;

export const PACE_OPTIONS = [
  {value: 0.25, label: '0,25 kg/mgg', hint: 'Santai & sangat stabil'},
  {value: 0.35, label: '0,35 kg/mgg', hint: 'Seimbang & disarankan'},
  {value: 0.5, label: '0,5 kg/mgg', hint: 'Batas atas aman'},
] as const;

export function round1(num: number): number {
  return Math.round(num * 10) / 10;
}

export function formatIdNumber(num: number, decimals = 1): string {
  return num.toFixed(decimals).replace('.', ',');
}

export function formatDateId(isoDate: string): string {
  if (!DATE_PATTERN.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Menghitung BMI (IMT) & kategori sesuai standar Kementerian Kesehatan RI
 * (Permenkes No. 41 Tahun 2014 / P2PTM Kemenkes RI):
 * - < 17,0       : Kurus (Kekurangan berat badan tingkat berat)
 * - 17,0 – 18,4  : Kurus (Kekurangan berat badan tingkat ringan)
 * - 18,5 – 25,0  : Normal
 * - 25,1 – 27,0  : Gemuk (Kelebihan berat badan tingkat ringan)
 * - > 27,0       : Obesitas (Kelebihan berat badan tingkat berat)
 */
export function calculateKemenkesBmi(
  weightKg: number,
  heightCm: number,
  age: number,
): BmiResult {
  const safeHeightCm = clampNumber(heightCm, LIMITS.heightCm.min, LIMITS.heightCm.max);
  const safeWeightKg = clampNumber(weightKg, LIMITS.weightKg.min, LIMITS.weightKg.max);
  const hMeter = safeHeightCm / 100;
  const rawBmi = safeWeightKg / (hMeter * hMeter);
  const bmi = round1(rawBmi);

  const idealMinKg = round1(18.5 * hMeter * hMeter);
  const idealMaxKg = round1(25.0 * hMeter * hMeter);
  const idealMidKg = round1(21.75 * hMeter * hMeter);

  let category: BmiCategory;
  let categoryLabel: string;
  let subLabel: string;
  let goal: BmiGoal;
  let goalLabel: string;
  let recommendedTargetKg: number;
  let summary: string;

  if (bmi < 18.5) {
    category = 'kurus';
    categoryLabel = 'Kurus';
    subLabel =
      bmi < 17.0
        ? 'Kekurangan berat badan tingkat berat (IMT < 17,0)'
        : 'Kekurangan berat badan tingkat ringan (IMT 17,0–18,4)';
    goal = 'gain';
    goalLabel = 'Menaikkan berat badan';
    recommendedTargetKg = idealMinKg;
    summary =
      'Berat badan Anda berada di bawah rentang normal Kemenkes. Fokuslah menambah berat badan secara bertahap dengan makanan padat gizi.';
  } else if (bmi <= 25.0) {
    category = 'normal';
    categoryLabel = 'Normal';
    subLabel = 'Berat badan ideal sesuai standar Kemenkes (IMT 18,5–25,0)';
    goal = 'maintain';
    goalLabel = 'Mempertahankan berat badan';
    recommendedTargetKg = safeWeightKg;
    summary =
      'Berat badan Anda sudah berada di rentang ideal. Pertahankan pola makan seimbang, aktivitas fisik rutin, dan pantau berat secara berkala.';
  } else if (bmi <= 27.0) {
    category = 'gemuk';
    categoryLabel = 'Gemuk';
    subLabel = 'Kelebihan berat badan tingkat ringan (IMT 25,1–27,0)';
    goal = 'lose';
    goalLabel = 'Menurunkan berat badan';
    recommendedTargetKg = idealMaxKg;
    summary =
      'Berat badan Anda sedikit di atas rentang normal. Turunkan secara perlahan dan konsisten dengan defisit kalori ringan serta gerak aktif.';
  } else {
    category = 'obesitas';
    categoryLabel = 'Obesitas';
    subLabel = 'Kelebihan berat badan tingkat berat (IMT > 27,0)';
    goal = 'lose';
    goalLabel = 'Menurunkan berat badan bertahap';
    recommendedTargetKg = idealMaxKg;
    summary =
      'Prioritaskan penurunan berat badan secara bertahap dan aman. Memulai dari target kecil 5–10% berat badan sudah sangat bermanfaat bagi kesehatan.';
  }

  return {
    bmi,
    category,
    categoryLabel,
    subLabel,
    goal,
    goalLabel,
    idealMinKg,
    idealMaxKg,
    idealMidKg,
    recommendedTargetKg,
    summary,
    isMinor: age < 18,
  };
}

export function calculateProgress(
  startWeightKg: number,
  currentWeightKg: number,
  targetWeightKg: number,
  weeklyPaceKg: number,
): ProgressMetrics {
  const safePace = clampNumber(
    weeklyPaceKg,
    LIMITS.weeklyPaceKg.min,
    LIMITS.weeklyPaceKg.max,
  );
  const diffToTargetFromStart = targetWeightKg - startWeightKg;
  const diffToTargetFromNow = targetWeightKg - currentWeightKg;
  const changeFromStartKg = round1(currentWeightKg - startWeightKg);
  const remainingKg = round1(Math.abs(diffToTargetFromNow));

  let direction: BmiGoal = 'maintain';
  if (diffToTargetFromNow > 0.2) direction = 'gain';
  else if (diffToTargetFromNow < -0.2) direction = 'lose';

  const isAchieved = Math.abs(diffToTargetFromNow) <= 0.2;

  let percent = 0;
  if (isAchieved) {
    percent = 100;
  } else if (Math.abs(diffToTargetFromStart) <= 0.2) {
    percent = 100;
  } else if (diffToTargetFromStart > 0) {
    // Menaikkan berat badan
    const achieved = currentWeightKg - startWeightKg;
    percent = Math.round(clampNumber((achieved / diffToTargetFromStart) * 100, 0, 100));
  } else {
    // Menurunkan berat badan
    const achieved = startWeightKg - currentWeightKg;
    percent = Math.round(clampNumber((achieved / Math.abs(diffToTargetFromStart)) * 100, 0, 100));
  }

  const estimatedWeeks = isAchieved ? 0 : Math.ceil(remainingKg / safePace);
  let estimatedDateLabel = 'Target tercapai';
  if (estimatedWeeks > 0) {
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + estimatedWeeks * 7);
    estimatedDateLabel = estDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  return {
    percent,
    remainingKg,
    changeFromStartKg,
    estimatedWeeks,
    estimatedDateLabel,
    direction,
    isAchieved,
  };
}

export function getHealthyTipsByCategory(category: BmiCategory): {
  heading: string;
  subtitle: string;
  tips: HealthyTip[];
} {
  if (category === 'kurus') {
    return {
      heading: '5 Tips Sehat Menambah Berat Badan',
      subtitle: 'Fokus menaikkan berat badan secara aman sebesar 0,25–0,5 kg per minggu.',
      tips: [
        {
          id: 'k1',
          title: 'Tambah porsi kalori secara bertahap',
          detail:
            'Tambahkan sekitar 300–500 kkal/hari dari makanan bergizi utuh seperti nasi, kentang, oat, atau roti gandum agar kenaikan stabil.',
        },
        {
          id: 'k2',
          title: 'Utamakan sumber protein di setiap makan',
          detail:
            'Sertakan telur, ikan, ayam, tahu, tempe, atau susu untuk membantu membentuk massa otot, bukan sekadar lemak tubuh.',
        },
        {
          id: 'k3',
          title: 'Pilih camilan padat energi di antara waktu makan',
          detail:
            'Nikmati pisang dengan selai kacang, alpukat, kacang-kacangan, atau yogurt penuh lemak saat sore dan sebelum tidur.',
        },
        {
          id: 'k4',
          title: 'Lakukan latihan kekuatan ringan 2–3 kali seminggu',
          detail:
            'Latihan seperti push-up, squat, atau angkat beban ringan merangsang nafsu makan dan membantu berat bertambah dalam bentuk otot.',
        },
        {
          id: 'k5',
          title: 'Jaga jam tidur dan hindari minum air terlalu banyak sebelum makan',
          detail:
            'Tidur 7–8 jam mendukung pemulihan tubuh. Minumlah air setelah makan agar lambung tidak cepat kenyang saat makan utama.',
        },
      ],
    };
  }

  if (category === 'normal') {
    return {
      heading: '5 Tips Mempertahankan Berat Ideal',
      subtitle: 'Pola hidup sederhana agar berat badan tetap berada di rentang normal Kemenkes.',
      tips: [
        {
          id: 'n1',
          title: 'Terapkan panduan gizi seimbang Isi Piringku',
          detail:
            'Bagi piring makan dengan porsi setengah sayur dan buah, seperempat karbohidrat kompleks, dan seperempat lauk berprotein.',
        },
        {
          id: 'n2',
          title: 'Rutin bergerak minimal 150 menit per minggu',
          detail:
            'Cukup 30 menit jalan cepat, bersepeda santai, atau senam sebanyak 5 hari seminggu untuk menjaga kebugaran jantung dan otot.',
        },
        {
          id: 'n3',
          title: 'Cukupi kebutuhan cairan harian',
          detail:
            'Minum sekitar 8 gelas air putih sehari dan batasi minuman berpemanis agar asupan energi tetap terkendali.',
        },
        {
          id: 'n4',
          title: 'Makan teratur dan perhatikan sinyal kenyang',
          detail:
            'Nikmati makanan secara perlahan tanpa terburu-buru sehingga tubuh sempat mengenali rasa kenyang yang cukup.',
        },
        {
          id: 'n5',
          title: 'Pantau berat badan secara berkala',
          detail:
            'Timbang berat badan 1 kali seminggu di waktu yang sama (misalnya pagi sebelum sarapan) agar perubahan kecil cepat terdeteksi.',
        },
      ],
    };
  }

  if (category === 'gemuk') {
    return {
      heading: '5 Tips Sehat Menurunkan Berat Badan',
      subtitle: 'Target realistis 0,25–0,5 kg per minggu agar lebih mudah dipertahankan.',
      tips: [
        {
          id: 'g1',
          title: 'Terapkan defisit kalori ringan dan tidak ekstrem',
          detail:
            'Kurangi porsi energi sekitar 250–500 kkal/hari. Hindari diet ketat yang membuat lemas dan memicu makan berlebih.',
        },
        {
          id: 'g2',
          title: 'Perbanyak sayur dan protein rendah lemak',
          detail:
            'Serat sayur serta protein dari ikan, ayam tanpa kulit, telur, tempe, dan tahu membantu rasa kenyang bertahan lebih lama.',
        },
        {
          id: 'g3',
          title: 'Batasi gula tambahan, gorengan, dan minuman manis',
          detail:
            'Ganti kopi susu manis atau soda dengan air putih dan teh tawar. Pilih cara masak kukus, rebus, atau panggang.',
        },
        {
          id: 'g4',
          title: 'Kombinasikan jalan cepat dan latihan otot',
          detail:
            'Targetkan minimal 150 menit aktivitas aerobik per minggu ditambah 2 sesi penguatan otot ringan di rumah.',
        },
        {
          id: 'g5',
          title: 'Tidur cukup dan kelola stres harian',
          detail:
            'Kurang tidur (di bawah 6–7 jam) meningkatkan hormon pemicu lapar. Istirahat teratur sangat membantu konsistensi program.',
        },
      ],
    };
  }

  // Obesitas
  return {
    heading: '5 Tips Aman Menurunkan Berat Badan Bertahap',
    subtitle: 'Mulai dari langkah kecil yang ramah sendi dengan laju 0,25–0,5 kg per minggu.',
    tips: [
      {
        id: 'o1',
        title: 'Mulai dengan target awal 5–10% dari berat badan',
        detail:
          'Penurunan kecil yang konsisten sudah membantu memperbaiki tekanan darah, gula darah, dan stamina harian.',
      },
      {
        id: 'o2',
        title: 'Gunakan aturan piring kecil dan Isi Piringku',
        detail:
          'Isi setengah piring dengan sayuran terlebih dahulu agar porsi nasi dan lauk berkalori tinggi berkurang secara alami.',
      },
      {
        id: 'o3',
        title: 'Hentikan kalori cair dari minuman manis',
        detail:
          'Minuman kemasan, boba, dan sirup menyumbang gula tinggi tanpa membuat kenyang. Prioritaskan air putih sebelum makan.',
        },
      {
        id: 'o4',
        title: 'Pilih olahraga ringan yang ramah sendi',
          detail:
            'Mulailah dengan jalan kaki santai 15–20 menit setiap hari, bersepeda statis, atau berenang, lalu tingkatkan durasinya bertahap.',
      },
      {
        id: 'o5',
        title: 'Bangun kebiasaan konsisten bersama pendampingan ahli',
        detail:
          'Catat berat badan mingguan tanpa menghakimi diri. Konsultasikan rencana makan dan olahraga dengan dokter atau ahli gizi.',
      },
    ],
  };
}

export function getCategoryStyles(category: BmiCategory): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (category) {
    case 'kurus':
      return {
        bg: 'bg-[#EFF6FC]',
        text: 'text-[#1D5F8A]',
        border: 'border-[#C8DFEF]',
        dot: 'bg-[#1D6FA5]',
      };
    case 'normal':
      return {
        bg: 'bg-[#EDF7F4]',
        text: 'text-[#0B5347]',
        border: 'border-[#C1E0D7]',
        dot: 'bg-[#0F6B5B]',
      };
    case 'gemuk':
      return {
        bg: 'bg-[#FEF7EC]',
        text: 'text-[#915100]',
        border: 'border-[#F0D5AD]',
        dot: 'bg-[#C47100]',
      };
    case 'obesitas':
      return {
        bg: 'bg-[#FDF2F1]',
        text: 'text-[#962E23]',
        border: 'border-[#ECC6C2]',
        dot: 'bg-[#B03A2E]',
      };
  }
}

export function calculateMetabolismInsights(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender,
  weeklyPaceKg: number,
  category: BmiCategory,
  activityKey: ActivityKey,
) {
  const w = clampNumber(weightKg, LIMITS.weightKg.min, LIMITS.weightKg.max);
  const h = clampNumber(heightCm, LIMITS.heightCm.min, LIMITS.heightCm.max);
  const a = clampNumber(age, LIMITS.age.min, LIMITS.age.max);
  const pace = clampNumber(
    weeklyPaceKg,
    LIMITS.weeklyPaceKg.min,
    LIMITS.weeklyPaceKg.max,
  );

  // Mifflin-St Jeor BMR formula
  const rawBmr =
    gender === 'male'
      ? 10 * w + 6.25 * h - 5 * a + 5
      : 10 * w + 6.25 * h - 5 * a - 161;
  const bmr = Math.round(rawBmr);

  const actObj =
    ACTIVITY_LEVELS.find((item) => item.key === activityKey) ??
    ACTIVITY_LEVELS[1];
  const tdee = Math.round(bmr * actObj.multiplier);

  // 1 kg jaringan lemak ~ 7700 kkal -> pace kg/minggu = pace * 1100 kkal/hari
  const magnitude = Math.round(pace * 1100);
  let rawDelta = 0;
  if (category === 'kurus') rawDelta = magnitude;
  else if (category === 'gemuk' || category === 'obesitas')
    rawDelta = -magnitude;

  const safeFloor = gender === 'male' ? 1500 : 1200;
  const rawTarget = tdee + rawDelta;
  const cappedBySafeFloor = rawDelta < 0 && rawTarget < safeFloor;
  const recommendedCalories = cappedBySafeFloor
    ? safeFloor
    : Math.max(safeFloor, Math.round(rawTarget / 10) * 10);

  const effectiveDelta = recommendedCalories - tdee;

  // Estimasi kebutuhan cairan ~ 32 ml/kg berat badan
  const rawLiters = clampNumber((w * 32) / 1000, 1.5, 4.0);
  const waterLiters = round1(rawLiters);
  const waterGlasses = Math.round((waterLiters * 1000) / 250);

  return {
    bmr,
    tdee,
    dailyDelta: effectiveDelta,
    recommendedCalories,
    safeFloor,
    cappedBySafeFloor,
    waterLiters,
    waterGlasses,
  };
}

export function getKemenkesWeightTable(heightCm: number) {
  const h = clampNumber(heightCm, LIMITS.heightCm.min, LIMITS.heightCm.max) / 100;
  const kgAt = (bmi: number) => formatIdNumber(round1(bmi * h * h));

  return [
    {
      id: 'kurus_berat',
      label: 'Kurus (tingkat berat)',
      bmiRange: '< 17,0',
      weightRange: `< ${kgAt(17.0)}`,
      matches: (bmi: number) => bmi < 17.0,
    },
    {
      id: 'kurus_ringan',
      label: 'Kurus (tingkat ringan)',
      bmiRange: '17,0–18,4',
      weightRange: `${kgAt(17.0)}–${kgAt(18.4)}`,
      matches: (bmi: number) => bmi >= 17.0 && bmi <= 18.4,
    },
    {
      id: 'normal',
      label: 'Normal (ideal)',
      bmiRange: '18,5–25,0',
      weightRange: `${kgAt(18.5)}–${kgAt(25.0)}`,
      matches: (bmi: number) => bmi >= 18.5 && bmi <= 25.0,
    },
    {
      id: 'gemuk',
      label: 'Gemuk (tingkat ringan)',
      bmiRange: '25,1–27,0',
      weightRange: `${kgAt(25.1)}–${kgAt(27.0)}`,
      matches: (bmi: number) => bmi >= 25.1 && bmi <= 27.0,
    },
    {
      id: 'obesitas',
      label: 'Obesitas (tingkat berat)',
      bmiRange: '> 27,0',
      weightRange: `> ${kgAt(27.0)}`,
      matches: (bmi: number) => bmi > 27.0,
    },
  ];
}

