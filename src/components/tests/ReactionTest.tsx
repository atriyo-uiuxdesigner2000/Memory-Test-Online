import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, Zap } from 'lucide-react';
import { UserPreferences } from '../../types/tests';
import { soundEngine } from '../../utils/sound';
import { ResultCard } from '../ResultCard';

type Phase = 'idle' | 'waiting' | 'ready' | 'early' | 'round_done' | 'finished';

interface ReactionTestProps {
  preferences: UserPreferences;
  onComplete: (averageMs: number, meta: string) => boolean;
  onStatusChange: (status: string) => void;
}

const TOTAL_ROUNDS = 5;

export function ReactionTest({ preferences, onComplete, onStatusChange }: ReactionTestProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [rounds, setRounds] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const timeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const goTimeRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const currentRound = Math.min(rounds.length + (phase === 'finished' ? 0 : 1), TOTAL_ROUNDS);
    if (phase === 'finished' && rounds.length > 0) {
      const avg = Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length);
      onStatusChange(`5/5 Rounds · Avg ${avg} ms`);
    } else {
      onStatusChange(`Round ${currentRound} / ${TOTAL_ROUNDS}`);
    }
  }, [rounds, phase, onStatusChange]);

  const startRound = useCallback(() => {
    clearTimers();
    setPhase('waiting');
    const delayMs = 1500 + Math.random() * 2700;

    timeoutRef.current = window.setTimeout(() => {
      // Align stimulus onset with the actual browser paint frame
      rafRef.current = window.requestAnimationFrame(() => {
        goTimeRef.current = performance.now();
        setPhase('ready');
      });
    }, delayMs);
  }, [clearTimers]);

  const resetAll = useCallback(() => {
    clearTimers();
    setRounds([]);
    setLastMs(null);
    setIsNewBest(false);
    startRound();
  }, [clearTimers, startRound]);

  const handleTrigger = useCallback(() => {
    if (phase === 'idle') {
      soundEngine.playClick();
      startRound();
      return;
    }

    if (phase === 'waiting') {
      clearTimers();
      soundEngine.playError();
      setPhase('early');
      return;
    }

    if (phase === 'ready') {
      const elapsed = Math.max(1, Math.round(performance.now() - goTimeRef.current));
      soundEngine.playSuccess();
      const updated = [...rounds, elapsed];
      setRounds(updated);
      setLastMs(elapsed);

      if (updated.length >= TOTAL_ROUNDS) {
        const avg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
        const newBest = onComplete(avg, updated.join(', ') + ' ms');
        setIsNewBest(newBest);
        setPhase('finished');
      } else {
        setPhase('round_done');
      }
      return;
    }

    if (phase === 'early' || phase === 'round_done') {
      soundEngine.playClick();
      startRound();
      return;
    }
  }, [phase, rounds, clearTimers, startRound, onComplete]);

  // Global Spacebar / Enter support for Reaction Test
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'finished') {
          resetAll();
        } else {
          handleTrigger();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleTrigger, resetAll]);

  if (phase === 'finished') {
    const average = Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length);
    return (
      <div className="min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
        <ResultCard
          testId="reaction"
          score={average}
          isNewBest={isNewBest}
          onPlayAgain={resetAll}
          details={
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#475569]">
                {rounds.map((ms, idx) => (
                  <span key={idx}>
                    R{idx + 1}: <strong className="text-[#1E293B]">{ms} ms</strong>
                  </span>
                ))}
              </div>
              <div className="flex items-start gap-2.5 text-left p-3 rounded-lg bg-[#FAF9F6] border border-[#CBD5E1] text-xs text-[#475569] leading-relaxed">
                <Info className="w-4 h-4 text-[#5B5CE6] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-[#1E293B]">Hardware latency note:</strong> 60Hz displays and mobile touchscreens naturally add ~20–50ms compared to 144Hz+ monitors and wired mice.
                </span>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  // Visual theme per phase + colorblind high-contrast pattern support
  let bgClass = 'bg-white text-[#1E293B] hover:bg-[#FAF9F6]/70';
  let subTextClass = 'text-[#475569]';
  let patternClass = '';
  let icon = <Zap className="w-10 h-10 text-[#5B5CE6]" aria-hidden="true" />;
  let headline = 'Click or Press Space to Start';
  let description = 'When the surface turns emerald green, react as fast as possible across 5 rounds.';

  if (phase === 'waiting') {
    bgClass = 'bg-[#E09F3E] text-white';
    subTextClass = 'text-white/90';
    patternClass = preferences.colorblindMode ? 'cb-pattern-diagonal' : '';
    icon = <Clock className="w-11 h-11 text-white" aria-hidden="true" />;
    headline = 'WAIT FOR GREEN';
    description = 'Stay ready. Do not click before the signal changes.';
  } else if (phase === 'ready') {
    bgClass = 'bg-[#2E9E6B] text-white';
    subTextClass = 'text-white/95';
    patternClass = preferences.colorblindMode ? 'cb-pattern-dots' : '';
    icon = <CheckCircle2 className="w-12 h-12 text-white" aria-hidden="true" />;
    headline = 'CLICK NOW!';
    description = 'Tap or press Spacebar immediately.';
  } else if (phase === 'early') {
    bgClass = 'bg-[#DC4C64] text-white';
    subTextClass = 'text-white/90';
    patternClass = preferences.colorblindMode ? 'cb-pattern-grid' : '';
    icon = <AlertTriangle className="w-11 h-11 text-white" aria-hidden="true" />;
    headline = 'TOO EARLY';
    description = 'You clicked before the green signal. Click or press Space to retry this round.';
  } else if (phase === 'round_done') {
    bgClass = 'bg-[#5B5CE6] text-white';
    subTextClass = 'text-white/90';
    icon = <Zap className="w-10 h-10 text-white" aria-hidden="true" />;
    headline = `${lastMs} ms`;
    description = `Round ${rounds.length} of ${TOTAL_ROUNDS} recorded. Click or press Space for the next round.`;
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        // Trigger on pointerDown for ultra-low input latency (avoids waiting for mouseUp/click)
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        handleTrigger();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleTrigger();
        }
      }}
      aria-live="polite"
      className={`w-full min-h-[340px] sm:min-h-[390px] flex flex-col items-center justify-center p-6 text-center select-none transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E293B] ${bgClass} ${patternClass}`}
    >
      <div className="mb-3">{icon}</div>
      <div className="text-2xl sm:text-4xl font-bold tracking-tight font-mono tabular-nums">
        {headline}
      </div>
      <p className={`mt-2 text-sm sm:text-base max-w-md ${subTextClass}`}>
        {description}
      </p>

      {rounds.length > 0 && phase !== 'round_done' && (
        <div className={`mt-5 text-xs font-mono tabular-nums ${subTextClass}`}>
          Completed: {rounds.map((r) => `${r}ms`).join(' · ')}
        </div>
      )}
    </button>
  );
}
