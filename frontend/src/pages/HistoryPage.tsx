import { History, Search, Trash2, ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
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
  const [pendingDelete, setPendingDelete] = useState<LocalAnalysisSession | null>(null);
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
    <div className="space-y-7">
      <PageHeader
        eyebrow="Workspace"
        title="Analysis history"
        description="Local request drafts saved in this browser during Part 1. Open any draft to continue editing or prepare it for future backend verification."
        actions={
          sessions.length > 0 ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmClearAll(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear history</span>
            </Button>
          ) : undefined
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
          <div className="flex flex-col gap-4 rounded-2xl border border-[#E6DDD0] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#847C77]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search saved titles, text, or project types…"
                aria-label="Search local analysis history"
                className="min-h-[42px] w-full rounded-xl border border-[#DDD3C5] bg-[#FAF7F2] py-2 pr-4 pl-10 text-[14px] text-[#292329] placeholder:text-[#918881] focus:border-[#542846] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by project type">
              {filterOptions.map((option) => {
                const active = selectedFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedFilter(option)}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'border-[#542846] bg-[#542846] text-white'
                        : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:bg-[#F1EADE]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredSessions.length > 0 ? (
            <div className="space-y-3">
              <p className="text-[13px] text-[#66605D] tabular-nums">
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
          description="Save a validated client request in the Analyse Request workspace to revisit it here. No sample records are inserted into your history."
          action={
            <Link
              to="/analyse"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#542846] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#431F37]"
            >
              <span>Analyse Request</span>
              <ArrowRight className="h-4 w-4 text-[#EFB49A]" aria-hidden="true" />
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
        description="Every saved request draft in this browser will be permanently removed."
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
