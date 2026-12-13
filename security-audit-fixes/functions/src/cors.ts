import type { CallableOptions } from 'firebase-functions/v2/https';

export const ALLOWED_CORS_ORIGINS: string[] = [
  'https://sbkhush.com',
  'https://www.sbkhush.com',
  'https://sbkhush.github.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
];

export const CORS_ALLOW_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
export const CORS_ALLOW_HEADERS = 'Content-Type, Authorization, X-Requested-With';

export const CALLABLE_CORS_OPTIONS: Pick<CallableOptions, 'cors'> = {
  cors: ALLOWED_CORS_ORIGINS,
};

export function withCallableCors<T extends CallableOptions>(
  options?: T
): T & Pick<CallableOptions, 'cors'> {
  return {
    ...(options || ({} as T)),
    cors: ALLOWED_CORS_ORIGINS,
  };
}

export interface CorsResponseLike {
  setHeader(name: string, value: string): unknown;
  status(code: number): CorsResponseLike;
  send(body?: unknown): unknown;
}

export interface CorsRequestLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
}

export function resolveAllowedOrigin(requestOrigin?: string | string[]): string | null {
  const origin = Array.isArray(requestOrigin) ? requestOrigin[0] : requestOrigin;
  if (!origin) return null;
  if (ALLOWED_CORS_ORIGINS.includes(origin)) return origin;
  if (/^https:\/\/[a-z0-9-]+\.ai\.studio$/i.test(origin)) return origin;
  return null;
}

export function applyCorsHeaders(res: CorsResponseLike, requestOrigin?: string | string[]): void {
  const allowedOrigin = resolveAllowedOrigin(requestOrigin);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', CORS_ALLOW_METHODS);
  res.setHeader('Access-Control-Allow-Headers', CORS_ALLOW_HEADERS);
  res.setHeader('Access-Control-Max-Age', '3600');
}

export function handleCorsPreflight(
  req: CorsRequestLike,
  res: CorsResponseLike
): boolean {
  applyCorsHeaders(res, req.headers?.origin);
  if ((req.method || '').toUpperCase() === 'OPTIONS') {
    res.status(204).send('');
    return true;
  }
  return false;
}

export function withCors<
  TReq extends CorsRequestLike,
  TRes extends CorsResponseLike,
>(
  handler: (req: TReq, res: TRes) => unknown | Promise<unknown>
): (req: TReq, res: TRes) => Promise<void> {
  return async (req: TReq, res: TRes) => {
    if (handleCorsPreflight(req, res)) {
      return;
    }
    await handler(req, res);
  };
}
