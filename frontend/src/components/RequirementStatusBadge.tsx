import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { RequirementStatus } from '../types';

export const REQUIREMENT_STATUS_META: Record<
  RequirementStatus,
  {
    label: string;
    explanation: string;
    textColor: string;
    badgeClasses: string;
    icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    explanation: 'Directly supported by explicit wording in the client request.',
    textColor: 'text-success',
    badgeClasses: 'bg-success-container text-on-success-container',
    icon: CheckCircle2,
  },
  unclear: {
    label: 'Unclear',
    explanation: 'Mentioned vaguely or conditionally; needs clarification before quoting.',
    textColor: 'text-warning',
    badgeClasses: 'bg-warning-container text-on-warning-container',
    icon: HelpCircle,
  },
  missing: {
    label: 'Missing',
    explanation: 'Key decision area not addressed in the source text.',
    textColor: 'text-light-error',
    badgeClasses: 'bg-light-error-container text-light-on-error-container',
    icon: AlertCircle,
  },
};

interface RequirementStatusBadgeProps {
  status: RequirementStatus;
  showExplanation?: boolean;
}

export function RequirementStatusBadge({
  status,
  showExplanation = false,
}: RequirementStatusBadgeProps) {
  const meta = REQUIREMENT_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <div className="space-y-1">
      <span
        role="status"
        title={meta.explanation}
        className={`inline-flex items-center gap-gutter-xs rounded-sm px-gutter-sm py-gutter-xs font-label text-label-sm ${meta.badgeClasses}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
      {showExplanation ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {meta.explanation}
        </p>
      ) : null}
    </div>
  );
}