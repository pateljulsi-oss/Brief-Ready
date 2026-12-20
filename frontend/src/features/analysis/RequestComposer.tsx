import { Loader2, FileText, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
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
  submitError,
  relaxedFont,
}: RequestComposerProps) {
  const [samplesOpen, setSamplesOpen] = useState(false);

  const isOverLimit = validation.characterCount > REQUEST_MAX_CHARS;
  const isNearLimit =
    !isOverLimit && validation.characterCount >= REQUEST_MAX_CHARS * 0.9;
  const canClear = requestText.length > 0 && !isSubmitting;

  const counterColor = isOverLimit
    ? 'text-[#A63D28] font-medium'
    : isNearLimit
      ? 'text-[#B55436] font-medium'
      : 'text-[#66605D]';

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label
            id="project-type-label"
            className="text-[14px] font-medium text-[#292329]"
          >
            Project type
          </label>
          <span className="text-[12.5px] text-[#77716E]">
            Used to tailor scope context once verification connects
          </span>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="project-type-label"
          className="flex flex-wrap gap-2"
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
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? 'border-[#542846] bg-[#542846] text-white'
                    : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#4B4543] hover:border-[#C9B9A6] hover:bg-[#F3ECE1] hover:text-[#292329]'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-[#EDE6DB] pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label
              htmlFor="client-request-textarea"
              className="text-[14px] font-medium text-[#292329]"
            >
              Client project request
            </label>
            {source === 'sample' && requestText.trim().length > 0 ? (
              <p className="mt-0.5 text-[12.5px] text-[#8C5B4A]">
                Loaded from illustrative sample template · Edit freely before saving
              </p>
            ) : null}
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setSamplesOpen((prev) => !prev)}
            aria-expanded={samplesOpen}
            className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-xl border border-[#DFD5C7] bg-[#F7F2E9] px-3.5 py-1.5 text-[13px] font-medium text-[#542846] transition-colors hover:bg-[#EFE7DA] sm:self-auto cursor-pointer disabled:opacity-60"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>{samplesOpen ? 'Hide samples' : 'Load sample request'}</span>
          </button>
        </div>

        {samplesOpen ? (
          <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-4">
            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] font-medium text-[#292329]">
                Sample client inquiries (demo data)
              </p>
              <p className="text-[12px] text-[#77716E]">
                Choose one to populate the editor
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    onLoadSample(sample);
                    setSamplesOpen(false);
                  }}
                  className="flex flex-col items-start gap-1 rounded-xl border border-[#E6DDD0] bg-white p-3.5 text-left transition-colors hover:border-[#C76545] hover:bg-[#FFFBF8] cursor-pointer"
                >
                  <span className="text-[12px] font-medium text-[#8C5B4A]">
                    {sample.projectType}
                  </span>
                  <span className="text-[14px] font-medium text-[#292329]">
                    {sample.label}
                  </span>
                  <span className="text-[12.5px] leading-[1.45] text-[#66605D]">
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
          placeholder="Paste the client's email, inquiry form message, discovery call notes, or project summary here…"
          aria-invalid={showValidationError && !validation.valid}
          aria-describedby="request-helper-row request-validation-msg"
          rows={11}
          className={`w-full resize-y rounded-xl border bg-[#FFFEFC] px-4 py-3.5 leading-[1.65] text-[#292329] placeholder:text-[#968E88] transition-colors focus:border-[#542846] focus:bg-white focus:outline-none disabled:bg-[#F5F0E8] disabled:text-[#66605D] ${
            relaxedFont ? 'text-[16px]' : 'text-[14.5px]'
          } ${
            (showValidationError && !validation.valid) || isOverLimit
              ? 'border-[#C76545]'
              : 'border-[#DDD3C5]'
          }`}
        />

        <div
          id="request-helper-row"
          className="flex flex-col gap-1.5 text-[12.5px] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#77716E]">
            <span className="tabular-nums">
              {validation.wordCount.toLocaleString()}{' '}
              {validation.wordCount === 1 ? 'word' : 'words'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Minimum 30 characters</span>
            <span aria-hidden="true">·</span>
            <span>Stored only in your browser</span>
          </div>

          <p className={`font-mono text-[12.5px] tabular-nums ${counterColor}`}>
            {formatCharacterLimit(validation.characterCount, REQUEST_MAX_CHARS)}
          </p>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DE]">
          <div
            className={`h-full transition-all duration-150 ${
              isOverLimit
                ? 'bg-[#A63D28]'
                : isNearLimit
                  ? 'bg-[#C76545]'
                  : 'bg-[#542846]'
            }`}
            style={{
              width: `${Math.min(
                100,
                (validation.characterCount / REQUEST_MAX_CHARS) * 100
              )}%`,
            }}
          />
        </div>

        <div id="request-validation-msg" className="space-y-2.5 pt-1">
          {(showValidationError && validation.error) || isOverLimit ? (
            <div
              role="alert"
              className="flex items-start gap-2 text-[13.5px] text-[#A63D28]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{validation.error}</span>
            </div>
          ) : validation.warning ? (
            <p className="text-[13.5px] text-[#B55436]">{validation.warning}</p>
          ) : validation.valid ? (
            <div className="flex items-center gap-2 text-[13px] text-[#5C6C4F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Input length and readability checks passed.</span>
            </div>
          ) : null}

          {submitError ? (
            <SectionNotice tone="error" title="Could not save request draft">
              {submitError}
            </SectionNotice>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-[#EDE6DB] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="secondary"
          disabled={!canClear}
          onClick={onClear}
          className="w-full sm:w-auto"
        >
          <Trash2 className="h-4 w-4 text-[#77716E]" aria-hidden="true" />
          <span>Clear request</span>
        </Button>

        <Button
          variant="primary"
          size="lg"
          disabled={isSubmitting || isOverLimit}
          onClick={onSubmit}
          className="w-full sm:w-auto"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Validating &amp; saving…</span>
            </>
          ) : (
            <span>Analyse Request</span>
          )}
        </Button>
      </div>
    </Card>
  );
}
