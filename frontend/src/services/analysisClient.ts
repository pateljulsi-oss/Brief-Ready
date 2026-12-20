import { PROJECT_TYPES, type LocalAnalysisSession, type ProjectType } from '../types';
import { createLocalId } from '../utils/id';
import { deriveSessionTitle, validateClientRequest } from '../utils/validation';

export interface SubmitRequestPayload {
  projectType: ProjectType;
  requestText: string;
  source: 'user' | 'sample';
}

export interface SubmitRequestResponse {
  session: LocalAnalysisSession;
  backendConnected: false;
  message: string;
}

/**
 * Part 1/2 Frontend-Only Client Stub.
 *
 * No backend, Python verifier, database, or Gemini API calls are executed here.
 * This validates the request locally, pauses briefly to exercise loading/disabled UI states,
 * and returns a local draft session marked as awaiting backend verification.
 */
export async function submitRequestDraft(
  payload: SubmitRequestPayload
): Promise<SubmitRequestResponse> {
  if (!PROJECT_TYPES.includes(payload.projectType)) {
    throw new Error('Please select a valid project type before continuing.');
  }
  const validation = validateClientRequest(payload.requestText);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'The client request could not be validated.');
  }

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
      'Request validated and saved to local browser history. Live AI extraction and Python evidence verification will connect in Part 2.',
  };
}
