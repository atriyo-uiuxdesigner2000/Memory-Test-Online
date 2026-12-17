import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Grid3X3, Heart, X } from 'lucide-react';
import { UserPreferences } from '../../types/tests';
import { soundEngine } from '../../utils/sound';
import { ResultCard } from '../ResultCard';

type Phase = 'idle' | 'showing' | 'input' | 'level_clear' | 'finished';

interface VisualMemoryTestProps {
  preferences: UserPreferences;
  onComplete: (level: number) => boolean;
  onStatusChange: (status: string) => void;
}

function getBoardConfig(level: number): { gridSize: number; targets: number } {
  const targets = level + 2; // L1=3, L2=4, L3=5...
  let gridSize = 3;
  if (level >= 3) gridSize = 4;
  if (level >= 6) gridSize = 5;
  if (level >= 10) gridSize = 6;
  return { gridSize, targets: Math.min(targets, gridSize * gridSize - 2) };
}

function pickRandomIndices(total: number, count: number): number[] {
  const pool = Array.from({ length: total }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function VisualMemoryTest({
  preferences,
  onComplete,
  onStatusChange,
}: VisualMemoryTestProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [targets, setTargets] = useState<Set<number>>(new Set());
  const [found, setFound] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<Set<number>>(new Set());
  const [isNewBest, setIsNewBest] = useState(false);

  const timerRef = useRef<number | null>(null);
  const { gridSize } = getBoardConfig(level);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  useEffect(() => {
    if (phase === 'idle') {
      onStatusChange('Ready · 3 Lives');
    } else if (phase === 'finished') {
      onStatusChange(`Final Level ${level}`);
    } else {
      onStatusChange(`Level ${level} · ${lives} ${lives === 1 ? 'Life' : 'Lives'}`);
    }
  }, [phase, level, lives, onStatusChange]);

  const startLevel = useCallback(
    (lvl: number) => {
      clearTimer();
      const cfg = getBoardConfig(lvl);
      const picked = new Set(pickRandomIndices(cfg.gridSize * cfg.gridSize, cfg.targets));
      setLevel(lvl);
      setTargets(picked);
      setFound(new Set());
      setWrong(new Set());
      setPhase('showing');

      const previewMs = preferences.fastPace
        ? Math.max(650, 950 - lvl * 20)
        : Math.max(1000, 1450 - lvl * 25);

      timerRef.current = window.setTimeout(() => {
        setPhase('input');
      }, previewMs);
    },
    [clearTimer, preferences.fastPace]
  );

  const startNewRun = useCallback(() => {
    setLives(3);
    setIsNewBest(false);
    startLevel(1);
  }, [startLevel]);

  // Spacebar quick start/restart
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (phase === 'idle' || phase === 'finished')) {
        e.preventDefault();
        soundEngine.playClick();
        startNewRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, startNewRun]);

  const handleTileClick = (idx: number) => {
    if (phase !== 'input') return;
    if (found.has(idx) || wrong.has(idx)) return;

    if (targets.has(idx)) {
      const nextFound = new Set(found);
      nextFound.add(idx);
      setFound(nextFound);
      soundEngine.playGridTile(nextFound.size - 1);

      if (nextFound.size === targets.size) {
        setPhase('level_clear');
        soundEngine.playSuccess();
        const pauseMs = preferences.fastPace ? 320 : 620;
        timerRef.current = window.setTimeout(() => {
          startLevel(level + 1);
        }, pauseMs);
      }
    } else {
      const nextWrong = new Set(wrong);
      nextWrong.add(idx);
      setWrong(nextWrong);
      soundEngine.playError();

      const remainingLives = lives - 1;
      setLives(remainingLives);
      if (remainingLives <= 0) {
        const achievedLevel = level;
        const best = onComplete(achievedLevel);
        setIsNewBest(best);
        setPhase('finished');
      }
    }
  };

  if (phase === 'idle') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-4">
        <Grid3X3 className="w-10 h-10 text-[#5B5CE6]" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-[#1E293B]">Visual Memory Test</h2>
          <p className="text-sm text-[#475569] max-w-md">
            Memorize the highlighted tiles before they fade, then tap them back. You have 3 lives per run.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            startNewRun();
          }}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#5B5CE6] hover:bg-[#4B4CD4] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6]"
        >
          Start Test
        </button>
      </div>
    );
  }

  if (phase === 'finished') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
        <ResultCard
          testId="visual"
          score={level}
          isNewBest={isNewBest}
          onPlayAgain={startNewRun}
        />
      </div>
    );
  }

  const totalCells = gridSize * gridSize;

  return (
    <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-4 sm:p-6 gap-4">
      {/* Compact HUD row */}
      <div className="w-full max-w-[330px] flex items-center justify-between text-xs font-medium text-[#475569]">
        <span className="font-mono tabular-nums">
          {phase === 'showing'
            ? 'Memorize pattern...'
            : phase === 'level_clear'
              ? 'Pattern cleared!'
              : `Find ${targets.size - found.size} more`}
        </span>
        <div className="flex items-center gap-1" aria-label={`${lives} lives remaining`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-4 h-4 transition-colors ${
                i < lives ? 'text-[#DC4C64] fill-[#DC4C64]' : 'text-[#CBD5E1]'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      {/* Fixed responsive square container so grid NEVER overflows mobile or desktop */}
      <div
        className="w-full max-w-[290px] sm:max-w-[330px] aspect-square grid gap-2"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isTarget = targets.has(idx);
          const isFound = found.has(idx);
          const isWrong = wrong.has(idx);
          const showHighlight = (phase === 'showing' && isTarget) || isFound;

          let tileClasses =
            'bg-[#FAF9F6] border-[#CBD5E1] hover:border-[#5B5CE6]/60 text-transparent';
          if (showHighlight) {
            tileClasses = `bg-[#5B5CE6] border-[#4B4CD4] text-white ${
              preferences.colorblindMode ? 'cb-pattern-dots' : ''
            }`;
          } else if (isWrong) {
            tileClasses = `bg-[#DC4C64] border-[#B8394F] text-white ${
              preferences.colorblindMode ? 'cb-pattern-diagonal' : ''
            }`;
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handleTileClick(idx)}
              aria-label={`Tile ${idx + 1}`}
              className={`rounded-lg border flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${tileClasses}`}
            >
              {preferences.colorblindMode && showHighlight && (
                <Check className="w-5 h-5" aria-hidden="true" />
              )}
              {isWrong && <X className="w-5 h-5" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
