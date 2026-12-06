import type { FuelLog } from '../models/CarDetails';

export interface FuelLogWithConsumption {
  log: FuelLog;
  /** Canonical consumption in L/100km, or null if not computable (partial tank or no prior full tank). */
  consumptionLPer100km: number | null;
}

export interface FuelStats {
  /** Overall average consumption in L/100km across the span from oldest to latest full tank, or null. */
  avgConsumptionLPer100km: number | null;
  totalDistanceKm: number;
  totalLiters: number;
}

export interface FuelConsumptionResult {
  logs: FuelLogWithConsumption[];
  stats: FuelStats;
}

/**
 * Computes per-fill-up consumption and overall fuel statistics using the same
 * full-tank-to-full-tank algorithm as the Android Auto Analytics app.
 */
export function calculateFuelConsumption(fuelLogs: FuelLog[]): FuelConsumptionResult {
  const sorted = [...fuelLogs].sort((a, b) => b.date.getTime() - a.date.getTime());

  const logs: FuelLogWithConsumption[] = sorted.map((current, i) => {
    let consumptionLPer100km: number | null = null;
    if (current.isFullTank) {
      const nextFullIdx = sorted.findIndex((l, idx) => idx > i && l.isFullTank);
      if (nextFullIdx !== -1) {
        const distKm = current.km - sorted[nextFullIdx].km;
        if (distKm > 0) {
          const liters = sorted.slice(i, nextFullIdx).reduce((sum, l) => sum + l.liters, 0);
          if (liters > 0) {
            consumptionLPer100km = (liters / distKm) * 100;
          }
        }
      }
    }
    return { log: current, consumptionLPer100km };
  });

  const fullTankIndices: number[] = [];
  sorted.forEach((l, idx) => {
    if (l.isFullTank) fullTankIndices.push(idx);
  });

  let avgConsumptionLPer100km: number | null = null;
  if (fullTankIndices.length >= 2) {
    const latestIdx = fullTankIndices[0];
    const oldestIdx = fullTankIndices[fullTankIndices.length - 1];
    const totalDistKm = sorted[latestIdx].km - sorted[oldestIdx].km;
    if (totalDistKm > 0) {
      const totalLitersForAvg = sorted
        .slice(latestIdx, oldestIdx)
        .reduce((sum, l) => sum + l.liters, 0);
      if (totalLitersForAvg > 0) {
        avgConsumptionLPer100km = (totalLitersForAvg / totalDistKm) * 100;
      }
    }
  }

  const totalDistanceKm = sorted.length > 0 ? sorted[0].km - sorted[sorted.length - 1].km : 0;
  const totalLiters = sorted.reduce((sum, l) => sum + l.liters, 0);

  return {
    logs,
    stats: {
      avgConsumptionLPer100km,
      totalDistanceKm,
      totalLiters,
    },
  };
}
