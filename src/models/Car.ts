export interface Car {
  id: string;
  name: string; // Used for Car Title / Nickname
  licensePlate: string;
  plateCountry: string; // Country code (e.g., RO, DE, IT)
  make: string;
  model: string;
  vin: string;
  year: number;
  engineSize: string;
  fuelType: string;
  fuelSystem: string;
  color: string;
  power: number;
  powerUnit: string;
  torque: number;
  engineCode: string;
  enginePosition: string;
  engineLayout: string;
  cylinderLayout: string;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  emissionStandard: string;
  aspiration: string;
  fuelTankCapacity: number;
  batteryCapacity: number;
  drivetrain: string;
  gearboxType: string;
  gears: string;
  frontSuspension: string;
  rearSuspension: string;
  frontBrakes: string;
  rearBrakes: string;
  vehicleType: string;
  manufacturingCountry: string;
  topSpeed: number;
  acceleration0to100: number;
  fuelConsumptionCombined: number;
  fuelConsumptionUrban: number;
  fuelConsumptionExtraUrban: number;
  co2Emissions: number;
  weight: number;
  numberOfSeats: number;
  numberOfCylinders: number;
  valvesPerCylinder: number;
  valvetrain?: string;
  numberOfDoors: number;
  bootSpace: number;
  tireWidth: number;
  tireAspectRatio: number;
  tireDiameter: number;
  approvedTires: string[];
  equipments: string[];
  accentColor: number | null; // Long in Kotlin translates to number in JS
  createdAt: Date;
  updatedAt: Date;
  activityCount: number;
  airbags: number;
  euroNcapStars: number;
  generation: string;
  bodyStyleName: string;
  engineVariant: string;
  particulateFilter: string;
  adBlue: boolean;
  facelift: boolean;
  faceliftName: string;
  isPendingSync: boolean;
}

// Equivalent to the Kotlin extension property
export function getCarDisplayName(car: Car): string {
  const base =
    car.make.trim() !== '' && car.model.trim() !== ''
      ? `${car.make} ${car.model}`.trim()
      : car.name.trim() !== ''
      ? car.name
      : `${car.make} ${car.model}`.trim();

  return base !== '' ? base : 'Unnamed car';
}

export function getCarFullName(car: Car): string {
  const base = getCarDisplayName(car);
  const extras = [car.generation.trim(), car.engineVariant.trim()].filter(Boolean);
  return extras.length > 0 ? `${base} ${extras.join(' ')}` : base;
}

export const CarEquipment = {
  ABS: 'safety_abs',
  ESP: 'safety_esp',
  ASR: 'safety_asr',
  TPMS: 'safety_tpms',
  ISOFIX: 'safety_isofix',
  LANE_ASSIST: 'safety_lane_assist',
  AEB: 'safety_aeb',
  BLIND_SPOT: 'safety_blind_spot',
  ADAPTIVE_CRUISE: 'safety_adaptive_cruise',
};
