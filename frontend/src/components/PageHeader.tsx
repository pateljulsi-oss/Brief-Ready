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
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl space-y-2">
        {eyebrow ? (
          <p className="text-[13px] font-medium text-[#8C5B4A]">{eyebrow}</p>
        ) : null}
        <h1 className="font-editorial text-[clamp(1.85rem,3vw,2.5rem)] leading-[1.12] font-medium tracking-[-0.015em] text-[#292329]">
          {title}
        </h1>
        <p className="text-[15px] leading-[1.6] text-[#66605D] max-w-[62ch]">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}
