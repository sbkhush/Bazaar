const rawBase =
  typeof import.meta !== 'undefined' && import.meta.env
    ? String(import.meta.env.VITE_API_BASE_URL || '').trim()
    : '';

export interface ParsedApiBaseUrl {
  url: string;
  warning?: string;
}

/**
 * Strictly validates an optional external API base URL.
 * Prevents accidentally treating shell/CLI commands (e.g. "firebase functions:secrets:set ..."),
 * placeholders, or relative strings as fetch prefixes resolved against routes like /r/:slug/t/:table.
 */
export function parseValidApiBaseUrl(raw?: string): ParsedApiBaseUrl {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { url: '' };

  if (/\s/.test(trimmed) || /^(firebase|gcloud|npm|npx|node|curl|export)\b/i.test(trimmed) || trimmed.includes('--project')) {
    return {
      url: '',
      warning:
        'VITE_API_BASE_URL looks like a command or contains whitespace and was ignored. Falling back to same-origin /api or authorized Firestore workflows.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      url: '',
      warning:
        'VITE_API_BASE_URL is not a valid absolute http(s) URL and was ignored. Falling back to same-origin /api or authorized Firestore workflows.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      url: '',
      warning: `VITE_API_BASE_URL protocol "${parsed.protocol}" is unsupported and was ignored.`,
    };
  }

  if (!parsed.hostname) {
    return {
      url: '',
      warning: 'VITE_API_BASE_URL is missing a hostname and was ignored.',
    };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const normalized = `${parsed.origin}${cleanPath === '/' ? '' : cleanPath}`;
  return { url: normalized };
}

const parsedApiBase = parseValidApiBaseUrl(rawBase);
const normalizedApiBaseUrl = parsedApiBase.url;

let warnedMalformedBase = false;
if (parsedApiBase.warning && !warnedMalformedBase && typeof console !== 'undefined') {
  warnedMalformedBase = true;
  console.warn(`[API Config] ${parsedApiBase.warning}`);
}

export function getApiBaseUrl(): string {
  return normalizedApiBaseUrl;
}

export function getApiBaseUrlWarning(): string | undefined {
  return parsedApiBase.warning;
}

export function isExternalApiConfigured(): boolean {
  return Boolean(normalizedApiBaseUrl);
}

export function isStaticPagesHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.github.io');
}

export function buildApiUrl(path: string, baseOverride?: string): string {
  const cleanPath = String(path || '').trim();
  const base = baseOverride !== undefined ? parseValidApiBaseUrl(baseOverride).url : normalizedApiBaseUrl;
  if (!cleanPath) return base || '';
  if (/^https?:\/\//i.test(cleanPath)) return cleanPath;
  const normalizedPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  if (!base) return normalizedPath;
  return `${base}${normalizedPath}`;
}

export class ApiClientError extends Error {
  status: number;
  isUnconfiguredBackend: boolean;

  constructor(message: string, status = 0, isUnconfiguredBackend = false) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.isUnconfiguredBackend = isUnconfiguredBackend;
  }
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const cleanPath = String(path || '').trim();
  if (isStaticPagesHost() && !isExternalApiConfigured() && !/^https?:\/\//i.test(cleanPath)) {
    throw new ApiClientError(
      'Dedicated Express API server is not configured for this static host (VITE_API_BASE_URL is empty or invalid).',
      405,
      true
    );
  }

  const targetUrl = buildApiUrl(path);
  const response = await fetch(targetUrl, init);
  const contentType = String(response.headers.get('content-type') || '').toLowerCase();

  // Static SPA hosts (GitHub Pages, Cloud Run static previews, custom domains) return index.html / 404.html for unmatched /api/* paths
  if (contentType.includes('text/html') && !normalizedApiBaseUrl) {
    throw new ApiClientError(
      'Dedicated Express API server is not configured for this static host (HTML fallback received for /api route).',
      response.status || 404,
      true
    );
  }

  return response;
}
