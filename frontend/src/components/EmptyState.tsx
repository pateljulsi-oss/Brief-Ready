import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6DDD0] bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F2E9] text-[#542846]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-editorial text-xl font-medium text-[#292329]">{title}</h2>
      <p className="mt-2 max-w-md text-[14.5px] leading-[1.6] text-[#66605D]">
        {description}
      </p>
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
