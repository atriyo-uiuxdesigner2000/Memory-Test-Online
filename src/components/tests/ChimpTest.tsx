import { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, Check, Heart, X } from 'lucide-react';
import { UserPreferences } from '../../types/tests';
import { soundEngine } from '../../utils/sound';
import { ResultCard } from '../ResultCard';

type Phase = 'idle' | 'playing' | 'round_clear' | 'strike' | 'finished';

interface ChimpTestProps {
  preferences: UserPreferences;
  onComplete: (maxNumbers: number) => boolean;
  onStatusChange: (status: string) => void;
}

const COLS = 6;
const ROWS = 5;
const TOTAL_SLOTS = COLS * ROWS; // 30 crisp tiles fitting cleanly inside arena

function generateBoard(count: number): Map<number, number> {
  const indices = Array.from({ length: TOTAL_SLOTS }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const map = new Map<number, number>();
  for (let n = 1; n <= count; n++) {
    map.set(indices[n - 1], n);
  }
  return map;
}

export function ChimpTest({ preferences, onComplete, onStatusChange }: ChimpTestProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [numCount, setNumCount] = useState(4);
  const [strikes, setStrikes] = useState(0);
  const [board, setBoard] = useState<Map<number, number>>(new Map());
  const [nextExpected, setNextExpected] = useState(1);
  const [masked, setMasked] = useState(false);
  const [missedCell, setMissedCell] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const livesLeft = 3 - strikes;

  useEffect(() => {
    if (phase === 'idle') {
      onStatusChange('Ready · 3 Strikes');
    } else if (phase === 'finished') {
      onStatusChange(`Best Board: ${Math.max(4, numCount - 1)} Numbers`);
    } else {
      onStatusChange(`${numCount} Numbers · ${livesLeft} ${livesLeft === 1 ? 'Life' : 'Lives'}`);
    }
  }, [phase, numCount, livesLeft, onStatusChange]);

  const setupBoard = useCallback((count: number) => {
    clearTimer();
    setNumCount(count);
    setBoard(generateBoard(count));
    setNextExpected(1);
    setMasked(false);
    setMissedCell(null);
    setPhase('playing');
  }, [clearTimer]);

  const startNewRun = useCallback(() => {
    setStrikes(0);
    setIsNewBest(false);
    setupBoard(4);
  }, [setupBoard]);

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

  const handleCellClick = (cellIdx: number) => {
    if (phase !== 'playing') return;
    const val = board.get(cellIdx);
    if (val === undefined || val < nextExpected) return;

    if (val === nextExpected) {
      soundEngine.playGridTile(val - 1);
      if (val === 1 && numCount > 1) {
        setMasked(true);
      }

      const updatedNext = nextExpected + 1;
      setNextExpected(updatedNext);

      if (updatedNext > numCount) {
        soundEngine.playSuccess();
        if (numCount >= TOTAL_SLOTS - 2) {
          const best = onComplete(numCount);
          setIsNewBest(best);
          setPhase('finished');
          return;
        }
        setPhase('round_clear');
        const delay = preferences.fastPace ? 240 : 520;
        timerRef.current = window.setTimeout(() => {
          setupBoard(numCount + 1);
        }, delay);
      }
    } else {
      // Mistake
      soundEngine.playError();
      setMissedCell(cellIdx);
      const nextStrikes = strikes + 1;
      setStrikes(nextStrikes);

      if (nextStrikes >= 3) {
        const achieved = Math.max(4, numCount - 1);
        setPhase('strike');
        timerRef.current = window.setTimeout(() => {
          const best = onComplete(achieved);
          setIsNewBest(best);
          setPhase('finished');
        }, 650);
      } else {
        setPhase('strike');
        const delay = preferences.fastPace ? 550 : 850;
        timerRef.current = window.setTimeout(() => {
          setupBoard(numCount);
        }, delay);
      }
    }
  };

  if (phase === 'idle') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-4">
        <Brain className="w-10 h-10 text-[#5B5CE6]" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-[#1E293B]">Chimp Test (Working Memory)</h2>
          <p className="text-sm text-[#475569] max-w-md">
            Click 1 to mask the remaining numbers, then tap all hidden tiles in ascending order. 3 strikes per run.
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
    const achieved = Math.max(4, numCount - 1);
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
        <ResultCard
          testId="chimp"
          score={achieved}
          isNewBest={isNewBest}
          onPlayAgain={startNewRun}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-4 sm:p-5 gap-3">
      {/* Compact HUD */}
      <div className="w-full max-w-[420px] flex items-center justify-between text-xs font-medium text-[#475569]">
        <span className="font-mono tabular-nums">
          {phase === 'strike'
            ? `Missed! ${3 - strikes} ${3 - strikes === 1 ? 'life' : 'lives'} left`
            : phase === 'round_clear'
              ? 'Board cleared!'
              : masked
                ? `Tap ${nextExpected} next`
                : 'Scan board · Click 1 to begin'}
        </span>
        <div className="flex items-center gap-1" aria-label={`${livesLeft} lives remaining`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-4 h-4 ${
                i < livesLeft ? 'text-[#DC4C64] fill-[#DC4C64]' : 'text-[#CBD5E1]'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      {/* 6x5 responsive board sized comfortably above the fold */}
      <div
        className="w-full max-w-[420px] grid gap-1.5 sm:gap-2"
        style={{
          gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: TOTAL_SLOTS }, (_, cellIdx) => {
          const val = board.get(cellIdx);
          if (val === undefined) {
            return <div key={cellIdx} className="aspect-square" aria-hidden="true" />;
          }

          const alreadyCleared = val < nextExpected;
          if (alreadyCleared) {
            return (
              <div
                key={cellIdx}
                className="aspect-square rounded-lg border border-transparent flex items-center justify-center text-[#2E9E6B]/35"
                aria-hidden="true"
              >
                {preferences.colorblindMode && <Check className="w-4 h-4" />}
              </div>
            );
          }

          const isMissed = missedCell === cellIdx;
          const isHidden = masked && phase === 'playing';

          let tileClass =
            'bg-white border-[#CBD5E1] text-[#1E293B] hover:border-[#5B5CE6]';
          if (isMissed) {
            tileClass = `bg-[#DC4C64] border-[#B8394F] text-white ${
              preferences.colorblindMode ? 'cb-pattern-diagonal' : ''
            }`;
          } else if (isHidden) {
            tileClass = `bg-[#5B5CE6] border-[#4B4CD4] text-transparent hover:bg-[#4B4CD4] ${
              preferences.colorblindMode ? 'cb-pattern-dots' : ''
            }`;
          }

          return (
            <button
              key={cellIdx}
              type="button"
              disabled={phase !== 'playing'}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                handleCellClick(cellIdx);
              }}
              aria-label={isHidden ? 'Hidden number tile' : `Number ${val}`}
              className={`aspect-square rounded-lg border flex items-center justify-center text-lg sm:text-xl font-bold font-mono tabular-nums transition-colors duration-100 select-none active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${tileClass}`}
            >
              {isMissed ? (
                <span className="flex items-center gap-0.5 text-sm">
                  <X className="w-4 h-4" aria-hidden="true" />
                  {val}
                </span>
              ) : isHidden ? (
                ''
              ) : (
                val
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
