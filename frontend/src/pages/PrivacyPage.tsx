import { ArrowRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { briefReadyApi } from '../services/apiService';

export function PrivacyPage() {
  const { sessions, clearAllData } = useWorkspace();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);
  const backendConfigured = briefReadyApi.isConfigured();

  return (
    <div className="mx-auto max-w-[880px] space-y-gutter-xl py-gutter-sm">
      <PageHeader
        eyebrow="Architecture · Local Storage & Remote Extraction"
        title="Privacy & Data Handling"
        description="Project data is stored locally in your browser, while AI extraction may send request content to the configured FastAPI backend and remote Gemini service."
        actions={
          <Link
            to="/overview"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
          >
            <span>Return to Workspace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {clearedNotice ? (
        <SectionNotice tone="success" title="Local browser data cleared">
          All saved local sessions and custom preferences for BriefReady have been
          removed from this browser.
        </SectionNotice>
      ) : null}

      <SectionNotice
        tone={backendConfigured ? 'info' : 'warning'}
        title={
          backendConfigured
            ? `Backend API active (${briefReadyApi.getBaseUrl()})`
            : 'Backend URL not configured in this browser session'
        }
      >
        {backendConfigured ? (
          <span>
            When you run an analysis, evaluate a client reply, compare scope, or
            export a PDF, submitted text is sent to your BriefReady FastAPI backend.
            When a Gemini key is configured on the backend, relevant request text is
            sent to Google&apos;s Gemini API for AI-assisted candidate extraction.
          </span>
        ) : (
          <span>
            No backend URL is currently configured in{' '}
            <code className="font-mono text-mono-sm">VITE_API_BASE_URL</code>, so
            actions stay inside this browser until the backend is connected.
          </span>
        )}
      </SectionNotice>

      <section className="flex flex-col gap-gutter-lg">
        <Card tone="ivory" padding="md" className="space-y-1.5">
          <h2 className="font-title text-title-md text-light-on-surface">
            1. Browser-Local Storage Only (No Server Database)
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            BriefReady has no server database and no account-based cloud
            synchronisation in the current implementation. Up to 10 analysis
            sessions, editable briefs, checklists, clarifications, scope
            comparisons, change requests, and traceability overrides persist only in
            browser{' '}
            <code className="font-mono text-mono-sm text-light-primary">
              localStorage
            </code>
            .
          </p>
        </Card>

        <Card tone="ivory" padding="md" className="space-y-1.5">
          <h2 className="font-title text-title-md text-light-on-surface">
            2. Backend &amp; Remote Gemini API Processing
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Original project requests, clarification replies, and revision text are
            sent to the BriefReady FastAPI backend for validation, deterministic
            checks, and PDF rendering. When configured, the backend sends relevant
            text to Google&apos;s Gemini API for AI-assisted extraction. Gemini API
            credentials stay strictly on the backend and are never placed in
            frontend code.
          </p>
        </Card>

        <Card tone="ivory" padding="md" className="space-y-1.5">
          <h2 className="font-title text-title-md text-light-on-surface">
            3. Distinct Evidence Sources &amp; Human Approval
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Original-request evidence is verified verbatim against the original
            client request, whereas clarification-reply evidence is verified verbatim
            against the supplied client reply. These evidence sources remain strictly
            distinct—an original-request quote never substitutes for reply evidence.
            AI-generated suggestions are proposals only and are never treated as
            client-approved decisions automatically.
          </p>
        </Card>

        <Card tone="ivory" padding="md" className="space-y-1.5">
          <h2 className="font-title text-title-md text-light-on-surface">
            4. No Zero-Retention Guarantee
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Although the BriefReady backend is stateless and does not persist or log
            request bodies, data-handling and retention policies for text sent to
            Google&apos;s Gemini API depend on your configured Gemini API service
            tier. Do not submit confidential or regulated client secrets unless you
            understand and accept those terms.
          </p>
        </Card>
      </section>

      <Card
        padding="lg"
        className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <h2 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Manage Local Browser Data
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            Currently storing {sessions.length}{' '}
            {sessions.length === 1 ? 'local session' : 'local sessions'} alongside
            your workspace preferences and edits.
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
        description="This deletes all saved request drafts, brief edits, clarifications, change requests, and preferences in this browser."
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