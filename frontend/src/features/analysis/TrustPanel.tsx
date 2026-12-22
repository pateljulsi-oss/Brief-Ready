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
      <Card tone="ivory" padding="md" className="space-y-gutter-xs">
        <div className="flex items-center gap-gutter-sm font-title text-title-md text-light-on-surface">
          <ShieldAlert className="h-4 w-4 text-warning" aria-hidden="true" />
          <span>Verification trust summary</span>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          No backend verification run is attached to this session yet. Verified,
          downgraded, dropped, and review-required counts appear here only after
          Python quotation verification returns from the API—never estimated or
          invented in the browser.
        </p>
      </Card>
    );
  }

  const metrics = [
    {
      label: 'Verified items',
      value: summary.verifiedCount,
      color: 'text-success',
    },
    {
      label: 'Downgraded items',
      value: summary.downgradedCount,
      color: 'text-warning',
    },
    {
      label: 'Dropped items',
      value: summary.droppedCount,
      color: 'text-light-error',
    },
    {
      label: 'Requires review',
      value: summary.requiresReviewCount,
      color: 'text-light-primary',
    },
  ];

  return (
    <Card tone="ivory" padding="md" className="space-y-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm font-title text-title-md text-light-on-surface">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          <span>Python Verification Trust Summary</span>
        </div>
        <span className="font-mono text-mono-sm text-light-secondary">
          verified_backend
        </span>
      </div>
      <div className="grid grid-cols-2 gap-gutter-md border-t border-light-outline-variant pt-gutter-md sm:grid-cols-4">
        {metrics.map((item) => (
          <div key={item.label} className="space-y-0.5">
            <p
              className={`font-headline text-[26px] leading-tight font-semibold tabular-nums ${item.color}`}
            >
              {item.value}
            </p>
            <p className="font-label text-label-md text-light-on-surface-variant">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}