import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-gutter-md border-b border-light-outline-variant pb-gutter-lg lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl space-y-gutter-xs">
        {eyebrow ? (
          <p className="font-mono text-mono-sm uppercase tracking-[0.04em] text-light-on-surface-variant">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-headline text-display-md-mobile md:text-display-md font-semibold text-light-on-surface">
          {title}
        </h1>
        <p className="max-w-[64ch] font-body text-body-md text-light-on-surface-variant">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          {actions}
        </div>
      ) : null}
    </div>
  );
}