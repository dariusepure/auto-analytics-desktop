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

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'AL', name: 'Albania', flag: '🇦🇱' },
  { code: 'AD', name: 'Andorra', flag: '🇦🇩' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹' },
  { code: 'BY', name: 'Belarus', flag: '🇧🇾' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪' },
  { code: 'BA', name: 'Bosnia and Herzegovina', flag: '🇧🇦' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'BG', name: 'Bulgaria', flag: '🇧🇬' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'HR', name: 'Croatia', flag: '🇭🇷' },
  { code: 'CY', name: 'Cyprus', flag: '🇨🇾' },
  { code: 'CZ', name: 'Czech Republic', flag: '🇨🇿' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰' },
  { code: 'EE', name: 'Estonia', flag: '🇪🇪' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷' },
  { code: 'HU', name: 'Hungary', flag: '🇭🇺' },
  { code: 'IS', name: 'Iceland', flag: '🇮🇸' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'LV', name: 'Latvia', flag: '🇱🇻' },
  { code: 'LI', name: 'Liechtenstein', flag: '🇱🇮' },
  { code: 'LT', name: 'Lithuania', flag: '🇱🇹' },
  { code: 'LU', name: 'Luxembourg', flag: '🇱🇺' },
  { code: 'MT', name: 'Malta', flag: '🇲🇹' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'MD', name: 'Moldova', flag: '🇲🇩' },
  { code: 'MC', name: 'Monaco', flag: '🇲🇨' },
  { code: 'ME', name: 'Montenegro', flag: '🇲🇪' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'MK', name: 'North Macedonia', flag: '🇲🇰' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'RO', name: 'Romania', flag: '🇷🇴' },
  { code: 'SM', name: 'San Marino', flag: '🇸🇲' },
  { code: 'RS', name: 'Serbia', flag: '🇷🇸' },
  { code: 'SK', name: 'Slovakia', flag: '🇸🇰' },
  { code: 'SI', name: 'Slovenia', flag: '🇸🇮' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭' },
  { code: 'UA', name: 'Ukraine', flag: '🇺🇦' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'USA', flag: '🇺🇸' },
  { code: 'VA', name: 'Vatican City', flag: '🇻🇦' },
];

export const PLATE_COUNTRIES = COUNTRIES;

export const SAFETY_EQUIPMENTS = [
  { id: CarEquipment.ABS, label: 'ABS' },
  { id: CarEquipment.ESP, label: 'ESP' },
  { id: CarEquipment.ASR, label: 'ASR' },
  { id: CarEquipment.ISOFIX, label: 'ISOFIX' },
];
