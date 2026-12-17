import { ReactNode, useState } from 'react';
import { Award, Check, Copy, RotateCcw } from 'lucide-react';
import { TestId } from '../types/tests';
import { buildShareText, estimatePercentile, formatScore, TEST_MAP } from '../utils/benchmarks';

interface ResultCardProps {
  testId: TestId;
  score: number;
  isNewBest: boolean;
  onPlayAgain: () => void;
  details?: ReactNode;
  showSpaceHint?: boolean;
}

export function ResultCard({
  testId,
  score,
  isNewBest,
  onPlayAgain,
  details,
  showSpaceHint = true,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const percentile = estimatePercentile(testId, score);
  const formattedScore = formatScore(testId, score);
  const meta = TEST_MAP[testId];

  const handleCopy = async () => {
    const text = buildShareText(testId, score, percentile);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto text-center px-4 py-6 flex flex-col items-center justify-center gap-4">
      <div className="space-y-1">
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#475569]">
          <span>{meta.title} Complete</span>
          {isNewBest && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#2E9E6B] font-semibold">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                New Personal Best
              </span>
            </>
          )}
        </div>

        <div className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1E293B] font-mono tabular-nums">
          {formattedScore}
        </div>

        <p className="text-sm text-[#475569] font-medium">
          Faster than <span className="text-[#5B5CE6] font-semibold font-mono tabular-nums">~{percentile}%</span> of players
        </p>
      </div>

      {details && <div className="w-full">{details}</div>}

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={onPlayAgain}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#5B5CE6] hover:bg-[#4B4CD4] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6]"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Play Again</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#1E293B] bg-white hover:bg-[#FAF9F6] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6]"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#2E9E6B]" aria-hidden="true" />
              <span className="text-[#2E9E6B]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              <span>Copy Result</span>
            </>
          )}
        </button>
      </div>

      {showSpaceHint && (
        <p className="text-xs text-[#475569]">
          Press <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-[#FAF9F6] border border-[#CBD5E1] rounded">Space</kbd> for instant restart
        </p>
      )}
    </div>
  );
}
