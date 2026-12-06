export type DurationUnit = 'DAYS' | 'MONTHS' | 'YEARS';

export interface MileageLog {
  id: string;
  km: number;
  date: Date;
}

export interface VehicleInspection {
  id: string;
  date: Date;
  mileage: number;
  durationValue: number;
  durationUnit: DurationUnit;
  mileageLogId: string;
}

export interface Insurance {
  id: string;
  date: Date;
  durationValue: number;
  durationUnit: DurationUnit;
  provider: string;
}

export interface Vignette {
  id: string;
  date: Date;
  durationValue: number;
  durationUnit: DurationUnit;
  country: string;
}

export interface FuelLog {
  id: string;
  date: Date;
  km: number;
  liters: number;
  isFullTank: boolean;
  mileageLogId: string;
}

export interface MaintenanceLog {
  id: string;
  date: Date;
  km: number;
  description: string;
  mileageLogId: string;
  category: string;
}

export interface TireSet {
  id: string;
  season: string;
  brand: string;
  width: number;
  ratio: number;
  diameter: number;
  dotWeek: number | null;
  dotYear: number | null;
  isActive: boolean;
}

export interface DiagnosisMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
}

export interface CarSubcollectionsData {
  mileageLogs: MileageLog[];
  inspections: VehicleInspection[];
  insurances: Insurance[];
  vignettes: Vignette[];
  fuelLogs: FuelLog[];
  maintenanceLogs: MaintenanceLog[];
  tireSets: TireSet[];
  diagnosisMessages: DiagnosisMessage[];
}

export function computeExpiryDate(startDate: Date, durationValue: number, unit: DurationUnit): Date {
  const result = new Date(startDate.getTime());
  if (unit === 'DAYS') {
    result.setDate(result.getDate() + durationValue);
  } else if (unit === 'MONTHS') {
    result.setMonth(result.getMonth() + durationValue);
  } else {
    result.setFullYear(result.getFullYear() + durationValue);
  }
  return result;
}
