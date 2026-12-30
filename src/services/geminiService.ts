import { fetchAndActivate, getNumber, getString } from 'firebase/remote-config';
import { remoteConfig } from '../firebase';
import { getCarDisplayName, type Car } from '../models/Car';
import { computeExpiryDate, type CarSubcollectionsData } from '../models/CarDetails';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'groq'
  | 'openrouter'
  | 'anthropic'
  | 'xai';

export interface ProviderMeta {
  id: AiProviderId;
  label: string;
  baseUrl?: string;
  defaultModel: string;
  fallbackModels: string[];
}

export const AI_PROVIDER_META: Record<AiProviderId, ProviderMeta> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    fallbackModels: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    fallbackModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    fallbackModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b'],
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.0-flash-001',
    fallbackModels: [
      'google/gemini-2.0-flash-001',
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet',
      'meta-llama/llama-3.3-70b-instruct',
    ],
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    fallbackModels: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', 'claude-3-opus-latest'],
  },
  xai: {
    id: 'xai',
    label: 'xAI (Grok)',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-2-latest',
    fallbackModels: ['grok-2-latest', 'grok-beta'],
  },
};

export interface GeminiRemoteConfig {
  apiKey: string;
  provider: AiProviderId;
  providerLabel: string;
  modelName: string;
  temperature: number;
  systemPrompt: string;
  source: 'remote_config' | 'local_override' | 'missing';
}

const LOCAL_KEY_STORAGE = 'gemini_api_key_override';
const LOCAL_PROVIDER_STORAGE = 'ai_local_provider_override';
const LOCAL_MODEL_STORAGE = 'ai_local_model_override';

export function detectProviderFromKey(key: string): AiProviderId {
  const k = key.trim();
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('sk-ant-')) return 'anthropic';
  if (k.startsWith('xai-')) return 'xai';
  if (k.startsWith('sk-')) return 'openai';
  return 'gemini';
}

export function getLocalGeminiKeyOverride(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(LOCAL_KEY_STORAGE) ?? '';
}

export function setLocalGeminiKeyOverride(key: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  if (trimmed) {
    window.localStorage.setItem(LOCAL_KEY_STORAGE, trimmed);
    window.localStorage.setItem(LOCAL_PROVIDER_STORAGE, detectProviderFromKey(trimmed));
  } else {
    window.localStorage.removeItem(LOCAL_KEY_STORAGE);
    window.localStorage.removeItem(LOCAL_PROVIDER_STORAGE);
    window.localStorage.removeItem(LOCAL_MODEL_STORAGE);
  }
}

export function getLocalProviderOverride(): AiProviderId | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(LOCAL_PROVIDER_STORAGE);
  if (raw && raw in AI_PROVIDER_META) return raw as AiProviderId;
  return null;
}

export function setLocalProviderOverride(provider: AiProviderId | null): void {
  if (typeof window === 'undefined') return;
  if (provider) {
    window.localStorage.setItem(LOCAL_PROVIDER_STORAGE, provider);
  } else {
    window.localStorage.removeItem(LOCAL_PROVIDER_STORAGE);
  }
}

export function getLocalModelOverride(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(LOCAL_MODEL_STORAGE)?.trim() ?? '';
}

export function setLocalModelOverride(model: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = model.trim();
  if (trimmed) {
    window.localStorage.setItem(LOCAL_MODEL_STORAGE, trimmed);
  } else {
    window.localStorage.removeItem(LOCAL_MODEL_STORAGE);
  }
}

export async function fetchAvailableModels(
  provider: AiProviderId,
  apiKey: string
): Promise<{ models: string[]; usedFallback: boolean; error?: string }> {
  const key = apiKey.trim();
  const meta = AI_PROVIDER_META[provider];
  if (!key) {
    return { models: meta.fallbackModels, usedFallback: true, error: 'Missing API key' };
  }

  try {
    if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`
      );
      if (!res.ok) {
        const txt = await res.text();
        return { models: meta.fallbackModels, usedFallback: true, error: `HTTP ${res.status}: ${txt.slice(0, 120)}` };
      }
      const data = (await res.json()) as {
        models?: { name?: string; supportedGenerationMethods?: string[] }[];
      };
      const models = (data.models ?? [])
        .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
        .map((m) => (m.name ?? '').replace(/^models\//, ''))
        .filter(Boolean)
        .sort();
      return { models: models.length > 0 ? models : meta.fallbackModels, usedFallback: models.length === 0 };
    }

    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
      });
      if (!res.ok) {
        return { models: meta.fallbackModels, usedFallback: true, error: `HTTP ${res.status}` };
      }
      const data = (await res.json()) as { data?: { id?: string }[] };
      const models = (data.data ?? []).map((m) => m.id ?? '').filter(Boolean).sort();
      return { models: models.length > 0 ? models : meta.fallbackModels, usedFallback: models.length === 0 };
    }

    // OpenAI-compatible providers: OpenAI, Groq, OpenRouter, xAI
    const res = await fetch(`${meta.baseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });
    if (!res.ok) {
      const txt = await res.text();
      return { models: meta.fallbackModels, usedFallback: true, error: `HTTP ${res.status}: ${txt.slice(0, 120)}` };
    }
    const data = (await res.json()) as { data?: { id?: string }[] };
    const models = (data.data ?? [])
      .map((m) => m.id ?? '')
      .filter(Boolean)
      .sort();
    return { models: models.length > 0 ? models : meta.fallbackModels, usedFallback: models.length === 0 };
  } catch (err: any) {
    return {
      models: meta.fallbackModels,
      usedFallback: true,
      error: err?.message || 'Network error while fetching models',
    };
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

  const provider: AiProviderId = localOverride
    ? (getLocalProviderOverride() ?? detectProviderFromKey(localOverride))
    : 'gemini';

  const remoteModel = getString(remoteConfig, 'gemini_model_name').trim() || 'gemini-2.0-flash';
  const localModel = getLocalModelOverride();
  const modelName = localOverride
    ? (localModel || AI_PROVIDER_META[provider].defaultModel)
    : remoteModel;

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
    provider,
    providerLabel: AI_PROVIDER_META[provider].label,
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
      'Missing AI API key. Set "gemini_api_key" in Firebase Remote Config or enter a local API key in Settings.'
    );
  }

  const contextText = buildCarContext(car, details);
  const fullSystem = cfg.systemPrompt.includes('{{context}}')
    ? cfg.systemPrompt.replace('{{context}}', contextText)
    : `${cfg.systemPrompt}\n\nCAR CONTEXT: ${contextText}`;

  // Anthropic Claude
  if (cfg.provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: cfg.modelName,
        max_tokens: 1024,
        system: fullSystem,
        temperature: cfg.temperature,
        messages: [
          ...history.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.text,
          })),
          { role: 'user', content: question },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (!text) throw new Error('Anthropic returned an empty response.');
    return text;
  }

  // OpenAI-compatible (OpenAI, Groq, OpenRouter, xAI)
  if (cfg.provider !== 'gemini') {
    const baseUrl = AI_PROVIDER_META[cfg.provider].baseUrl!;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.modelName,
        temperature: cfg.temperature,
        messages: [
          { role: 'system', content: fullSystem },
          ...history.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.text,
          })),
          { role: 'user', content: question },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`${cfg.providerLabel} API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error(`${cfg.providerLabel} returned an empty response.`);
    return text;
  }

  // Google Gemini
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
- emissionStandard (Non-Euro, Euro 1, Euro 2, Euro 3, Euro 4, Euro 5, Euro 6, Euro 6d)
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

  if (cfg.provider === 'anthropic') {
    const isPdf = mimeType.includes('pdf');
    const contentBlock = isPdf
      ? {
          type: 'document',
          source: { type: 'base64', media_type: 'application/pdf', data: base64Data },
        }
      : {
          type: 'image',
          source: { type: 'base64', media_type: mimeType, data: base64Data },
        };
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: cfg.modelName,
        max_tokens: 1500,
        messages: [
          {
            role: 'user',
            content: [contentBlock, { type: 'text', text: prompt }],
          },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    const rawText = data?.content?.[0]?.text;
    if (!rawText) throw new Error('Anthropic could not extract data from this document.');
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? (parsed[0] ?? {}) : parsed;
  }

  if (cfg.provider !== 'gemini') {
    if (mimeType.includes('pdf')) {
      throw new Error(
        `PDF scanning requires Google Gemini or Anthropic Claude. Current provider: ${cfg.providerLabel} (try uploading a photo/image instead).`
      );
    }
    const baseUrl = AI_PROVIDER_META[cfg.provider].baseUrl!;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.modelName,
        temperature: 0.2,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${base64Data}` },
              },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`${cfg.providerLabel} API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (!rawText) throw new Error(`${cfg.providerLabel} could not extract data from this document.`);
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? (parsed[0] ?? {}) : parsed;
  }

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
