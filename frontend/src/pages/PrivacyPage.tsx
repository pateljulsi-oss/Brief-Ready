import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { useWorkspace } from '../hooks/useWorkspaceContext';

export function PrivacyPage() {
  const { sessions, clearAllData } = useWorkspace();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="General"
        title="Privacy & local data"
        description="A straightforward explanation of how BriefReady handles client text in this frontend-only preview."
      />

      {clearedNotice ? (
        <SectionNotice tone="success" title="Local browser data cleared">
          All saved local sessions and custom preferences for BriefReady have been
          removed from this browser.
        </SectionNotice>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card padding="md" className="space-y-2.5">
          <h2 className="font-editorial text-[20px] font-medium text-[#292329]">
            Zero server transmission
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#66605D]">
            No backend API, database, or AI provider is connected in this frontend
            build. Client text, brief edits, checklists, clarifications, and change
            requests remain exclusively inside your browser.
          </p>
        </Card>

        <Card padding="md" className="space-y-2.5">
          <h2 className="font-editorial text-[20px] font-medium text-[#292329]">
            Local browser storage only
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#66605D]">
            Up to 10 analysis sessions plus local workspace edits and preferences are
            stored in{' '}
            <code className="font-mono text-[13px] text-[#542846]">localStorage</code>{' '}
            scoped to this site. Unavailable or malformed storage is handled safely.
          </p>
        </Card>

        <Card padding="md" className="space-y-2.5">
          <h2 className="font-editorial text-[20px] font-medium text-[#292329]">
            Human approval required
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#66605D]">
            Client replies, status changes, scope comparisons, and change requests are
            never automatically approved. Demo heuristics are clearly labelled and
            never presented as verified AI results.
          </p>
        </Card>

        <Card padding="md" className="space-y-2.5">
          <h2 className="font-editorial text-[20px] font-medium text-[#292329]">
            Data-processing limitations
          </h2>
          <p className="text-[14px] leading-[1.65] text-[#66605D]">
            Before connecting a live backend via{' '}
            <code className="font-mono text-[13px] text-[#542846]">
              VITE_API_BASE_URL
            </code>
            , review confidentiality, retention, and redaction policies for real client
            materials.
          </p>
        </Card>
      </div>

      <Card tone="ivory" padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-editorial text-[20px] font-medium text-[#292329]">
            Manage local browser data
          </h2>
          <p className="text-[14px] text-[#66605D] tabular-nums">
            Currently storing {sessions.length}{' '}
            {sessions.length === 1 ? 'local session' : 'local sessions'} alongside your
            workspace preferences.
          </p>
        </div>
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Clear all local data</span>
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear all BriefReady local data?"
        description="This deletes all saved request drafts and resets your workspace preferences to defaults in this browser."
        confirmLabel="Clear all data"
        tone="danger"
        onConfirm={() => {
          clearAllData();
          setConfirmOpen(false);
          setClearedNotice(true);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
