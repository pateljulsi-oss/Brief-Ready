import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

type NoticeTone = 'info' | 'warning' | 'error' | 'success';

interface SectionNoticeProps {
  tone?: NoticeTone;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  role?: 'status' | 'alert';
}

const TONE_STYLES: Record<
  NoticeTone,
  { container: string; iconColor: string; titleColor: string; bodyColor: string }
> = {
  info: {
    container: 'bg-light-surface-container-low border-light-outline-variant',
    iconColor: 'text-light-tertiary',
    titleColor: 'text-light-on-surface',
    bodyColor: 'text-light-on-surface-variant',
  },
  warning: {
    container: 'bg-warning-container/65 border-warning/40',
    iconColor: 'text-warning',
    titleColor: 'text-on-warning-container',
    bodyColor: 'text-on-warning-container',
  },
  error: {
    container: 'bg-light-error-container/75 border-light-error/55',
    iconColor: 'text-light-error',
    titleColor: 'text-light-on-error-container',
    bodyColor: 'text-light-on-error-container',
  },
  success: {
    container: 'bg-success-container/75 border-success/40',
    iconColor: 'text-success',
    titleColor: 'text-on-success-container',
    bodyColor: 'text-on-success-container',
  },
};

export function SectionNotice({
  tone = 'info',
  title,
  children,
  action,
  role,
}: SectionNoticeProps) {
  const styles = TONE_STYLES[tone];
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'error' || tone === 'warning'
        ? AlertCircle
        : Info;

  return (
    <div
      role={role ?? (tone === 'error' ? 'alert' : 'status')}
      className={`rounded-md border px-gutter-md py-3.5 ${styles.container}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${styles.iconColor}`} aria-hidden="true" />
          <div className="space-y-1">
            <p className={`font-label text-label-lg font-semibold ${styles.titleColor}`}>
              {title}
            </p>
            <div className={`font-body text-body-sm leading-relaxed ${styles.bodyColor}`}>
              {children}
            </div>
          </div>
        </div>
        {action ? <div className="shrink-0 sm:ml-4">{action}</div> : null}
      </div>
    </div>
  );
}