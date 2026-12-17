import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Hash } from 'lucide-react';
import { UserPreferences } from '../../types/tests';
import { soundEngine } from '../../utils/sound';
import { ResultCard } from '../ResultCard';

type Phase = 'idle' | 'memorize' | 'input' | 'level_clear' | 'finished';

interface NumberMemoryTestProps {
  preferences: UserPreferences;
  onComplete: (digits: number, meta: string) => boolean;
  onStatusChange: (status: string) => void;
}

function generateDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const min = i === 0 && length > 1 ? 1 : 0;
    const digit = min + Math.floor(Math.random() * (10 - min));
    out += String(digit);
  }
  return out;
}

export function NumberMemoryTest({
  preferences,
  onComplete,
  onStatusChange,
}: NumberMemoryTestProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(1);
  const [targetNumber, setTargetNumber] = useState('');
  const [guess, setGuess] = useState('');
  const [progressPct, setProgressPct] = useState(100);
  const [isNewBest, setIsNewBest] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearLoops = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearLoops();
  }, [clearLoops]);

  useEffect(() => {
    if (phase === 'idle') {
      onStatusChange('Ready · Digit Span');
    } else if (phase === 'finished') {
      const achieved = Math.max(0, level - 1);
      onStatusChange(`Score: ${achieved} ${achieved === 1 ? 'Digit' : 'Digits'}`);
    } else {
      onStatusChange(`Level ${level} · ${level} ${level === 1 ? 'Digit' : 'Digits'}`);
    }
  }, [phase, level, onStatusChange]);

  const startLevel = useCallback(
    (lvl: number) => {
      clearLoops();
      const num = generateDigits(lvl);
      setLevel(lvl);
      setTargetNumber(num);
      setGuess('');
      setProgressPct(100);
      setPhase('memorize');

      const durationMs = preferences.fastPace
        ? Math.min(5200, 950 + lvl * 330)
        : Math.min(7500, 1400 + lvl * 480);

      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const remaining = Math.max(0, 1 - elapsed / durationMs);
        setProgressPct(remaining * 100);
        if (remaining > 0) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          setPhase('input');
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [clearLoops, preferences.fastPace]
  );

  // Auto-focus numeric input when recall phase starts
  useEffect(() => {
    if (phase === 'input') {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
    }
  }, [phase]);

  const startNewRun = useCallback(() => {
    setIsNewBest(false);
    startLevel(1);
  }, [startLevel]);

  // Spacebar quick start/restart (only outside active input)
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (phase !== 'input' || guess.trim().length === 0) return;

    const cleanGuess = guess.trim();
    if (cleanGuess === targetNumber) {
      soundEngine.playSuccess();
      setPhase('level_clear');
      const pauseMs = preferences.fastPace ? 380 : 750;
      timerRef.current = window.setTimeout(() => {
        startLevel(level + 1);
      }, pauseMs);
    } else {
      soundEngine.playError();
      const achieved = Math.max(0, level - 1);
      const best = onComplete(achieved, `Missed at ${level} digits`);
      setIsNewBest(best);
      setPhase('finished');
    }
  };

  if (phase === 'idle') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-4">
        <Hash className="w-10 h-10 text-[#5B5CE6]" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-[#1E293B]">Number Memory Test</h2>
          <p className="text-sm text-[#475569] max-w-md">
            Read the number before the countdown drains, then type it from memory. Each level adds one digit.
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
    const achieved = Math.max(0, level - 1);
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
        <ResultCard
          testId="number"
          score={achieved}
          isNewBest={isNewBest}
          onPlayAgain={startNewRun}
          details={
            <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#CBD5E1] text-left space-y-2 max-w-sm mx-auto">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>Target Number</span>
                <span className="font-mono tabular-nums font-semibold text-[#1E293B] tracking-wider">
                  {targetNumber}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>Your Entry</span>
                <span className="font-mono tabular-nums font-semibold tracking-wider">
                  {guess.split('').map((ch, idx) => {
                    const match = targetNumber[idx] === ch;
                    return (
                      <span
                        key={idx}
                        className={match ? 'text-[#2E9E6B]' : 'text-[#DC4C64] underline'}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </span>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  if (phase === 'memorize') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-6">
        <p className="text-xs font-medium text-[#475569]">
          Memorize this {level}-digit number
        </p>

        <div className="text-3xl sm:text-5xl font-bold tracking-[0.14em] text-[#1E293B] font-mono tabular-nums break-all max-w-full px-2">
          {targetNumber}
        </div>

        <div className="w-full max-w-xs h-2 bg-[#FAF9F6] border border-[#CBD5E1] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#5B5CE6] transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    );
  }

  if (phase === 'level_clear') {
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-3">
        <div className="text-sm font-medium text-[#2E9E6B]">Correct</div>
        <div className="text-3xl sm:text-4xl font-bold text-[#1E293B] font-mono tabular-nums tracking-wider">
          {targetNumber}
        </div>
        <p className="text-xs text-[#475569]">Advancing to {level + 1} digits...</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center gap-5"
    >
      <label htmlFor="number-memory-input" className="text-sm font-medium text-[#475569]">
        What was the {level}-digit number?
      </label>

      <input
        id="number-memory-input"
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={guess}
        onChange={(e) => setGuess(e.target.value.replace(/[^0-9]/g, ''))}
        placeholder="Type digits..."
        className="w-full max-w-sm px-4 py-3 text-center text-2xl sm:text-3xl font-bold tracking-[0.14em] font-mono tabular-nums text-[#1E293B] bg-[#FAF9F6] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#5B5CE6] focus:ring-2 focus:ring-[#5B5CE6]/20"
      />

      <button
        type="submit"
        disabled={guess.length === 0}
        className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#5B5CE6] hover:bg-[#4B4CD4] disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6]"
      >
        <span>Submit</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>

      <p className="text-xs text-[#475569]">
        Press <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-[#FAF9F6] border border-[#CBD5E1] rounded">Enter</kbd> to submit
      </p>
    </form>
  );
}
