import { briefReadyApi, BriefReadyApiError } from './apiService';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to manual fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
): boolean {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function downloadPdfFromResponse(
  response: Response,
  fallbackFilename: string
): Promise<boolean> {
  try {
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!contentType.includes('application/pdf')) {
      return false;
    }

    const disposition = response.headers.get('content-disposition') ?? '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match?.[1]?.trim() || fallbackFilename;

    const blob = await response.blob();
    if (blob.size === 0) {
      return false;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

export async function requestBriefPdfExport(
  payload: unknown
): Promise<{ ok: false; message: string } | { ok: true; response: Response }> {
  try {
    const response = await briefReadyApi.exportPdf(payload);
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!contentType.includes('application/pdf')) {
      return {
        ok: false,
        message: 'Backend /export/pdf returned a non-PDF response.',
      };
    }
    return { ok: true, response };
  } catch (error) {
    if (error instanceof BriefReadyApiError && error.code === 'BACKEND_NOT_CONFIGURED') {
      return {
        ok: false,
        message:
          'Server PDF export (/export/pdf) is not connected yet. Use Markdown or plain-text export in the meantime.',
      };
    }
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : 'PDF export could not be completed.',
    };
  }
}

export async function requestChangeRequestPdfExport(
  payload: unknown
): Promise<{ ok: false; message: string } | { ok: true; response: Response }> {
  try {
    const response = await briefReadyApi.exportChangeRequestPdf(payload);
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!contentType.includes('application/pdf')) {
      return {
        ok: false,
        message:
          'Backend /export/change-request/pdf returned a non-PDF response.',
      };
    }
    return { ok: true, response };
  } catch (error) {
    if (error instanceof BriefReadyApiError && error.code === 'BACKEND_NOT_CONFIGURED') {
      return {
        ok: false,
        message:
          'Server PDF export (/export/change-request/pdf) is not connected yet. Configure VITE_API_BASE_URL when the backend is ready.',
      };
    }
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : 'Change request PDF export could not be completed.',
    };
  }
}