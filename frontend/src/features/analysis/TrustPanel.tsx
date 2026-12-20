import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/Card';
import type { VerificationTrustSummary } from '../../types';

interface TrustPanelProps {
  summary: VerificationTrustSummary | null;
}

/**
 * Displays verification integrity metrics ONLY when genuine backend verification
 * data exists. Never invents or simulates counts.
 */
export function TrustPanel({ summary }: TrustPanelProps) {
  if (!summary) {
    return (
      <Card tone="ivory" padding="md" className="space-y-2">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#351D35]">
          <ShieldAlert className="h-4 w-4 text-[#C76545]" aria-hidden="true" />
          <span>Verification trust summary</span>
        </div>
        <p className="text-[13.5px] leading-[1.6] text-[#66605D]">
          No backend verification run is attached to this session yet. Verified,
          downgraded, dropped, and review-required counts will appear here only after
          genuine Python quotation verification returns from the API — never estimated
          or invented in the browser.
        </p>
      </Card>
    );
  }

  const metrics = [
    { label: 'Verified items', value: summary.verifiedCount, color: 'text-[#4D5E41]' },
    {
      label: 'Downgraded items',
      value: summary.downgradedCount,
      color: 'text-[#A85134]',
    },
    { label: 'Dropped items', value: summary.droppedCount, color: 'text-[#7C6024]' },
    {
      label: 'Requires review',
      value: summary.requiresReviewCount,
      color: 'text-[#542846]',
    },
  ];

  return (
    <Card tone="ivory" padding="md" className="space-y-4">
      <div className="flex items-center gap-2 text-[14px] font-semibold text-[#351D35]">
        <ShieldCheck className="h-4 w-4 text-[#5C6C4F]" aria-hidden="true" />
        <span>Verification trust summary (backend verified)</span>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {metrics.map((item) => (
          <div key={item.label} className="space-y-1">
            <p className={`font-editorial text-[26px] font-medium tabular-nums ${item.color}`}>
              {item.value}
            </p>
            <p className="text-[12.5px] text-[#66605D]">{item.label}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
