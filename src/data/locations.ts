import {
  ALL_PAKISTAN_LOCATION_NODES,
  ALL_PAKISTAN_PROVINCES,
} from './pakistanHierarchy';

export interface PakistanLocation {
  city: string;
  district: string;
  province: string;
  country: 'Pakistan';
}

const PROVINCE_SHORT_MAP = new Map<string, string>(
  ALL_PAKISTAN_PROVINCES.map((p) => [p.slug, p.shortProvinceCode])
);

const CLEAN_CITY_NAME = (nameEn: string): string => {
  // Keep primary canonical display name clean for dropdown & legacy Shop.city matching
  if (nameEn === 'Mingora (Swat)') return 'Mingora';
  return nameEn;
};

export const PAKISTAN_LOCATIONS: PakistanLocation[] = ALL_PAKISTAN_LOCATION_NODES.map((node) => ({
  city: CLEAN_CITY_NAME(node.nameEn),
  district: node.districtName,
  province: PROVINCE_SHORT_MAP.get(node.provinceSlug) || node.provinceName,
  country: 'Pakistan' as const,
}));

export const PAKISTAN_CITY_NAMES: string[] = PAKISTAN_LOCATIONS.map((loc) => loc.city);

export function getPakistanLocation(city?: string): PakistanLocation | undefined {
  const clean = String(city || '').trim().toLowerCase();
  if (!clean) return undefined;
  return PAKISTAN_LOCATIONS.find((loc) => loc.city.toLowerCase() === clean);
}

export function isKnownPakistanCity(city?: string): boolean {
  return Boolean(getPakistanLocation(city));
}

export function searchPakistanLocations(query: string): PakistanLocation[] {
  const clean = String(query || '').trim().toLowerCase();
  if (!clean) return PAKISTAN_LOCATIONS;
  return PAKISTAN_LOCATIONS.filter(
    (loc) =>
      loc.city.toLowerCase().includes(clean) ||
      loc.district.toLowerCase().includes(clean) ||
      loc.province.toLowerCase().includes(clean)
  );
}
