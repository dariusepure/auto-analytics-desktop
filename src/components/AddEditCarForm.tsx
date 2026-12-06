import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Car as CarIcon,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileUp,
  ImagePlus,
  Ruler,
  Save,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { CarEquipment, type Car } from '../models/Car';
import { getModelsForBrand } from '../data/carModels';
import { getBrandLogoUrl } from '../utils/brandLogos';
import {
  ASPIRATION_OPTIONS,
  BRAKE_OPTIONS,
  CAR_BRANDS,
  CAR_COLORS,
  COUNTRIES,
  CYLINDER_LAYOUTS,
  DRIVETRAIN_OPTIONS,
  EMISSION_STANDARDS,
  ENGINE_LAYOUTS,
  FRONT_SUSPENSION_OPTIONS,
  FUEL_SYSTEMS_BY_FUEL,
  FUEL_TYPES,
  GEARBOX_TYPES,
  POWER_UNITS,
  REAR_SUSPENSION_OPTIONS,
  SAFETY_EQUIPMENTS,
  VEHICLE_TYPES,
} from '../data/carOptions';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { saveCar } from '../services/carsService';
import { decodeCarDocument } from '../services/geminiService';

interface AddEditCarFormProps {
  uid: string;
  initialCar?: Car | null;
  onCancel: () => void;
  onSaved: () => void;
}

type FormTab = 'identity' | 'engine' | 'dimensions' | 'safety';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid var(--border-strong)',
  backgroundColor: 'var(--bg-input)',
  color: 'var(--text-primary)',
  fontSize: '13.5px',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '12px',
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: '5px',
};

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <div>
      <label style={labelStyle}>
        {label}
        {required ? ' *' : ''}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        style={inputStyle}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label style={labelStyle}>
        {label}
        {required ? ' *' : ''}
      </label>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function MakeSelectField({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = CAR_BRANDS.filter((b) =>
    b.toLowerCase().includes(query.trim().toLowerCase())
  );
  const selectedLogo = getBrandLogoUrl(value);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>Make *</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          ...inputStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          {selectedLogo ? (
            <img
              src={selectedLogo}
              alt={value}
              style={{ width: '20px', height: '20px', objectFit: 'contain', backgroundColor: '#fff', borderRadius: '4px', padding: '1px', flexShrink: 0 }}
            />
          ) : (
            <CarIcon size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: value ? 'var(--text-primary)' : 'var(--text-muted)' }}>
            {value || 'Select...'}
          </span>
        </span>
        <ChevronDown size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: '12px',
            boxShadow: 'var(--card-shadow)',
            zIndex: 40,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '8px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              autoFocus
              placeholder="Search brand..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 10px 7px 30px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {filtered.map((brand) => {
              const logo = getBrandLogoUrl(brand);
              const active = brand === value;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => {
                    onChange(brand);
                    setOpen(false);
                    setQuery('');
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    backgroundColor: active ? 'var(--bg-card-soft)' : 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    textAlign: 'left',
                  }}
                >
                  {logo ? (
                    <img
                      src={logo}
                      alt={brand}
                      style={{ width: '22px', height: '22px', objectFit: 'contain', backgroundColor: '#fff', borderRadius: '5px', padding: '2px', flexShrink: 0 }}
                    />
                  ) : (
                    <CarIcon size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  )}
                  <span>{brand}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ModelSelectField({
  make,
  value,
  onChange,
}: {
  make: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const models = getModelsForBrand(make);
  const [customMode, setCustomMode] = useState(
    () => value !== '' && models.length > 0 && !models.includes(value)
  );

  if (models.length === 0 || customMode) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={labelStyle}>Model *</label>
          {models.length > 0 && (
            <button
              type="button"
              onClick={() => setCustomMode(false)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-text)',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
                marginBottom: '5px',
              }}
            >
              Choose from list
            </button>
          )}
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      </div>
    );
  }

  return (
    <div>
      <label style={labelStyle}>Model *</label>
      <select
        value={models.includes(value) ? value : ''}
        onChange={(e) => {
          if (e.target.value === '__other__') {
            setCustomMode(true);
            onChange('');
          } else {
            onChange(e.target.value);
          }
        }}
        style={inputStyle}
      >
        <option value="">Select...</option>
        {models.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
        <option value="__other__">Other (custom)...</option>
      </select>
    </div>
  );
}

function CountryFlag({ code }: { code: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !code) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt={code}
      onError={() => setFailed(true)}
      style={{
        width: '20px',
        height: '14px',
        objectFit: 'cover',
        borderRadius: '3px',
        border: '1px solid var(--border-color)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}

function CountrySelectField({
  label,
  value,
  mode,
  onChange,
}: {
  label: string;
  value: string;
  mode: 'code' | 'name';
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = COUNTRIES.find((c) =>
    mode === 'code'
      ? c.code.toUpperCase() === value.trim().toUpperCase()
      : c.name.toLowerCase() === value.trim().toLowerCase()
  );

  const filtered = COUNTRIES.filter((c) => {
    const q = query.trim().toLowerCase();
    return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
  });

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          ...inputStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          {selected ? (
            <>
              <CountryFlag code={selected.code} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                {mode === 'code' ? `${selected.name} (${selected.code})` : selected.name}
              </span>
            </>
          ) : (
            <span style={{ color: value ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {value || 'Select...'}
            </span>
          )}
        </span>
        <ChevronDown size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: '12px',
            boxShadow: 'var(--card-shadow)',
            zIndex: 40,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '8px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              autoFocus
              placeholder="Search country..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 10px 7px 30px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {filtered.map((country) => {
              const optionValue = mode === 'code' ? country.code : country.name;
              const active = optionValue.toLowerCase() === value.trim().toLowerCase();
              return (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => {
                    onChange(optionValue);
                    setOpen(false);
                    setQuery('');
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    backgroundColor: active ? 'var(--bg-card-soft)' : 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    textAlign: 'left',
                  }}
                >
                  <CountryFlag code={country.code} />
                  <span>{mode === 'code' ? `${country.name} (${country.code})` : country.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function strNum(n: number | undefined): string {
  return n && n > 0 ? String(n) : '';
}

function toInt(s: string): number {
  const n = Number(s.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function toFloat(s: string): number {
  const n = Number(s.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export default function AddEditCarForm({ uid, initialCar, onCancel, onSaved }: AddEditCarFormProps) {
  const isEditing = Boolean(initialCar);
  const [activeTab, setActiveTab] = useState<FormTab>('identity');

  // Identity
  const [make, setMake] = useState(initialCar?.make ?? '');
  const [model, setModel] = useState(initialCar?.model ?? '');
  const [generation, setGeneration] = useState(initialCar?.generation ?? '');
  const [engineVariant, setEngineVariant] = useState(initialCar?.engineVariant ?? '');
  const [year, setYear] = useState(strNum(initialCar?.year));
  const [color, setColor] = useState(initialCar?.color ?? '');
  const [plateCountry, setPlateCountry] = useState(initialCar?.plateCountry || 'RO');
  const [licensePlate, setLicensePlate] = useState(initialCar?.licensePlate ?? '');
  const [vin, setVin] = useState(initialCar?.vin ?? '');
  const [vehicleType, setVehicleType] = useState(initialCar?.vehicleType ?? '');
  const [manufacturingCountry, setManufacturingCountry] = useState(initialCar?.manufacturingCountry ?? '');

  // Engine & Transmission
  const [fuelType, setFuelType] = useState(initialCar?.fuelType ?? '');
  const [fuelSystem, setFuelSystem] = useState(initialCar?.fuelSystem ?? '');
  const [engineSize, setEngineSize] = useState(initialCar?.engineSize ?? '');
  const [engineCode, setEngineCode] = useState(initialCar?.engineCode ?? '');
  const [engineLayout, setEngineLayout] = useState(initialCar?.engineLayout ?? '');
  const [cylinderLayout, setCylinderLayout] = useState(initialCar?.cylinderLayout ?? '');
  const [numberOfCylinders, setNumberOfCylinders] = useState(strNum(initialCar?.numberOfCylinders));
  const [valvesPerCylinder, setValvesPerCylinder] = useState(strNum(initialCar?.valvesPerCylinder));
  const [aspiration, setAspiration] = useState(initialCar?.aspiration ?? '');
  const [power, setPower] = useState(strNum(initialCar?.power));
  const [powerUnit, setPowerUnit] = useState(initialCar?.powerUnit || 'hp');
  const [torque, setTorque] = useState(strNum(initialCar?.torque));
  const [emissionStandard, setEmissionStandard] = useState(initialCar?.emissionStandard ?? '');
  const [co2Emissions, setCo2Emissions] = useState(strNum(initialCar?.co2Emissions));
  const [fuelConsumptionCombined, setFuelConsumptionCombined] = useState(strNum(initialCar?.fuelConsumptionCombined));
  const [fuelConsumptionUrban, setFuelConsumptionUrban] = useState(strNum(initialCar?.fuelConsumptionUrban));
  const [fuelConsumptionExtraUrban, setFuelConsumptionExtraUrban] = useState(strNum(initialCar?.fuelConsumptionExtraUrban));
  const [fuelTankCapacity, setFuelTankCapacity] = useState(strNum(initialCar?.fuelTankCapacity));
  const [batteryCapacity, setBatteryCapacity] = useState(strNum(initialCar?.batteryCapacity));
  const [gearboxType, setGearboxType] = useState(initialCar?.gearboxType ?? '');
  const [gears, setGears] = useState(initialCar?.gears ?? '');
  const [drivetrain, setDrivetrain] = useState(initialCar?.drivetrain ?? '');

  // Dimensions & Chassis
  const [topSpeed, setTopSpeed] = useState(strNum(initialCar?.topSpeed));
  const [acceleration0to100, setAcceleration0to100] = useState(strNum(initialCar?.acceleration0to100));
  const [length, setLength] = useState(strNum(initialCar?.length));
  const [width, setWidth] = useState(strNum(initialCar?.width));
  const [height, setHeight] = useState(strNum(initialCar?.height));
  const [wheelbase, setWheelbase] = useState(strNum(initialCar?.wheelbase));
  const [weight, setWeight] = useState(strNum(initialCar?.weight));
  const [numberOfDoors, setNumberOfDoors] = useState(strNum(initialCar?.numberOfDoors));
  const [numberOfSeats, setNumberOfSeats] = useState(strNum(initialCar?.numberOfSeats));
  const [bootSpace, setBootSpace] = useState(strNum(initialCar?.bootSpace));
  const [frontSuspension, setFrontSuspension] = useState(initialCar?.frontSuspension ?? '');
  const [rearSuspension, setRearSuspension] = useState(initialCar?.rearSuspension ?? '');
  const [frontBrakes, setFrontBrakes] = useState(initialCar?.frontBrakes ?? '');
  const [rearBrakes, setRearBrakes] = useState(initialCar?.rearBrakes ?? '');
  const [tireWidth, setTireWidth] = useState(strNum(initialCar?.tireWidth));
  const [tireAspectRatio, setTireAspectRatio] = useState(strNum(initialCar?.tireAspectRatio));
  const [tireDiameter, setTireDiameter] = useState(strNum(initialCar?.tireDiameter));

  // Safety & Equipment
  const [airbags, setAirbags] = useState(strNum(initialCar?.airbags));
  const [equipments, setEquipments] = useState<string[]>(initialCar?.equipments ?? []);

  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const { t } = useLanguage();
  const {
    accelerationLabel,
    co2Label,
    consumptionLabel,
    lengthLabel,
    speedLabel,
    volumeLabel,
    weightLabel,
  } = useUnits();

  const handleFileImport = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setScanSuccess(null);
    setScanning(true);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const idx = result.indexOf(',');
          resolve(idx >= 0 ? result.slice(idx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });

      const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      const d = await decodeCarDocument(base64, mimeType);

      if (d.make) setMake(d.make);
      if (d.model) setModel(d.model);
      if (d.generation) setGeneration(d.generation);
      if (d.engineVariant) setEngineVariant(d.engineVariant);
      if (d.year) setYear(String(d.year).replace(/\D/g, '').slice(0, 4));
      if (d.color) setColor(d.color);
      if (d.plateCountry) setPlateCountry(d.plateCountry.toUpperCase());
      const plate = d.licensePlate || d.registrationPlate;
      if (plate) setLicensePlate(plate.toUpperCase());
      if (d.vin) setVin(d.vin.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17));
      if (d.vehicleType) setVehicleType(d.vehicleType);
      if (d.manufacturingCountry) setManufacturingCountry(d.manufacturingCountry);

      if (d.fuelType) setFuelType(d.fuelType);
      if (d.fuelSystem) setFuelSystem(d.fuelSystem);
      if (d.engineSize !== undefined && d.engineSize !== null) setEngineSize(String(d.engineSize));
      if (d.engineCode) setEngineCode(d.engineCode);
      if (d.engineLayout) setEngineLayout(d.engineLayout);
      if (d.cylinderLayout) setCylinderLayout(d.cylinderLayout);
      if (d.numberOfCylinders) setNumberOfCylinders(String(d.numberOfCylinders));
      if (d.valvesPerCylinder) setValvesPerCylinder(String(d.valvesPerCylinder));
      if (d.aspiration) setAspiration(d.aspiration);
      if (d.power) setPower(String(Math.round(Number(d.power)) || ''));
      if (d.powerUnit) setPowerUnit(d.powerUnit);
      if (d.torque) setTorque(String(Math.round(Number(d.torque)) || ''));
      if (d.emissionStandard) setEmissionStandard(d.emissionStandard);
      if (d.co2Emissions) setCo2Emissions(String(Math.round(Number(d.co2Emissions)) || ''));
      if (d.fuelConsumptionCombined) setFuelConsumptionCombined(String(d.fuelConsumptionCombined));
      if (d.fuelConsumptionUrban) setFuelConsumptionUrban(String(d.fuelConsumptionUrban));
      if (d.fuelConsumptionExtraUrban) setFuelConsumptionExtraUrban(String(d.fuelConsumptionExtraUrban));
      if (d.fuelTankCapacity) setFuelTankCapacity(String(d.fuelTankCapacity));
      if (d.batteryCapacity) setBatteryCapacity(String(d.batteryCapacity));
      if (d.gearboxType) setGearboxType(d.gearboxType);
      if (d.gears !== undefined && d.gears !== null) setGears(String(d.gears));
      if (d.drivetrain) setDrivetrain(d.drivetrain);

      if (d.topSpeed) setTopSpeed(String(d.topSpeed));
      if (d.acceleration0to100) setAcceleration0to100(String(d.acceleration0to100));
      if (d.length) setLength(String(d.length));
      if (d.width) setWidth(String(d.width));
      if (d.height) setHeight(String(d.height));
      if (d.wheelbase) setWheelbase(String(d.wheelbase));
      if (d.weight) setWeight(String(d.weight));
      if (d.numberOfDoors) setNumberOfDoors(String(d.numberOfDoors));
      if (d.numberOfSeats) setNumberOfSeats(String(d.numberOfSeats));
      if (d.bootSpace) setBootSpace(String(d.bootSpace));
      if (d.frontSuspension) setFrontSuspension(d.frontSuspension);
      if (d.rearSuspension) setRearSuspension(d.rearSuspension);
      if (d.frontBrakes) setFrontBrakes(d.frontBrakes);
      if (d.rearBrakes) setRearBrakes(d.rearBrakes);
      if (d.tireWidth) setTireWidth(String(d.tireWidth));
      if (d.tireAspectRatio) setTireAspectRatio(String(d.tireAspectRatio));
      if (d.tireDiameter) setTireDiameter(String(d.tireDiameter));
      if (d.airbags) setAirbags(String(d.airbags));

      const nextEq = new Set(equipments);
      if (d.hasAbs) nextEq.add(CarEquipment.ABS);
      if (d.hasEsp) nextEq.add(CarEquipment.ESP);
      if (d.hasAsr) nextEq.add(CarEquipment.ASR);
      if (d.hasIsofix) nextEq.add(CarEquipment.ISOFIX);
      setEquipments(Array.from(nextEq));

      setScanSuccess(t('decodedSuccess'));
    } catch (err: any) {
      setError(err?.message || 'Failed to decode document.');
    } finally {
      setScanning(false);
    }
  };

  const toggleEquipment = (id: string) => {
    setEquipments((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const fuelSystemOptions = FUEL_SYSTEMS_BY_FUEL[fuelType] ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!make.trim() || !model.trim()) {
      setError('Make and Model are required.');
      return;
    }

    setSaving(true);
    try {
      await saveCar(uid, {
        id: initialCar?.id,
        createdAt: initialCar?.createdAt,
        name: initialCar?.name ?? '',
        make: make.trim(),
        model: model.trim(),
        generation,
        engineVariant,
        year: toInt(year),
        color,
        plateCountry,
        licensePlate,
        vin,
        vehicleType,
        manufacturingCountry,
        fuelType,
        fuelSystem,
        engineSize,
        engineCode,
        engineLayout,
        cylinderLayout,
        numberOfCylinders: toInt(numberOfCylinders),
        valvesPerCylinder: toInt(valvesPerCylinder),
        aspiration,
        power: toInt(power),
        powerUnit,
        torque: toInt(torque),
        emissionStandard,
        co2Emissions: toInt(co2Emissions),
        fuelConsumptionCombined: toFloat(fuelConsumptionCombined),
        fuelConsumptionUrban: toFloat(fuelConsumptionUrban),
        fuelConsumptionExtraUrban: toFloat(fuelConsumptionExtraUrban),
        fuelTankCapacity: toFloat(fuelTankCapacity),
        batteryCapacity: toFloat(batteryCapacity),
        gearboxType,
        gears,
        drivetrain,
        topSpeed: toFloat(topSpeed),
        acceleration0to100: toFloat(acceleration0to100),
        length: toInt(length),
        width: toInt(width),
        height: toInt(height),
        wheelbase: toInt(wheelbase),
        weight: toInt(weight),
        numberOfDoors: toInt(numberOfDoors),
        numberOfSeats: toInt(numberOfSeats),
        bootSpace: toInt(bootSpace),
        frontSuspension,
        rearSuspension,
        frontBrakes,
        rearBrakes,
        tireWidth: toInt(tireWidth),
        tireAspectRatio: toInt(tireAspectRatio),
        tireDiameter: toInt(tireDiameter),
        airbags: toInt(airbags),
        equipments,
        accentColor: initialCar?.accentColor ?? null,
        activityCount: initialCar?.activityCount ?? 0,
      });
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Failed to save car.');
    } finally {
      setSaving(false);
    }
  };

  const identityFilled = [make, model, generation, engineVariant, year, color, licensePlate, vin, vehicleType, manufacturingCountry].filter((v) => v.trim() !== '').length;
  const engineFilled = [fuelType, fuelSystem, engineSize, engineCode, engineLayout, cylinderLayout, numberOfCylinders, valvesPerCylinder, aspiration, power, torque, emissionStandard, co2Emissions, fuelConsumptionCombined, fuelConsumptionUrban, fuelConsumptionExtraUrban, fuelTankCapacity, batteryCapacity, gearboxType, gears, drivetrain, topSpeed, acceleration0to100].filter((v) => v.trim() !== '').length;
  const dimensionsFilled = [length, width, height, wheelbase, weight, numberOfDoors, numberOfSeats, bootSpace, frontSuspension, rearSuspension, frontBrakes, rearBrakes, tireWidth, tireAspectRatio, tireDiameter].filter((v) => v.trim() !== '').length;
  const safetyFilled = (airbags.trim() !== '' ? 1 : 0) + equipments.length;

  const tabs: { key: FormTab; label: string; count: number; icon: (a: boolean) => React.ReactNode }[] = [
    { key: 'identity', label: 'Identity', count: identityFilled, icon: (a) => <Tag size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'engine', label: 'Engine & Transmission', count: engineFilled, icon: (a) => <Cpu size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'dimensions', label: 'Dimensions & Chassis', count: dimensionsFilled, icon: (a) => <Ruler size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'safety', label: 'Safety & Equipment', count: safetyFilled, icon: (a) => <ShieldCheck size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
  ];

  const tabOrder: FormTab[] = ['identity', 'engine', 'dimensions', 'safety'];
  const currentTabIdx = tabOrder.indexOf(activeTab);

  return (
    <form onSubmit={handleSubmit} className="anim-fade-slide" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1080px' }}>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFileImport(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFileImport(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Ergonomic Desktop Top Header Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            fontSize: '18px',
            fontWeight: 800,
            padding: 0,
          }}
        >
          <ArrowLeft size={20} />
          {isEditing ? 'Edit Car' : 'Add New Car'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={scanning}
            onClick={() => photoInputRef.current?.click()}
            style={{
              padding: '9px 15px',
              borderRadius: '9999px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--accent-text)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: scanning ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <ImagePlus size={15} />
            {t('importPhoto')}
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={() => pdfInputRef.current?.click()}
            style={{
              padding: '9px 15px',
              borderRadius: '9999px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-card-soft)',
              color: 'var(--accent-text)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: scanning ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <FileUp size={15} />
            {t('importPdf')}
          </button>

          <button
            type="submit"
            disabled={saving || scanning}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '9px 20px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: 'var(--accent)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '13.5px',
              cursor: saving || scanning ? 'not-allowed' : 'pointer',
            }}
          >
            <Save size={15} />
            {saving ? 'Saving...' : t('save')}
          </button>
        </div>
      </div>

      {scanning && (
        <div
          style={{
            backgroundColor: 'var(--bg-card-soft)',
            color: 'var(--accent-text)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '12px 14px',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {t('decodingDocument')}
        </div>
      )}

      {scanSuccess && (
        <div
          style={{
            backgroundColor: 'var(--bg-card-soft)',
            color: 'var(--accent-text)',
            border: '1px solid var(--accent-bright)',
            borderRadius: '10px',
            padding: '12px 14px',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {scanSuccess}
        </div>
      )}

      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            border: '1px solid var(--danger-border)',
            borderRadius: '10px',
            padding: '12px 14px',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* 2-Column Desktop Workspace */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '250px 1fr',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* Left Section Navigation */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-card-soft)',
                  borderRadius: '14px',
                  border: active ? '1.5px solid var(--accent-bright)' : '1px solid var(--border-color)',
                  padding: '11px 13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: active ? 'var(--accent-bright)' : 'var(--bg-badge)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {tab.icon(active)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tab.label}
                    </div>
                    {tab.count > 0 && (
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: '2px',
                          padding: '1px 7px',
                          borderRadius: '5px',
                          backgroundColor: 'var(--bg-badge)',
                          color: 'var(--accent-text)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                        }}
                      >
                        {tab.count} filled
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight size={15} color={active ? 'var(--accent-bright)' : 'var(--text-muted)'} />
              </button>
            );
          })}
        </nav>

        {/* Right Form Panel */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '22px',
            boxShadow: 'var(--card-shadow)',
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', fontSize: '17px', fontWeight: 800, paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
            {tabs[currentTabIdx].label}
          </h3>

          <div key={activeTab} className="anim-slide-right">

          {activeTab === 'identity' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <MakeSelectField
                value={make}
                onChange={(newMake) => {
                  setMake(newMake);
                  const nextModels = getModelsForBrand(newMake);
                  if (nextModels.length > 0 && !nextModels.includes(model)) {
                    setModel('');
                  }
                }}
              />
              <ModelSelectField make={make} value={model} onChange={setModel} />
              <TextField label="Generation" value={generation} onChange={setGeneration} />
              <TextField label="Engine Badge" value={engineVariant} onChange={setEngineVariant} />
              <TextField label="Year" value={year} onChange={(v) => setYear(v.replace(/\D/g, ''))} maxLength={4} />
              <SelectField
                label="Color"
                value={color}
                onChange={setColor}
                options={CAR_COLORS.map((c) => ({ value: c, label: c }))}
              />
              <CountrySelectField
                label="Plate Country"
                value={plateCountry}
                mode="code"
                onChange={setPlateCountry}
              />
              <TextField
                label="License Plate"
                value={licensePlate}
                onChange={(v) => setLicensePlate(v.toUpperCase())}
              />
              <TextField
                label="VIN"
                value={vin}
                onChange={(v) => setVin(v.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, ''))}
                placeholder="17 characters"
                maxLength={17}
              />
              <SelectField
                label="Vehicle Type"
                value={vehicleType}
                onChange={setVehicleType}
                options={VEHICLE_TYPES.map((vt) => ({ value: vt, label: vt }))}
              />
              <CountrySelectField
                label="Manufacturing Country"
                value={manufacturingCountry}
                mode="name"
                onChange={setManufacturingCountry}
              />
            </div>
          )}

          {activeTab === 'engine' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <SelectField
                label="Fuel Type"
                value={fuelType}
                onChange={(v) => {
                  setFuelType(v);
                  setFuelSystem('');
                }}
                options={FUEL_TYPES.map((f) => ({ value: f, label: f }))}
              />
              {fuelSystemOptions.length > 0 ? (
                <SelectField
                  label="Fuel System"
                  value={fuelSystem}
                  onChange={setFuelSystem}
                  options={fuelSystemOptions.map((fs) => ({ value: fs, label: fs }))}
                />
              ) : (
                <TextField label="Fuel System" value={fuelSystem} onChange={setFuelSystem} />
              )}
              <TextField label="Engine Size (L / cc)" value={engineSize} onChange={setEngineSize} />
              <TextField label="Engine Code" value={engineCode} onChange={setEngineCode} />
              <SelectField
                label="Engine Layout"
                value={engineLayout}
                onChange={setEngineLayout}
                options={ENGINE_LAYOUTS.map((o) => ({ value: o, label: o }))}
              />
              <SelectField
                label="Cylinder Layout"
                value={cylinderLayout}
                onChange={setCylinderLayout}
                options={CYLINDER_LAYOUTS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label="Cylinders" value={numberOfCylinders} onChange={(v) => setNumberOfCylinders(v.replace(/\D/g, ''))} />
              <TextField label="Valves per Cylinder" value={valvesPerCylinder} onChange={(v) => setValvesPerCylinder(v.replace(/\D/g, ''))} />
              <SelectField
                label="Aspiration"
                value={aspiration}
                onChange={setAspiration}
                options={ASPIRATION_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label="Power" value={power} onChange={(v) => setPower(v.replace(/\D/g, ''))} />
              <SelectField
                label="Power Unit"
                value={powerUnit}
                onChange={setPowerUnit}
                options={POWER_UNITS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label="Torque (Nm)" value={torque} onChange={(v) => setTorque(v.replace(/\D/g, ''))} />
              <SelectField
                label="Emission Standard"
                value={emissionStandard}
                onChange={setEmissionStandard}
                options={EMISSION_STANDARDS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label={`CO2 Emissions (${co2Label})`} value={co2Emissions} onChange={(v) => setCo2Emissions(v.replace(/\D/g, ''))} />
              <TextField label={`Combined Consumption (${consumptionLabel})`} value={fuelConsumptionCombined} onChange={setFuelConsumptionCombined} />
              <TextField label={`Urban Consumption (${consumptionLabel})`} value={fuelConsumptionUrban} onChange={setFuelConsumptionUrban} />
              <TextField label={`Extra-Urban Consumption (${consumptionLabel})`} value={fuelConsumptionExtraUrban} onChange={setFuelConsumptionExtraUrban} />
              <TextField label={`Fuel Tank Capacity (${volumeLabel})`} value={fuelTankCapacity} onChange={setFuelTankCapacity} />
              <TextField label="Battery Capacity (kWh)" value={batteryCapacity} onChange={setBatteryCapacity} />
              <SelectField
                label="Gearbox Type"
                value={gearboxType}
                onChange={setGearboxType}
                options={GEARBOX_TYPES.map((o) => ({ value: o, label: o }))}
              />
              <TextField label="Gears" value={gears} onChange={setGears} />
              <SelectField
                label="Drivetrain"
                value={drivetrain}
                onChange={setDrivetrain}
                options={DRIVETRAIN_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label={`Top Speed (${speedLabel})`} value={topSpeed} onChange={setTopSpeed} />
              <TextField label={`${accelerationLabel} (s)`} value={acceleration0to100} onChange={setAcceleration0to100} />
            </div>
          )}

          {activeTab === 'dimensions' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <TextField label={`Length (${lengthLabel})`} value={length} onChange={(v) => setLength(v.replace(/\D/g, ''))} />
              <TextField label={`Width (${lengthLabel})`} value={width} onChange={(v) => setWidth(v.replace(/\D/g, ''))} />
              <TextField label={`Height (${lengthLabel})`} value={height} onChange={(v) => setHeight(v.replace(/\D/g, ''))} />
              <TextField label={`Wheelbase (${lengthLabel})`} value={wheelbase} onChange={(v) => setWheelbase(v.replace(/\D/g, ''))} />
              <TextField label={`Weight (${weightLabel})`} value={weight} onChange={(v) => setWeight(v.replace(/\D/g, ''))} />
              <TextField label="Doors" value={numberOfDoors} onChange={(v) => setNumberOfDoors(v.replace(/\D/g, ''))} />
              <TextField label="Seats" value={numberOfSeats} onChange={(v) => setNumberOfSeats(v.replace(/\D/g, ''))} />
              <TextField label="Boot Space (L)" value={bootSpace} onChange={(v) => setBootSpace(v.replace(/\D/g, ''))} />
              <SelectField
                label="Front Suspension"
                value={frontSuspension}
                onChange={setFrontSuspension}
                options={FRONT_SUSPENSION_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <SelectField
                label="Rear Suspension"
                value={rearSuspension}
                onChange={setRearSuspension}
                options={REAR_SUSPENSION_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <SelectField
                label="Front Brakes"
                value={frontBrakes}
                onChange={setFrontBrakes}
                options={BRAKE_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <SelectField
                label="Rear Brakes"
                value={rearBrakes}
                onChange={setRearBrakes}
                options={BRAKE_OPTIONS.map((o) => ({ value: o, label: o }))}
              />
              <TextField label="Tire Width (mm)" value={tireWidth} onChange={(v) => setTireWidth(v.replace(/\D/g, ''))} />
              <TextField label="Tire Aspect Ratio (%)" value={tireAspectRatio} onChange={(v) => setTireAspectRatio(v.replace(/\D/g, ''))} />
              <TextField label="Tire Diameter (in)" value={tireDiameter} onChange={(v) => setTireDiameter(v.replace(/\D/g, ''))} />
            </div>
          )}

          {activeTab === 'safety' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ maxWidth: '220px' }}>
                <TextField label="Airbags" value={airbags} onChange={(v) => setAirbags(v.replace(/\D/g, ''))} />
              </div>
              <div>
                <label style={labelStyle}>Safety Systems</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {SAFETY_EQUIPMENTS.map((eq) => {
                    const active = equipments.includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => toggleEquipment(eq.id)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '9999px',
                          border: active ? 'none' : '1px solid var(--border-strong)',
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-input)',
                          color: active ? '#ffffff' : 'var(--text-primary)',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {eq.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          </div>

          {/* Bottom Step Navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '22px', paddingTop: '14px', borderTop: '1px solid var(--border-color)' }}>
            <button
              type="button"
              disabled={currentTabIdx === 0}
              onClick={() => setActiveTab(tabOrder[currentTabIdx - 1])}
              style={{
                padding: '8px 16px',
                borderRadius: '9999px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: currentTabIdx === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: currentTabIdx === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentTabIdx === tabOrder.length - 1}
              onClick={() => setActiveTab(tabOrder[currentTabIdx + 1])}
              style={{
                padding: '8px 16px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: currentTabIdx === tabOrder.length - 1 ? 'var(--bg-input)' : 'var(--accent)',
                color: currentTabIdx === tabOrder.length - 1 ? 'var(--text-muted)' : '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: currentTabIdx === tabOrder.length - 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
