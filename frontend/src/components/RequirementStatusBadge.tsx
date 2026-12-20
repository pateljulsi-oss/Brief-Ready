import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { RequirementStatus } from '../types';

export const REQUIREMENT_STATUS_META: Record<
  RequirementStatus,
  {
    label: string;
    explanation: string;
    textColor: string;
    icon: typeof CheckCircle2;
    dotBg: string;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    explanation: 'Directly supported by explicit wording in the client request.',
    textColor: 'text-[#4D5E41]',
    icon: CheckCircle2,
    dotBg: 'bg-[#EEF2EA]',
  },
  unclear: {
    label: 'Unclear',
    explanation: 'Mentioned vaguely or conditionally; needs clarification before quoting.',
    textColor: 'text-[#A85134]',
    icon: AlertTriangle,
    dotBg: 'bg-[#F8EBE5]',
  },
  missing: {
    label: 'Missing',
    explanation: 'Key decision area not addressed in the source text.',
    textColor: 'text-[#7C6024]',
    icon: HelpCircle,
    dotBg: 'bg-[#F7F1E1]',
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
    <div className="space-y-0.5">
      <span
        title={meta.explanation}
        className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${meta.textColor}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
      {showExplanation ? (
        <p className="text-[12px] leading-[1.45] text-[#77716E]">
          {meta.explanation}
        </p>
      ) : null}
    </div>
  );
}
