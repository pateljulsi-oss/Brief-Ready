import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  ScanSearch,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { SectionNotice } from '../../components/SectionNotice';
import { SAMPLE_REQUESTS } from '../../data/sampleRequests';
import {
  PROJECT_TYPES,
  REQUEST_MAX_CHARS,
  type ProjectType,
  type SampleRequestTemplate,
  type ValidationResult,
} from '../../types';
import { formatCharacterLimit } from '../../utils/format';

interface RequestComposerProps {
  projectType: ProjectType;
  onProjectTypeChange: (type: ProjectType) => void;
  requestText: string;
  onRequestTextChange: (text: string) => void;
  source: 'user' | 'sample';
  onLoadSample: (sample: SampleRequestTemplate) => void;
  onClear: () => void;
  onSubmit: () => void;
  validation: ValidationResult;
  showValidationError: boolean;
  isSubmitting: boolean;
  progressMessage?: string | null;
  submitError: string | null;
  relaxedFont: boolean;
}

export function RequestComposer({
  projectType,
  onProjectTypeChange,
  requestText,
  onRequestTextChange,
  source,
  onLoadSample,
  onClear,
  onSubmit,
  validation,
  showValidationError,
  isSubmitting,
  progressMessage = null,
  submitError,
  relaxedFont,
}: RequestComposerProps) {
  const [samplesOpen, setSamplesOpen] = useState(false);

  const isOverLimit = validation.characterCount > REQUEST_MAX_CHARS;
  const isNearLimit =
    !isOverLimit && validation.characterCount >= REQUEST_MAX_CHARS * 0.9;
  const canClear = requestText.length > 0 && !isSubmitting;
  const hasValidationError =
    (showValidationError && !validation.valid && Boolean(validation.error)) ||
    isOverLimit;

  const counterColor = isOverLimit
    ? 'text-light-error font-medium'
    : isNearLimit
      ? 'text-warning font-medium'
      : 'text-light-on-surface-variant';

  return (
    <div className="space-y-gutter-lg">
      {/* Project Category Selector */}
      <Card padding="md" className="space-y-gutter-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <label
            id="project-type-label"
            className="font-label text-label-lg text-light-on-surface"
          >
            Project category
          </label>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Guides deterministic missing-decision checklists
          </span>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="project-type-label"
          className="flex flex-wrap gap-gutter-sm"
        >
          {PROJECT_TYPES.map((type) => {
            const active = projectType === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={isSubmitting}
                onClick={() => onProjectTypeChange(type)}
                className={`min-h-[38px] rounded border px-3.5 py-1.5 font-label text-label-md whitespace-nowrap transition-colors duration-[120ms] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? 'border-light-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline hover:text-light-on-surface'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Validation Alert Banner */}
      {hasValidationError ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm rounded border border-light-error bg-light-error-container p-gutter-md text-light-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg">
              Request cannot be analysed yet
            </span>
            <span className="font-body text-body-sm">{validation.error}</span>
          </div>
        </div>
      ) : null}

      {/* Loading / Streaming Verification Panel */}
      {isSubmitting ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <Loader2
                className="h-5 w-5 animate-spin text-light-primary"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-light-on-surface">
                Running extraction &amp; Python verification…
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {validation.wordCount.toLocaleString()} words
            </span>
          </div>
          <p className="border-t border-light-outline-variant pt-gutter-sm font-body text-body-sm text-light-on-surface-variant">
            {progressMessage ||
              'Checking input readability, candidate extractions, and verbatim source offsets…'}
          </p>
        </div>
      ) : null}

      {/* Tactile Raw Client Request Sheet */}
      <div
        className={`flex flex-col rounded-md border bg-light-surface-container-lowest shadow-[var(--shadow-card)] ${
          hasValidationError
            ? 'border-light-error'
            : 'border-light-outline-variant'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <label
              htmlFor="client-request-textarea"
              className="font-label text-label-md text-light-on-surface"
            >
              Raw Client Request Text
            </label>
            {source === 'sample' && requestText.trim().length > 0 ? (
              <span className="font-mono text-mono-sm text-light-tertiary">
                · Sample loaded (editable)
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setSamplesOpen((prev) => !prev)}
              aria-expanded={samplesOpen}
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline cursor-pointer disabled:opacity-60"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{samplesOpen ? 'Hide samples' : 'Insert sample request'}</span>
            </button>
            <button
              type="button"
              disabled={!canClear}
              onClick={onClear}
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {samplesOpen ? (
          <div className="border-b border-light-outline-variant bg-light-surface-container-low p-gutter-md">
            <div className="mb-gutter-sm flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-label text-label-md text-light-on-surface">
                Sample client inquiries (illustrative templates)
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Select one to populate the editor
              </p>
            </div>
            <div className="grid gap-gutter-sm sm:grid-cols-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    onLoadSample(sample);
                    setSamplesOpen(false);
                  }}
                  className="flex flex-col items-start gap-1 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3.5 text-left transition-colors duration-[120ms] hover:border-light-primary cursor-pointer"
                >
                  <span className="font-mono text-mono-sm text-light-primary">
                    {sample.projectType}
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">
                    {sample.label}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {sample.summary}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <textarea
          id="client-request-textarea"
          value={requestText}
          onChange={(event) => onRequestTextChange(event.target.value)}
          disabled={isSubmitting}
          placeholder="Paste the client's original email, inquiry message, or discovery call notes here. Avoid cleaning up their wording—BriefReady preserves ambiguity so you can verify it."
          aria-invalid={hasValidationError}
          aria-describedby="request-helper-row request-validation-msg"
          rows={11}
          className={`w-full resize-y border-0 bg-light-surface-container-lowest p-gutter-lg leading-relaxed text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:ring-0 focus:outline-none disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant ${
            relaxedFont ? 'text-[16px]' : 'text-body-md'
          }`}
        />

        {/* Character Progress Bar */}
        <div className="h-1 w-full bg-light-surface-container">
          <div
            className={`h-full transition-all duration-150 ${
              isOverLimit
                ? 'bg-light-error'
                : isNearLimit
                  ? 'bg-warning'
                  : 'bg-light-primary'
            }`}
            style={{
              width: `${Math.min(
                100,
                (validation.characterCount / REQUEST_MAX_CHARS) * 100
              )}%`,
            }}
          />
        </div>

        {/* Bottom Metadata & Action Strip */}
        <div
          id="request-helper-row"
          className="flex flex-col gap-gutter-md border-t border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-gutter-md sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-1 font-mono text-mono-sm text-light-on-surface-variant">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={counterColor}>
              {formatCharacterLimit(validation.characterCount, REQUEST_MAX_CHARS)} chars
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {validation.wordCount.toLocaleString()}{' '}
              {validation.wordCount === 1 ? 'word' : 'words'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Min 30 chars</span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button
              variant="primary"
              size="md"
              disabled={isSubmitting || isOverLimit}
              onClick={onSubmit}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analysing…</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  <span>Analyse Request</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Inline Feedback Row */}
      <div id="request-validation-msg" className="space-y-gutter-sm">
        {!hasValidationError && validation.warning ? (
          <p className="font-body text-body-sm text-warning">
            {validation.warning}
          </p>
        ) : !hasValidationError && validation.valid ? (
          <div className="flex items-center gap-gutter-xs font-body text-body-sm text-light-secondary">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Input length and readability checks passed.</span>
          </div>
        ) : null}

        {submitError ? (
          <SectionNotice tone="error" title="Could not complete request analysis">
            {submitError}
          </SectionNotice>
        ) : null}
      </div>
    </div>
  );
}