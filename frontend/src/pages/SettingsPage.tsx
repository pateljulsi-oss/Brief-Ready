import { Download, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import { downloadTextFile } from '../services/exportService';
import { PROJECT_TYPES, type ProjectType } from '../types';

export function SettingsPage() {
  const {
    sessions,
    settings,
    settingsSaveMessage,
    settingsErrorMessage,
    updateSettings,
    resetSettings,
    clearAllData,
  } = useWorkspace();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    tone: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const handleExportSessionsJson = () => {
    if (sessions.length === 0) return;
    const ok = downloadTextFile(
      'briefready-local-sessions.json',
      JSON.stringify(sessions, null, 2),
      'application/json;charset=utf-8'
    );
    setActionNotice(
      ok
        ? {
            tone: 'success',
            title: 'Sessions exported',
            message: `Downloaded ${sessions.length} saved local ${
              sessions.length === 1 ? 'session' : 'sessions'
            } as JSON.`,
          }
        : {
            tone: 'error',
            title: 'Export failed',
            message: 'Your browser blocked downloading the JSON export.',
          }
    );
  };

  return (
    <div className="mx-auto max-w-[880px] space-y-gutter-xl py-gutter-sm">
      <PageHeader
        eyebrow="Workspace Preferences"
        title="Settings & Local Storage"
        description="Personalise how the BriefReady workspace behaves on this device and manage locally stored browser data."
        actions={
          <Button variant="secondary" size="sm" onClick={resetSettings}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset defaults</span>
          </Button>
        }
      />

      {settingsSaveMessage ? (
        <SectionNotice tone="success" title="Preferences updated">
          {settingsSaveMessage}
        </SectionNotice>
      ) : null}

      {settingsErrorMessage ? (
        <SectionNotice tone="error" title="Could not save preferences">
          {settingsErrorMessage}
        </SectionNotice>
      ) : null}

      {actionNotice ? (
        <SectionNotice tone={actionNotice.tone} title={actionNotice.title}>
          {actionNotice.message}
        </SectionNotice>
      ) : null}

      <Card padding="lg" className="space-y-gutter-lg">
        <div className="space-y-2">
          <label
            htmlFor="display-name-input"
            className="block font-title text-title-md text-light-on-surface"
          >
            Display name (optional)
          </label>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Used strictly for the welcome heading on your Workspace Overview.
          </p>
          <input
            id="display-name-input"
            type="text"
            value={settings.displayName}
            maxLength={40}
            onChange={(event) => updateSettings({ displayName: event.target.value })}
            placeholder="e.g. Hannah"
            className="min-h-[40px] w-full max-w-sm rounded border border-light-outline bg-light-surface-container-lowest px-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
        </div>

        <div className="space-y-2 border-t border-light-outline-variant pt-gutter-lg">
          <label
            htmlFor="default-project-type"
            className="block font-title text-title-md text-light-on-surface"
          >
            Default project type
          </label>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Pre-selected when opening a fresh request in Analyse Request.
          </p>
          <select
            id="default-project-type"
            value={settings.defaultProjectType}
            onChange={(event) =>
              updateSettings({
                defaultProjectType: event.target.value as ProjectType,
              })
            }
            className="min-h-[40px] w-full max-w-xs rounded border border-light-outline bg-light-surface-container-lowest px-3.5 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          >
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-gutter-md border-t border-light-outline-variant pt-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="space-y-0.5">
              <label
                htmlFor="confirm-before-clear"
                className="font-title text-title-md text-light-on-surface"
              >
                Confirm before clearing editor
              </label>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Ask for confirmation before erasing text in the Analyse Request
                textarea.
              </p>
            </div>
            <input
              id="confirm-before-clear"
              type="checkbox"
              checked={settings.confirmBeforeClear}
              onChange={(event) =>
                updateSettings({ confirmBeforeClear: event.target.checked })
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-light-outline accent-light-primary cursor-pointer"
            />
          </div>

          <div className="flex items-start justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-md">
            <div className="space-y-0.5">
              <label
                htmlFor="relaxed-editor-font"
                className="font-title text-title-md text-light-on-surface"
              >
                Larger editor reading size
              </label>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Increase the client request textarea font size for comfortable
                review of long briefs.
              </p>
            </div>
            <input
              id="relaxed-editor-font"
              type="checkbox"
              checked={settings.relaxedEditorFont}
              onChange={(event) =>
                updateSettings({ relaxedEditorFont: event.target.checked })
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-light-outline accent-light-primary cursor-pointer"
            />
          </div>
        </div>
      </Card>

      <section className="space-y-gutter-md rounded-md border border-light-error bg-light-surface-container-low p-gutter-lg">
        <div className="space-y-1">
          <h2 className="font-title text-title-md text-light-error">
            Local Storage Management
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {sessions.length}{' '}
            {sessions.length === 1 ? 'session' : 'sessions'} currently stored
            locally in this browser. Export your sessions or briefs before clearing
            local data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button
            variant="secondary"
            size="sm"
            disabled={sessions.length === 0}
            onClick={handleExportSessionsJson}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export All Sessions (JSON)</span>
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmClearOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear All Local Data</span>
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all BriefReady local data?"
        description="This removes all saved request drafts, brief edits, clarifications, change requests, and preferences in this browser."
        confirmLabel="Clear all data"
        tone="danger"
        onConfirm={() => {
          clearAllData();
          setConfirmClearOpen(false);
          setActionNotice({
            tone: 'success',
            title: 'Local data cleared',
            message:
              'All saved sessions, brief edits, and custom preferences have been removed.',
          });
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}