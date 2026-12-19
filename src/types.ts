export type Gender = 'male' | 'female';

export type BmiCategory = 'kurus' | 'normal' | 'gemuk' | 'obesitas';

export type BmiGoal = 'gain' | 'maintain' | 'lose';

export type ActiveTab = 'ringkasan' | 'catat' | 'tips' | 'profil';

export interface UserProfile {
  ownerId: string;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  age: number;
  gender: Gender;
  weeklyPaceKg: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeightLog {
  id: string;
  ownerId: string;
  weightKg: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt?: unknown;
}

export interface ProfileDraft {
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  age: number;
  gender: Gender;
  weeklyPaceKg: number;
}

export interface HealthyTip {
  id: string;
  title: string;
  detail: string;
}

export interface BmiResult {
  bmi: number;
  category: BmiCategory;
  categoryLabel: string;
  subLabel: string;
  goal: BmiGoal;
  goalLabel: string;
  idealMinKg: number;
  idealMaxKg: number;
  idealMidKg: number;
  recommendedTargetKg: number;
  summary: string;
  isMinor: boolean;
}

export interface ProgressMetrics {
  percent: number;
  remainingKg: number;
  changeFromStartKg: number;
  estimatedWeeks: number;
  estimatedDateLabel: string;
  direction: BmiGoal;
  isAchieved: boolean;
}
