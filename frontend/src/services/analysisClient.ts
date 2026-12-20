import {
  PROJECT_TYPES,
  type BackendAnalyzeResponse,
  type LocalAnalysisSession,
  type ProjectType,
} from '../types';
import { isPlainObject, safeParseJson } from '../utils/apiResponseGuard';
import { createLocalId } from '../utils/id';
import { deriveSessionTitle, validateClientRequest } from '../utils/validation';
import { briefReadyApi } from './apiService';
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

function isValidBackendAnalyzeResponse(data: unknown): data is BackendAnalyzeResponse {
  return (
    isPlainObject(data) &&
    (data.analysisMode === 'ai_verified' || data.analysisMode === 'rules_only_fallback') &&
    Array.isArray(data.findings) &&
    Array.isArray(data.vagueTerms) &&
    Array.isArray(data.missingDecisions) &&
    isPlainObject(data.briefFields) &&
    Array.isArray(data.checklist) &&
    Array.isArray(data.clarifications)
  );
}

async function consumeNdjsonAnalyzeStream(
  response: Response,
  onProgress?: (message: string) => void
): Promise<BackendAnalyzeResponse> {
  if (!response.body) {
    throw new Error('Streaming body was unavailable.');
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
        const parsed = safeParseJson(line);
        if (parsed.ok && isPlainObject(parsed.data)) {
          if (parsed.data.event === 'progress' && typeof parsed.data.message === 'string') {
            onProgress?.(parsed.data.message);
          } else if (parsed.data.event === 'error') {
            throw new Error(
              typeof parsed.data.message === 'string'
                ? parsed.data.message
                : 'Streaming analysis reported an error.'
            );
          } else if (
            parsed.data.event === 'complete' &&
            isValidBackendAnalyzeResponse(parsed.data.result)
          ) {
            finalResult = parsed.data.result;
          }
        }
      }
      newlineIdx = buffer.indexOf('\n');
    }
  }

  if (buffer.trim()) {
    const parsed = safeParseJson(buffer.trim());
    if (
      parsed.ok &&
      isPlainObject(parsed.data) &&
      parsed.data.event === 'complete' &&
      isValidBackendAnalyzeResponse(parsed.data.result)
    ) {
      finalResult = parsed.data.result;
    }
  }

  if (!finalResult) {
    throw new Error('Stream ended before a verified analysis result was received.');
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
    throw new Error(validation.error ?? 'The client request could not be validated.');
  }

  if (!briefReadyApi.isConfigured()) {
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 650);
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
    analysis = await consumeNdjsonAnalyzeStream(streamRes, onProgress);
  } catch (streamErr) {
    // If stream parsing failed mid-flight due to network/proxy buffering, try standard POST /analyze
    onProgress?.('Completing standard analysis request...');
    const res = await briefReadyApi.analyze({
      requestText: payload.requestText,
      projectType: payload.projectType,
      source: payload.source,
    });
    const rawText = await res.text();
    const parsed = safeParseJson(rawText);
    if (!parsed.ok || !isValidBackendAnalyzeResponse(parsed.data)) {
      throw streamErr instanceof Error
        ? streamErr
        : new Error('Backend returned an unexpected analysis format.');
    }
    analysis = parsed.data;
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