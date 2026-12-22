import {
  API_ENDPOINTS,
  type ApiCallOptions,
  type ApiServiceErrorShape,
} from '../types/api';
import {
  extractErrorMessage,
  safeParseJson,
  validateExternalApiUrl,
} from '../utils/apiResponseGuard';

export class BriefReadyApiError extends Error implements ApiServiceErrorShape {
  code: ApiServiceErrorShape['code'];
  endpoint: string;
  status?: number;

  constructor(details: ApiServiceErrorShape) {
    super(details.message);
    this.name = 'BriefReadyApiError';
    this.code = details.code;
    this.endpoint = details.endpoint;
    this.status = details.status;
  }
}

export function getApiBaseUrl(): string {
  const viteConfigured = import.meta.env?.VITE_API_BASE_URL;
  const nodeConfigured =
    typeof process !== 'undefined' ? process.env?.VITE_API_BASE_URL : undefined;
  const configured = viteConfigured ?? nodeConfigured;
  if (typeof configured !== 'string') return '';
  const trimmed = configured.trim().replace(/\/+$/, '');
  return validateExternalApiUrl(trimmed) ? trimmed : '';
}

export function isBackendConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

function requireBaseUrl(endpointPath: string): string {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new BriefReadyApiError({
      code: 'BACKEND_NOT_CONFIGURED',
      endpoint: endpointPath,
      message:
        'Backend API URL is missing or invalid (set VITE_API_BASE_URL to an http:// or https:// URL).',
    });
  }
  return baseUrl;
}

const DEFAULT_TIMEOUT_MS = 30_000;

async function performRequest(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
  options?: ApiCallOptions
): Promise<Response> {
  const baseUrl = requireBaseUrl(path);
  const url = `${baseUrl}${path}`;
  const controller = new AbortController();
  let timedOut = false;

  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId =
    timeoutMs > 0
      ? globalThis.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : undefined;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      if (timeoutId !== undefined) globalThis.clearTimeout(timeoutId);
      throw new BriefReadyApiError({
        code: 'ABORTED',
        endpoint: path,
        message: `Request to ${path} was cancelled.`,
      });
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        ...options?.headers,
      },
      body: method === 'POST' && body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const fallbackMsg = `Backend request to ${path} failed with status ${response.status}.`;
      let errorMsg = fallbackMsg;
      try {
        const rawErrorText = await response.text();
        const parsed = safeParseJson(rawErrorText);
        if (parsed.ok) {
          errorMsg = extractErrorMessage(parsed.data, fallbackMsg);
        }
      } catch {
        // Keep fallbackMsg if response text cannot be read
      }

      throw new BriefReadyApiError({
        code: 'HTTP_ERROR',
        endpoint: path,
        status: response.status,
        message: errorMsg,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof BriefReadyApiError) {
      throw error;
    }
    if (timedOut) {
      throw new BriefReadyApiError({
        code: 'TIMEOUT',
        endpoint: path,
        message: `Backend request to ${path} timed out after ${Math.round(
          timeoutMs / 1000
        )} seconds.`,
      });
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new BriefReadyApiError({
        code: 'ABORTED',
        endpoint: path,
        message: `Request to ${path} was cancelled.`,
      });
    }
    throw new BriefReadyApiError({
      code: 'NETWORK_ERROR',
      endpoint: path,
      message:
        error instanceof Error
          ? `Could not reach ${path}: ${error.message}`
          : `Could not reach ${path}.`,
    });
  } finally {
    if (timeoutId !== undefined) globalThis.clearTimeout(timeoutId);
    options?.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export const briefReadyApi = {
  isConfigured: isBackendConfigured,
  getBaseUrl: getApiBaseUrl,

  async getHealth(options?: ApiCallOptions): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.health.method,
      API_ENDPOINTS.health.path,
      undefined,
      options
    );
  },

  async analyze(payload: unknown, options?: ApiCallOptions): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.analyze.method,
      API_ENDPOINTS.analyze.path,
      payload,
      options
    );
  },

  async analyzeStream(payload: unknown, options?: ApiCallOptions): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.analyzeStream.method,
      API_ENDPOINTS.analyzeStream.path,
      payload,
      options
    );
  },

  async clarifyEvaluate(
    payload: unknown,
    options?: ApiCallOptions
  ): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.clarifyEvaluate.method,
      API_ENDPOINTS.clarifyEvaluate.path,
      payload,
      options
    );
  },

  async scopeCompare(payload: unknown, options?: ApiCallOptions): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.scopeCompare.method,
      API_ENDPOINTS.scopeCompare.path,
      payload,
      options
    );
  },

  async exportPdf(payload: unknown, options?: ApiCallOptions): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.exportPdf.method,
      API_ENDPOINTS.exportPdf.path,
      payload,
      options
    );
  },

  async exportChangeRequestPdf(
    payload: unknown,
    options?: ApiCallOptions
  ): Promise<Response> {
    return performRequest(
      API_ENDPOINTS.exportChangeRequestPdf.method,
      API_ENDPOINTS.exportChangeRequestPdf.path,
      payload,
      options
    );
  },
};