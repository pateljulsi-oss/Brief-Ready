import {
  REQUEST_MAX_CHARS,
  REQUEST_MIN_CHARS,
  type ValidationResult,
} from '../types';

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function validateClientRequest(text: string): ValidationResult {
  const characterCount = text.length;
  const trimmed = text.trim();
  const wordCount = countWords(text);

  if (!trimmed) {
    return {
      valid: false,
      error: 'Please paste or write a client project request before continuing.',
      warning: null,
      characterCount,
      wordCount,
    };
  }

  if (characterCount > REQUEST_MAX_CHARS) {
    return {
      valid: false,
      error: `This request exceeds the ${REQUEST_MAX_CHARS.toLocaleString()}-character limit by ${(
        characterCount - REQUEST_MAX_CHARS
      ).toLocaleString()} characters.`,
      warning: null,
      characterCount,
      wordCount,
    };
  }

  if (trimmed.length < REQUEST_MIN_CHARS) {
    return {
      valid: false,
      error: `Please include at least ${REQUEST_MIN_CHARS} characters so there is enough context to review.`,
      warning: null,
      characterCount,
      wordCount,
    };
  }

  const hasAlphanumericWords = /[a-zA-Z0-9]{2,}/.test(trimmed);
  if (!hasAlphanumericWords) {
    return {
      valid: false,
      error: 'Please enter readable project text rather than punctuation or symbols only.',
      warning: null,
      characterCount,
      wordCount,
    };
  }

  const warning =
    characterCount >= REQUEST_MAX_CHARS * 0.9
      ? `You are approaching the ${REQUEST_MAX_CHARS.toLocaleString()}-character limit (${(
          REQUEST_MAX_CHARS - characterCount
        ).toLocaleString()} remaining).`
      : null;

  return {
    valid: true,
    error: null,
    warning,
    characterCount,
    wordCount,
  };
}

export function deriveSessionTitle(text: string, fallbackType: string): string {
  const firstMeaningfulLine = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 6);

  if (!firstMeaningfulLine) {
    return `${fallbackType} request`;
  }

  const cleaned = firstMeaningfulLine
    .replace(/^(subject|hi|hello|dear|re)\s*[:,-]?\s*/i, '')
    .trim();

  const candidate = cleaned.length >= 6 ? cleaned : firstMeaningfulLine;
  if (candidate.length <= 58) {
    return candidate;
  }

  return `${candidate.slice(0, 55).trimEnd()}…`;
}
