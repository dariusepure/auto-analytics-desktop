import { CarEquipment } from '../models/Car';

export const CAR_BRANDS = [
  'Abarth', 'Acura', 'Alfa Romeo', 'Alpine', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Bugatti', 'Buick',
  'BYD', 'Cadillac', 'Caterham', 'Chevrolet', 'Chrysler', 'Citroën', 'Cupra', 'Dacia', 'Daewoo', 'Daihatsu',
  'Dodge', 'DS', 'Ferrari', 'Fiat', 'Ford', 'Genesis', 'GMC', 'Honda', 'Hummer', 'Hyundai', 'Infiniti',
  'Isuzu', 'Jaguar', 'Jeep', 'Kia', 'Koenigsegg', 'Lada', 'Lamborghini', 'Lancia', 'Land Rover', 'Lexus',
  'Lincoln', 'Lotus', 'Lucid', 'Maserati', 'Maybach', 'Mazda', 'McLaren', 'Mercedes-Benz', 'MG', 'MINI',
  'Mitsubishi', 'Morgan', 'Moskvitch', 'Nissan', 'Opel', 'Pagani', 'Peugeot', 'Polestar', 'Porsche', 'Ram',
  'Renault', 'Rimac', 'Rolls-Royce', 'Rover', 'Saab', 'Seat', 'Skoda', 'Smart', 'Ssangyong', 'Subaru',
  'Suzuki', 'Tesla', 'Toyota', 'Trabant', 'Triumph', 'TVR', 'Vauxhall', 'Volkswagen', 'Volvo', 'Wartburg',
  'Other',
];

export const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'LPG', 'CNG', 'Hydrogen'];

export const FUEL_SYSTEMS_BY_FUEL: Record<string, string[]> = {
  Petrol: ['Carburetor', 'Single Point Injection', 'Multi Point Injection', 'Direct Injection'],
  LPG: ['Carburetor', 'Single Point Injection', 'Multi Point Injection', 'Direct Injection'],
  Diesel: ['Injection Pump', 'Pumpe Duse', 'Common Rail'],
};

export const ENGINE_LAYOUTS = ['Transverse', 'Longitudinal'];
export const CYLINDER_LAYOUTS = ['Inline', 'V', 'W', 'Boxer'];
export const ASPIRATION_OPTIONS = ['Naturally Aspirated', 'Turbocharged', 'Supercharged'];
export const EMISSION_STANDARDS = ['Non-Euro', 'Euro 1', 'Euro 2', 'Euro 3', 'Euro 4', 'Euro 5', 'Euro 6'];
export const GEARBOX_TYPES = ['Manual', 'Automatic', 'CVT', 'DCT', 'AMT'];
export const DRIVETRAIN_OPTIONS = ['FWD', 'RWD', 'AWD'];
export const POWER_UNITS = ['hp', 'kW'];

export const BRAKE_OPTIONS = ['Ventilated Discs', 'Solid Discs', 'Drums', 'Ceramic Discs'];
export const FRONT_SUSPENSION_OPTIONS = ['MacPherson', 'Double Wishbone', 'Multi-link'];
export const REAR_SUSPENSION_OPTIONS = ['Torsion Beam', 'Multi-link', 'Solid Axle'];

export const VEHICLE_TYPES = [
  'Saloon', 'Estate', 'Hatchback', 'Liftback', 'MPV', 'SUV', 'Crossover', 'Coupe', 'Convertible', 'Van', 'Pickup',
  'Fastback', 'Targa', 'Roadster', 'Spider', 'Coupe-Cabriolet', 'Shooting Brake', 'Minivan',
];

export const CAR_COLORS = [
  'White', 'Black', 'Silver', 'Gray', 'Blue', 'Red', 'Brown', 'Green', 'Yellow', 'Orange',
];

export const PLATE_COUNTRIES = [
  { code: 'RO', name: 'Romania' },
  { code: 'DE', name: 'Germany' },
  { code: 'IT', name: 'Italy' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AT', name: 'Austria' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BG', name: 'Bulgaria' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'CZ', name: 'Czech Republic' },
  { code: 'DK', name: 'Denmark' },
  { code: 'GR', name: 'Greece' },
  { code: 'HR', name: 'Croatia' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IE', name: 'Ireland' },
  { code: 'MD', name: 'Moldova' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'NO', name: 'Norway' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'RS', name: 'Serbia' },
  { code: 'SE', name: 'Sweden' },
  { code: 'SI', name: 'Slovenia' },
  { code: 'SK', name: 'Slovakia' },
  { code: 'UA', name: 'Ukraine' },
];

export const SAFETY_EQUIPMENTS = [
  { id: CarEquipment.ABS, label: 'ABS' },
  { id: CarEquipment.ESP, label: 'ESP' },
  { id: CarEquipment.ASR, label: 'ASR' },
  { id: CarEquipment.ISOFIX, label: 'ISOFIX' },
];
