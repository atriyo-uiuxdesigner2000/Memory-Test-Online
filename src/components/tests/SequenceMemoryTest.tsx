import { useCallback, useEffect, useRef, useState } from 'react';
import { Circle, Diamond, Layers, Sparkles, Square, Star, Triangle } from 'lucide-react';
import { UserPreferences } from '../../types/tests';
import { soundEngine } from '../../utils/sound';
import { ResultCard } from '../ResultCard';

type Phase = 'idle' | 'playing_seq' | 'input' | 'level_clear' | 'finished';

interface SequenceMemoryTestProps {
  preferences: UserPreferences;
  onComplete: (level: number) => boolean;
  onStatusChange: (status: string) => void;
}

const SYMBOLS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function SequenceMemoryTest({
  preferences,
  onComplete,
  onStatusChange,
}: SequenceMemoryTestProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userIndex, setUserIndex] = useState(0);
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [pressedTile, setPressedTile] = useState<number | null>(null);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const currentLevel = sequence.length;

  useEffect(() => {
    if (phase === 'idle') {
      onStatusChange('Ready · 3×3 Grid');
    } else if (phase === 'finished') {
      const achieved = Math.max(1, currentLevel - 1);
      onStatusChange(`Reached Level ${achieved}`);
    } else {
      onStatusChange(`Level ${currentLevel} · Step ${userIndex}/${currentLevel}`);
    }
  }, [phase, currentLevel, userIndex, onStatusChange]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearAllTimers();
      setPhase('playing_seq');
      setUserIndex(0);
      setActiveTile(null);

      const stepDelay = preferences.fastPace ? 340 : 540;
      const litDuration = preferences.fastPace ? 210 : 340;
      const initialLead = preferences.fastPace ? 240 : 420;

      seq.forEach((tileIdx, step) => {
        const startAt = initialLead + step * stepDelay;
        const t1 = window.setTimeout(() => {
          setActiveTile(tileIdx);
          soundEngine.playGridTile(tileIdx);
        }, startAt);

        const t2 = window.setTimeout(() => {
          setActiveTile(null);
        }, startAt + litDuration);

        timersRef.current.push(t1, t2);
      });

      const doneAt = initialLead + seq.length * stepDelay + 60;
      const tDone = window.setTimeout(() => {
        setActiveTile(null);
        setPhase('input');
      }, doneAt);
      timersRef.current.push(tDone);
    },
    [clearAllTimers, preferences.fastPace]
  );

  const startNewRun = useCallback(() => {
    clearAllTimers();
    setWrongTile(null);
    setPressedTile(null);
    setIsNewBest(false);
    const first = Math.floor(Math.random() * 9);
    const seq = [first];
    setSequence(seq);
    playSequence(seq);
  }, [clearAllTimers, playSequence]);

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

  const handleTilePress = (idx: number) => {
    if (phase !== 'input') return;

    setPressedTile(idx);
    const tClear = window.setTimeout(() => setPressedTile(null), 160);
    timersRef.current.push(tClear);

    const expected = sequence[userIndex];
    if (idx === expected) {
      soundEngine.playGridTile(idx);
      const nextIdx = userIndex + 1;
      setUserIndex(nextIdx);

      if (nextIdx === sequence.length) {
        setPhase('level_clear');
        const nextTile = Math.floor(Math.random() * 9);
        const nextSeq = [...sequence, nextTile];
        const pauseMs = preferences.fastPace ? 320 : 600;
        const tNext = window.setTimeout(() => {
          setSequence(nextSeq);
          playSequence(nextSeq);
        }, pauseMs);
        timersRef.current.push(tNext);
      }
    } else {
      setWrongTile(idx);
      soundEngine.playError();
      const score = Math.max(0, sequence.length - 1);
      const tEnd = window.setTimeout(() => {
        const best = onComplete(score);
        setIsNewBest(best);
        setPhase('finished');
      }, 420);
      timersRef.current.push(tEnd);
    }
  };

  if (phase === 'idle') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-4">
        <Layers className="w-10 h-10 text-[#5B5CE6]" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-[#1E293B]">Sequence Memory Test</h2>
          <p className="text-sm text-[#475569] max-w-md">
            Watch the 3×3 grid illuminate in sequence, then repeat the exact order. Each round adds one step.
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
    const score = Math.max(0, sequence.length - 1);
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
        <ResultCard
          testId="sequence"
          score={score}
          isNewBest={isNewBest}
          onPlayAgain={startNewRun}
        />
      </div>
    );
  }

  // Distinct icon glyphs for colorblind mode
  const renderCueIcon = (idx: number) => {
    const cls = 'w-5 h-5';
    switch (idx % 6) {
      case 0:
        return <Circle className={cls} aria-hidden="true" />;
      case 1:
        return <Square className={cls} aria-hidden="true" />;
      case 2:
        return <Triangle className={cls} aria-hidden="true" />;
      case 3:
        return <Diamond className={cls} aria-hidden="true" />;
      case 4:
        return <Star className={cls} aria-hidden="true" />;
      default:
        return <Sparkles className={cls} aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-4 sm:p-6 gap-4">
      <div className="text-xs font-medium text-[#475569] font-mono tabular-nums">
        {phase === 'playing_seq'
          ? 'Watch sequence...'
          : phase === 'level_clear'
            ? 'Level cleared!'
            : `Your turn (${userIndex}/${sequence.length})`}
      </div>

      <div className="w-full max-w-[280px] sm:max-w-[310px] aspect-square grid grid-cols-3 grid-rows-3 gap-2.5">
        {SYMBOLS.map((label, idx) => {
          const isLit = activeTile === idx;
          const isPressed = pressedTile === idx;
          const isWrong = wrongTile === idx;

          let classes =
            'bg-[#FAF9F6] border-[#CBD5E1] text-[#475569]/40 hover:border-[#5B5CE6]/60';
          if (isWrong) {
            classes = `bg-[#DC4C64] border-[#B8394F] text-white scale-95 ${
              preferences.colorblindMode ? 'cb-pattern-diagonal' : ''
            }`;
          } else if (isLit || isPressed) {
            classes = `bg-[#5B5CE6] border-[#4B4CD4] text-white scale-[0.97] ${
              preferences.colorblindMode ? 'cb-pattern-dots' : ''
            }`;
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'input'}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                handleTilePress(idx);
              }}
              aria-label={`Sequence tile ${label}`}
              className={`rounded-xl border flex flex-col items-center justify-center gap-1 transition-all duration-100 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${classes}`}
            >
              {preferences.colorblindMode ? (
                renderCueIcon(idx)
              ) : (
                <span className="text-xs font-mono opacity-0">{label}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
