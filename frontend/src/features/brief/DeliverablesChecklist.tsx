import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { copyTextToClipboard } from '../../services/exportService';
import type { DeliverablesChecklistItem } from '../../types';
import { formatChecklistAsText } from '../../utils/exportFormat';
import { createLocalId } from '../../utils/id';

interface DeliverablesChecklistProps {
  items: DeliverablesChecklistItem[];
  onChange: (next: DeliverablesChecklistItem[]) => void;
  readOnly?: boolean;
}

export function DeliverablesChecklist({
  items,
  onChange,
  readOnly = false,
}: DeliverablesChecklistProps) {
  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const completedCount = items.filter((item) => item.checked).length;

  const handleToggle = (id: string) => {
    if (readOnly) return;
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleAdd = () => {
    if (readOnly) return;
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: createLocalId('chk'),
        label: trimmed,
        checked: false,
        origin: 'user_created',
      },
    ]);
    setNewLabel('');
  };

  const startEdit = (item: DeliverablesChecklistItem) => {
    if (readOnly) return;
    setEditingId(item.id);
    setEditingValue(item.label);
  };

  const saveEdit = (id: string) => {
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    onChange(
      items.map((item) => (item.id === id ? { ...item, label: trimmed } : item))
    );
    setEditingId(null);
    setEditingValue('');
  };

  const handleDelete = (id: string) => {
    if (readOnly) return;
    onChange(items.filter((item) => item.id !== id));
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(formatChecklistAsText(items));
    if (ok) {
      setCopied(true);
      setCopyError(false);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      setCopyError(true);
    }
  };

  return (
    <section className="space-y-gutter-md">
      <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <span className="font-mono text-mono-sm text-light-primary">
            SECTION 03 · DELIVERABLES CHECKLIST
          </span>
          <h3 className="font-headline text-headline-md font-semibold text-light-on-surface">
            Confirmed Deliverables
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Generated strictly from confirmed deliverable and feature items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {completedCount} of {items.length} checked
          </span>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                <span>Copied checklist</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy checklist</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {copyError ? (
        <p role="alert" className="font-body text-body-sm text-light-error">
          Clipboard access is unavailable in this browser. Select items manually to
          copy.
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="divide-y divide-light-outline-variant rounded border border-light-outline-variant bg-light-surface-container-lowest">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 p-gutter-md transition-colors hover:bg-light-surface-container-low sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-gutter-md">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    disabled={readOnly}
                    onChange={() => handleToggle(item.id)}
                    aria-label={`Mark ${item.label} complete`}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-light-outline accent-light-primary cursor-pointer disabled:cursor-not-allowed"
                  />
                  {isEditing ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editingValue}
                        onChange={(event) => setEditingValue(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') saveEdit(item.id);
                          if (event.key === 'Escape') setEditingId(null);
                        }}
                        className="min-h-[36px] min-w-[200px] flex-1 rounded border border-light-primary bg-light-surface-container-lowest px-3 py-1 font-body text-body-md text-light-on-surface focus:outline-none"
                      />
                      <Button size="sm" onClick={() => saveEdit(item.id)}>
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="min-w-0 space-y-0.5">
                      <p
                        className={`font-body text-body-md ${
                          item.checked
                            ? 'text-light-on-surface-variant line-through'
                            : 'text-light-on-surface'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant">
                        {item.origin === 'confirmed_scope'
                          ? 'Confirmed scope item'
                          : 'Added by you'}
                      </p>
                    </div>
                  )}
                </div>

                {!isEditing && !readOnly ? (
                  <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="min-h-[32px] rounded px-2.5 font-label text-label-sm text-light-primary hover:bg-light-surface-variant/60 cursor-pointer"
                    >
                      Edit
                    </button>
                    {item.origin === 'user_created' ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete ${item.label}`}
                        className="inline-flex h-[32px] w-[32px] items-center justify-center rounded text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded border border-dashed border-light-outline bg-light-surface-container-low p-gutter-lg text-center">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            No confirmed deliverable or feature items yet. Confirmed requirements will
            populate here automatically, or add your own checklist item below.
          </p>
        </div>
      )}

      {!readOnly ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleAdd();
          }}
          className="flex flex-col gap-gutter-sm sm:flex-row"
        >
          <input
            type="text"
            value={newLabel}
            onChange={(event) => setNewLabel(event.target.value)}
            placeholder="Add a user-created deliverable or QA item…"
            aria-label="New checklist item"
            className="min-h-[40px] flex-1 rounded border border-light-outline bg-light-surface-container-lowest px-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          <Button type="submit" disabled={!newLabel.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add item</span>
          </Button>
        </form>
      ) : null}
    </section>
  );
}