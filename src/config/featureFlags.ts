/**
 * Central platform feature flags.
 *
 * Real Estate remains disabled in public navigation, registration, marketplace,
 * sitemap, and active dashboards until the full end-to-end Firebase Emulator
 * lifecycle (create -> upload -> moderation -> approve -> publish -> inquiry)
 * is verified in production. Existing code, routes, records, and Firestore
 * security rules are preserved intact.
 */
function readBooleanEnv(key: string, fallback: boolean): boolean {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const raw = env?.[key];
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
      if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
  } catch {
    // Node/CLI scripts without Vite import.meta.env
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    const normalized = process.env[key]!.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  return fallback;
}

export const FEATURE_FLAGS = {
  REAL_ESTATE_ENABLED: readBooleanEnv('VITE_ENABLE_REAL_ESTATE', false),
} as const;

export function isRealEstateEnabled(): boolean {
  return FEATURE_FLAGS.REAL_ESTATE_ENABLED;
}
