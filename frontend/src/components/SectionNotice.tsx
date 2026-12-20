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
    container: 'bg-[#F7F2E9] border-[#E0D5C5]',
    iconColor: 'text-[#542846]',
    titleColor: 'text-[#292329]',
    bodyColor: 'text-[#59524F]',
  },
  warning: {
    container: 'bg-[#FBF3EA] border-[#ECCBB8]',
    iconColor: 'text-[#B55436]',
    titleColor: 'text-[#3B2118]',
    bodyColor: 'text-[#6A4A3E]',
  },
  error: {
    container: 'bg-[#FBF0ED] border-[#E6C0B6]',
    iconColor: 'text-[#A63D28]',
    titleColor: 'text-[#4D1E15]',
    bodyColor: 'text-[#6E362B]',
  },
  success: {
    container: 'bg-[#EFF3EB] border-[#D3DEC9]',
    iconColor: 'text-[#556648]',
    titleColor: 'text-[#263020]',
    bodyColor: 'text-[#48563E]',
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
      className={`rounded-xl border px-4 py-3.5 ${styles.container}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${styles.iconColor}`} aria-hidden="true" />
          <div className="space-y-1">
            <p className={`text-sm font-semibold ${styles.titleColor}`}>{title}</p>
            <div className={`text-[13.5px] leading-[1.55] ${styles.bodyColor}`}>
              {children}
            </div>
          </div>
        </div>
        {action ? <div className="shrink-0 sm:ml-4">{action}</div> : null}
      </div>
    </div>
  );
}
