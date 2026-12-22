/**
 * Replaceable frontend API endpoint contract definitions for BriefReady.
 * Configure VITE_API_BASE_URL in frontend/.env to point to the FastAPI backend.
 */

export const API_ENDPOINTS = {
  health: { method: 'GET', path: '/health' },
  analyze: { method: 'POST', path: '/analyze' },
  analyzeStream: { method: 'POST', path: '/analyze/stream' },
  clarifyEvaluate: { method: 'POST', path: '/clarify/evaluate' },
  scopeCompare: { method: 'POST', path: '/scope/compare' },
  exportPdf: { method: 'POST', path: '/export/pdf' },
  exportChangeRequestPdf: {
    method: 'POST',
    path: '/export/change-request/pdf',
  },
} as const;

export type ApiEndpointKey = keyof typeof API_ENDPOINTS;

export interface ApiCallOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiServiceErrorShape {
  code:
    | 'BACKEND_NOT_CONFIGURED'
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'ABORTED'
    | 'HTTP_ERROR'
    | 'INVALID_RESPONSE';
  message: string;
  endpoint: string;
  status?: number;
}