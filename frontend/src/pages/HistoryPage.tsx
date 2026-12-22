import { ArrowRight, History, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { SectionNotice } from '../components/SectionNotice';
import { SessionListItem } from '../features/history/SessionListItem';
import { useWorkspace } from '../hooks/useWorkspaceContext';
import {
  MAX_LOCAL_SESSIONS,
  PROJECT_TYPES,
  type LocalAnalysisSession,
  type ProjectType,
} from '../types';

type FilterValue = 'All' | ProjectType;

export function HistoryPage() {
  const { sessions, removeSession, clearSessions, storageError, storageWarning } =
    useWorkspace();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>('All');
  const [pendingDelete, setPendingDelete] =
    useState<LocalAnalysisSession | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sessions.filter((session) => {
      if (selectedFilter !== 'All' && session.projectType !== selectedFilter) {
        return false;
      }
      if (!query) return true;
      return (
        session.title.toLowerCase().includes(query) ||
        session.requestText.toLowerCase().includes(query) ||
        session.projectType.toLowerCase().includes(query)
      );
    });
  }, [sessions, searchQuery, selectedFilter]);

  const filterOptions: FilterValue[] = ['All', ...PROJECT_TYPES];

  return (
    <div className="mx-auto max-w-[1120px] space-y-gutter-xl">
      <PageHeader
        eyebrow="Local Archive · Saved Sessions"
        title="Analysis History"
        description="Chronological archive of client request analyses and drafts stored in this browser. Open any entry to inspect evidence, update statuses, or restore its brief."
        actions={
          <>
            {sessions.length > 0 ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmClearAll(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear history</span>
              </Button>
            ) : null}
            <Link
              to="/analyse"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-light-primary px-gutter-md py-gutter-xs font-label text-label-md text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Analysis</span>
            </Link>
          </>
        }
      />

      {storageError ? (
        <SectionNotice tone="error" title="Storage warning">
          {storageError}
        </SectionNotice>
      ) : null}

      {storageWarning ? (
        <SectionNotice tone="warning" title="History limit reached">
          {storageWarning}
        </SectionNotice>
      ) : null}

      {sessions.length > 0 ? (
        <>
          <Card padding="md" className="space-y-gutter-md">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search saved titles, request text, or project types…"
                aria-label="Search local analysis history"
                className="min-h-[40px] w-full rounded border border-light-outline bg-light-surface-container-lowest py-2 pr-4 pl-10 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </div>

            <div
              className="flex flex-wrap gap-gutter-sm"
              role="group"
              aria-label="Filter by project type"
            >
              {filterOptions.map((option) => {
                const active = selectedFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedFilter(option)}
                    className={`min-h-[34px] rounded border px-3 py-1 font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'border-light-primary bg-light-primary text-light-on-primary'
                        : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline hover:text-light-on-surface'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </Card>

          {filteredSessions.length > 0 ? (
            <div className="space-y-gutter-md">
              <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                Showing {filteredSessions.length} of {sessions.length} saved (maximum{' '}
                {MAX_LOCAL_SESSIONS} local sessions stored)
              </p>
              {filteredSessions.map((session) => (
                <SessionListItem
                  key={session.id}
                  session={session}
                  onDelete={setPendingDelete}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Search}
              title="No matching drafts"
              description="No local sessions match the current search or project type filter."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedFilter('All');
                  }}
                >
                  Reset filters
                </Button>
              }
            />
          )}
        </>
      ) : (
        <EmptyState
          icon={History}
          title="Your local history is empty"
          description="Analyse or save a validated client request in Analyse Request to revisit it here. No sample records are inserted into your history."
          action={
            <Link
              to="/analyse"
              className="inline-flex min-h-[42px] items-center gap-2 rounded bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              <span>Analyse Request</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Remove this local session?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from this browser’s local storage.`
            : ''
        }
        confirmLabel="Remove session"
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) removeSession(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear all local sessions?"
        description="Every saved request draft and analysis session in this browser will be permanently removed."
        confirmLabel="Clear all"
        tone="danger"
        onConfirm={() => {
          clearSessions();
          setConfirmClearAll(false);
        }}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  );
}