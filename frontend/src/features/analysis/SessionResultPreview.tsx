import { ArrowRight, CheckCircle2, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/Card';
import { SectionNotice } from '../../components/SectionNotice';
import type { LocalAnalysisSession } from '../../types';
import { formatTimestamp } from '../../utils/format';

interface SessionResultPreviewProps {
  session: LocalAnalysisSession;
  message: string;
}

export function SessionResultPreview({
  session,
  message,
}: SessionResultPreviewProps) {
  return (
    <Card tone="ivory" padding="lg" className="space-y-gutter-md">
      <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-gutter-xs font-label text-label-md text-light-secondary">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Draft saved locally</span>
          </div>
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            {session.title}
          </h2>
          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            <span>{session.projectType}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              {session.characterCount.toLocaleString()} characters
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              {session.wordCount.toLocaleString()} words
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{formatTimestamp(session.createdAt)}</span>
          </p>
        </div>
      </div>

      <SectionNotice tone="info" title="Saved locally (backend URL not configured)">
        <p>{message}</p>
        <p className="mt-1.5">
          No requirements or assumptions have been fabricated for this request. Set{' '}
          <code className="font-mono text-mono-sm">VITE_API_BASE_URL</code> to run live
          Gemini extraction and Python quotation verification.
        </p>
      </SectionNotice>

      <div className="flex flex-wrap items-center gap-gutter-sm pt-1">
        <Link
          to="/history"
          className="inline-flex min-h-[40px] items-center gap-2 rounded bg-light-primary px-gutter-md py-gutter-sm font-label text-label-md text-light-on-primary transition-colors duration-[120ms] hover:bg-light-primary-container"
        >
          <History className="h-4 w-4" aria-hidden="true" />
          <span>View Analysis History</span>
        </Link>
        <Link
          to="/briefs"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface transition-colors duration-[120ms] hover:bg-light-surface-container-low"
        >
          <span>Open Project Briefs</span>
          <ArrowRight className="h-3.5 w-3.5 text-light-primary" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}