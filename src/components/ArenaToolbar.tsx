import { Eye, Volume2, VolumeX, Zap } from 'lucide-react';
import { TestId, UserPreferences } from '../types/tests';
import { TEST_MAP } from '../utils/benchmarks';

interface ArenaToolbarProps {
  testId: TestId;
  statusText: string;
  bestText?: string;
  preferences: UserPreferences;
  onTogglePref: (key: keyof UserPreferences) => void;
}

export function ArenaToolbar({
  testId,
  statusText,
  bestText,
  preferences,
  onTogglePref,
}: ArenaToolbarProps) {
  const meta = TEST_MAP[testId];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#CBD5E1]/70 bg-[#FAF9F6]/60">
      <div className="flex items-center gap-2.5 min-w-0">
        <h1 className="text-sm sm:text-base font-semibold text-[#1E293B] whitespace-nowrap">
          {meta.title}
        </h1>
        <span className="text-[#CBD5E1]" aria-hidden="true">
          ·
        </span>
        <span className="text-xs sm:text-sm font-medium text-[#475569] font-mono tabular-nums truncate">
          {statusText}
        </span>
        {bestText && (
          <>
            <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#475569] font-mono tabular-nums whitespace-nowrap">
              Best: {bestText}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {meta.supportsFastPace && (
          <button
            type="button"
            onClick={() => onTogglePref('fastPace')}
            aria-pressed={preferences.fastPace}
            title="Shorter flash & transition delays for experienced players"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${
              preferences.fastPace
                ? 'bg-[#5B5CE6] text-white border-[#5B5CE6]'
                : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#1E293B]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fast Pace</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onTogglePref('colorblindMode')}
          aria-pressed={preferences.colorblindMode}
          title="Colorblind High-Contrast Mode with pattern and symbol cues"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${
            preferences.colorblindMode
              ? 'bg-[#1E293B] text-white border-[#1E293B]'
              : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#1E293B]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">High Contrast</span>
          <span className="sm:hidden">Contrast</span>
        </button>

        <button
          type="button"
          onClick={() => onTogglePref('muted')}
          aria-pressed={preferences.muted}
          aria-label={preferences.muted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={preferences.muted ? 'Sound Muted' : 'Sound On'}
          className={`inline-flex items-center justify-center p-1.5 rounded-md border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] ${
            preferences.muted
              ? 'bg-white text-[#475569] border-[#CBD5E1]'
              : 'bg-white text-[#1E293B] border-[#CBD5E1] hover:border-[#5B5CE6]'
          }`}
        >
          {preferences.muted ? (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
