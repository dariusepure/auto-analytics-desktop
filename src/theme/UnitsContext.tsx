import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UnitSystem = 'metric' | 'imperial';

const KM_TO_MILES = 0.621371;

interface UnitsContextValue {
  unitSystem: UnitSystem;
  setUnitSystem: (unit: UnitSystem) => void;
  distanceLabel: string;
  speedLabel: string;
  formatDistance: (km: number) => string;
  convertDistance: (km: number) => number;
  formatSpeed: (kmh: number) => string;
  formatConsumption: (lPer100km: number) => string;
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

  const convertDistance = (km: number) =>
    isImperial ? Math.round(km * KM_TO_MILES) : Math.round(km);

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

  return (
    <UnitsContext.Provider
      value={{
        unitSystem,
        setUnitSystem,
        distanceLabel,
        speedLabel,
        formatDistance,
        convertDistance,
        formatSpeed,
        formatConsumption,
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
