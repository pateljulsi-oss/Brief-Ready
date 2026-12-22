import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import {
  DEMO_BAKERY_REQUEST,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures';
import { TraceabilityPanel } from '../features/traceability/TraceabilityPanel';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import {
  loadChecklist,
  loadClarifications,
  loadEditableBrief,
  loadTraceabilityOverrides,
  saveTraceabilityOverrides,
} from '../services/storageService';
import type { TraceabilityOverride } from '../types';
import {
  buildConfirmedOnlyBrief,
  buildDeliverablesChecklist,
} from '../utils/briefBuilder';

export function TraceabilityPage() {
  const { sessions, analysisDraft } = useWorkspace();
  const [overrides, setOverrides] = useState<TraceabilityOverride[]>(() =>
    loadTraceabilityOverrides()
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const latestAnalysed = sessions.find((s) => Boolean(s.analysis)) ?? null;
  const activeBackend =
    analysisDraft.backendAnalysis ?? latestAnalysed?.analysis ?? null;

  const activeIsDemo =
    !activeBackend &&
    analysisDraft.demoModeActive &&
    analysisDraft.requestText === DEMO_BAKERY_REQUEST.text;

  const activeFindings = activeBackend
    ? activeBackend.findings
    : activeIsDemo
      ? analysisDraft.demoFindings
      : [];

  const activeBrief =
    loadEditableBrief() ??
    (activeBackend
      ? buildConfirmedOnlyBrief(activeBackend.findings, { includeQuotes: true })
      : activeIsDemo
        ? DEMO_ORIGINAL_BRIEF_FIELDS
        : buildConfirmedOnlyBrief([]));

  const activeChecklist =
    loadChecklist() ??
    (activeBackend
      ? buildDeliverablesChecklist(activeBackend.findings, activeBackend.checklist)
      : activeIsDemo
        ? DEMO_CONFIRMED_CHECKLIST
        : []);

  const activeClarifications =
    loadClarifications() ??
    (activeBackend
      ? activeBackend.clarifications
      : activeIsDemo
        ? DEMO_CLARIFICATION_QUESTIONS
        : []);

  const persistOverrides = (next: TraceabilityOverride[]) => {
    setOverrides(next);
    try {
      saveTraceabilityOverrides(next);
      setStorageWarning(null);
    } catch {
      setStorageWarning('Could not save mapping overrides to browser storage.');
    }
  };

  const handleSaveOverride = (override: TraceabilityOverride) => {
    const next = [
      override,
      ...overrides.filter((item) => item.findingId !== override.findingId),
    ];
    persistOverrides(next);
  };

  return (
    <div className="space-y-gutter-xl">
      <PageHeader
        eyebrow="Scope Governance · Traceability Ledger"
        title="Requirement Traceability"
        description="Audit the chain from Source Requirement → Brief Section → Deliverable Checklist → Clarification. Unverified or missing links are shown explicitly rather than inferred."
        actions={
          <Link
            to="/insights/comparison"
            className="inline-flex min-h-[36px] items-center rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container-low"
          >
            Scope Comparison
          </Link>
        }
      />

      {storageWarning ? (
        <SectionNotice tone="error" title="Storage warning">
          {storageWarning}
        </SectionNotice>
      ) : null}

      <TraceabilityPanel
        findings={activeFindings}
        briefFields={activeBrief}
        checklist={activeChecklist}
        clarifications={activeClarifications}
        overrides={overrides}
        onSaveOverride={handleSaveOverride}
        onResetOverrides={() => persistOverrides([])}
        sourceLabel={
          activeBackend
            ? `ACTIVE SESSION · ${
                analysisDraft.savedResult?.session.title ??
                latestAnalysed?.title ??
                'Analysed request'
              }`
            : activeIsDemo
              ? 'ILLUSTRATIVE DEMO FIXTURE · ALDER STREET BAKERY'
              : 'NO ACTIVE ANALYSED SESSION'
        }
      />
    </div>
  );
}