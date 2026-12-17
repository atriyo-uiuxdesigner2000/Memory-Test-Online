/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaToolbar } from './components/ArenaToolbar';
import { Header } from './components/Header';
import { SeoSection } from './components/SeoSection';
import { StatsDrawer } from './components/StatsDrawer';
import { ChimpTest } from './components/tests/ChimpTest';
import { NumberMemoryTest } from './components/tests/NumberMemoryTest';
import { ReactionTest } from './components/tests/ReactionTest';
import { SequenceMemoryTest } from './components/tests/SequenceMemoryTest';
import { VisualMemoryTest } from './components/tests/VisualMemoryTest';
import { StatsStore, TestId, UserPreferences } from './types/tests';
import { formatScore } from './utils/benchmarks';
import { soundEngine } from './utils/sound';
import {
  createEmptyStore,
  loadStats,
  recordAttempt,
  saveStats,
} from './utils/storage';

const VALID_TESTS: TestId[] = ['reaction', 'visual', 'sequence', 'number', 'chimp'];

function getInitialTestFromHash(): TestId {
  if (typeof window === 'undefined') return 'reaction';
  const hash = window.location.hash.replace('#', '').toLowerCase() as TestId;
  return VALID_TESTS.includes(hash) ? hash : 'reaction';
}

export default function App() {
  const [activeTest, setActiveTest] = useState<TestId>(getInitialTestFromHash);
  const [store, setStore] = useState<StatsStore>(() => loadStats());
  const storeRef = useRef<StatsStore>(store);
  storeRef.current = store;
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  // Sync mute state with Web Audio synthesizer
  useEffect(() => {
    soundEngine.setMuted(store.preferences.muted);
  }, [store.preferences.muted]);

  // Listen to browser hash navigation (back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialTestFromHash();
      setActiveTest(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSelectTest = useCallback((testId: TestId) => {
    setActiveTest(testId);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${testId}`);
    }
  }, []);

  const handleTogglePref = useCallback((key: keyof UserPreferences) => {
    setStore((prev) => {
      const next: StatsStore = {
        ...prev,
        preferences: {
          ...prev.preferences,
          [key]: !prev.preferences[key],
        },
      };
      saveStats(next);
      return next;
    });
  }, []);

  const handleCompleteTest = useCallback(
    (testId: TestId, score: number, meta?: string): boolean => {
      const result = recordAttempt(storeRef.current, testId, score, meta);
      storeRef.current = result.nextStore;
      setStore(result.nextStore);
      return result.isNewBest;
    },
    []
  );

  const handleResetAll = useCallback(() => {
    const fresh = createEmptyStore();
    fresh.preferences = { ...store.preferences };
    saveStats(fresh);
    setStore(fresh);
  }, [store.preferences]);

  const bestScore = store.bestScores[activeTest];
  const bestText = bestScore !== undefined ? formatScore(activeTest, bestScore) : undefined;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1E293B]">
      <Header
        activeTest={activeTest}
        onSelectTest={handleSelectTest}
        onOpenStats={() => setIsStatsOpen(true)}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-10">
        {/* Above-the-Fold Active Test Arena */}
        <section
          aria-label="Active cognitive test arena"
          className="bg-white border border-[#CBD5E1] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
        >
          <ArenaToolbar
            testId={activeTest}
            statusText={statusText}
            bestText={bestText}
            preferences={store.preferences}
            onTogglePref={handleTogglePref}
          />

          <div key={activeTest}>
            {activeTest === 'reaction' && (
              <ReactionTest
                preferences={store.preferences}
                onStatusChange={setStatusText}
                onComplete={(avg, meta) => handleCompleteTest('reaction', avg, meta)}
              />
            )}
            {activeTest === 'visual' && (
              <VisualMemoryTest
                preferences={store.preferences}
                onStatusChange={setStatusText}
                onComplete={(lvl) => handleCompleteTest('visual', lvl)}
              />
            )}
            {activeTest === 'sequence' && (
              <SequenceMemoryTest
                preferences={store.preferences}
                onStatusChange={setStatusText}
                onComplete={(lvl) => handleCompleteTest('sequence', lvl)}
              />
            )}
            {activeTest === 'number' && (
              <NumberMemoryTest
                preferences={store.preferences}
                onStatusChange={setStatusText}
                onComplete={(digits, meta) => handleCompleteTest('number', digits, meta)}
              />
            )}
            {activeTest === 'chimp' && (
              <ChimpTest
                preferences={store.preferences}
                onStatusChange={setStatusText}
                onComplete={(maxNums) => handleCompleteTest('chimp', maxNums)}
              />
            )}
          </div>
        </section>

        {/* Below-the-Fold AdSense-Safe Slot & SEO Content */}
        <SeoSection activeTest={activeTest} />
      </main>

      <footer className="border-t border-[#CBD5E1] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569]">
          <span>NeuroBench · 100% Client-Side Cognitive Testing</span>
          <span>All scores saved locally in your browser</span>
        </div>
      </footer>

      <StatsDrawer
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        store={store}
        activeTest={activeTest}
        onSelectTest={handleSelectTest}
        onReplaceStore={(next) => setStore(next)}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
