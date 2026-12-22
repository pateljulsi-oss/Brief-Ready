import {
  PROJECT_TYPES,
  type BackendAnalyzeResponse,
  type LocalAnalysisSession,
  type ProjectType,
} from '../types';
import { API_ENDPOINTS } from '../types/api';
import { isPlainObject, safeParseJson } from '../utils/apiResponseGuard';
import { validateApiAnalyzeResponse } from '../utils/domainValidators';
import { createLocalId } from '../utils/id';
import { deriveSessionTitle, validateClientRequest } from '../utils/validation';
import { briefReadyApi, BriefReadyApiError } from './apiService';
import {
  saveChecklist,
  saveClarifications,
  saveEditableBrief,
} from './storageService';

export interface SubmitRequestPayload {
  projectType: ProjectType;
  requestText: string;
  source: 'user' | 'sample';
}

export interface SubmitRequestResponse {
  session: LocalAnalysisSession;
  backendConnected: boolean;
  analysis?: BackendAnalyzeResponse;
  message: string;
}

function processNdjsonStreamLine(
  line: string,
  sourceText: string,
  onProgress?: (message: string) => void
): BackendAnalyzeResponse | null {
  const parsed = safeParseJson(line);
  if (!parsed.ok) {
    throw new BriefReadyApiError({
      code: 'INVALID_RESPONSE',
      endpoint: API_ENDPOINTS.analyzeStream.path,
      message: parsed.error,
    });
  }
  if (!isPlainObject(parsed.data) || typeof parsed.data.event !== 'string') {
    throw new BriefReadyApiError({
      code: 'INVALID_RESPONSE',
      endpoint: API_ENDPOINTS.analyzeStream.path,
      message: 'Backend stream emitted an unrecognised event object.',
    });
  }

  if (parsed.data.event === 'progress') {
    if (typeof parsed.data.message === 'string') {
      onProgress?.(parsed.data.message);
    }
    return null;
  }

  if (parsed.data.event === 'error') {
    throw new BriefReadyApiError({
      code: 'HTTP_ERROR',
      endpoint: API_ENDPOINTS.analyzeStream.path,
      message:
        typeof parsed.data.message === 'string' && parsed.data.message.trim()
          ? parsed.data.message
          : 'Streaming analysis reported an error.',
    });
  }

  if (parsed.data.event === 'complete') {
    const validated = validateApiAnalyzeResponse(parsed.data.result, sourceText);
    if (!validated.ok) {
      throw new BriefReadyApiError({
        code: 'INVALID_RESPONSE',
        endpoint: API_ENDPOINTS.analyzeStream.path,
        message: validated.error,
      });
    }
    return validated.data;
  }

  return null;
}

async function consumeNdjsonAnalyzeStream(
  response: Response,
  sourceText: string,
  onProgress?: (message: string) => void
): Promise<BackendAnalyzeResponse> {
  if (!response.body) {
    throw new BriefReadyApiError({
      code: 'INVALID_RESPONSE',
      endpoint: API_ENDPOINTS.analyzeStream.path,
      message: 'Streaming response body was unavailable.',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: BackendAnalyzeResponse | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIdx = buffer.indexOf('\n');
    while (newlineIdx !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (line) {
        const maybeComplete = processNdjsonStreamLine(
          line,
          sourceText,
          onProgress
        );
        if (maybeComplete) {
          finalResult = maybeComplete;
        }
      }
      newlineIdx = buffer.indexOf('\n');
    }
  }

  if (buffer.trim()) {
    const maybeComplete = processNdjsonStreamLine(
      buffer.trim(),
      sourceText,
      onProgress
    );
    if (maybeComplete) {
      finalResult = maybeComplete;
    }
  }

  if (!finalResult) {
    throw new BriefReadyApiError({
      code: 'INVALID_RESPONSE',
      endpoint: API_ENDPOINTS.analyzeStream.path,
      message:
        'Analysis stream ended before a verified analysis result was received.',
    });
  }
  return finalResult;
}

/**
 * Uses the live backend (/analyze/stream with /analyze fallback) when VITE_API_BASE_URL
 * is configured; otherwise falls back cleanly to local draft persistence.
 */
export async function submitRequestDraft(
  payload: SubmitRequestPayload,
  onProgress?: (message: string) => void
): Promise<SubmitRequestResponse> {
  if (!PROJECT_TYPES.includes(payload.projectType)) {
    throw new Error('Please select a valid project type before continuing.');
  }
  const validation = validateClientRequest(payload.requestText);
  if (!validation.valid) {
    throw new Error(
      validation.error ?? 'The client request could not be validated.'
    );
  }

  if (!briefReadyApi.isConfigured()) {
    await new Promise<void>((resolve) => {
      globalThis.setTimeout(resolve, 650);
    });

    const now = new Date().toISOString();
    const session: LocalAnalysisSession = {
      id: createLocalId('sess'),
      title: deriveSessionTitle(payload.requestText, payload.projectType),
      projectType: payload.projectType,
      requestText: payload.requestText,
      characterCount: validation.characterCount,
      wordCount: validation.wordCount,
      createdAt: now,
      updatedAt: now,
      status: 'awaiting_backend',
      source: payload.source,
    };

    return {
      session,
      backendConnected: false,
      message:
        'Request validated and saved to local browser history. Live AI extraction and Python evidence verification will connect once VITE_API_BASE_URL is configured.',
    };
  }

  let analysis: BackendAnalyzeResponse;
  try {
    const streamRes = await briefReadyApi.analyzeStream({
      requestText: payload.requestText,
      projectType: payload.projectType,
      source: payload.source,
    });
    analysis = await consumeNdjsonAnalyzeStream(
      streamRes,
      payload.requestText,
      onProgress
    );
  } catch (streamErr) {
    // Do not retry 4xx validation/rate-limit/abort errors with a duplicate request
    if (
      streamErr instanceof BriefReadyApiError &&
      (streamErr.code === 'ABORTED' ||
        streamErr.code === 'BACKEND_NOT_CONFIGURED' ||
        (streamErr.status !== undefined &&
          streamErr.status >= 400 &&
          streamErr.status < 500 &&
          streamErr.status !== 404 &&
          streamErr.status !== 405))
    ) {
      throw streamErr;
    }

    onProgress?.('Completing standard analysis request...');
    const res = await briefReadyApi.analyze({
      requestText: payload.requestText,
      projectType: payload.projectType,
      source: payload.source,
    });
    const rawText = await res.text();
    const parsed = safeParseJson(rawText);
    if (!parsed.ok) {
      throw new BriefReadyApiError({
        code: 'INVALID_RESPONSE',
        endpoint: API_ENDPOINTS.analyze.path,
        message: parsed.error,
      });
    }
    const validated = validateApiAnalyzeResponse(parsed.data, payload.requestText);
    if (!validated.ok) {
      throw new BriefReadyApiError({
        code: 'INVALID_RESPONSE',
        endpoint: API_ENDPOINTS.analyze.path,
        message: validated.error,
      });
    }
    analysis = validated.data;
  }

  // Persist confirmed-only brief, deliverables checklist, and prioritised clarifications locally
  try {
    saveEditableBrief(analysis.briefFields);
    saveChecklist(analysis.checklist);
    saveClarifications(analysis.clarifications);
  } catch {
    // Non-fatal if browser storage is restricted
  }

  const now = new Date().toISOString();
  const isFallback = analysis.analysisMode === 'rules_only_fallback';
  const session: LocalAnalysisSession = {
    id: createLocalId('sess'),
    title: deriveSessionTitle(payload.requestText, analysis.projectType),
    projectType: analysis.projectType,
    requestText: payload.requestText,
    characterCount: validation.characterCount,
    wordCount: validation.wordCount,
    createdAt: now,
    updatedAt: now,
    status: isFallback ? 'rules_fallback' : 'analysed_backend',
    source: payload.source,
    analysis,
  };

  return {
    session,
    backendConnected: true,
    analysis,
    message: isFallback
      ? analysis.fallbackReason ??
        'AI extraction was unavailable; deterministic Python rules-only checks ran instead.'
      : 'Analysis complete: Gemini extracted candidates and Python verified quotations against your source text.',
  };
}