import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { deleteLocalCache, readLocalCache, writeLocalCache } from './localCache';
import { getCarDisplayName, type Car } from '../models/Car';
import {
  computeExpiryDate,
  type CarSubcollectionsData,
  type DiagnosisMessage,
  type DurationUnit,
  type FuelLog,
  type Insurance,
  type MaintenanceLog,
  type MileageLog,
  type TireSet,
  type VehicleInspection,
  type Vignette,
} from '../models/CarDetails';

function readString(data: DocumentData, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  }
  return fallback;
}

function readNumber(data: DocumentData, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    if (val instanceof Timestamp) return val.toMillis();
    if (val instanceof Date) return val.getTime();
    if (val && typeof val === 'object' && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
      return (val as { toMillis: () => number }).toMillis();
    }
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return fallback;
}

function readNullableNumber(data: DocumentData, keys: string[]): number | null {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return null;
}

function readStringArray(data: DocumentData, keys: string[]): string[] {
  for (const key of keys) {
    const val = data[key];
    if (Array.isArray(val)) {
      return val.filter((item): item is string => typeof item === 'string');
    }
  }
  return [];
}

function readDate(data: DocumentData, keys: string[], fallback = new Date()): Date {
  for (const key of keys) {
    const val = data[key];
    if (val instanceof Timestamp) return val.toDate();
    if (val instanceof Date) return val;
    if (typeof val === 'number') return new Date(val);
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = new Date(val);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (val && typeof val === 'object' && typeof val.toDate === 'function') {
      return val.toDate();
    }
  }
  return fallback;
}

function readBoolean(data: DocumentData, keys: string[], fallback = false): boolean {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'boolean') return val;
  }
  return fallback;
}

function readDurationUnit(data: DocumentData, fallback: DurationUnit = 'YEARS'): DurationUnit {
  const raw = readString(data, ['durationUnit', 'duration_unit'], fallback).toUpperCase();
  if (raw === 'DAYS' || raw === 'MONTHS' || raw === 'YEARS') {
    return raw;
  }
  return fallback;
}

/**
 * Maps a Firestore document from `users/{uid}/cars/{carId}` into a `Car` object,
 * supporting both camelCase and snake_case field names.
 */
export function mapDocToCar(doc: QueryDocumentSnapshot<DocumentData>): Car {
  const data = doc.data();
  return {
    id: doc.id,
    name: readString(data, ['name']),
    licensePlate: readString(data, ['licensePlate', 'license_plate']),
    plateCountry: readString(data, ['plateCountry', 'plate_country'], 'RO'),
    make: readString(data, ['make']),
    model: readString(data, ['model']),
    vin: readString(data, ['vin']),
    year: readNumber(data, ['year']),
    engineSize: readString(data, ['engineSize', 'engine_size']),
    fuelType: readString(data, ['fuelType', 'fuel_type']),
    fuelSystem: readString(data, ['fuelSystem', 'fuel_system']),
    color: readString(data, ['color']),
    power: readNumber(data, ['power']),
    powerUnit: readString(data, ['powerUnit', 'power_unit'], 'hp'),
    torque: readNumber(data, ['torque']),
    engineCode: readString(data, ['engineCode', 'engine_code']),
    enginePosition: readString(data, ['enginePosition', 'engine_position']),
    engineLayout: readString(data, ['engineLayout', 'engine_layout']),
    cylinderLayout: readString(data, ['cylinderLayout', 'cylinder_layout']),
    length: readNumber(data, ['length']),
    width: readNumber(data, ['width']),
    height: readNumber(data, ['height']),
    wheelbase: readNumber(data, ['wheelbase']),
    emissionStandard: readString(data, ['emissionStandard', 'emission_standard']),
    aspiration: readString(data, ['aspiration']),
    fuelTankCapacity: readNumber(data, ['fuelTankCapacity', 'fuel_tank_capacity']),
    batteryCapacity: readNumber(data, ['batteryCapacity', 'battery_capacity']),
    drivetrain: readString(data, ['drivetrain']),
    gearboxType: readString(data, ['gearboxType', 'gearbox_type']),
    gears: readString(data, ['gears']),
    frontSuspension: readString(data, ['frontSuspension', 'front_suspension']),
    rearSuspension: readString(data, ['rearSuspension', 'rear_suspension']),
    frontBrakes: readString(data, ['frontBrakes', 'front_brakes']),
    rearBrakes: readString(data, ['rearBrakes', 'rear_brakes']),
    vehicleType: readString(data, ['vehicleType', 'vehicle_type']),
    manufacturingCountry: readString(data, ['manufacturingCountry', 'manufacturing_country']),
    topSpeed: readNumber(data, ['topSpeed', 'top_speed']),
    acceleration0to100: readNumber(data, ['acceleration0to100', 'acceleration_0_to_100']),
    fuelConsumptionCombined: readNumber(data, ['fuelConsumptionCombined', 'fuel_consumption_combined']),
    fuelConsumptionUrban: readNumber(data, ['fuelConsumptionUrban', 'fuel_consumption_urban']),
    fuelConsumptionExtraUrban: readNumber(data, ['fuelConsumptionExtraUrban', 'fuel_consumption_extra_urban']),
    co2Emissions: readNumber(data, ['co2Emissions', 'co2_emissions']),
    weight: readNumber(data, ['weight']),
    numberOfSeats: readNumber(data, ['numberOfSeats', 'number_of_seats']),
    numberOfCylinders: readNumber(data, ['numberOfCylinders', 'number_of_cylinders']),
    valvesPerCylinder: readNumber(data, ['valvesPerCylinder', 'valves_per_cylinder']),
    valvetrain: readString(data, ['valvetrain']),
    numberOfDoors: readNumber(data, ['numberOfDoors', 'number_of_doors']),
    bootSpace: readNumber(data, ['bootSpace', 'boot_space']),
    tireWidth: readNumber(data, ['tireWidth', 'tire_width']),
    tireAspectRatio: readNumber(data, ['tireAspectRatio', 'tire_aspect_ratio']),
    tireDiameter: readNumber(data, ['tireDiameter', 'tire_diameter']),
    approvedTires: readStringArray(data, ['approvedTires', 'approved_tires']),
    equipments: readStringArray(data, ['equipments']),
    accentColor: readNullableNumber(data, ['accentColor', 'accent_color']),
    createdAt: readDate(data, ['createdAt', 'created_at']),
    updatedAt: readDate(data, ['updatedAt', 'updated_at']),
    activityCount: readNumber(data, ['activityCount', 'activity_count']),
    airbags: readNumber(data, ['airbags']),
    euroNcapStars: readNumber(data, ['euroNcapStars', 'euroncap_stars']),
    generation: readString(data, ['generation']),
    bodyStyleName: readString(data, ['bodyStyleName', 'body_style_name']),
    engineVariant: readString(data, ['engineVariant', 'engine_variant']),
    particulateFilter: readString(data, ['particulateFilter', 'particulate_filter']),
    adBlue: readBoolean(data, ['adBlue', 'ad_blue']),
    facelift: readBoolean(data, ['facelift']),
    faceliftName: readString(data, ['faceliftName', 'facelift_name']),
    isPendingSync: false,
  };
}

/**
 * Subscribes in real time to `users/{uid}/cars` in Firestore.
 */
export function useCars(uid: string | null) {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setCars([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let snapshotReceived = false;
    const cacheKey = `cars_${uid}`;

    setLoading(true);
    setError(null);

    // Offline-first hydration from local Rust disk cache (instant startup)
    readLocalCache<Car[]>(cacheKey).then((cached) => {
      if (cancelled || snapshotReceived || !cached) return;
      setCars(cached);
      setLoading(false);
    });

    const carsRef = collection(db, 'users', uid, 'cars');
    const unsubscribe = onSnapshot(
      carsRef,
      (snapshot) => {
        snapshotReceived = true;
        const list = snapshot.docs.map(mapDocToCar);
        setCars(list);
        setLoading(false);
        void writeLocalCache(cacheKey, list);
      },
      (err) => {
        setError(err.message || 'Failed to load cars from Firestore.');
        setLoading(false);
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [uid]);

  return { cars, loading, error };
}

const EMPTY_DETAILS: CarSubcollectionsData = {
  mileageLogs: [],
  inspections: [],
  insurances: [],
  vignettes: [],
  fuelLogs: [],
  maintenanceLogs: [],
  tireSets: [],
  diagnosisMessages: [],
};

/**
 * Fetches all subcollections for a specific car (`users/{uid}/cars/{carId}/...`).
 */
export function useCarDetails(uid: string | null, carId: string | null) {
  const [details, setDetails] = useState<CarSubcollectionsData>(EMPTY_DETAILS);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = () => setReloadTick((t) => t + 1);

  useEffect(() => {
    if (!uid || !carId) {
      setDetails(EMPTY_DETAILS);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let remoteReceived = false;
    const cacheKey = `car_details_${uid}_${carId}`;

    setLoading(true);
    setError(null);

    // Offline-first hydration from local Rust disk cache
    readLocalCache<CarSubcollectionsData>(cacheKey).then((cached) => {
      if (cancelled || remoteReceived || !cached) return;
      setDetails(cached);
      setLoading(false);
    });

    const basePath = ['users', uid, 'cars', carId] as const;

    Promise.all([
      getDocs(collection(db, ...basePath, 'mileage_logs')),
      getDocs(collection(db, ...basePath, 'inspections')),
      getDocs(collection(db, ...basePath, 'insurances')),
      getDocs(collection(db, ...basePath, 'vignettes')),
      getDocs(collection(db, ...basePath, 'fuel_logs')),
      getDocs(collection(db, ...basePath, 'maintenance_logs')),
      getDocs(collection(db, ...basePath, 'tire_sets')),
      getDocs(collection(db, ...basePath, 'diagnosis')),
    ])
      .then(([mileageSnap, inspSnap, insSnap, vigSnap, fuelSnap, maintSnap, tireSnap, diagSnap]) => {
        if (cancelled) return;

        const mileageLogs: MileageLog[] = mileageSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              km: readNumber(data, ['mileage', 'km']),
              date: readDate(data, ['date']),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const inspections: VehicleInspection[] = inspSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: readDate(data, ['date']),
              mileage: readNumber(data, ['mileage', 'km']),
              durationValue: readNumber(data, ['durationValue', 'duration_value'], 1),
              durationUnit: readDurationUnit(data, 'YEARS'),
              mileageLogId: readString(data, ['mileageLogId', 'mileage_log_id']),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const insurances: Insurance[] = insSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: readDate(data, ['date']),
              durationValue: readNumber(data, ['durationValue', 'duration_value'], 6),
              durationUnit: readDurationUnit(data, 'MONTHS'),
              provider: readString(data, ['provider']),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const vignettes: Vignette[] = vigSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: readDate(data, ['date']),
              durationValue: readNumber(data, ['durationValue', 'duration_value'], 1),
              durationUnit: readDurationUnit(data, 'MONTHS'),
              country: readString(data, ['country']),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const fuelLogs: FuelLog[] = fuelSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: readDate(data, ['date']),
              km: readNumber(data, ['km', 'mileage']),
              liters: readNumber(data, ['liters']),
              isFullTank: readBoolean(data, ['isFullTank', 'is_full_tank'], true),
              mileageLogId: readString(data, ['mileageLogId', 'mileage_log_id']),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const maintenanceLogs: MaintenanceLog[] = maintSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: readDate(data, ['date']),
              km: readNumber(data, ['km', 'mileage']),
              description: readString(data, ['description']),
              mileageLogId: readString(data, ['mileageLogId', 'mileage_log_id']),
              category: readString(data, ['category'], 'General'),
            };
          })
          .sort((a, b) => b.date.getTime() - a.date.getTime());

        const tireSets: TireSet[] = tireSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              season: readString(data, ['season'], 'SUMMER'),
              brand: readString(data, ['brand']),
              width: readNumber(data, ['width']),
              ratio: readNumber(data, ['ratio']),
              diameter: readNumber(data, ['diameter']),
              dotWeek: readNullableNumber(data, ['dotWeek', 'dot_week']),
              dotYear: readNullableNumber(data, ['dotYear', 'dot_year']),
              isActive: readBoolean(data, ['isActive', 'is_active'], false),
            };
          })
          .sort((a, b) => Number(b.isActive) - Number(a.isActive));

        const diagnosisMessages: DiagnosisMessage[] = diagSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              text: readString(data, ['text']),
              isUser: readBoolean(data, ['isUser', 'is_user'], false),
              timestamp: readNumber(data, ['timestamp'], 0),
            };
          })
          .sort((a, b) => a.timestamp - b.timestamp);

        remoteReceived = true;
        const freshDetails: CarSubcollectionsData = {
          mileageLogs,
          inspections,
          insurances,
          vignettes,
          fuelLogs,
          maintenanceLogs,
          tireSets,
          diagnosisMessages,
        };
        setDetails(freshDetails);
        setLoading(false);
        void writeLocalCache(cacheKey, freshDetails);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load car details from Firestore.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, carId, reloadTick]);

  return { details, loading, error, refetch };
}

/**
 * Creates or updates a car in `users/{uid}/cars/{carId}`.
 */
export async function saveCar(uid: string, car: Omit<Car, 'id' | 'createdAt' | 'updatedAt' | 'isPendingSync'> & { id?: string; createdAt?: Date }): Promise<string> {
  const carId = car.id && car.id.trim() !== '' ? car.id : crypto.randomUUID();
  const now = new Date();
  const carRef = doc(db, 'users', uid, 'cars', carId);

  await setDoc(carRef, {
    id: carId,
    userId: uid,
    name: car.name,
    licensePlate: car.licensePlate.toUpperCase(),
    plateCountry: car.plateCountry,
    make: car.make.trim(),
    model: car.model.trim(),
    generation: car.generation.trim(),
    engineVariant: car.engineVariant.trim(),
    vin: car.vin.trim().toUpperCase(),
    year: car.year,
    engineSize: car.engineSize.trim(),
    fuelType: car.fuelType,
    fuelSystem: car.fuelSystem,
    color: car.color,
    power: car.power,
    powerUnit: car.powerUnit || 'hp',
    torque: car.torque,
    engineCode: car.engineCode.trim(),
    enginePosition: (car.enginePosition ?? '').trim(),
    engineLayout: car.engineLayout,
    cylinderLayout: car.cylinderLayout,
    length: car.length,
    width: car.width,
    height: car.height,
    wheelbase: car.wheelbase,
    emissionStandard: car.emissionStandard,
    aspiration: car.aspiration,
    fuelTankCapacity: car.fuelTankCapacity,
    batteryCapacity: car.batteryCapacity,
    drivetrain: car.drivetrain,
    gearboxType: car.gearboxType,
    gears: car.gears.trim(),
    frontSuspension: car.frontSuspension,
    rearSuspension: car.rearSuspension,
    frontBrakes: car.frontBrakes,
    rearBrakes: car.rearBrakes,
    vehicleType: car.vehicleType,
    manufacturingCountry: car.manufacturingCountry.trim(),
    topSpeed: car.topSpeed,
    acceleration0to100: car.acceleration0to100,
    fuelConsumptionCombined: car.fuelConsumptionCombined,
    fuelConsumptionUrban: car.fuelConsumptionUrban,
    fuelConsumptionExtraUrban: car.fuelConsumptionExtraUrban,
    co2Emissions: car.co2Emissions,
    weight: car.weight,
    numberOfSeats: car.numberOfSeats,
    numberOfCylinders: car.numberOfCylinders,
    valvesPerCylinder: car.valvesPerCylinder,
    valvetrain: car.valvetrain ?? '',
    numberOfDoors: car.numberOfDoors,
    bootSpace: car.bootSpace,
    tireWidth: car.tireWidth,
    tireAspectRatio: car.tireAspectRatio,
    tireDiameter: car.tireDiameter,
    approvedTires: car.approvedTires ?? [],
    equipments: car.equipments,
    accentColor: car.accentColor,
    activityCount: car.activityCount,
    airbags: car.airbags,
    euroNcapStars: car.euroNcapStars,
    bodyStyleName: (car.bodyStyleName ?? '').trim(),
    particulateFilter: (car.particulateFilter ?? '').trim(),
    adBlue: Boolean(car.adBlue),
    facelift: Boolean(car.facelift),
    faceliftName: (car.faceliftName ?? '').trim(),
    createdAt: Timestamp.fromDate(car.createdAt ?? now),
    updatedAt: Timestamp.fromDate(now),
  });

  return carId;
}

/**
 * Checks whether another car of the same user already uses the given VIN.
 */
export async function isVinDuplicate(
  uid: string,
  vin: string,
  excludeCarId?: string | null
): Promise<boolean> {
  const normalized = vin.trim().toUpperCase();
  if (!normalized) return false;
  const carsCol = collection(db, 'users', uid, 'cars');
  const snap = await getDocs(carsCol);
  return snap.docs.some((d) => {
    if (excludeCarId && d.id === excludeCarId) return false;
    const data = d.data();
    const existingVin = String(data.vin ?? '').trim().toUpperCase();
    return existingVin !== '' && existingVin === normalized;
  });
}

/**
 * Deletes a car document from `users/{uid}/cars/{carId}`.
 */
export async function deleteCar(uid: string, carId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId));
  void deleteLocalCache(`car_details_${uid}_${carId}`);
}

export async function addMileageLog(
  uid: string,
  carId: string,
  entry: { km: number; date: Date }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'mileage_logs', id), {
    id,
    km: entry.km,
    mileage: entry.km,
    date: Timestamp.fromDate(entry.date),
  });
}

export async function updateMileageLog(
  uid: string,
  carId: string,
  logId: string,
  entry: { km: number; date: Date }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'mileage_logs', logId), {
    id: logId,
    km: entry.km,
    mileage: entry.km,
    date: Timestamp.fromDate(entry.date),
  });
}

export async function deleteMileageLog(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'mileage_logs', logId));
}

export async function addInspection(
  uid: string,
  carId: string,
  entry: { date: Date; mileage: number; durationValue: number; durationUnit: DurationUnit }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'inspections', id), {
    id,
    date: Timestamp.fromDate(entry.date),
    mileage: entry.mileage,
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    mileageLogId: '',
  });
}

export async function updateInspection(
  uid: string,
  carId: string,
  logId: string,
  entry: { date: Date; mileage: number; durationValue: number; durationUnit: DurationUnit; mileageLogId?: string }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'inspections', logId), {
    id: logId,
    date: Timestamp.fromDate(entry.date),
    mileage: entry.mileage,
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    mileageLogId: entry.mileageLogId ?? '',
  });
}

export async function deleteInspection(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'inspections', logId));
}

export async function addInsurance(
  uid: string,
  carId: string,
  entry: { date: Date; durationValue: number; durationUnit: DurationUnit; provider: string }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'insurances', id), {
    id,
    date: Timestamp.fromDate(entry.date),
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    provider: entry.provider.trim(),
  });
}

export async function updateInsurance(
  uid: string,
  carId: string,
  logId: string,
  entry: { date: Date; durationValue: number; durationUnit: DurationUnit; provider: string }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'insurances', logId), {
    id: logId,
    date: Timestamp.fromDate(entry.date),
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    provider: entry.provider.trim(),
  });
}

export async function deleteInsurance(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'insurances', logId));
}

export async function addVignette(
  uid: string,
  carId: string,
  entry: { date: Date; durationValue: number; durationUnit: DurationUnit; country: string }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'vignettes', id), {
    id,
    date: Timestamp.fromDate(entry.date),
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    country: entry.country.trim(),
  });
}

export async function updateVignette(
  uid: string,
  carId: string,
  logId: string,
  entry: { date: Date; durationValue: number; durationUnit: DurationUnit; country: string }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'vignettes', logId), {
    id: logId,
    date: Timestamp.fromDate(entry.date),
    durationValue: entry.durationValue,
    durationUnit: entry.durationUnit,
    country: entry.country.trim(),
  });
}

export async function deleteVignette(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'vignettes', logId));
}

export async function addFuelLog(
  uid: string,
  carId: string,
  entry: { date: Date; km: number; liters: number; isFullTank: boolean }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'fuel_logs', id), {
    id,
    date: Timestamp.fromDate(entry.date),
    km: entry.km,
    liters: entry.liters,
    isFullTank: entry.isFullTank,
    mileageLogId: '',
  });
}

export async function updateFuelLog(
  uid: string,
  carId: string,
  logId: string,
  entry: { date: Date; km: number; liters: number; isFullTank: boolean; mileageLogId?: string }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'fuel_logs', logId), {
    id: logId,
    date: Timestamp.fromDate(entry.date),
    km: entry.km,
    liters: entry.liters,
    isFullTank: entry.isFullTank,
    mileageLogId: entry.mileageLogId ?? '',
  });
}

export async function deleteFuelLog(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'fuel_logs', logId));
}

export async function addMaintenanceLog(
  uid: string,
  carId: string,
  entry: { date: Date; km: number; category: string; description: string }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'maintenance_logs', id), {
    id,
    date: Timestamp.fromDate(entry.date),
    km: entry.km,
    category: entry.category.trim() || 'General',
    description: entry.description.trim(),
    mileageLogId: '',
  });
}

export async function updateMaintenanceLog(
  uid: string,
  carId: string,
  logId: string,
  entry: { date: Date; km: number; category: string; description: string; mileageLogId?: string }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'maintenance_logs', logId), {
    id: logId,
    date: Timestamp.fromDate(entry.date),
    km: entry.km,
    category: entry.category.trim() || 'General',
    description: entry.description.trim(),
    mileageLogId: entry.mileageLogId ?? '',
  });
}

export async function deleteMaintenanceLog(
  uid: string,
  carId: string,
  logId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'maintenance_logs', logId));
}

export async function addTireSet(
  uid: string,
  carId: string,
  entry: {
    season: string;
    brand: string;
    width: number;
    ratio: number;
    diameter: number;
    dotWeek: number | null;
    dotYear: number | null;
    isActive: boolean;
  }
): Promise<void> {
  const id = crypto.randomUUID();
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'tire_sets', id), {
    id,
    season: entry.season,
    brand: entry.brand.trim(),
    width: entry.width,
    ratio: entry.ratio,
    diameter: entry.diameter,
    dotWeek: entry.dotWeek,
    dotYear: entry.dotYear,
    isActive: entry.isActive,
  });
}

export async function updateTireSet(
  uid: string,
  carId: string,
  tireId: string,
  entry: {
    season: string;
    brand: string;
    width: number;
    ratio: number;
    diameter: number;
    dotWeek: number | null;
    dotYear: number | null;
    isActive: boolean;
  }
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'cars', carId, 'tire_sets', tireId), {
    id: tireId,
    season: entry.season,
    brand: entry.brand.trim(),
    width: entry.width,
    ratio: entry.ratio,
    diameter: entry.diameter,
    dotWeek: entry.dotWeek,
    dotYear: entry.dotYear,
    isActive: entry.isActive,
  });
}

export async function deleteTireSet(
  uid: string,
  carId: string,
  tireId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'cars', carId, 'tire_sets', tireId));
}

export async function addDiagnosisMessage(
  uid: string,
  carId: string,
  message: { text: string; isUser: boolean; timestamp: number }
): Promise<void> {
  await addDoc(collection(db, 'users', uid, 'cars', carId, 'diagnosis'), {
    carId,
    text: message.text,
    isUser: message.isUser,
    timestamp: message.timestamp,
  });
}

export async function clearDiagnosisMessages(uid: string, carId: string): Promise<void> {
  const snap = await getDocs(collection(db, 'users', uid, 'cars', carId, 'diagnosis'));
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}

export interface ExpirationAlertItem {
  carId: string;
  carName: string;
  kind: 'inspection' | 'insurance' | 'vignette';
  expiryDate: Date;
  daysLeft: number;
}

export function useExpirationAlerts(
  uid: string | null,
  cars: Car[],
  enabled: { inspection: boolean; insurance: boolean; vignette: boolean }
): ExpirationAlertItem[] {
  const [alerts, setAlerts] = useState<ExpirationAlertItem[]>([]);
  const carIdsKey = cars.map((c) => c.id).join(',');

  useEffect(() => {
    if (!uid || cars.length === 0 || (!enabled.inspection && !enabled.insurance && !enabled.vignette)) {
      setAlerts([]);
      return;
    }

    let cancelled = false;

    async function loadAlerts() {
      const results: ExpirationAlertItem[] = [];
      await Promise.all(
        cars.map(async (car) => {
          const carName = getCarDisplayName(car);
          const basePath = ['users', uid!, 'cars', car.id] as const;
          const [inspSnap, insSnap, vigSnap] = await Promise.all([
            enabled.inspection ? getDocs(collection(db, ...basePath, 'inspections')) : Promise.resolve(null),
            enabled.insurance ? getDocs(collection(db, ...basePath, 'insurances')) : Promise.resolve(null),
            enabled.vignette ? getDocs(collection(db, ...basePath, 'vignettes')) : Promise.resolve(null),
          ]);

          const checkDocs = (
            snap: typeof inspSnap,
            kind: ExpirationAlertItem['kind'],
            defaultUnit: DurationUnit
          ) => {
            if (!snap || snap.empty) return;
            const parsed = snap.docs
              .map((d) => {
                const data = d.data();
                return {
                  date: readDate(data, ['date']),
                  durationValue: readNumber(data, ['durationValue', 'duration_value'], 1),
                  durationUnit: readDurationUnit(data, defaultUnit),
                };
              })
              .sort((a, b) => b.date.getTime() - a.date.getTime());
            const latest = parsed[0];
            if (!latest) return;
            const expiryDate = computeExpiryDate(latest.date, latest.durationValue, latest.durationUnit);
            const daysLeft = Math.ceil((expiryDate.getTime() - Date.now()) / 86_400_000);
            if (daysLeft <= 30) {
              results.push({ carId: car.id, carName, kind, expiryDate, daysLeft });
            }
          };

          checkDocs(inspSnap, 'inspection', 'YEARS');
          checkDocs(insSnap, 'insurance', 'MONTHS');
          checkDocs(vigSnap, 'vignette', 'MONTHS');
        })
      );

      if (!cancelled) {
        results.sort((a, b) => a.daysLeft - b.daysLeft);
        setAlerts(results);
      }
    }

    loadAlerts().catch(() => {
      if (!cancelled) setAlerts([]);
    });

    return () => {
      cancelled = true;
    };
  }, [uid, carIdsKey, enabled.inspection, enabled.insurance, enabled.vignette]);

  return alerts;
}
