import { AttemptRecord, StatsStore, TestId, UserPreferences } from '../types/tests';
import { TEST_MAP } from './benchmarks';

const STORAGE_KEY = 'neurobench_stats_v1';
const MAX_STORED_ATTEMPTS_PER_TEST = 25;

const DEFAULT_PREFERENCES: UserPreferences = {
  muted: false,
  colorblindMode: false,
  fastPace: false,
};

export function createEmptyStore(): StatsStore {
  return {
    version: 1,
    attempts: {
      reaction: [],
      visual: [],
      sequence: [],
      number: [],
      chimp: [],
    },
    bestScores: {},
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

function isValidTestId(id: string): id is TestId {
  return id === 'reaction' || id === 'visual' || id === 'sequence' || id === 'number' || id === 'chimp';
}

function computeBest(testId: TestId, records: AttemptRecord[]): number | undefined {
  if (records.length === 0) return undefined;
  const higherIsBetter = TEST_MAP[testId].higherIsBetter;
  return records.reduce((best, r) => {
    if (higherIsBetter) return r.score > best ? r.score : best;
    return r.score < best ? r.score : best;
  }, records[0].score);
}

export function loadStats(): StatsStore {
  if (typeof window === 'undefined') return createEmptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as Partial<StatsStore>;
    const base = createEmptyStore();

    if (parsed.attempts && typeof parsed.attempts === 'object') {
      for (const key of Object.keys(parsed.attempts)) {
        if (isValidTestId(key) && Array.isArray(parsed.attempts[key])) {
          base.attempts[key] = parsed.attempts[key]
            .filter(
              (a) =>
                a &&
                typeof a.score === 'number' &&
                Number.isFinite(a.score) &&
                typeof a.timestamp === 'number'
            )
            .slice(-MAX_STORED_ATTEMPTS_PER_TEST);
        }
      }
    }

    if (parsed.bestScores && typeof parsed.bestScores === 'object') {
      for (const key of Object.keys(parsed.bestScores)) {
        const val = parsed.bestScores[key as TestId];
        if (isValidTestId(key) && typeof val === 'number' && Number.isFinite(val)) {
          base.bestScores[key] = val;
        }
      }
    }

    // Reconcile bestScores with attempts if missing
    (['reaction', 'visual', 'sequence', 'number', 'chimp'] as TestId[]).forEach((tid) => {
      const attemptBest = computeBest(tid, base.attempts[tid]);
      if (attemptBest !== undefined) {
        const existing = base.bestScores[tid];
        if (existing === undefined) {
          base.bestScores[tid] = attemptBest;
        } else {
          base.bestScores[tid] = TEST_MAP[tid].higherIsBetter
            ? Math.max(existing, attemptBest)
            : Math.min(existing, attemptBest);
        }
      }
    });

    if (parsed.preferences && typeof parsed.preferences === 'object') {
      base.preferences = {
        muted: Boolean(parsed.preferences.muted),
        colorblindMode: Boolean(parsed.preferences.colorblindMode),
        fastPace: Boolean(parsed.preferences.fastPace),
      };
    }

    return base;
  } catch {
    return createEmptyStore();
  }
}

export function saveStats(store: StatsStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function recordAttempt(
  store: StatsStore,
  testId: TestId,
  score: number,
  meta?: string
): { nextStore: StatsStore; isNewBest: boolean } {
  const cleanScore = testId === 'reaction' ? Math.round(score) : score;
  const newAttempt: AttemptRecord = {
    id: `${testId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    testId,
    score: cleanScore,
    timestamp: Date.now(),
    meta,
  };

  const prevBest = store.bestScores[testId];
  const higherIsBetter = TEST_MAP[testId].higherIsBetter;
  const isNewBest =
    prevBest === undefined
      ? true
      : higherIsBetter
        ? cleanScore > prevBest
        : cleanScore < prevBest;

  const updatedAttempts = [...store.attempts[testId], newAttempt].slice(-MAX_STORED_ATTEMPTS_PER_TEST);

  const nextStore: StatsStore = {
    ...store,
    attempts: {
      ...store.attempts,
      [testId]: updatedAttempts,
    },
    bestScores: {
      ...store.bestScores,
      [testId]: isNewBest ? cleanScore : prevBest,
    },
  };

  saveStats(nextStore);
  return { nextStore, isNewBest };
}

export function exportProgressCode(store: StatsStore): string {
  const payload = {
    v: 1,
    b: store.bestScores,
    a: {
      reaction: store.attempts.reaction.slice(-10).map((x) => [x.score, x.timestamp]),
      visual: store.attempts.visual.slice(-10).map((x) => [x.score, x.timestamp]),
      sequence: store.attempts.sequence.slice(-10).map((x) => [x.score, x.timestamp]),
      number: store.attempts.number.slice(-10).map((x) => [x.score, x.timestamp]),
      chimp: store.attempts.chimp.slice(-10).map((x) => [x.score, x.timestamp]),
    },
    p: store.preferences,
  };
  const json = JSON.stringify(payload);
  // UTF-8 safe base64 encoding
  const encoded = window.btoa(unescape(encodeURIComponent(json)));
  return `NB1:${encoded}`;
}

export function importProgressCode(code: string): StatsStore | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('NB1:')) return null;
    const rawBase64 = trimmed.slice(4);
    const json = decodeURIComponent(escape(window.atob(rawBase64)));
    const parsed = JSON.parse(json);
    if (!parsed || parsed.v !== 1 || typeof parsed.a !== 'object') return null;

    const next = createEmptyStore();
    (['reaction', 'visual', 'sequence', 'number', 'chimp'] as TestId[]).forEach((tid) => {
      const list = parsed.a[tid];
      if (Array.isArray(list)) {
        next.attempts[tid] = list
          .filter(
            (entry: unknown) =>
              Array.isArray(entry) &&
              typeof entry[0] === 'number' &&
              Number.isFinite(entry[0]) &&
              typeof entry[1] === 'number'
          )
          .slice(-10)
          .map((entry: [number, number], idx: number) => ({
            id: `${tid}_imp_${idx}_${entry[1]}`,
            testId: tid,
            score: entry[0],
            timestamp: entry[1],
          }));
      }
      const bestVal = parsed.b?.[tid];
      if (typeof bestVal === 'number' && Number.isFinite(bestVal)) {
        next.bestScores[tid] = bestVal;
      } else {
        const computed = computeBest(tid, next.attempts[tid]);
        if (computed !== undefined) next.bestScores[tid] = computed;
      }
    });

    if (parsed.p && typeof parsed.p === 'object') {
      next.preferences = {
        muted: Boolean(parsed.p.muted),
        colorblindMode: Boolean(parsed.p.colorblindMode),
        fastPace: Boolean(parsed.p.fastPace),
      };
    }

    saveStats(next);
    return next;
  } catch {
    return null;
  }
}
