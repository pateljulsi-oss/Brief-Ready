/**
 * Defensive runtime guards for future backend API boundary validation (PDF p. 19).
 * Intentionally does NOT assume unconfirmed Pydantic/OpenAPI response schemas.
 */

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function safeParseJson(
  rawText: string
): { ok: true; data: unknown } | { ok: false; error: string } {
  if (!rawText.trim()) {
    return { ok: false, error: 'Backend returned an empty response body.' };
  }
  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      error: 'Backend returned malformed JSON that could not be parsed safely.',
    };
  }
}

export function validateExternalApiUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim()) {
    return payload.trim();
  }
  if (isPlainObject(payload)) {
    const candidate = payload.detail ?? payload.message ?? payload.error;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
    if (isPlainObject(candidate) && typeof candidate.message === 'string' && candidate.message.trim()) {
      return candidate.message.trim();
    }
  }
  return fallback;
}
