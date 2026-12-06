import { fetchAndActivate, getNumber, getString } from 'firebase/remote-config';
import { remoteConfig } from '../firebase';
import { getCarDisplayName, type Car } from '../models/Car';
import { computeExpiryDate, type CarSubcollectionsData } from '../models/CarDetails';

export interface GeminiRemoteConfig {
  apiKey: string;
  modelName: string;
  temperature: number;
  systemPrompt: string;
  source: 'remote_config' | 'local_override' | 'missing';
}

const LOCAL_KEY_STORAGE = 'gemini_api_key_override';

export function getLocalGeminiKeyOverride(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(LOCAL_KEY_STORAGE) ?? '';
}

export function setLocalGeminiKeyOverride(key: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  if (trimmed) {
    window.localStorage.setItem(LOCAL_KEY_STORAGE, trimmed);
  } else {
    window.localStorage.removeItem(LOCAL_KEY_STORAGE);
  }
}

/**
 * Fetches `gemini_api_key`, `gemini_model_name`, `gemini_temperature`, and `gemini_prompt`
 * from Firebase Remote Config (matching the Android app's keys).
 */
export async function loadGeminiConfig(): Promise<GeminiRemoteConfig> {
  try {
    await fetchAndActivate(remoteConfig);
  } catch (err) {
    console.warn('Remote Config fetch failed, using cached/default values:', err);
  }

  const remoteKey = getString(remoteConfig, 'gemini_api_key').trim();
  const localOverride = getLocalGeminiKeyOverride().trim();
  const apiKey = localOverride || remoteKey;

  const modelName = getString(remoteConfig, 'gemini_model_name').trim() || 'gemini-2.0-flash';
  const temperature = getNumber(remoteConfig, 'gemini_temperature') || 0.7;
  const systemPrompt =
    getString(remoteConfig, 'gemini_prompt').trim() ||
    'You are an expert car mechanic AI. Be concise and helpful.';

  const source: GeminiRemoteConfig['source'] = localOverride
    ? 'local_override'
    : remoteKey
    ? 'remote_config'
    : 'missing';

  return {
    apiKey,
    modelName,
    temperature,
    systemPrompt,
    source,
  };
}

export function buildCarContext(car: Car | null, details?: CarSubcollectionsData): string {
  if (!car) return 'No specific car selected.';
  const parts = [
    `Car: ${getCarDisplayName(car)}`,
    car.year > 0 ? `Year: ${car.year}` : '',
    car.fuelType ? `Fuel: ${car.fuelType}` : '',
    car.engineSize ? `Engine: ${car.engineSize}` : '',
    car.engineCode ? `Engine Code: ${car.engineCode}` : '',
    car.power > 0 ? `Power: ${car.power} ${car.powerUnit || 'hp'}` : '',
    car.gearboxType ? `Gearbox: ${car.gearboxType}` : '',
    car.drivetrain ? `Drivetrain: ${car.drivetrain}` : '',
    car.vin ? `VIN: ${car.vin}` : '',
  ].filter(Boolean);

  if (details) {
    if (details.mileageLogs.length > 0) {
      parts.push(`Latest Mileage: ${details.mileageLogs[0].km} km`);
    }
    if (details.maintenanceLogs.length > 0) {
      const recentMaint = details.maintenanceLogs
        .slice(0, 3)
        .map((m) => `${m.category}: ${m.description} (${m.km} km)`)
        .join('; ');
      parts.push(`Recent Maintenance: ${recentMaint}`);
    }
    if (details.fuelLogs.length > 0) {
      const recentFuel = details.fuelLogs
        .slice(0, 3)
        .map((f) => `${f.liters}L @ ${f.km} km`)
        .join('; ');
      parts.push(`Recent Fuel Logs: ${recentFuel}`);
    }
    const activeTire = details.tireSets.find((t) => t.isActive);
    if (activeTire) {
      const size = activeTire.width > 0 ? ` ${activeTire.width}/${activeTire.ratio} R${activeTire.diameter}` : '';
      parts.push(`Active Tires: ${activeTire.brand || 'Unknown'} (${activeTire.season}${size})`);
    }
    if (details.inspections.length > 0) {
      const latestInsp = details.inspections[0];
      const exp = computeExpiryDate(latestInsp.date, latestInsp.durationValue, latestInsp.durationUnit);
      parts.push(`Inspection valid until: ${exp.toISOString().slice(0, 10)}`);
    }
    if (details.insurances.length > 0) {
      const latestIns = details.insurances[0];
      const exp = computeExpiryDate(latestIns.date, latestIns.durationValue, latestIns.durationUnit);
      parts.push(`Insurance (${latestIns.provider || 'Policy'}) valid until: ${exp.toISOString().slice(0, 10)}`);
    }
    if (details.vignettes.length > 0) {
      const latestVig = details.vignettes[0];
      const exp = computeExpiryDate(latestVig.date, latestVig.durationValue, latestVig.durationUnit);
      parts.push(`Vignette (${latestVig.country || 'RO'}) valid until: ${exp.toISOString().slice(0, 10)}`);
    }
  }

  return parts.join(', ');
}

export interface GeminiChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export async function askGemini(
  question: string,
  car: Car | null,
  details?: CarSubcollectionsData,
  history: GeminiChatMessage[] = []
): Promise<string> {
  const cfg = await loadGeminiConfig();
  if (!cfg.apiKey) {
    throw new Error(
      'Missing Gemini API key. Set "gemini_api_key" in Firebase Remote Config or enter an override key in Settings.'
    );
  }

  const contextText = buildCarContext(car, details);
  const fullSystem = cfg.systemPrompt.includes('{{context}}')
    ? cfg.systemPrompt.replace('{{context}}', contextText)
    : `${cfg.systemPrompt}\n\nCAR CONTEXT: ${contextText}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cfg.modelName
  )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    {
      role: 'user',
      parts: [{ text: question }],
    },
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: fullSystem }],
      },
      contents,
      generationConfig: {
        temperature: cfg.temperature,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}

export interface ScannedCarData {
  make?: string;
  model?: string;
  generation?: string;
  engineVariant?: string;
  year?: number | string;
  color?: string;
  licensePlate?: string;
  registrationPlate?: string;
  plateCountry?: string;
  vin?: string;
  vehicleType?: string;
  manufacturingCountry?: string;
  fuelType?: string;
  fuelSystem?: string;
  engineSize?: string | number;
  engineCode?: string;
  engineLayout?: string;
  cylinderLayout?: string;
  numberOfCylinders?: number | string;
  valvesPerCylinder?: number | string;
  aspiration?: string;
  power?: number | string;
  powerUnit?: string;
  torque?: number | string;
  emissionStandard?: string;
  co2Emissions?: number | string;
  fuelConsumptionCombined?: number | string;
  fuelConsumptionUrban?: number | string;
  fuelConsumptionExtraUrban?: number | string;
  fuelTankCapacity?: number | string;
  batteryCapacity?: number | string;
  gearboxType?: string;
  gears?: string | number;
  drivetrain?: string;
  topSpeed?: number | string;
  acceleration0to100?: number | string;
  length?: number | string;
  width?: number | string;
  height?: number | string;
  wheelbase?: number | string;
  weight?: number | string;
  numberOfDoors?: number | string;
  numberOfSeats?: number | string;
  bootSpace?: number | string;
  frontSuspension?: string;
  rearSuspension?: string;
  frontBrakes?: string;
  rearBrakes?: string;
  tireWidth?: number | string;
  tireAspectRatio?: number | string;
  tireDiameter?: number | string;
  airbags?: number | string;
  hasAbs?: boolean;
  hasEsp?: boolean;
  hasAsr?: boolean;
  hasIsofix?: boolean;
}

/**
 * Decodes a vehicle registration certificate, technical sheet, or invoice (photo or PDF)
 * using Gemini Vision / Document understanding and returns structured car fields.
 */
export async function decodeCarDocument(base64Data: string, mimeType: string): Promise<ScannedCarData> {
  const cfg = await loadGeminiConfig();
  if (!cfg.apiKey) {
    throw new Error(
      'Missing Gemini API key. Set "gemini_api_key" in Firebase Remote Config or enter an override key in Settings.'
    );
  }

  const prompt = `Extract all vehicle technical details from this document (registration certificate, CIV, invoice, insurance, or technical sheet).
Return a single JSON object with any of these fields that you can find or reliably deduce (omit fields that are not present):
- make (Title Case, e.g. "Audi", "Volkswagen", "BMW", "Mercedes-Benz", "Skoda", "Ford", "Dacia")
- model (e.g. "A4", "Passat", "Focus")
- generation (e.g. "B8.5", "Mk4")
- engineVariant (commercial engine badge, e.g. "2.0 TDI", "320d", "1.5 EcoBoost")
- year (4-digit number)
- color (one of: White, Black, Silver, Gray, Blue, Red, Brown, Green, Yellow, Orange; translate Romanian colors: Alb->White, Negru->Black, Argintiu->Silver, Gri->Gray, Albastru->Blue, Rosu->Red, Maro->Brown, Verde->Green, Galben->Yellow, Portocaliu->Orange)
- licensePlate (uppercase, no spaces)
- plateCountry (2-letter code, e.g. "RO", "DE")
- vin (17 chars uppercase, no I/O/Q)
- vehicleType (one of: Saloon, Estate, Hatchback, Liftback, MPV, SUV, Crossover, Coupe, Convertible, Van, Pickup)
- manufacturingCountry
- fuelType (one of: Petrol, Diesel, Electric, Hybrid, LPG, CNG, Hydrogen)
- fuelSystem
- engineSize (e.g. "1968" or "2.0")
- engineCode
- engineLayout (Transverse or Longitudinal)
- cylinderLayout (Inline, V, W, Boxer)
- numberOfCylinders (number)
- valvesPerCylinder (number)
- aspiration (Naturally Aspirated, Turbocharged, Supercharged)
- power (number in hp; if kW is shown, convert kW * 1.36 and round)
- powerUnit ("hp")
- torque (number in Nm)
- emissionStandard (Non-Euro, Euro 1, Euro 2, Euro 3, Euro 4, Euro 5, Euro 6)
- co2Emissions (number g/km)
- fuelConsumptionCombined, fuelConsumptionUrban, fuelConsumptionExtraUrban (numbers L/100km)
- fuelTankCapacity (number L)
- batteryCapacity (number kWh)
- gearboxType (Manual, Automatic, CVT, DCT, AMT)
- gears (string/number)
- drivetrain (FWD, RWD, AWD)
- topSpeed (number km/h)
- acceleration0to100 (number seconds)
- length, width, height, wheelbase (numbers in mm)
- weight (number in kg)
- numberOfDoors, numberOfSeats, bootSpace, tireWidth, tireAspectRatio, tireDiameter, airbags (numbers)
- hasAbs, hasEsp, hasAsr, hasIsofix (booleans)`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cfg.modelName
  )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini could not extract data from this document.');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  return Array.isArray(parsed) ? (parsed[0] ?? {}) : parsed;
}
