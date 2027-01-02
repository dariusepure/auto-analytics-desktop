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

export const ENGINE_POSITIONS = ['Front', 'Mid', 'Rear'];
export const ENGINE_LAYOUTS = ['Transverse', 'Longitudinal'];
export const CYLINDER_LAYOUTS = ['Inline', 'V', 'W', 'Boxer'];
export const VALVETRAIN_OPTIONS = ['DOHC', 'SOHC', 'OHC', 'OHV'];
export const ASPIRATION_OPTIONS = ['Naturally Aspirated', 'Turbocharged', 'Supercharged'];
export const EMISSION_STANDARDS = ['Non-Euro', 'Euro 1', 'Euro 2', 'Euro 3', 'Euro 4', 'Euro 5', 'Euro 6', 'Euro 6d'];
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
  nameRo: string;
  flag: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'AL', name: 'Albania', nameRo: 'Albania', flag: '🇦🇱' },
  { code: 'AD', name: 'Andorra', nameRo: 'Andorra', flag: '🇦🇩' },
  { code: 'AU', name: 'Australia', nameRo: 'Australia', flag: '🇦🇺' },
  { code: 'AT', name: 'Austria', nameRo: 'Austria', flag: '🇦🇹' },
  { code: 'BY', name: 'Belarus', nameRo: 'Belarus', flag: '🇧🇾' },
  { code: 'BE', name: 'Belgium', nameRo: 'Belgia', flag: '🇧🇪' },
  { code: 'BA', name: 'Bosnia and Herzegovina', nameRo: 'Bosnia și Herțegovina', flag: '🇧🇦' },
  { code: 'BR', name: 'Brazil', nameRo: 'Brazilia', flag: '🇧🇷' },
  { code: 'BG', name: 'Bulgaria', nameRo: 'Bulgaria', flag: '🇧🇬' },
  { code: 'CA', name: 'Canada', nameRo: 'Canada', flag: '🇨🇦' },
  { code: 'CN', name: 'China', nameRo: 'China', flag: '🇨🇳' },
  { code: 'HR', name: 'Croatia', nameRo: 'Croația', flag: '🇭🇷' },
  { code: 'CY', name: 'Cyprus', nameRo: 'Cipru', flag: '🇨🇾' },
  { code: 'CZ', name: 'Czech Republic', nameRo: 'Cehia', flag: '🇨🇿' },
  { code: 'DK', name: 'Denmark', nameRo: 'Danemarca', flag: '🇩🇰' },
  { code: 'EE', name: 'Estonia', nameRo: 'Estonia', flag: '🇪🇪' },
  { code: 'FI', name: 'Finland', nameRo: 'Finlanda', flag: '🇫🇮' },
  { code: 'FR', name: 'France', nameRo: 'Franța', flag: '🇫🇷' },
  { code: 'DE', name: 'Germany', nameRo: 'Germania', flag: '🇩🇪' },
  { code: 'GR', name: 'Greece', nameRo: 'Grecia', flag: '🇬🇷' },
  { code: 'HU', name: 'Hungary', nameRo: 'Ungaria', flag: '🇭🇺' },
  { code: 'IS', name: 'Iceland', nameRo: 'Islanda', flag: '🇮🇸' },
  { code: 'IN', name: 'India', nameRo: 'India', flag: '🇮🇳' },
  { code: 'IE', name: 'Ireland', nameRo: 'Irlanda', flag: '🇮🇪' },
  { code: 'IT', name: 'Italy', nameRo: 'Italia', flag: '🇮🇹' },
  { code: 'JP', name: 'Japan', nameRo: 'Japonia', flag: '🇯🇵' },
  { code: 'LV', name: 'Latvia', nameRo: 'Letonia', flag: '🇱🇻' },
  { code: 'LI', name: 'Liechtenstein', nameRo: 'Liechtenstein', flag: '🇱🇮' },
  { code: 'LT', name: 'Lithuania', nameRo: 'Lituania', flag: '🇱🇹' },
  { code: 'LU', name: 'Luxembourg', nameRo: 'Luxemburg', flag: '🇱🇺' },
  { code: 'MT', name: 'Malta', nameRo: 'Malta', flag: '🇲🇹' },
  { code: 'MX', name: 'Mexico', nameRo: 'Mexic', flag: '🇲🇽' },
  { code: 'MD', name: 'Moldova', nameRo: 'Moldova', flag: '🇲🇩' },
  { code: 'MC', name: 'Monaco', nameRo: 'Monaco', flag: '🇲🇨' },
  { code: 'ME', name: 'Montenegro', nameRo: 'Muntenegru', flag: '🇲🇪' },
  { code: 'NL', name: 'Netherlands', nameRo: 'Olanda', flag: '🇳🇱' },
  { code: 'MK', name: 'North Macedonia', nameRo: 'Macedonia de Nord', flag: '🇲🇰' },
  { code: 'NO', name: 'Norway', nameRo: 'Norvegia', flag: '🇳🇴' },
  { code: 'PL', name: 'Poland', nameRo: 'Polonia', flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal', nameRo: 'Portugalia', flag: '🇵🇹' },
  { code: 'RO', name: 'Romania', nameRo: 'România', flag: '🇷🇴' },
  { code: 'SM', name: 'San Marino', nameRo: 'San Marino', flag: '🇸🇲' },
  { code: 'RS', name: 'Serbia', nameRo: 'Serbia', flag: '🇷🇸' },
  { code: 'SK', name: 'Slovakia', nameRo: 'Slovacia', flag: '🇸🇰' },
  { code: 'SI', name: 'Slovenia', nameRo: 'Slovenia', flag: '🇸🇮' },
  { code: 'KR', name: 'South Korea', nameRo: 'Coreea de Sud', flag: '🇰🇷' },
  { code: 'ES', name: 'Spain', nameRo: 'Spania', flag: '🇪🇸' },
  { code: 'SE', name: 'Sweden', nameRo: 'Suedia', flag: '🇸🇪' },
  { code: 'CH', name: 'Switzerland', nameRo: 'Elveția', flag: '🇨🇭' },
  { code: 'UA', name: 'Ukraine', nameRo: 'Ucraina', flag: '🇺🇦' },
  { code: 'GB', name: 'United Kingdom', nameRo: 'Regatul Unit', flag: '🇬🇧' },
  { code: 'US', name: 'USA', nameRo: 'SUA', flag: '🇺🇸' },
  { code: 'VA', name: 'Vatican City', nameRo: 'Vatican', flag: '🇻🇦' },
];

export const PLATE_COUNTRIES = COUNTRIES;

export const SAFETY_EQUIPMENTS = [
  { id: CarEquipment.ABS, label: 'ABS' },
  { id: CarEquipment.ESP, label: 'ESP' },
  { id: CarEquipment.ASR, label: 'ASR' },
  { id: CarEquipment.TPMS, label: 'TPMS' },
  { id: CarEquipment.ISOFIX, label: 'ISOFIX' },
  { id: CarEquipment.LANE_ASSIST, label: 'Lane Assist' },
  { id: CarEquipment.AEB, label: 'AEB' },
  { id: CarEquipment.BLIND_SPOT, label: 'Blind Spot' },
  { id: CarEquipment.ADAPTIVE_CRUISE, label: 'Adaptive Cruise' },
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

const CAR_OPTION_RO_LABELS: Record<string, string> = {
  // General
  Other: 'Altele',
  // Fuel types
  Petrol: 'Benzină',
  Diesel: 'Motorină',
  Electric: 'Electric',
  Hybrid: 'Hibrid',
  LPG: 'GPL',
  CNG: 'GNC',
  Hydrogen: 'Hidrogen',
  // Fuel systems
  Carburetor: 'Carburator',
  'Single Point Injection': 'Injecție monopunct',
  'Multi Point Injection': 'Injecție multipunct',
  'Direct Injection': 'Injecție directă',
  'Injection Pump': 'Pompă de injecție',
  'Pumpe Duse': 'Pompă-duză (Pumpe Düse)',
  'Common Rail': 'Common Rail',
  // Engine & cylinder layout
  Transverse: 'Transversal',
  Longitudinal: 'Longitudinal',
  Inline: 'În linie',
  V: 'V',
  W: 'W',
  Boxer: 'Boxer',
  // Aspiration
  'Naturally Aspirated': 'Aspirat natural',
  Turbocharged: 'Turbo',
  Supercharged: 'Compresor',
  // Gearbox & drivetrain
  Manual: 'Manuală',
  Automatic: 'Automată',
  CVT: 'CVT',
  DCT: 'DCT',
  AMT: 'AMT',
  FWD: 'Față (FWD)',
  RWD: 'Spate (RWD)',
  AWD: 'Integrală (AWD)',
  // Power units
  hp: 'CP',
  kW: 'kW',
  // Brakes & suspension
  'Ventilated Discs': 'Discuri ventilate',
  'Solid Discs': 'Discuri pline',
  Drums: 'Tamburi',
  'Ceramic Discs': 'Discuri ceramice',
  MacPherson: 'MacPherson',
  'Double Wishbone': 'Braț dublu',
  'Multi-link': 'Multi-link',
  'Torsion Beam': 'Punte de torsiune',
  'Solid Axle': 'Punte rigidă',
  // Vehicle types
  Saloon: 'Berlină',
  Estate: 'Break',
  Hatchback: 'Hatchback',
  Liftback: 'Liftback',
  MPV: 'Monovolum (MPV)',
  SUV: 'SUV',
  Crossover: 'Crossover',
  Coupe: 'Coupe',
  Convertible: 'Decapotabilă',
  Van: 'Dubă',
  Pickup: 'Pickup',
  Fastback: 'Fastback',
  Targa: 'Targa',
  Roadster: 'Roadster',
  Spider: 'Spider',
  'Coupe-Cabriolet': 'Coupe-Cabriolet',
  'Shooting Brake': 'Shooting Brake',
  Minivan: 'Minivan',
  // Colors
  White: 'Alb',
  Black: 'Negru',
  Silver: 'Argintiu',
  Gray: 'Gri',
  Blue: 'Albastru',
  Red: 'Roșu',
  Brown: 'Maro',
  Green: 'Verde',
  Yellow: 'Galben',
  Orange: 'Portocaliu',
  // Tire seasons
  SUMMER: 'Vară',
  WINTER: 'Iarnă',
  ALL_SEASON: 'All Season',
};

export function getCarOptionLabel(value: string, language: string): string {
  if (language !== 'ro') return value;
  return CAR_OPTION_RO_LABELS[value] ?? value;
}

export function getCountryLabel(country: CountryOption, language: string): string {
  return language === 'ro' ? country.nameRo : country.name;
}
