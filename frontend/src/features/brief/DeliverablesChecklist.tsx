import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { copyTextToClipboard } from '../../services/exportService';
import type { DeliverablesChecklistItem } from '../../types';
import { formatChecklistAsText } from '../../utils/exportFormat';
import { createLocalId } from '../../utils/id';

interface DeliverablesChecklistProps {
  items: DeliverablesChecklistItem[];
  onChange: (next: DeliverablesChecklistItem[]) => void;
}

export function DeliverablesChecklist({
  items,
  onChange,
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

  const handleToggle = (id: string) => {
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleAdd = () => {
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
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-editorial text-[22px] font-medium text-[#292329]">
            Deliverables checklist
          </h2>
          <p className="text-[13.5px] leading-[1.55] text-[#66605D]">
            Generated strictly from confirmed deliverable and feature items. Add your
            own internal checklist items below if needed.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#5C6C4F]" aria-hidden="true" />
              <span>Copied checklist</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[#542846]" aria-hidden="true" />
              <span>Copy checklist</span>
            </>
          )}
        </Button>
      </div>

      {copyError ? (
        <p role="alert" className="text-[13px] text-[#A63D28]">
          Clipboard access is unavailable in this browser. Select items manually to copy.
        </p>
      ) : null}

      <ul className="divide-y divide-[#EDE6DB] border-y border-[#EDE6DB]">
        {items.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <li key={item.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => handleToggle(item.id)}
                  aria-label={`Mark ${item.label} complete`}
                  className="mt-1 h-4.5 w-4.5 shrink-0 accent-[#542846] cursor-pointer"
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
                      className="min-h-[36px] flex-1 min-w-[200px] rounded-lg border border-[#542846] bg-white px-3 py-1 text-[14px] text-[#292329] focus:outline-none"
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
                      className={`text-[14.5px] leading-[1.45] ${
                        item.checked
                          ? 'text-[#77716E] line-through'
                          : 'text-[#292329]'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-[12px] text-[#77716E]">
                      {item.origin === 'confirmed_scope'
                        ? 'Confirmed scope item (demo fixture)'
                        : 'Added by you'}
                    </p>
                  </div>
                )}
              </div>

              {!isEditing ? (
                <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="min-h-[32px] rounded-lg px-2.5 text-[12.5px] font-medium text-[#542846] hover:bg-[#F3E9EE] cursor-pointer"
                  >
                    Edit
                  </button>
                  {item.origin === 'user_created' ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.label}`}
                      className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-lg text-[#77716E] hover:bg-[#FBF0ED] hover:text-[#A63D28] cursor-pointer"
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

      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleAdd();
        }}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <input
          type="text"
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
          placeholder="Add a user-created deliverable or QA item…"
          aria-label="New checklist item"
          className="min-h-[42px] flex-1 rounded-xl border border-[#DDD3C5] bg-[#FFFEFC] px-3.5 py-2 text-[14px] text-[#292329] placeholder:text-[#968E88] focus:border-[#542846] focus:bg-white focus:outline-none"
        />
        <Button type="submit" disabled={!newLabel.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add item</span>
        </Button>
      </form>
    </Card>
  );
}
