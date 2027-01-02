import { invoke } from '@tauri-apps/api/core';
import { CAR_BRANDS } from '../data/carOptions';
import { getModelsForBrand as getStaticModelsForBrand } from '../data/carModels';
import { CarEquipment } from '../models/Car';

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export interface CarDimensions {
  length: string;
  width: string;
  height: string;
  wheelbase: string;
  weight: string;
  bootSpace: string;
  numberOfSeats: string;
  numberOfDoors: string;
  vehicleType: string;
}

export interface CarChassis {
  manufacturingCountry: string;
  enginePosition: string;
  engineLayout: string;
  frontSuspension: string;
  rearSuspension: string;
  frontBrakes: string;
  rearBrakes: string;
  tireWidth: string;
  tireAspectRatio: string;
  tireDiameter: string;
  approvedTires: string[];
}

export interface GenerationSafety {
  airbags: number[];
  euroNcapStars: number | null;
  equipmentIds: string[];
}

export interface GenerationMeta {
  dimensions: CarDimensions;
  chassis: CarChassis;
  safety: GenerationSafety;
  manufacturingCountry: string;
  enginePosition: string;
  engineLayout: string;
  length: string;
  width: string;
  height: string;
  wheelbase: string;
  weight: string;
  bootSpace: string;
  numberOfSeats: string;
  numberOfDoors: string;
  vehicleType: string;
  frontSuspension: string;
  rearSuspension: string;
  frontBrakes: string;
  rearBrakes: string;
  tireWidth: string;
  tireAspectRatio: string;
  tireDiameter: string;
  approvedTires: string[];
}

export interface EngineSpec {
  name: string;
  engineCode: string;
  engineCodes: string[];
  powerHp: string;
  powerKw: string;
  displacementCc: string;
  torqueNm: string;
  fuel: string;
  cylinderLayout: string;
  numberOfCylinders: string;
  valvesPerCylinder: string;
  valvetrain: string;
  cylinders: string;
  aspiration: string;
  gearboxType: string;
  gears: string;
  gearbox: string;
  drivetrain: string;
  yearStart: string;
  yearEnd: string;
  euroStandard: string;
  fuelCombinedL100: string;
  fuelCityL100: string;
  fuelHighwayL100: string;
  co2Gkm: string;
  topSpeedKmh: string;
  zeroToHundredS: string;
  fuelTankCapacityL: string;
  fuelSystem: string;
  particulateFilter: string;
  adBlue: boolean;
  facelift: boolean;
  faceliftName: string;
  weight: string;
  // Derived mapped fields matching Android CarSpecsRepository.kt
  mappedFuel: string;
  mappedGearbox: string;
  mappedGears: string;
  mappedDrivetrain: string;
  mappedCylinderLayout: string;
  mappedCylinderCount: string;
  mappedFuelSystem: string;
}

export interface GenerationData {
  meta: GenerationMeta;
  engines: Record<string, EngineSpec[]>;
}

export type ModelGenerationsMap = Record<string, GenerationData>;

export interface IndexModelEntry {
  model: string;
  slug: string;
  path: string;
  generations: string[];
}

export const VALID_FUEL_SYSTEMS = new Set([
  'Carburetor',
  'Single Point Injection',
  'Multi Point Injection',
  'Direct Injection',
  'Injection Pump',
  'Pumpe Duse',
  'Common Rail',
]);

const VALID_DRIVETRAINS = new Set(['FWD', 'RWD', 'AWD']);
const VALID_CYLINDER_LAYOUTS = new Set(['Inline', 'V', 'W', 'Boxer']);

export function brandSlug(brand: string): string {
  return brand
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const CANONICAL_BRAND_BY_SLUG: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const b of CAR_BRANDS) {
    if (b === 'Other') continue;
    map[brandSlug(b)] = b;
  }
  return map;
})();

function formatBrandDisplayName(slug: string): string {
  if (CANONICAL_BRAND_BY_SLUG[slug]) return CANONICAL_BRAND_BY_SLUG[slug];
  return slug
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function asStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

export function mapFuelType(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('diesel')) return 'Diesel';
  if (s.includes('electric') && !s.includes('hybrid')) return 'Electric';
  if (s.includes('hybrid')) return 'Hybrid';
  if (s.includes('lpg') || s.includes('liquefied petroleum')) return 'LPG';
  if (s.includes('cng') || s.includes('natural gas')) return 'CNG';
  if (s.includes('hydrogen')) return 'Hydrogen';
  if (s.includes('gasoline') || s.includes('petrol') || s.includes('benz')) return 'Petrol';
  return '';
}

export function mapGearboxType(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('cvt')) return 'CVT';
  if (
    s.includes('dct') ||
    s.includes('dsg') ||
    s.includes('dual') ||
    s.includes('s-tronic') ||
    s.includes('stronic') ||
    s.includes('pdk')
  ) {
    return 'DCT';
  }
  if (s.includes('amt') || s.includes('robot')) return 'AMT';
  if (s.includes('manual')) return 'Manual';
  if (s.includes('auto') || s.includes('tiptronic')) return 'Automatic';
  return '';
}

export function extractGears(raw: string): string {
  const m = raw.match(/\b(\d+)\s*-?\s*speed\b/i);
  return m ? m[1] : '';
}

export function mapDrivetrain(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('all') || s.includes('4wd') || s.includes('awd') || s.includes('4x4')) return 'AWD';
  if (s.includes('rear') || s.includes('rwd')) return 'RWD';
  if (s.includes('front') || s.includes('fwd')) return 'FWD';
  return '';
}

export function mapCylinderLayout(raw: string): string {
  const s = raw.toUpperCase();
  if (s.startsWith('L') || s.startsWith('I')) return 'Inline';
  if (s.startsWith('V')) return 'V';
  if (s.startsWith('W')) return 'W';
  if (s.startsWith('B') || s.startsWith('H')) return 'Boxer';
  return '';
}

export function mapFuelSystem(raw: string, mappedFuel: string): string {
  const s = raw.toLowerCase();
  if (!s) return '';
  if (mappedFuel === 'Diesel') {
    if (s.includes('common rail')) return 'Common Rail';
    if (s.includes('pumpe') || s.includes('unit injector') || s.includes('pd')) return 'Pumpe Duse';
    if (s.includes('pump') || s.includes('indirect')) return 'Injection Pump';
    return '';
  }
  if (mappedFuel === 'Petrol' || mappedFuel === 'LPG') {
    if (s.includes('direct') || s.includes('fsi') || s.includes('gdi')) return 'Direct Injection';
    if (s.includes('multipoint') || s.includes('multi-point') || s.includes('multi point') || s.includes('mpi')) {
      return 'Multi Point Injection';
    }
    if (s.includes('single')) return 'Single Point Injection';
    if (s.includes('carburetor') || s.includes('carburettor')) return 'Carburetor';
    return '';
  }
  return '';
}

export function powerForUnit(spec: EngineSpec, powerUnit: string): string {
  const raw = powerUnit.toLowerCase() === 'kw' ? spec.powerKw : spec.powerHp;
  const dotIdx = raw.indexOf('.');
  return (dotIdx >= 0 ? raw.slice(0, dotIdx) : raw).trim();
}

function parseEngineCodes(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => asStr(item)).filter(Boolean);
  }
  const s = asStr(val);
  return s ? [s] : [];
}

function parseSafety(safetyObj: any): GenerationSafety {
  if (!safetyObj || typeof safetyObj !== 'object') {
    return { airbags: [], euroNcapStars: null, equipmentIds: [] };
  }
  const airbags: number[] = Array.isArray(safetyObj.airbags)
    ? Array.from(
        new Set<number>(
          safetyObj.airbags
            .map((v: unknown) => Number(v))
            .filter((n: number) => Number.isInteger(n) && n > 0)
        )
      ).sort((a, b) => a - b)
    : [];

  const starsRaw = safetyObj.euroncapStars;
  const starsNum = starsRaw !== null && starsRaw !== undefined ? Number(starsRaw) : NaN;
  const euroNcapStars = Number.isInteger(starsNum) && starsNum >= 1 && starsNum <= 5 ? starsNum : null;

  const equipmentIds: string[] = [];
  if (safetyObj.abs === true) equipmentIds.push(CarEquipment.ABS);
  if (safetyObj.esp === true) equipmentIds.push(CarEquipment.ESP);
  if (safetyObj.tractionControl === true) equipmentIds.push(CarEquipment.ASR);
  if (safetyObj.tpms === true) equipmentIds.push(CarEquipment.TPMS);
  if (safetyObj.isofix === true) equipmentIds.push(CarEquipment.ISOFIX);
  if (safetyObj.laneAssist === true) equipmentIds.push(CarEquipment.LANE_ASSIST);
  if (safetyObj.aeb === true) equipmentIds.push(CarEquipment.AEB);
  if (safetyObj.blindSpot === true) equipmentIds.push(CarEquipment.BLIND_SPOT);
  if (safetyObj.adaptiveCruise === true) equipmentIds.push(CarEquipment.ADAPTIVE_CRUISE);

  return { airbags, euroNcapStars, equipmentIds };
}

function parseEnginesMap(
  enginesObj: any,
  defaultFacelift = false,
  defaultFaceliftName = '',
  defaultTank = ''
): Record<string, EngineSpec[]> {
  const engines: Record<string, EngineSpec[]> = {};
  if (!enginesObj || typeof enginesObj !== 'object') return engines;
  for (const [badge, arr] of Object.entries(enginesObj)) {
    if (!Array.isArray(arr)) continue;
    engines[badge] = arr
      .filter((item) => item && typeof item === 'object')
      .map((o: any): EngineSpec => {
        const fuel = asStr(o.fuel);
        const mappedFuel = fuel ? mapFuelType(fuel) : '';
        const gearboxType = asStr(o.gearboxType);
        const gearbox = asStr(o.gb);
        const gears = asStr(o.gears);
        const drivetrain = asStr(o.drv);
        const cylinderLayout = asStr(o.cylinderLayout);
        const cylinders = asStr(o.cyl);
        const numberOfCylinders = asStr(o.numberOfCylinders);
        const fuelSystem = asStr(o.fsys);
        const engineCodes = parseEngineCodes(o.engineCode);

        return {
          name: asStr(o.name),
          engineCode: engineCodes.join(', '),
          engineCodes,
          powerHp: asStr(o.hp),
          powerKw: asStr(o.kw),
          displacementCc: asStr(o.cc),
          torqueNm: asStr(o.tq),
          fuel,
          cylinderLayout,
          numberOfCylinders,
        valvesPerCylinder: o.valvesPerCylinder != null && Number(o.valvesPerCylinder) > 0 ? String(o.valvesPerCylinder) : '',
        valvetrain: asStr(o.valvetrain),
          cylinders,
          aspiration: asStr(o.aspiration),
          gearboxType,
          gears,
          gearbox,
          drivetrain,
          yearStart: asStr(o.y0),
          yearEnd: asStr(o.y1),
          euroStandard: asStr(o.euro),
          fuelCombinedL100: asStr(o.comb),
          fuelCityL100: asStr(o.city),
          fuelHighwayL100: asStr(o.hwy),
          co2Gkm: asStr(o.co2),
          topSpeedKmh: asStr(o.top),
          zeroToHundredS: asStr(o.acc),
          fuelTankCapacityL: asStr(o.tank) || defaultTank,
          fuelSystem,
          particulateFilter: asStr(o.particulateFilter),
          adBlue: o.adBlue === true,
          facelift: typeof o.facelift === 'boolean' ? o.facelift : defaultFacelift,
          faceliftName: asStr(o.faceliftName) || ((typeof o.facelift === 'boolean' ? o.facelift : defaultFacelift) ? defaultFaceliftName : ''),
          weight: asStr(o.weight),
          mappedFuel,
          mappedGearbox: gearboxType || mapGearboxType(gearbox),
          mappedGears: gears || extractGears(gearbox),
          mappedDrivetrain: VALID_DRIVETRAINS.has(drivetrain) ? drivetrain : mapDrivetrain(drivetrain),
          mappedCylinderLayout: VALID_CYLINDER_LAYOUTS.has(cylinderLayout)
            ? cylinderLayout
            : mapCylinderLayout(cylinders),
          mappedCylinderCount: numberOfCylinders || cylinders.replace(/\D/g, ''),
          mappedFuelSystem: VALID_FUEL_SYSTEMS.has(fuelSystem)
            ? fuelSystem
            : mapFuelSystem(fuelSystem, mappedFuel),
        };
      });
  }
  return engines;
}

function parseGeneration(genObj: Record<string, any>): GenerationData {
  // New schema: generation -> phases[] -> bodyStyles[] -> engines{}
  const phasesArr = Array.isArray(genObj.phases) ? genObj.phases : [];
  const firstPhase = phasesArr.length > 0 && phasesArr[0] && typeof phasesArr[0] === 'object'
    ? phasesArr[0]
    : null;

  const safety = parseSafety(firstPhase?.safety ?? genObj.safety);
  const directBodyStyles = Array.isArray(genObj.bodyStyles) ? genObj.bodyStyles : [];
  const firstPhaseBodyStyles = Array.isArray(firstPhase?.bodyStyles) ? firstPhase.bodyStyles : [];
  const firstBs =
    (firstPhaseBodyStyles.length > 0 && firstPhaseBodyStyles[0] && typeof firstPhaseBodyStyles[0] === 'object'
      ? firstPhaseBodyStyles[0]
      : null) ??
    (directBodyStyles.length > 0 && directBodyStyles[0] && typeof directBodyStyles[0] === 'object'
      ? directBodyStyles[0]
      : null);

  const dimsObj =
    (firstBs?.dimensions && typeof firstBs.dimensions === 'object' ? firstBs.dimensions : null) ??
    (genObj.dimensions && typeof genObj.dimensions === 'object' ? genObj.dimensions : null);
  const chassisObj =
    (firstBs?.chassis && typeof firstBs.chassis === 'object' ? firstBs.chassis : null) ??
    (genObj.chassis && typeof genObj.chassis === 'object' ? genObj.chassis : null);

  const mergedEngines: Record<string, EngineSpec[]> = {};
  if (phasesArr.length > 0) {
    for (const phase of phasesArr) {
      if (!phase || typeof phase !== 'object') continue;
      const phaseName = asStr(phase.name);
      const phaseFacelift = phase.facelift === true;
      const phaseBodyStyles = Array.isArray(phase.bodyStyles) ? phase.bodyStyles : [];
      for (const bs of phaseBodyStyles) {
        if (!bs || typeof bs !== 'object') continue;
        const bsEngines = parseEnginesMap(
          bs.engines,
          phaseFacelift,
          phaseFacelift ? phaseName : '',
          asStr(bs.tank)
        );
        for (const [badge, specs] of Object.entries(bsEngines)) {
          if (!mergedEngines[badge]) mergedEngines[badge] = [];
          mergedEngines[badge].push(...specs);
        }
      }
    }
  } else if (directBodyStyles.length > 0) {
    for (const bs of directBodyStyles) {
      if (!bs || typeof bs !== 'object') continue;
      const bsEngines = parseEnginesMap(bs.engines, false, '', asStr(bs.tank));
      for (const [badge, specs] of Object.entries(bsEngines)) {
        if (!mergedEngines[badge]) mergedEngines[badge] = [];
        mergedEngines[badge].push(...specs);
      }
    }
  } else {
    const legacyEnginesObj = genObj.engines && typeof genObj.engines === 'object' ? genObj.engines : genObj;
    Object.assign(mergedEngines, parseEnginesMap(legacyEnginesObj));
  }

  const fallbackWeight =
    asStr(dimsObj?.weight) ||
    Object.values(mergedEngines)
      .flat()
      .find((e) => e.weight)?.weight ||
    '';

  const dimensions: CarDimensions = {
    length: asStr(dimsObj?.length),
    width: asStr(dimsObj?.width),
    height: asStr(dimsObj?.height),
    wheelbase: asStr(dimsObj?.wheelbase),
    weight: fallbackWeight,
    bootSpace: asStr(dimsObj?.bootSpace),
    numberOfSeats: asStr(firstBs?.numberOfSeats) || asStr(dimsObj?.numberOfSeats),
    numberOfDoors: asStr(firstBs?.numberOfDoors) || asStr(dimsObj?.numberOfDoors),
    vehicleType: asStr(firstBs?.type) || asStr(dimsObj?.vehicleType || genObj.vehicleType),
  };

  const countries = Array.isArray(firstPhase?.manufacturingCountries)
    ? firstPhase.manufacturingCountries
    : Array.isArray(genObj.manufacturingCountries)
    ? genObj.manufacturingCountries
    : [];
  const firstCountry = countries.length > 0 ? asStr(countries[0]) : '';
  const tires = Array.isArray(chassisObj?.tires) ? chassisObj.tires : [];
  const firstTire = tires.length > 0 && tires[0] && typeof tires[0] === 'object' ? tires[0] : null;
  const approvedTires: string[] = [];
  for (const t of tires) {
    if (!t || typeof t !== 'object') continue;
    const raw = asStr(t.raw);
    const formatted =
      raw ||
      (asStr(t.width) && asStr(t.aspectRatio) && asStr(t.diameter)
        ? `${asStr(t.width)}/${asStr(t.aspectRatio)} R${asStr(t.diameter)}`
        : '');
    if (formatted && !approvedTires.includes(formatted)) {
      approvedTires.push(formatted);
    }
  }

  const chassis: CarChassis = {
    manufacturingCountry: firstCountry,
    enginePosition: asStr(genObj.enginePosition),
    engineLayout: asStr(genObj.engineLayout || genObj.engineOrientation),
    frontSuspension: asStr(chassisObj?.frontSuspension),
    rearSuspension: asStr(chassisObj?.rearSuspension),
    frontBrakes: asStr(chassisObj?.frontBrakes),
    rearBrakes: asStr(chassisObj?.rearBrakes),
    tireWidth: asStr(firstTire?.width),
    tireAspectRatio: asStr(firstTire?.aspectRatio),
    tireDiameter: asStr(firstTire?.diameter),
    approvedTires,
  };

  const meta: GenerationMeta = {
    dimensions,
    chassis,
    safety,
    manufacturingCountry: chassis.manufacturingCountry,
    enginePosition: chassis.enginePosition,
    engineLayout: chassis.engineLayout,
    length: dimensions.length,
    width: dimensions.width,
    height: dimensions.height,
    wheelbase: dimensions.wheelbase,
    weight: dimensions.weight,
    bootSpace: dimensions.bootSpace,
    numberOfSeats: dimensions.numberOfSeats,
    numberOfDoors: dimensions.numberOfDoors,
    vehicleType: dimensions.vehicleType,
    frontSuspension: chassis.frontSuspension,
    rearSuspension: chassis.rearSuspension,
    frontBrakes: chassis.frontBrakes,
    rearBrakes: chassis.rearBrakes,
    tireWidth: chassis.tireWidth,
    tireAspectRatio: chassis.tireAspectRatio,
    tireDiameter: chassis.tireDiameter,
    approvedTires: chassis.approvedTires,
  };

  return { meta, engines: mergedEngines };
}

let indexCache: Record<string, IndexModelEntry[]> | null = null;
let indexPromise: Promise<Record<string, IndexModelEntry[]>> | null = null;
const modelCache = new Map<string, ModelGenerationsMap | null>();

export async function loadIndex(): Promise<Record<string, IndexModelEntry[]>> {
  if (indexCache) return indexCache;
  if (indexPromise) return indexPromise;

  indexPromise = fetch('/cars/index.json')
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => {
      indexCache = data && typeof data === 'object' ? (data as Record<string, IndexModelEntry[]>) : {};
      return indexCache;
    })
    .catch(() => {
      indexCache = {};
      return indexCache;
    });

  return indexPromise;
}

export async function getAvailableBrands(): Promise<string[]> {
  if (isTauriRuntime()) {
    try {
      const rustBrands = await invoke<string[]>('specs_get_brands');
      if (Array.isArray(rustBrands) && rustBrands.length > 0) {
        return rustBrands;
      }
    } catch {
      // Fallback to fetch-based loader when running without loose resource files
    }
  }
  const idx = await loadIndex();
  const keys = Object.keys(idx);
  if (keys.length === 0) {
    return CAR_BRANDS.filter((b) => b !== 'Other');
  }
  const seen = new Set<string>();
  const brands: string[] = [];
  for (const key of keys) {
    const name = formatBrandDisplayName(key);
    if (!seen.has(name)) {
      seen.add(name);
      brands.push(name);
    }
  }
  return brands.sort((a, b) => a.localeCompare(b));
}

export async function getModelsForBrandFromIndex(brand: string): Promise<string[]> {
  if (!brand.trim()) return [];
  if (isTauriRuntime()) {
    try {
      const rustModels = await invoke<string[]>('specs_get_models', { brand });
      if (Array.isArray(rustModels) && rustModels.length > 0) {
        return rustModels;
      }
    } catch {
      // Fallback to fetch-based loader
    }
  }
  const idx = await loadIndex();
  const slug = brandSlug(brand);
  const entries = idx[slug];
  if (entries && entries.length > 0) {
    return entries.map((e) => e.model).sort((a, b) => a.localeCompare(b));
  }
  return getStaticModelsForBrand(brand);
}

export async function loadModelData(brand: string, model: string): Promise<ModelGenerationsMap | null> {
  if (!brand.trim() || !model.trim()) return null;
  const bSlug = brandSlug(brand);
  const mKey = `${bSlug}::${model.trim().toLowerCase()}`;
  if (modelCache.has(mKey)) {
    return modelCache.get(mKey) ?? null;
  }

  if (isTauriRuntime()) {
    try {
      const rustData = await invoke<ModelGenerationsMap | null>('specs_load_model', { brand, model });
      if (rustData && Object.keys(rustData).length > 0) {
        modelCache.set(mKey, rustData);
        return rustData;
      }
    } catch {
      // Fallback to fetch-based loader
    }
  }

  const idx = await loadIndex();
  const entries = idx[bSlug] ?? [];
  const targetLower = model.trim().toLowerCase();
  const matchedEntry = entries.find(
    (e) => e.model.toLowerCase() === targetLower || e.slug.toLowerCase() === brandSlug(model)
  );

  const jsonPath = matchedEntry?.path
    ? `/cars/${matchedEntry.path.replace(/^\/+/, '')}`
    : `/cars/data/${bSlug}/${brandSlug(model)}.json`;

  try {
    const res = await fetch(jsonPath);
    if (!res.ok) {
      modelCache.set(mKey, null);
      return null;
    }
    const raw = await res.json();
    const gensObj = raw?.generations && typeof raw.generations === 'object' ? raw.generations : raw;
    const genMap: ModelGenerationsMap = {};
    if (gensObj && typeof gensObj === 'object') {
      for (const [genName, genVal] of Object.entries(gensObj)) {
        if (genVal && typeof genVal === 'object') {
          genMap[genName] = parseGeneration(genVal as Record<string, any>);
        }
      }
    }
    const result = Object.keys(genMap).length > 0 ? genMap : null;
    modelCache.set(mKey, result);
    return result;
  } catch {
    modelCache.set(mKey, null);
    return null;
  }
}

function findGenerationData(modelData: ModelGenerationsMap | null, generation: string): GenerationData | null {
  if (!modelData || !generation.trim()) return null;
  const trimmed = generation.trim();
  if (modelData[trimmed]) return modelData[trimmed];
  const lower = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(modelData)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

export function getGenerations(modelData: ModelGenerationsMap | null): string[] {
  if (!modelData) return [];
  return Object.keys(modelData);
}

export function getGenerationMeta(
  modelData: ModelGenerationsMap | null,
  generation: string
): GenerationMeta | null {
  return findGenerationData(modelData, generation)?.meta ?? null;
}

export function getBadges(modelData: ModelGenerationsMap | null, generation: string): string[] {
  if (!modelData) return [];
  if (!generation.trim()) {
    const seen = new Set<string>();
    const all: string[] = [];
    for (const gd of Object.values(modelData)) {
      for (const badge of Object.keys(gd.engines)) {
        if (!seen.has(badge)) {
          seen.add(badge);
          all.push(badge);
        }
      }
    }
    return all.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  }
  const genData = findGenerationData(modelData, generation);
  return genData ? Object.keys(genData.engines) : [];
}

export function getVariants(
  modelData: ModelGenerationsMap | null,
  generation: string,
  badge: string
): EngineSpec[] {
  if (!modelData) return [];
  const targetBadge = badge.trim().toLowerCase();

  if (!targetBadge) {
    if (!generation.trim()) {
      return Object.values(modelData).flatMap((gd) => Object.values(gd.engines).flat());
    }
    const genData = findGenerationData(modelData, generation);
    return genData
      ? Object.values(genData.engines).flat()
      : Object.values(modelData).flatMap((gd) => Object.values(gd.engines).flat());
  }

  if (!generation.trim()) {
    return Object.values(modelData).flatMap((gd) => {
      const entry = Object.entries(gd.engines).find(([k]) => k.toLowerCase() === targetBadge);
      return entry ? entry[1] : [];
    });
  }

  const genData = findGenerationData(modelData, generation);
  if (!genData) return [];
  if (genData.engines[badge.trim()]) return genData.engines[badge.trim()];
  const matched = Object.entries(genData.engines).find(([k]) => k.toLowerCase() === targetBadge);
  return matched ? matched[1] : [];
}

export interface SpecFilterCriteria {
  power?: string;
  powerUnit?: string;
  engineSize?: string;
  fuelType?: string;
  gearboxType?: string;
  gears?: string;
  drivetrain?: string;
  emissionStandard?: string;
  excludeField?: string;
}

export function filterSpecs(variants: EngineSpec[], criteria: SpecFilterCriteria): EngineSpec[] {
  if (variants.length === 0) return [];
  const {
    power = '',
    powerUnit = 'hp',
    engineSize = '',
    fuelType = '',
    gearboxType = '',
    gears = '',
    drivetrain = '',
    emissionStandard = '',
    excludeField = '',
  } = criteria;

  const filtered = variants.filter(
    (spec) =>
      (excludeField === 'power' || !power.trim() || powerForUnit(spec, powerUnit) === power.trim()) &&
      (excludeField === 'engineSize' || !engineSize.trim() || spec.displacementCc === engineSize.trim()) &&
      (excludeField === 'fuelType' || !fuelType.trim() || !spec.mappedFuel || spec.mappedFuel === fuelType) &&
      (excludeField === 'gearboxType' || !gearboxType.trim() || !spec.mappedGearbox || spec.mappedGearbox === gearboxType) &&
      (excludeField === 'gears' || !gears.trim() || !spec.mappedGears || spec.mappedGears === gears.trim()) &&
      (excludeField === 'drivetrain' || !drivetrain.trim() || !spec.mappedDrivetrain || spec.mappedDrivetrain === drivetrain) &&
      (excludeField === 'emissionStandard' ||
        !emissionStandard.trim() ||
        !spec.euroStandard ||
        spec.euroStandard === emissionStandard)
  );
  return filtered.length > 0 ? filtered : variants;
}

export function distinctValues(specs: EngineSpec[], selector: (spec: EngineSpec) => string): string[] {
  const seen = new Set<string>();
  const vals: string[] = [];
  for (const s of specs) {
    const v = selector(s).trim();
    if (v && !seen.has(v)) {
      seen.add(v);
      vals.push(v);
    }
  }
  return vals.sort((a, b) => {
    const na = Number(a);
    const nb = Number(b);
    const aNum = Number.isFinite(na) && a !== '';
    const bNum = Number.isFinite(nb) && b !== '';
    if (aNum && bNum) return na - nb;
    if (aNum) return -1;
    if (bNum) return 1;
    return a.localeCompare(b);
  });
}

export function uniqueValue(specs: EngineSpec[], selector: (spec: EngineSpec) => string): string | null {
  if (specs.length === 0) return null;
  const values = Array.from(new Set(specs.map((s) => selector(s).trim())));
  return values.length === 1 && values[0] !== '' ? values[0] : null;
}

export function getYearsForGeneration(generation: string, variants: EngineSpec[]): string[] {
  const currentYear = new Date().getFullYear();

  const rangeMatch = generation.match(/((?:18|19|20)\d{2})\s*-\s*((?:18|19|20)\d{2})/);
  if (rangeMatch) {
    const y0 = Number(rangeMatch[1]);
    const y1 = Math.min(Number(rangeMatch[2]), currentYear);
    if (y1 >= y0 && y1 - y0 <= 40) {
      const years: string[] = [];
      for (let y = y1; y >= y0; y--) years.push(String(y));
      return years;
    }
  }

  const openMatch = generation.match(/((?:18|19|20)\d{2})\+/);
  if (openMatch) {
    const y0 = Number(openMatch[1]);
    const y1 = Math.max(currentYear, y0);
    if (y1 - y0 <= 40) {
      const years: string[] = [];
      for (let y = y1; y >= y0; y--) years.push(String(y));
      return years;
    }
  }

  const yearSet = new Set<number>();
  for (const v of variants) {
    const a = Number(v.yearStart);
    const b = Number(v.yearEnd);
    const hasA = Number.isInteger(a) && a > 1800;
    const hasB = Number.isInteger(b) && b > 1800;
    if (hasA && hasB && b >= a && b - a <= 30) {
      for (let y = a; y <= b; y++) yearSet.add(y);
    } else if (hasA) {
      yearSet.add(a);
    }
  }
  return Array.from(yearSet)
    .sort((a, b) => b - a)
    .map(String);
}
