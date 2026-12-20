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
    <Card tone="ivory" padding="lg" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#5C6C4F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Draft saved locally</span>
          </div>
          <h2 className="font-editorial text-[22px] font-medium leading-[1.25] text-[#292329]">
            {session.title}
          </h2>
          <p className="text-[13px] text-[#66605D]">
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

      <SectionNotice tone="info" title="Backend verification pending (Part 2)">
        <p>{message}</p>
        <p className="mt-1.5">
          No requirements, evidence quotations, or assumptions have been fabricated for
          this request. Once the Python verification backend is connected, this record
          will become eligible for full evidence-backed analysis.
        </p>
      </SectionNotice>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          to="/history"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#542846] px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-[#431F37]"
        >
          <History className="h-4 w-4 text-[#EFB49A]" aria-hidden="true" />
          <span>View Analysis History</span>
        </Link>
        <Link
          to="/briefs"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD5C7] bg-white px-4 py-2 text-[13.5px] font-medium text-[#292329] transition-colors hover:bg-[#FAF7F2]"
        >
          <span>See sample brief layout</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#542846]" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
