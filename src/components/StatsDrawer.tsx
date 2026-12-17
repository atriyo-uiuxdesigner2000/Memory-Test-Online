import { useEffect, useState } from 'react';
import { Check, Copy, Download, Trash2, Upload, X } from 'lucide-react';
import { AttemptRecord, StatsStore, TestId } from '../types/tests';
import { estimatePercentile, formatScore, TEST_LIST, TEST_MAP } from '../utils/benchmarks';
import { exportProgressCode, importProgressCode } from '../utils/storage';

interface StatsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  store: StatsStore;
  activeTest: TestId;
  onSelectTest: (testId: TestId) => void;
  onReplaceStore: (next: StatsStore) => void;
  onResetAll: () => void;
}

function TrendChart({ testId, attempts }: { testId: TestId; attempts: AttemptRecord[] }) {
  const recent = attempts.slice(-10);
  if (recent.length === 0) {
    return (
      <div className="h-28 flex items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAF9F6] text-xs text-[#475569]">
        Complete at least 1 run to see your last 10 attempts trend.
      </div>
    );
  }

  const scores = recent.map((r) => r.score);
  const minVal = Math.min(...scores);
  const maxVal = Math.max(...scores);
  const range = Math.max(1, maxVal - minVal);
  const higherIsBetter = TEST_MAP[testId].higherIsBetter;

  const width = 440;
  const height = 110;
  const padX = 18;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = recent.map((item, idx) => {
    const x = recent.length === 1 ? width / 2 : padX + (idx / (recent.length - 1)) * innerW;
    // If lower is better (reaction ms), plot faster (lower) scores higher visually so upward = improvement
    const normalized = higherIsBetter
      ? (item.score - minVal) / range
      : (maxVal - item.score) / range;
    const y = recent.length === 1 ? height / 2 : padY + innerH - normalized * innerH;
    return { x, y, score: item.score };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-[#475569] font-mono tabular-nums">
        <span>Last {recent.length} {recent.length === 1 ? 'attempt' : 'attempts'}</span>
        <span>
          Range: {formatScore(testId, minVal)} – {formatScore(testId, maxVal)}
        </span>
      </div>
      <div className="rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-24 overflow-visible"
          role="img"
          aria-label={`Trend chart of last ${recent.length} attempts for ${TEST_MAP[testId].title}`}
        >
          {/* Baseline hairline */}
          <line
            x1={padX}
            y1={height - padY}
            x2={width - padX}
            y2={height - padY}
            stroke="#CBD5E1"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#5B5CE6"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {points.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill="#FFFFFF"
                stroke="#5B5CE6"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={pt.y - 9}
                textAnchor="middle"
                className="fill-[#1E293B] text-[10px] font-mono"
              >
                {pt.score}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export function StatsDrawer({
  isOpen,
  onClose,
  store,
  activeTest,
  onSelectTest,
  onReplaceStore,
  onResetAll,
}: StatsDrawerProps) {
  const [selectedChartTest, setSelectedChartTest] = useState<TestId>(activeTest);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedChartTest(activeTest);
    }
  }, [isOpen, activeTest]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = async () => {
    const code = exportProgressCode(store);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = code;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleImport = () => {
    const imported = importProgressCode(importInput);
    if (!imported) {
      setImportStatus({
        ok: false,
        msg: 'Invalid progress code. Make sure you pasted the full NB1:... string.',
      });
      return;
    }
    onReplaceStore(imported);
    setImportInput('');
    setImportStatus({ ok: true, msg: 'Progress restored successfully.' });
    window.setTimeout(() => setImportStatus(null), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-[#1E293B]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl h-full bg-white border-l border-[#CBD5E1] flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#CBD5E1] flex items-center justify-between gap-4 bg-[#FAF9F6]">
          <div>
            <h2 id="stats-drawer-title" className="text-lg font-bold text-[#1E293B]">
              My Local Stats
            </h2>
            <p className="text-xs text-[#475569]">
              Saved privately in your browser · No account required
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stats dashboard"
            className="p-2 rounded-lg border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#1E293B] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Personal Bests Grid */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#475569] tracking-wide">
              Personal Bests
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TEST_LIST.map((test) => {
                const best = store.bestScores[test.id];
                const count = store.attempts[test.id].length;
                const pct = best !== undefined ? estimatePercentile(test.id, best) : null;
                const isSelected = selectedChartTest === test.id;

                return (
                  <button
                    key={test.id}
                    type="button"
                    onClick={() => setSelectedChartTest(test.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-[#5B5CE6] bg-[#5B5CE6]/[0.04]'
                        : 'border-[#CBD5E1] bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1E293B]">{test.title}</span>
                      <span className="text-[11px] text-[#475569] font-mono tabular-nums">
                        {count} {count === 1 ? 'run' : 'runs'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-xl font-bold text-[#1E293B] font-mono tabular-nums">
                        {best !== undefined ? formatScore(test.id, best) : '—'}
                      </span>
                      {pct !== null && (
                        <span className="text-xs font-medium text-[#5B5CE6] font-mono tabular-nums">
                          Top {100 - pct}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Last 10 Attempts Trend Chart */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#475569] tracking-wide">
                Recent Trend — {TEST_MAP[selectedChartTest].title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  onSelectTest(selectedChartTest);
                  onClose();
                }}
                className="text-xs font-semibold text-[#5B5CE6] hover:underline"
              >
                Open Test
              </button>
            </div>
            <TrendChart
              testId={selectedChartTest}
              attempts={store.attempts[selectedChartTest]}
            />
          </section>

          {/* Export / Import Progress Code */}
          <section className="pt-4 border-t border-[#CBD5E1] space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">
                Transfer Progress Without Login
              </h3>
              <p className="text-xs text-[#475569] mt-0.5">
                Copy your Progress Code to back up scores or move them to another browser or phone.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#5B5CE6] hover:bg-[#4B4CD4] rounded-lg transition-colors"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied Progress Code</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Export Code</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  if (importStatus) setImportStatus(null);
                }}
                placeholder="Paste NB1:... progress code here"
                aria-label="Import progress code"
                className="flex-1 px-3 py-2 text-xs font-mono text-[#1E293B] bg-[#FAF9F6] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#5B5CE6]"
              />
              <button
                type="button"
                disabled={importInput.trim().length === 0}
                onClick={handleImport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E293B] bg-white hover:bg-[#FAF9F6] border border-[#CBD5E1] disabled:opacity-45 rounded-lg transition-colors shrink-0"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import</span>
              </button>
            </div>

            {importStatus && (
              <p
                className={`text-xs font-medium ${
                  importStatus.ok ? 'text-[#2E9E6B]' : 'text-[#DC4C64]'
                }`}
              >
                {importStatus.msg}
              </p>
            )}
          </section>

          {/* Safe Reset */}
          <section className="pt-4 border-t border-[#CBD5E1] flex items-center justify-between gap-4">
            <span className="text-xs text-[#475569]">Clear all locally stored attempts</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#DC4C64] border border-[#CBD5E1] hover:border-[#DC4C64] rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#DC4C64] rounded-lg"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#475569] border border-[#CBD5E1] rounded-lg"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
