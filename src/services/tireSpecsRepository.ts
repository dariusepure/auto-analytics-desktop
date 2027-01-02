const AVAILABLE_TIRE_LOGOS = new Set([
  'bridgestone',
  'continental',
  'dunlop',
  'falken',
  'goodyear',
  'hankook',
  'kleber',
  'kumho',
  'michelin',
  'nexen',
  'nokian',
  'pirelli',
  'toyo',
  'uniroyal',
  'vredestein',
  'yokohama',
]);

export function tireBrandSlug(brand: string): string {
  return brand
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function getTireBrandLogoUrl(brand: string): string | null {
  if (!brand.trim() || brand.trim().toLowerCase() === 'other') return null;
  const slug = tireBrandSlug(brand);
  return AVAILABLE_TIRE_LOGOS.has(slug) ? `/tires/logos/${slug}.png` : null;
}

let cachedBrands: string[] | null = null;
let brandsPromise: Promise<string[]> | null = null;

function formatBrandName(slug: string): string {
  return slug
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function getTireBrands(): Promise<string[]> {
  if (cachedBrands) return cachedBrands;
  if (brandsPromise) return brandsPromise;

  brandsPromise = fetch('/tires/index.json')
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => {
      const names =
        data && typeof data === 'object'
          ? Object.keys(data).map(formatBrandName).sort((a, b) => a.localeCompare(b))
          : [];
      cachedBrands = names;
      return names;
    })
    .catch(() => {
      cachedBrands = [];
      return [];
    });

  return brandsPromise;
}
