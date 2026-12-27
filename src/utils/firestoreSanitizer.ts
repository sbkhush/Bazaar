/**
 * Reusable Firestore payload sanitization & validation utilities.
 *
 * Firestore rejects `undefined` anywhere inside document data (top-level fields,
 * nested plain objects, and array elements), while preserving `null`, empty
 * strings, `0`, `false`, `Date`, and Firestore sentinel/value class instances
 * (`Timestamp`, `GeoPoint`, `DocumentReference`, `FieldValue`, etc.).
 */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return false;
  if (value instanceof Date) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips `undefined` values from plain objects and arrays while
 * preserving `null`, primitives, `Date`, and non-plain objects (such as
 * Firestore `Timestamp`, `FieldValue`, `GeoPoint`, and `DocumentReference`).
 *
 * Uses a WeakMap so shared object references (DAGs) return their cleaned
 * clone rather than leaking an uncleaned original reference, and circular
 * references safely return their in-progress cleaned target.
 */
export function cleanFirestoreData<T>(
  value: T,
  seen: WeakMap<object, unknown> = new WeakMap()
): T {
  if (value === undefined || value === null || typeof value !== 'object') {
    return value;
  }

  if (value instanceof Date) {
    return value;
  }

  if (seen.has(value)) {
    return seen.get(value) as T;
  }

  if (Array.isArray(value)) {
    const cleanedArray: unknown[] = [];
    seen.set(value, cleanedArray);
    for (const item of value) {
      if (item === undefined) continue;
      cleanedArray.push(cleanFirestoreData(item, seen));
    }
    return cleanedArray as unknown as T;
  }

  if (!isPlainObject(value)) {
    // Preserve Firestore sentinels and SDK class instances (Timestamp, FieldValue, etc.)
    return value;
  }

  const cleanedObj: Record<string, unknown> = {};
  seen.set(value, cleanedObj);
  for (const [key, entryValue] of Object.entries(value)) {
    if (entryValue === undefined) continue;
    cleanedObj[key] = cleanFirestoreData(entryValue, seen);
  }
  return cleanedObj as T;
}

/**
 * Returns dot/bracket paths for any `undefined` value found anywhere inside
 * plain objects or arrays. Used as a pre-write guard before Firestore writes.
 */
export function findUndefinedFirestorePaths(
  value: unknown,
  path = '',
  seen: WeakSet<object> = new WeakSet()
): string[] {
  if (value === undefined) {
    return [path || 'root'];
  }
  if (value === null || typeof value !== 'object' || value instanceof Date) {
    return [];
  }
  if (seen.has(value)) {
    return [];
  }
  seen.add(value);

  const issues: string[] = [];
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const itemPath = path ? `${path}[${i}]` : `[${i}]`;
      issues.push(...findUndefinedFirestorePaths(value[i], itemPath, seen));
    }
    return issues;
  }

  if (!isPlainObject(value)) {
    return [];
  }

  for (const [key, entryValue] of Object.entries(value)) {
    const entryPath = path ? `${path}.${key}` : key;
    if (entryValue === undefined) {
      issues.push(entryPath);
    } else {
      issues.push(...findUndefinedFirestorePaths(entryValue, entryPath, seen));
    }
  }
  return issues;
}

/**
 * Validates that a Firestore write payload contains zero `undefined` values.
 * Throws a clear error identifying offending field paths and document path.
 */
export function assertFirestorePayloadValid(payload: unknown, documentPath: string): void {
  const issues = findUndefinedFirestorePaths(payload);
  if (issues.length > 0) {
    throw new Error(
      `Invalid Firestore payload for ${documentPath}: unsupported undefined value(s) at ${issues.join(', ')}`
    );
  }
}

/**
 * Trims an optional string and returns `undefined` when absent or whitespace-only
 * so callers can omit the field cleanly instead of storing misleading placeholders.
 */
export function optionalTrimmedString(value: unknown, maxLength?: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return typeof maxLength === 'number' && maxLength > 0 ? trimmed.slice(0, maxLength) : trimmed;
}
