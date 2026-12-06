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

export const TIRE_BRANDS: string[] = [
  'Apollo',
  'Barum',
  'Bfgoodrich',
  'Bridgestone',
  'Continental',
  'Cooper',
  'Debica',
  'Dunlop',
  'Falken',
  'Firestone',
  'Fulda',
  'General Tire',
  'Goodyear',
  'Gt Radial',
  'Hankook',
  'Kleber',
  'Kumho',
  'Laufenn',
  'Matador',
  'Michelin',
  'Nexen',
  'Nokian',
  'Pirelli',
  'Sava',
  'Tigar',
  'Toyo',
  'Uniroyal',
  'Viking',
  'Vredestein',
  'Yokohama',
  'Other',
];

export interface ServiceOperationOption {
  value: string;
  labelEn: string;
  labelRo: string;
}

export const SERVICE_OPERATIONS: ServiceOperationOption[] = [
  { value: 'Oil and Filter Change', labelEn: 'Oil and Filter Change', labelRo: 'Schimb Ulei și Filtru' },
  { value: 'Air Filter Replacement', labelEn: 'Air Filter Replacement', labelRo: 'Înlocuire Filtru Aer' },
  { value: 'Cabin Filter Replacement', labelEn: 'Cabin Filter Replacement', labelRo: 'Înlocuire Filtru Polen' },
  { value: 'Fuel Filter Replacement', labelEn: 'Fuel Filter Replacement', labelRo: 'Înlocuire Filtru Combustibil' },
  { value: 'Brake Pads Replacement', labelEn: 'Brake Pads Replacement', labelRo: 'Înlocuire Plăcuțe Frână' },
  { value: 'Brake Discs Replacement', labelEn: 'Brake Discs Replacement', labelRo: 'Înlocuire Discuri Frână' },
  { value: 'Timing Belt / Water Pump Kit', labelEn: 'Timing Belt / Water Pump Kit', labelRo: 'Kit Distribuție / Pompă Apă' },
  { value: 'Clutch Kit Replacement', labelEn: 'Clutch Kit Replacement', labelRo: 'Înlocuire Kit Ambreiaj' },
  { value: 'Battery Replacement', labelEn: 'Battery Replacement', labelRo: 'Înlocuire Baterie' },
  { value: 'Suspension Overhaul', labelEn: 'Suspension Overhaul', labelRo: 'Revizie Suspensie' },
  { value: 'Wheel Alignment', labelEn: 'Wheel Alignment', labelRo: 'Geometrie Roți' },
  { value: 'AC Recharge (Freon)', labelEn: 'AC Recharge (Freon)', labelRo: 'Încărcare Freon (AC)' },
  { value: 'Spark Plugs Replacement', labelEn: 'Spark Plugs Replacement', labelRo: 'Înlocuire Bujii' },
  { value: 'Engine Overhaul', labelEn: 'Engine Overhaul', labelRo: 'Reparație Capitală Motor' },
  { value: 'Injectors Cleaning/Replacement', labelEn: 'Injectors Cleaning/Replacement', labelRo: 'Curățare/Înlocuire Injectoare' },
  { value: 'Turbocharger Repair/Replacement', labelEn: 'Turbocharger Repair/Replacement', labelRo: 'Reparație/Înlocuire Turbină' },
  { value: 'Transmission Oil Change', labelEn: 'Transmission Oil Change', labelRo: 'Schimb Ulei Cutie Viteze' },
  { value: 'Brake Fluid Change', labelEn: 'Brake Fluid Change', labelRo: 'Schimb Lichid Frână' },
  { value: 'Coolant (Antifreeze) Change', labelEn: 'Coolant (Antifreeze) Change', labelRo: 'Schimb Antigel' },
  { value: 'DPF / EGR Cleaning', labelEn: 'DPF / EGR Cleaning', labelRo: 'Curățare DPF / EGR' },
  { value: 'Accessory Belt Replacement', labelEn: 'Accessory Belt Replacement', labelRo: 'Înlocuire Curea Accesorii' },
  { value: 'Shock Absorbers Replacement', labelEn: 'Shock Absorbers Replacement', labelRo: 'Înlocuire Amortizoare' },
  { value: 'Steering System Repair', labelEn: 'Steering System Repair', labelRo: 'Reparație Sistem Direcție' },
  { value: 'Computer Diagnosis (Tester)', labelEn: 'Computer Diagnosis (Tester)', labelRo: 'Diagnoză Computerizată (Tester)' },
  { value: 'Other (Manual Entry)', labelEn: 'Other (Manual Entry)', labelRo: 'Altele (Introducere manuală)' },
];

export function getServiceOperationLabel(value: string, language: string): string {
  const match = SERVICE_OPERATIONS.find((op) => op.value === value);
  if (!match) return value;
  return language === 'ro' ? match.labelRo : match.labelEn;
}
