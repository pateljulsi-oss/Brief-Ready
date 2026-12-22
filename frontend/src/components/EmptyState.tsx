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
    <div className="flex flex-col items-center justify-center rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-12 text-center shadow-[var(--shadow-card)]">
      <div className="mb-gutter-md flex h-12 w-12 items-center justify-center rounded bg-light-surface-container-low border border-light-outline-variant text-light-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
        {title}
      </h2>
      <p className="mt-gutter-sm max-w-md font-body text-body-md text-light-on-surface-variant">
        {description}
      </p>
      {action ? (
        <div className="mt-gutter-lg flex flex-wrap justify-center gap-3">
          {action}
        </div>
      ) : null}
    </div>
  );
}