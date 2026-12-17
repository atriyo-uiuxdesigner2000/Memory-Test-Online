export type TestId = 'reaction' | 'visual' | 'sequence' | 'number' | 'chimp';

export interface TestMeta {
  id: TestId;
  shortLabel: string;
  title: string;
  subtitle: string;
  unit: string;
  higherIsBetter: boolean;
  supportsFastPace: boolean;
}

export interface AttemptRecord {
  id: string;
  testId: TestId;
  score: number;
  timestamp: number;
  meta?: string;
}

export interface UserPreferences {
  muted: boolean;
  colorblindMode: boolean;
  fastPace: boolean;
}

export interface StatsStore {
  version: number;
  attempts: Record<TestId, AttemptRecord[]>;
  bestScores: Partial<Record<TestId, number>>;
  preferences: UserPreferences;
}

export interface BenchmarkRow {
  testId: TestId;
  name: string;
  unit: string;
  beginner: string;
  average: string;
  aboveAverage: string;
  elite: string;
}

export interface TestGuide {
  summary: string;
  steps: string[];
  cognitiveDomain: string;
  tip: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
