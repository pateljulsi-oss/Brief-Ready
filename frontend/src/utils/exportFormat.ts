import type {
  BriefSectionKey,
  ClarificationQuestion,
  DeliverablesChecklistItem,
  EditableBriefFields,
} from '../types';

export const BRIEF_SECTION_LABELS: { key: BriefSectionKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'features', label: 'Features' },
  { key: 'constraints', label: 'Constraints' },
  { key: 'timeline', label: 'Timeline' },
  { key: 'responsibilities', label: 'Responsibilities' },
  { key: 'definitionOfDone', label: 'Definition of done' },
];

export function formatBriefAsMarkdown(
  title: string,
  fields: EditableBriefFields,
  checklist: DeliverablesChecklistItem[],
  note?: string
): string {
  const lines: string[] = [`# ${title}`, ''];
  if (note) {
    lines.push(`> ${note}`, '');
  }
  for (const section of BRIEF_SECTION_LABELS) {
    const value = fields[section.key]?.trim() || 'To be confirmed';
    lines.push(`## ${section.label}`, '', value, '');
  }
  if (checklist.length > 0) {
    lines.push('## Confirmed Deliverables Checklist', '');
    for (const item of checklist) {
      const originLabel =
        item.origin === 'user_created' ? ' (added by user)' : '';
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.label}${originLabel}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function formatBriefAsPlainText(
  title: string,
  fields: EditableBriefFields,
  checklist: DeliverablesChecklistItem[],
  note?: string
): string {
  const lines: string[] = [title, '='.repeat(Math.min(title.length, 60)), ''];
  if (note) {
    lines.push(`Note: ${note}`, '');
  }
  for (const section of BRIEF_SECTION_LABELS) {
    const value = fields[section.key]?.trim() || 'To be confirmed';
    lines.push(`${section.label.toUpperCase()}`, value, '');
  }
  if (checklist.length > 0) {
    lines.push('CONFIRMED DELIVERABLES CHECKLIST');
    for (const item of checklist) {
      lines.push(`${item.checked ? '[x]' : '[ ]'} ${item.label}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

export function formatChecklistAsText(
  checklist: DeliverablesChecklistItem[]
): string {
  if (checklist.length === 0) return 'No confirmed deliverable items yet.';
  return checklist
    .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.label}`)
    .join('\n');
}

export function formatQuestionsAsText(
  questions: ClarificationQuestion[]
): string {
  if (questions.length === 0) return 'No clarification questions.';
  return questions
    .map(
      (item, index) =>
        `${index + 1}. [${item.priority}] ${item.topic}: ${item.question}`
    )
    .join('\n\n');
}
