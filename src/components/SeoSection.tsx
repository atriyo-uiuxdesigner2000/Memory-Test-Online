import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { TestId } from '../types/tests';
import { BENCHMARK_ROWS, FAQ_ITEMS, TEST_GUIDES, TEST_MAP } from '../utils/benchmarks';

interface SeoSectionProps {
  activeTest: TestId;
}

export function SeoSection({ activeTest }: SeoSectionProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const guide = TEST_GUIDES[activeTest];
  const meta = TEST_MAP[activeTest];

  return (
    <div className="space-y-10 pb-14">
      {/*
        ====================================================================
        ADSENSE-SAFE RESERVED AD CONTAINER (BELOW THE FOLD ONLY)
        - Fixed height prevents Cumulative Layout Shift (CLS = 0).
        - Placed strictly below the active test arena so it never overlaps,
          obscures, or causes accidental clicks during gameplay.
        ====================================================================
      */}
      <aside
        aria-label="Reserved advertisement container"
        className="w-full h-[100px] rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 flex flex-col items-center justify-center text-center px-4"
      >
        <span className="text-[11px] font-medium text-[#475569]">
          AdSense Reserved Slot · Fixed 100px Height (Zero CLS · Below the Fold)
        </span>
        <span className="text-[11px] text-[#475569]/75 mt-0.5">
          Replace this placeholder with your responsive display ad unit snippet
        </span>
      </aside>

      {/* Section 1: Dynamic How This Test Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="bg-white border border-[#CBD5E1] rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#5B5CE6]">{guide.cognitiveDomain}</p>
          <h2 id="how-it-works-heading" className="text-xl sm:text-2xl font-bold text-[#1E293B]">
            How {meta.title} Works
          </h2>
        </div>

        <p className="text-sm sm:text-base font-normal text-[#334155] leading-relaxed max-w-3xl">
          {guide.summary}
        </p>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {guide.steps.map((step, idx) => (
            <li key={idx} className="space-y-1.5 border-t border-[#CBD5E1]/70 pt-3">
              <div className="text-sm sm:text-base font-semibold font-mono text-[#5B5CE6] tabular-nums">
                0{idx + 1}.
              </div>
              <p className="text-sm font-normal text-[#334155] leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>

        <div className="pt-3 border-t border-[#CBD5E1]/70 text-sm font-normal text-[#334155]">
          <strong className="font-semibold text-[#1E293B]">Practical tip:</strong> {guide.tip}
        </div>
      </section>

      {/* Section 2: Average Human Scores & Benchmarks */}
      <section
        aria-labelledby="benchmarks-heading"
        className="bg-white border border-[#CBD5E1] rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="space-y-1">
          <h2 id="benchmarks-heading" className="text-xl sm:text-2xl font-bold text-[#1E293B]">
            Average Human Scores &amp; Benchmarks
          </h2>
          <p className="text-sm font-normal text-[#334155]">
            Typical score distributions across desktop and mobile browsers.
          </p>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[540px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#CBD5E1] text-xs font-semibold text-[#475569]">
                <th className="py-3 pr-4">Cognitive Test</th>
                <th className="py-3 px-3">Beginner</th>
                <th className="py-3 px-3">Average (50th)</th>
                <th className="py-3 px-3">Above Avg (80th)</th>
                <th className="py-3 pl-3">Elite (95th+)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]/60 font-sans tabular-nums text-sm">
              {BENCHMARK_ROWS.map((row) => {
                const isCurrent = row.testId === activeTest;
                return (
                  <tr
                    key={row.testId}
                    className={isCurrent ? 'bg-[#5B5CE6]/[0.05]' : ''}
                  >
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <div className="font-semibold text-[#1E293B]">{row.name}</div>
                      <div className="text-xs font-normal text-[#475569]">{row.unit}</div>
                    </td>
                    <td className="py-3 px-3 font-normal text-[#334155] whitespace-nowrap">
                      {row.beginner}
                    </td>
                    <td className="py-3 px-3 font-normal text-[#1E293B] whitespace-nowrap">
                      {row.average}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#5B5CE6] whitespace-nowrap">
                      {row.aboveAverage}
                    </td>
                    <td className="py-3 pl-3 font-semibold text-[#2E9E6B] whitespace-nowrap">
                      {row.elite}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: FAQ Accordion */}
      <section
        aria-labelledby="faq-heading"
        className="bg-white border border-[#CBD5E1] rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="space-y-1">
          <h2 id="faq-heading" className="text-xl sm:text-2xl font-bold text-[#1E293B]">
            Frequently Asked Questions
          </h2>
          <p className="text-sm font-normal text-[#334155]">
            Measurement accuracy, display refresh rates, and local data privacy.
          </p>
        </div>

        <div className="divide-y divide-[#CBD5E1]/70">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-[#1E293B] hover:text-[#5B5CE6] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B5CE6] rounded"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#475569] transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#5B5CE6]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="pb-4 text-sm sm:text-[15px] font-normal text-[#334155] leading-relaxed max-w-3xl">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
