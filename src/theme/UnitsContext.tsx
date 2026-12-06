import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UnitSystem = 'metric' | 'imperial';

const KM_TO_MILES = 0.621371;
const L_TO_GAL = 0.264172;
const KG_TO_LBS = 2.20462;
const MM_TO_IN = 0.0393701;

interface UnitsContextValue {
  unitSystem: UnitSystem;
  setUnitSystem: (unit: UnitSystem) => void;
  distanceLabel: string;
  speedLabel: string;
  consumptionLabel: string;
  accelerationLabel: string;
  volumeLabel: string;
  weightLabel: string;
  lengthLabel: string;
  co2Label: string;
  convertDistance: (km: number) => number;
  toCanonicalKm: (value: number) => number;
  formatDistance: (km: number) => string;
  formatSpeed: (kmh: number) => string;
  formatConsumption: (lPer100km: number) => string;
  formatVolume: (liters: number) => string;
  formatWeight: (kg: number) => string;
  formatLength: (mm: number) => string;
  formatCo2: (gPerKm: number) => string;
}

const UnitsContext = createContext<UnitsContextValue | undefined>(undefined);

function getInitialUnitSystem(): UnitSystem {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('unit_system');
    if (saved === 'metric' || saved === 'imperial') {
      return saved;
    }
  }
  return 'metric';
}

export function UnitsProvider({ children }: { children: ReactNode }) {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(getInitialUnitSystem);

  useEffect(() => {
    window.localStorage.setItem('unit_system', unitSystem);
  }, [unitSystem]);

  const isImperial = unitSystem === 'imperial';
  const distanceLabel = isImperial ? 'mi' : 'km';
  const speedLabel = isImperial ? 'mph' : 'km/h';
  const consumptionLabel = isImperial ? 'mpg' : 'L/100km';
  const accelerationLabel = isImperial ? '0-60 mph' : '0-100 km/h';
  const volumeLabel = isImperial ? 'gal' : 'L';
  const weightLabel = isImperial ? 'lbs' : 'kg';
  const lengthLabel = isImperial ? 'in' : 'mm';
  const co2Label = isImperial ? 'g/mi' : 'g/km';

  const convertDistance = (km: number) =>
    isImperial ? Math.round(km * KM_TO_MILES) : Math.round(km);

  const toCanonicalKm = (value: number) =>
    isImperial ? Math.round(value / KM_TO_MILES) : Math.round(value);

  const formatDistance = (km: number) =>
    `${convertDistance(km).toLocaleString()} ${distanceLabel}`;

  const formatSpeed = (kmh: number) => {
    const val = isImperial ? Math.round(kmh * KM_TO_MILES) : Math.round(kmh);
    return `${val} ${speedLabel}`;
  };

  const formatConsumption = (lPer100km: number) => {
    if (isImperial) {
      const mpg = lPer100km > 0 ? 235.215 / lPer100km : 0;
      return `${mpg.toFixed(1)} mpg`;
    }
    return `${lPer100km} L/100km`;
  };

  const formatVolume = (liters: number) => {
    if (isImperial) {
      return `${(liters * L_TO_GAL).toFixed(1)} gal`;
    }
    return `${liters} L`;
  };

  const formatWeight = (kg: number) => {
    const val = isImperial ? Math.round(kg * KG_TO_LBS) : Math.round(kg);
    return `${val.toLocaleString()} ${weightLabel}`;
  };

  const formatLength = (mm: number) => {
    const val = isImperial ? (mm * MM_TO_IN).toFixed(1) : String(Math.round(mm));
    return `${val} ${lengthLabel}`;
  };

  const formatCo2 = (gPerKm: number) => {
    const val = isImperial ? Math.round(gPerKm / KM_TO_MILES) : Math.round(gPerKm);
    return `${val} ${co2Label}`;
  };

  return (
    <UnitsContext.Provider
      value={{
        unitSystem,
        setUnitSystem,
        distanceLabel,
        speedLabel,
        consumptionLabel,
        accelerationLabel,
        volumeLabel,
        weightLabel,
        lengthLabel,
        co2Label,
        convertDistance,
        toCanonicalKm,
        formatDistance,
        formatSpeed,
        formatConsumption,
        formatVolume,
        formatWeight,
        formatLength,
        formatCo2,
      }}
    >
      {children}
    </UnitsContext.Provider>
  );
}

export function useUnits() {
  const ctx = useContext(UnitsContext);
  if (!ctx) {
    throw new Error('useUnits must be used within a UnitsProvider');
  }
  return ctx;
}
