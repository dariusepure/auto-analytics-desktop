const AVAILABLE_BRANDS = new Set([
  'abarth',
  'acura',
  'alfa_romeo',
  'alpine',
  'aston_martin',
  'audi',
  'bentley',
  'bmw',
  'bugatti',
  'buick',
  'byd',
  'cadillac',
  'caterham',
  'chevrolet',
  'chrysler',
  'citroen',
  'cupra',
  'dacia',
  'daewoo',
  'daihatsu',
  'dodge',
  'ds',
  'ferrari',
  'fiat',
  'ford',
  'genesis',
  'gmc',
  'honda',
  'hummer',
  'hyundai',
  'infiniti',
  'isuzu',
  'jaguar',
  'jeep',
  'kia',
  'koenigsegg',
  'lada',
  'lamborghini',
  'lancia',
  'land_rover',
  'lexus',
  'lincoln',
  'lotus',
  'lucid',
  'maserati',
  'maybach',
  'mazda',
  'mclaren',
  'mercedes_benz',
  'mg',
  'mini',
  'mitsubishi',
  'morgan',
  'moskvitch',
  'nissan',
  'opel',
  'pagani',
  'peugeot',
  'polestar',
  'porsche',
  'ram',
  'renault',
  'rimac',
  'rolls_royce',
  'rover',
  'saab',
  'seat',
  'skoda',
  'smart',
  'ssangyong',
  'subaru',
  'suzuki',
  'tesla',
  'toyota',
  'trabant',
  'triumph',
  'tvr',
  'vauxhall',
  'volkswagen',
  'volvo',
  'wartburg',
]);

const BRAND_ALIASES: Record<string, string> = {
  vw: 'volkswagen',
  mercedes: 'mercedes_benz',
  'mercedes-benz': 'mercedes_benz',
  alfa: 'alfa_romeo',
  'land-rover': 'land_rover',
  'rolls-royce': 'rolls_royce',
  'aston-martin': 'aston_martin',
};

/**
 * Resolves a car make string (e.g. "Volkswagen", "Citroën", "Mercedes-Benz")
 * to its corresponding brand logo path under `/cars/logos/<slug>.png`, or `null`.
 */
export function getBrandLogoUrl(make: string): string | null {
  const trimmed = make.trim();
  if (!trimmed) return null;

  const normalized = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');

  const slug = BRAND_ALIASES[normalized] ?? normalized;
  if (AVAILABLE_BRANDS.has(slug)) {
    return `/cars/logos/${slug}.png`;
  }
  return null;
}
