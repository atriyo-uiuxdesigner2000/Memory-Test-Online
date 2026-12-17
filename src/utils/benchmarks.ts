import { BenchmarkRow, FaqItem, TestGuide, TestId, TestMeta } from '../types/tests';

export const TEST_LIST: TestMeta[] = [
  {
    id: 'reaction',
    shortLabel: 'Reaction',
    title: 'Reaction Time',
    subtitle: '5-round visual stimulus average measured with frame-synced timing.',
    unit: 'ms',
    higherIsBetter: false,
    supportsFastPace: false,
  },
  {
    id: 'visual',
    shortLabel: 'Visual',
    title: 'Visual Memory',
    subtitle: 'Memorize highlighted tiles on an expanding grid. 3 lives per run.',
    unit: 'Level',
    higherIsBetter: true,
    supportsFastPace: true,
  },
  {
    id: 'sequence',
    shortLabel: 'Sequence',
    title: 'Sequence Memory',
    subtitle: 'Repeat an increasingly long pattern of illuminated tiles in order.',
    unit: 'Level',
    higherIsBetter: true,
    supportsFastPace: true,
  },
  {
    id: 'number',
    shortLabel: 'Number',
    title: 'Number Memory',
    subtitle: 'Recall longer multi-digit numbers after a brief visual countdown.',
    unit: 'Digits',
    higherIsBetter: true,
    supportsFastPace: true,
  },
  {
    id: 'chimp',
    shortLabel: 'Chimp',
    title: 'Chimp Test',
    subtitle: 'Click 1 to hide the board, then tap remaining numbers in ascending order.',
    unit: 'Numbers',
    higherIsBetter: true,
    supportsFastPace: true,
  },
];

export const TEST_MAP: Record<TestId, TestMeta> = TEST_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TestId, TestMeta>
);

// Normal CDF approximation for honest percentile estimation
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - prob : prob;
}

export function estimatePercentile(testId: TestId, score: number): number {
  let z = 0;
  switch (testId) {
    case 'reaction': {
      // Average human desktop+mobile visual reaction ~ 255ms, SD ~ 42ms (lower is better)
      z = (255 - score) / 42;
      break;
    }
    case 'visual': {
      // Average ~ Level 8.5, SD ~ 2.6
      z = (score - 8.5) / 2.6;
      break;
    }
    case 'sequence': {
      // Average ~ Level 8, SD ~ 2.8
      z = (score - 8) / 2.8;
      break;
    }
    case 'number': {
      // Average ~ 7 digits (Miller's Law 7±2), SD ~ 1.8
      z = (score - 7) / 1.8;
      break;
    }
    case 'chimp': {
      // Average ~ 8 numbers, SD ~ 2.2
      z = (score - 8) / 2.2;
      break;
    }
  }
  const pct = Math.round(normalCdf(z) * 100);
  return Math.max(1, Math.min(99, pct));
}

export function formatScore(testId: TestId, score: number): string {
  switch (testId) {
    case 'reaction':
      return `${Math.round(score)} ms`;
    case 'visual':
      return `Level ${score}`;
    case 'sequence':
      return `Level ${score}`;
    case 'number':
      return `${score} ${score === 1 ? 'digit' : 'digits'}`;
    case 'chimp':
      return `${score} numbers`;
  }
}

export function buildShareText(testId: TestId, score: number, percentile: number): string {
  const meta = TEST_MAP[testId];
  const formatted = formatScore(testId, score);
  return `NeuroBench — ${meta.title}: ${formatted} (Faster than ~${percentile}% of players)`;
}

export const TEST_GUIDES: Record<TestId, TestGuide> = {
  reaction: {
    summary:
      'Measures simple visual-motor reaction latency across five consecutive rounds. When the panel shifts from amber Wait to emerald Go, click or press Spacebar as fast as possible.',
    cognitiveDomain: 'Visual Processing & Motor Response Speed',
    steps: [
      'Click anywhere inside the arena or press Spacebar to start a round.',
      'Hold steady during the randomized 1.5s to 4.2s Wait phase; early clicks do not forfeit your run.',
      'React immediately on Go. Your final score averages all five clean rounds.',
    ],
    tip: 'Use a wired mouse or keyboard Spacebar on a high-refresh monitor for the lowest hardware delay.',
  },
  visual: {
    summary:
      'Assesses short-term visuospatial memory span. A subset of tiles illuminates briefly on an expanding square grid before returning to neutral.',
    cognitiveDomain: 'Visuospatial Sketchpad & Pattern Recognition',
    steps: [
      'Watch the highlighted tiles during the brief preview window.',
      'Click every tile that flashed. You have 3 lives across the entire run.',
      'Each completed board increases target count and gradually expands grid dimensions.',
    ],
    tip: 'Group scattered tiles into simple mental shapes (triangles, L-shapes, or clusters) rather than memorizing individual coordinates.',
  },
  sequence: {
    summary:
      'Tests sequential working memory on a 3×3 grid. Each level appends one additional tile to the growing sequence you must replay accurately.',
    cognitiveDomain: 'Serial Order Working Memory',
    steps: [
      'Observe the full sequence of illuminated tiles from start to finish.',
      'Click the tiles back in the exact same order. Audio chimes reinforce spatial position.',
      'One mistake ends the run and records your highest completed level.',
    ],
    tip: 'Keep sound unmuted—pairing visual flashes with harmonic tones engages both visual and auditory memory.',
  },
  number: {
    summary:
      'Evaluates numerical digit span. A multi-digit number displays while a smooth countdown bar drains, then disappears for typed recall.',
    cognitiveDomain: 'Phonological Loop & Digit Span',
    steps: [
      'Memorize the displayed digits before the countdown bar completes.',
      'Type the exact number into the auto-focused field and press Enter.',
      'Each level adds one extra digit until you mistype a sequence.',
    ],
    tip: 'Chunk long strings into groups of 3 or 4 digits (similar to phone numbers) to push past the classic 7-digit barrier.',
  },
  chimp: {
    summary:
      'Inspired by Kyoto University Primate Research Institute studies comparing working memory in chimpanzees and humans.',
    cognitiveDomain: 'Eidetic & Rapid Spatial Working Memory',
    steps: [
      'Scan the numbered tiles scattered across the board.',
      'As soon as you click tile 1, all remaining numbers hide behind blank tiles.',
      'Click the covered tiles in ascending order. You get 3 strikes per run.',
    ],
    tip: 'Trace a quick visual path from 1 through 5 before clicking 1—do not rush your initial scan.',
  },
};

export const BENCHMARK_ROWS: BenchmarkRow[] = [
  {
    testId: 'reaction',
    name: 'Reaction Time',
    unit: 'ms · lower is better',
    beginner: '300+ ms',
    average: '240–275 ms',
    aboveAverage: '195–235 ms',
    elite: '<185 ms',
  },
  {
    testId: 'visual',
    name: 'Visual Memory',
    unit: 'Level',
    beginner: '1–6',
    average: '7–9',
    aboveAverage: '10–13',
    elite: '14+',
  },
  {
    testId: 'sequence',
    name: 'Sequence Memory',
    unit: 'Level',
    beginner: '1–5',
    average: '6–9',
    aboveAverage: '10–14',
    elite: '15+',
  },
  {
    testId: 'number',
    name: 'Number Memory',
    unit: 'Digits',
    beginner: '4–5',
    average: '6–8',
    aboveAverage: '9–11',
    elite: '12+',
  },
  {
    testId: 'chimp',
    name: 'Chimp Test',
    unit: 'Numbers',
    beginner: '4–5',
    average: '6–8',
    aboveAverage: '9–11',
    elite: '12+',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'accuracy',
    question: 'How accurate is the Reaction Time measurement?',
    answer:
      'NeuroBench syncs directly with your screen’s exact frame refresh and measures down to the millisecond as soon as the color changes, avoiding artificial browser delays.',
  },
  {
    id: 'refresh-rate',
    question: 'Why do 144Hz or 240Hz monitors score faster than 60Hz screens?',
    answer:
      'Faster monitors draw new images more often each second. A standard 60Hz laptop screen updates every 17ms, while a 144Hz gaming monitor updates every 7ms—so the green signal simply appears on your screen sooner.',
  },
  {
    id: 'mobile-latency',
    question: 'Why are reaction times slower on mobile touchscreens?',
    answer:
      'Phones and tablets take a brief moment to confirm a finger tap and separate it from a scroll or swipe. That built-in touch processing usually adds 25–50ms compared to clicking a wired mouse or pressing a keyboard key.',
  },
  {
    id: 'privacy',
    question: 'Where are my scores and stats stored?',
    answer:
      'Everything stays 100% private on your own device with no accounts or servers involved. Your personal bests and recent runs are saved directly in your browser, and you can copy an Export Progress Code anytime to move them to another device.',
  },
];
