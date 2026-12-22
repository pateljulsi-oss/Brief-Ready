import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LocalAnalysisSession } from '../../types';
import { formatTimestamp, truncateExcerpt } from '../../utils/format';

interface SessionListItemProps {
  session: LocalAnalysisSession;
  onDelete?: (session: LocalAnalysisSession) => void;
  compact?: boolean;
}

const SESSION_STATUS_LABELS: Record<
  LocalAnalysisSession['status'],
  { text: string; badgeClass: string; icon: typeof CheckCircle2 }
> = {
  analysed_backend: {
    text: 'AI extracted & Python verified',
    badgeClass: 'bg-success-container text-on-success-container',
    icon: CheckCircle2,
  },
  rules_fallback: {
    text: 'Rules-only fallback',
    badgeClass: 'bg-warning-container text-on-warning-container',
    icon: AlertTriangle,
  },
  awaiting_backend: {
    text: 'Saved draft',
    badgeClass:
      'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant',
    icon: Clock,
  },
  draft_local: {
    text: 'Local draft',
    badgeClass:
      'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant',
    icon: Clock,
  },
};

export function SessionListItem({
  session,
  onDelete,
  compact = false,
}: SessionListItemProps) {
  const statusMeta =
    SESSION_STATUS_LABELS[session.status] ?? SESSION_STATUS_LABELS.draft_local;
  const StatusIcon = statusMeta.icon;

  const findings = session.analysis?.findings ?? [];
  const confirmedCount = findings.filter((f) => f.status === 'confirmed').length;
  const unclearCount = findings.filter((f) => f.status === 'unclear').length;
  const missingCount = findings.filter((f) => f.status === 'missing').length;

  return (
    <article className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg transition-colors duration-[120ms] hover:border-light-outline">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="min-w-0 flex-1 space-y-gutter-xs">
          <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-1 font-mono text-mono-sm text-light-on-surface-variant">
            <span className="font-medium text-light-primary">
              {session.projectType}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatTimestamp(session.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {session.characterCount.toLocaleString()} chars
            </span>
            {session.source === 'sample' ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Sample</span>
              </>
            ) : null}
          </div>

          <h3 className="font-title text-title-lg text-light-on-surface">
            {session.title}
          </h3>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-1 font-label text-label-sm ${statusMeta.badgeClass}`}
        >
          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMeta.text}</span>
        </span>
      </div>

      {!compact ? (
        <p className="font-body text-body-md text-light-on-surface-variant">
          {truncateExcerpt(session.requestText, 190)}
        </p>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
          {findings.length > 0 ? (
            <>
              <span>{confirmedCount} Confirmed</span>
              <span>{unclearCount} Unclear</span>
              <span>{missingCount} Missing</span>
            </>
          ) : (
            <span>{session.wordCount.toLocaleString()} words · Saved locally</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-gutter-sm">
          {session.analysis ? (
            <Link
              to={`/evidence?session=${encodeURIComponent(session.id)}`}
              className="inline-flex min-h-[36px] items-center gap-1 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1 font-label text-label-md text-light-primary transition-colors hover:bg-light-surface-variant"
            >
              <span>Open Evidence</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              to={`/analyse?session=${encodeURIComponent(session.id)}`}
              className="inline-flex min-h-[36px] items-center gap-1 rounded border border-light-outline bg-light-surface-container-lowest px-3 py-1 font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
            >
              <span>Resume Draft</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}

          {onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(session)}
              aria-label={`Remove session ${session.title}`}
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant transition-colors hover:border-light-error hover:bg-light-error-container hover:text-light-error cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </footer>
    </article>
  );
}