import { ArrowUpRight, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LocalAnalysisSession } from '../../types';
import { formatTimestamp, truncateExcerpt } from '../../utils/format';

interface SessionListItemProps {
  session: LocalAnalysisSession;
  onDelete?: (session: LocalAnalysisSession) => void;
  compact?: boolean;
}

export function SessionListItem({
  session,
  onDelete,
  compact = false,
}: SessionListItemProps) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[#D5C9B9] sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#77716E]">
          <span className="font-medium text-[#542846]">{session.projectType}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatTimestamp(session.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {session.characterCount.toLocaleString()} chars
          </span>
          {session.source === 'sample' ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#8C5B4A]">Sample request</span>
            </>
          ) : null}
        </div>

        <h3 className="font-editorial text-[18px] leading-[1.3] font-medium text-[#292329]">
          {session.title}
        </h3>

        {!compact ? (
          <p className="text-[14px] leading-[1.6] text-[#66605D]">
            {truncateExcerpt(session.requestText, 190)}
          </p>
        ) : null}

        <p className="text-[12.5px] text-[#5C6C4F]">
          Saved locally · Awaiting backend verification
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 pt-1 sm:pt-0">
        <Link
          to={`/analyse?session=${encodeURIComponent(session.id)}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFD5C7] bg-[#F7F2E9] px-3.5 py-1.5 text-[13px] font-medium text-[#292329] whitespace-nowrap transition-colors hover:bg-[#EFE7DA]"
        >
          <span>Open</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#542846]" aria-hidden="true" />
        </Link>
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(session)}
            aria-label={`Remove session ${session.title}`}
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#E6DDD0] bg-white text-[#77716E] transition-colors hover:border-[#E5C6BE] hover:bg-[#FBF0ED] hover:text-[#A63D28] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
