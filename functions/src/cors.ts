import type { CallableOptions } from 'firebase-functions/v2/https';

export const CORS_ALLOW_ORIGIN = '*' as const;
export const CORS_ALLOW_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
export const CORS_ALLOW_HEADERS = 'Content-Type, Authorization, X-Requested-With';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': CORS_ALLOW_ORIGIN,
  'Access-Control-Allow-Methods': CORS_ALLOW_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
  'Access-Control-Max-Age': '3600',
};

export const CALLABLE_CORS_OPTIONS: Pick<CallableOptions, 'cors'> = {
  cors: CORS_ALLOW_ORIGIN,
};

export function withCallableCors<T extends CallableOptions>(
  options?: T
): T & Pick<CallableOptions, 'cors'> {
  return {
    ...(options || ({} as T)),
    cors: CORS_ALLOW_ORIGIN,
  };
}

export interface CorsResponseLike {
  setHeader(name: string, value: string): unknown;
  status(code: number): CorsResponseLike;
  send(body?: unknown): unknown;
}

export interface CorsRequestLike {
  method?: string;
}

export function applyCorsHeaders(res: CorsResponseLike): void {
  Object.entries(CORS_HEADERS).forEach(([key, value]) => {
    res.setHeader(key, value);
  });
}

export function handleCorsPreflight(
  req: CorsRequestLike,
  res: CorsResponseLike
): boolean {
  applyCorsHeaders(res);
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
