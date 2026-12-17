import { BarChart3 } from 'lucide-react';
import { TestId } from '../types/tests';
import { TEST_LIST } from '../utils/benchmarks';

interface HeaderProps {
  activeTest: TestId;
  onSelectTest: (testId: TestId) => void;
  onOpenStats: () => void;
}

export function Header({ activeTest, onSelectTest, onOpenStats }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#CBD5E1]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTest('reaction');
          }}
          className="text-sm sm:text-lg font-bold tracking-tight text-[#1E293B] hover:text-[#5B5CE6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B5CE6] rounded"
        >
          Memory Test Online
        </a>

        {/* Zone 2: 5 concise single-line test tabs */}
        <nav
          aria-label="Cognitive tests"
          className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-1"
        >
          {TEST_LIST.map((test) => {
            const isActive = activeTest === test.id;
            return (
              <button
                key={test.id}
                type="button"
                onClick={() => onSelectTest(test.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B5CE6] rounded ${
                  isActive
                    ? 'text-[#5B5CE6]'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                {test.shortLabel}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-[#5B5CE6] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E293B] hover:bg-[#334155] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6]"
          >
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            <span>My Stats</span>
          </button>
        </div>
      </div>
    </header>
  );
}
