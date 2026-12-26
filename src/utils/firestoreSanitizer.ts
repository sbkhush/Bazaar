/**
 * Reusable Firestore payload sanitization utilities.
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
 */
export function cleanFirestoreData<T>(value: T, seen = new WeakSet<object>()): T {
  if (value === undefined || value === null || typeof value !== 'object') {
    return value;
  }

  if (value instanceof Date) {
    return value;
  }

  if (seen.has(value as object)) {
    return value;
  }

  if (Array.isArray(value)) {
    seen.add(value);
    const cleanedArray: unknown[] = [];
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

  seen.add(value);
  const cleanedObj: Record<string, unknown> = {};
  for (const [key, entryValue] of Object.entries(value)) {
    if (entryValue === undefined) continue;
    cleanedObj[key] = cleanFirestoreData(entryValue, seen);
  }
  return cleanedObj as T;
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
