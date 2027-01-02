import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ConfirmDialog from './ConfirmDialog';
import {
  ArrowLeft,
  Car as CarIcon,
  ChevronDown,
  ChevronRight,
  Cpu,
  Disc,
  FileUp,
  Gauge,
  ImagePlus,
  Leaf,
  Ruler,
  Save,
  Search,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { CarEquipment, type Car } from '../models/Car';
import { getBrandLogoUrl } from '../utils/brandLogos';
import {
  distinctValues,
  filterSpecs,
  getAvailableBrands,
  getBadges,
  getGenerationMeta,
  getGenerations,
  getModelsForBrandFromIndex,
  getVariants,
  getYearsForGeneration,
  loadModelData,
  powerForUnit,
  uniqueValue,
  type EngineSpec,
  type GenerationMeta,
  type ModelGenerationsMap,
} from '../services/carSpecsRepository';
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
  ENGINE_POSITIONS,
  FRONT_SUSPENSION_OPTIONS,
  FUEL_SYSTEMS_BY_FUEL,
  FUEL_TYPES,
  GEARBOX_TYPES,
  getCarOptionLabel,
  getCountryLabel,
  POWER_UNITS,
  REAR_SUSPENSION_OPTIONS,
  SAFETY_EQUIPMENTS,
  VALVETRAIN_OPTIONS,
  VEHICLE_TYPES,
} from '../data/carOptions';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { isVinDuplicate, saveCar } from '../services/carsService';
import { decodeCarDocument, type ScannedCarData } from '../services/geminiService';

interface AddEditCarFormProps {
  uid: string;
  initialCar?: Car | null;
  onCancel: () => void;
  onSaved: () => void;
}

type FormTab = 'identity' | 'engine' | 'emissions' | 'transmission' | 'dimensions' | 'chassis' | 'safety';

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

function ComboboxField({
  label,
  value,
  onChange,
  onSelectOption,
  onClear,
  options,
  placeholder,
  required,
  maxLength,
  numericOnly,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  onSelectOption?: (val: string) => void;
  onClear?: () => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  numericOnly?: boolean;
  suffix?: string;
}) {
  const [open, setOpen] = useState(false);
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

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options;
    const matches = options.filter((opt) => opt.toLowerCase().includes(q));
    // If the current value is an exact match, show all options when user clicks chevron so they can switch easily
    if (options.some((opt) => opt.toLowerCase() === q)) return options;
    return matches;
  }, [options, value]);

  const hasOptions = options.length > 0;
  const rightPad = (value ? 26 : 0) + (hasOptions ? 24 : 0) + 12;

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>
        {label}
        {required ? ' *' : ''}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          onFocus={() => {
            if (hasOptions) setOpen(true);
          }}
          onChange={(e) => {
            const next = numericOnly ? e.target.value.replace(/\D/g, '') : e.target.value;
            onChange(next);
            if (hasOptions) setOpen(true);
          }}
          style={{
            ...inputStyle,
            paddingRight: `${rightPad}px`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
          }}
        >
          {value && (
            <button
              type="button"
              onClick={() => {
                if (onClear) {
                  onClear();
                } else {
                  onChange('');
                }
                if (hasOptions) setOpen(true);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
              }}
              title="Clear"
            >
              <X size={14} />
            </button>
          )}
          {hasOptions && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </div>

      {open && filtered.length > 0 && (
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
            zIndex: 45,
            maxHeight: '220px',
            overflowY: 'auto',
          }}
        >
          {filtered.map((opt) => {
            const active = opt.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (onSelectOption) {
                    onSelectOption(opt);
                  } else {
                    onChange(opt);
                  }
                  setOpen(false);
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
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>{suffix ? `${opt} ${suffix}` : opt}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MakeSelectField({
  label,
  selectLabel,
  searchPlaceholder,
  brands,
  value,
  onChange,
}: {
  label: string;
  selectLabel: string;
  searchPlaceholder: string;
  brands: string[];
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

  const { language } = useLanguage();
  const filtered = brands.filter((b) => {
    const q = query.trim().toLowerCase();
    return b.toLowerCase().includes(q) || getCarOptionLabel(b, language).toLowerCase().includes(q);
  });
  const selectedLogo = getBrandLogoUrl(value);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <label style={labelStyle}>{label} *</label>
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
            {value ? getCarOptionLabel(value, language) : selectLabel}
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
              placeholder={searchPlaceholder}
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
                  <span>{getCarOptionLabel(brand, language)}</span>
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
  label,
  selectLabel,
  chooseFromListLabel,
  otherCustomLabel,
  models,
  value,
  onChange,
}: {
  label: string;
  selectLabel: string;
  chooseFromListLabel: string;
  otherCustomLabel: string;
  models: string[];
  value: string;
  onChange: (val: string) => void;
}) {
  const [customMode, setCustomMode] = useState(false);

  useEffect(() => {
    if (value && models.length > 0 && !models.includes(value)) {
      setCustomMode(true);
    } else if (!value || models.includes(value)) {
      setCustomMode(false);
    }
  }, [models, value]);

  if (models.length === 0 || customMode) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={labelStyle}>{label} *</label>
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
              {chooseFromListLabel}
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
      <label style={labelStyle}>{label} *</label>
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
        <option value="">{selectLabel}</option>
        {models.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
        <option value="__other__">{otherCustomLabel}</option>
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
  selectLabel,
  searchPlaceholder,
  value,
  mode,
  onChange,
}: {
  label: string;
  selectLabel: string;
  searchPlaceholder: string;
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

  const { language } = useLanguage();
  const selected = COUNTRIES.find((c) =>
    mode === 'code'
      ? c.code.toUpperCase() === value.trim().toUpperCase()
      : c.name.toLowerCase() === value.trim().toLowerCase() || c.nameRo.toLowerCase() === value.trim().toLowerCase()
  );

  const filtered = COUNTRIES.filter((c) => {
    const q = query.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.nameRo.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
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
                {getCountryLabel(selected, language)}
              </span>
            </>
          ) : (
            <span style={{ color: value ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {value || selectLabel}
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
              placeholder={searchPlaceholder}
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
                  <span>{getCountryLabel(country, language)}</span>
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
  const [vinWarning, setVinWarning] = useState<string | null>(null);
  const [vehicleType, setVehicleType] = useState(initialCar?.vehicleType ?? '');
  const [manufacturingCountry, setManufacturingCountry] = useState(initialCar?.manufacturingCountry ?? '');

  // Engine & Transmission
  const [fuelType, setFuelType] = useState(initialCar?.fuelType ?? '');
  const [fuelSystem, setFuelSystem] = useState(initialCar?.fuelSystem ?? '');
  const [engineSize, setEngineSize] = useState(initialCar?.engineSize ?? '');
  const [engineCode, setEngineCode] = useState(initialCar?.engineCode ?? '');
  const [enginePosition, setEnginePosition] = useState(initialCar?.enginePosition ?? '');
  const [engineLayout, setEngineLayout] = useState(initialCar?.engineLayout ?? '');
  const [cylinderLayout, setCylinderLayout] = useState(initialCar?.cylinderLayout ?? '');
  const [numberOfCylinders, setNumberOfCylinders] = useState(strNum(initialCar?.numberOfCylinders));
  const [valvesPerCylinder, setValvesPerCylinder] = useState(strNum(initialCar?.valvesPerCylinder));
  const [totalValves, setTotalValves] = useState(() => {
    const c = initialCar?.numberOfCylinders ?? 0;
    const v = initialCar?.valvesPerCylinder ?? 0;
    return c > 0 && v > 0 ? String(c * v) : '';
  });
  const [valvetrain, setValvetrain] = useState(initialCar?.valvetrain ?? '');
  const [aspiration, setAspiration] = useState(initialCar?.aspiration ?? '');
  const [power, setPower] = useState(strNum(initialCar?.power));
  const [powerUnit, setPowerUnit] = useState(initialCar?.powerUnit || 'hp');
  const [torque, setTorque] = useState(strNum(initialCar?.torque));
  const [emissionStandard, setEmissionStandard] = useState(initialCar?.emissionStandard ?? '');
  const [particulateFilter, setParticulateFilter] = useState(initialCar?.particulateFilter ?? '');
  const [adBlue, setAdBlue] = useState(Boolean(initialCar?.adBlue));
  const [facelift, setFacelift] = useState(Boolean(initialCar?.facelift));
  const [faceliftName, setFaceliftName] = useState(initialCar?.faceliftName ?? '');
  const [bodyStyleName] = useState(initialCar?.bodyStyleName ?? '');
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
  const [approvedTires, setApprovedTires] = useState<string[]>(initialCar?.approvedTires ?? []);
  const [newApprovedTire, setNewApprovedTire] = useState('');

  // Safety & Equipment
  const [airbags, setAirbags] = useState(strNum(initialCar?.airbags));
  const [euroNcapStars, setEuroNcapStars] = useState(
    initialCar?.euroNcapStars && initialCar.euroNcapStars >= 1 && initialCar.euroNcapStars <= 5
      ? String(initialCar.euroNcapStars)
      : ''
  );
  const [equipments, setEquipments] = useState<string[]>(initialCar?.equipments ?? []);

  // JSON Dataset Catalog State (mirrors Android CarSpecsRepository + AddCarScreen)
  const [availableBrands, setAvailableBrands] = useState<string[]>(CAR_BRANDS);
  const [modelsForBrand, setModelsForBrand] = useState<string[]>([]);
  const [modelData, setModelData] = useState<ModelGenerationsMap | null>(null);

  useEffect(() => {
    let active = true;
    getAvailableBrands().then((brands) => {
      if (active && brands.length > 0) {
        setAvailableBrands([...brands, 'Other']);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!make.trim()) {
      setModelsForBrand([]);
      return;
    }
    getModelsForBrandFromIndex(make).then((models) => {
      if (active) setModelsForBrand(models);
    });
    return () => {
      active = false;
    };
  }, [make]);

  useEffect(() => {
    let active = true;
    if (!make.trim() || !model.trim()) {
      setModelData(null);
      return;
    }
    loadModelData(make, model).then((data) => {
      if (active) setModelData(data);
    });
    return () => {
      active = false;
    };
  }, [make, model]);

  const generationsForModel = useMemo(() => getGenerations(modelData), [modelData]);
  const badgesForGen = useMemo(() => getBadges(modelData, generation), [modelData, generation]);
  const variantsForBadge = useMemo(
    () => getVariants(modelData, generation, engineVariant),
    [modelData, generation, engineVariant]
  );

  const yearCatalogOptions = useMemo(
    () =>
      !generation.trim() && variantsForBadge.length === 0
        ? []
        : getYearsForGeneration(generation, variantsForBadge),
    [generation, variantsForBadge]
  );

  const engineSizeCatalogOptions = useMemo(
    () => distinctValues(variantsForBadge, (s) => s.displacementCc),
    [variantsForBadge]
  );

  const fuelCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.mappedFuel).filter((f) =>
      FUEL_TYPES.includes(f)
    );
    return matched.length > 0 ? matched : FUEL_TYPES;
  }, [variantsForBadge]);

  const powerCatalogOptions = useMemo(
    () => distinctValues(variantsForBadge, (s) => powerForUnit(s, powerUnit)),
    [variantsForBadge, powerUnit]
  );

  const emissionCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.euroStandard).filter((e) =>
      EMISSION_STANDARDS.includes(e)
    );
    return matched.length > 0 ? matched : EMISSION_STANDARDS;
  }, [variantsForBadge]);

  const gearboxCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.mappedGearbox).filter((g) =>
      GEARBOX_TYPES.includes(g)
    );
    return matched.length > 0 ? matched : GEARBOX_TYPES;
  }, [variantsForBadge]);

  const gearsCatalogOptions = useMemo(
    () => distinctValues(variantsForBadge, (s) => s.mappedGears),
    [variantsForBadge]
  );

  const drivetrainCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.mappedDrivetrain).filter((d) =>
      DRIVETRAIN_OPTIONS.includes(d)
    );
    return matched.length > 0 ? matched : DRIVETRAIN_OPTIONS;
  }, [variantsForBadge]);

  const aspirationCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.aspiration).filter((a) =>
      ASPIRATION_OPTIONS.includes(a)
    );
    return matched.length > 0 ? matched : ASPIRATION_OPTIONS;
  }, [variantsForBadge]);

  const valvetrainCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.valvetrain);
    return matched.length > 0 ? matched : VALVETRAIN_OPTIONS;
  }, [variantsForBadge]);

  const cylinderLayoutCatalogOptions = useMemo(() => {
    const matched = distinctValues(variantsForBadge, (s) => s.mappedCylinderLayout).filter((c) =>
      CYLINDER_LAYOUTS.includes(c)
    );
    return matched.length > 0 ? matched : CYLINDER_LAYOUTS;
  }, [variantsForBadge]);

  const clearEngineSpecs = () => {
    setEngineCode('');
    setEngineSize('');
    setFuelType('');
    setFuelSystem('');
    setAspiration('');
    setValvesPerCylinder('');
    setTotalValves('');
    setValvetrain('');
    setPower('');
    setTorque('');
    setCylinderLayout('');
    setNumberOfCylinders('');
    setEmissionStandard('');
    setTopSpeed('');
    setAcceleration0to100('');
    setFuelConsumptionCombined('');
    setFuelConsumptionUrban('');
    setFuelConsumptionExtraUrban('');
    setCo2Emissions('');
    setFuelTankCapacity('');
    setDrivetrain('');
    setGearboxType('');
    setGears('');
    setParticulateFilter('');
    setAdBlue(false);
    setFacelift(false);
    setFaceliftName('');
  };

  const applyGenerationMeta = (meta: GenerationMeta | null) => {
    if (!meta) return;
    if (meta.enginePosition && ENGINE_POSITIONS.includes(meta.enginePosition)) {
      setEnginePosition(meta.enginePosition);
    }
    if (meta.engineLayout && ENGINE_LAYOUTS.includes(meta.engineLayout)) setEngineLayout(meta.engineLayout);
    if (meta.manufacturingCountry) setManufacturingCountry(meta.manufacturingCountry);
    if (meta.length) setLength(meta.length);
    if (meta.width) setWidth(meta.width);
    if (meta.height) setHeight(meta.height);
    if (meta.wheelbase) setWheelbase(meta.wheelbase);
    if (meta.weight) setWeight(meta.weight);
    if (meta.bootSpace) setBootSpace(meta.bootSpace);
    if (meta.numberOfSeats) setNumberOfSeats(meta.numberOfSeats);
    if (meta.numberOfDoors) setNumberOfDoors(meta.numberOfDoors);
    if (meta.vehicleType && VEHICLE_TYPES.includes(meta.vehicleType)) setVehicleType(meta.vehicleType);
    if (meta.frontSuspension && FRONT_SUSPENSION_OPTIONS.includes(meta.frontSuspension)) {
      setFrontSuspension(meta.frontSuspension);
    }
    if (meta.rearSuspension && REAR_SUSPENSION_OPTIONS.includes(meta.rearSuspension)) {
      setRearSuspension(meta.rearSuspension);
    }
    if (meta.frontBrakes && BRAKE_OPTIONS.includes(meta.frontBrakes)) setFrontBrakes(meta.frontBrakes);
    if (meta.rearBrakes && BRAKE_OPTIONS.includes(meta.rearBrakes)) setRearBrakes(meta.rearBrakes);
    if (meta.tireWidth) setTireWidth(meta.tireWidth);
    if (meta.tireAspectRatio) setTireAspectRatio(meta.tireAspectRatio);
    if (meta.tireDiameter) setTireDiameter(meta.tireDiameter);
    if (Array.isArray(meta.approvedTires) && meta.approvedTires.length > 0) {
      setApprovedTires(meta.approvedTires);
    }

    if (meta.safety) {
      if (meta.safety.airbags.length > 0 && !airbags.trim()) {
        setAirbags(String(meta.safety.airbags[0]));
      }
      if (meta.safety.euroNcapStars) {
        setEuroNcapStars(String(meta.safety.euroNcapStars));
      }
      if (meta.safety.equipmentIds.length > 0) {
        setEquipments((prev) => Array.from(new Set([...prev, ...meta.safety.equipmentIds])));
      }
    }
  };

  const applyUniqueSpecs = (specs: EngineSpec[], resetAmbiguous: boolean, unitOverride?: string) => {
    if (specs.length === 0) return;
    const activePowerUnit = unitOverride ?? powerUnit;

    const uCode = uniqueValue(specs, (s) => s.engineCode);
    if (uCode) setEngineCode(uCode);
    else if (resetAmbiguous) setEngineCode('');

    const uAsp = uniqueValue(specs, (s) => s.aspiration);
    if (uAsp && ASPIRATION_OPTIONS.includes(uAsp)) setAspiration(uAsp);
    else if (resetAmbiguous) setAspiration('');

    const uCc = uniqueValue(specs, (s) => s.displacementCc);
    if (uCc) setEngineSize(uCc);
    else if (resetAmbiguous) setEngineSize('');

    const uFuel = uniqueValue(specs, (s) => s.mappedFuel);
    if (uFuel && FUEL_TYPES.includes(uFuel)) setFuelType(uFuel);
    else if (resetAmbiguous) setFuelType('');

    const uFsys = uniqueValue(specs, (s) => s.mappedFuelSystem);
    if (uFsys) setFuelSystem(uFsys);
    else if (resetAmbiguous) setFuelSystem('');

    const uPower = uniqueValue(specs, (s) => powerForUnit(s, activePowerUnit));
    if (uPower) setPower(uPower);
    else if (resetAmbiguous) setPower('');

    const uTorque = uniqueValue(specs, (s) => s.torqueNm);
    if (uTorque) setTorque(uTorque);
    else if (resetAmbiguous) setTorque('');

    const uCylLayout = uniqueValue(specs, (s) => s.mappedCylinderLayout);
    if (uCylLayout && CYLINDER_LAYOUTS.includes(uCylLayout)) setCylinderLayout(uCylLayout);
    else if (resetAmbiguous) setCylinderLayout('');

    const uCylCount = uniqueValue(specs, (s) => s.mappedCylinderCount);
    if (uCylCount) setNumberOfCylinders(uCylCount);
    else if (resetAmbiguous) setNumberOfCylinders('');

    const uValvesPerCyl = uniqueValue(specs, (s) => s.valvesPerCylinder);
    if (uValvesPerCyl) {
      setValvesPerCylinder(uValvesPerCyl);
      const cylNum = parseInt(uCylCount || numberOfCylinders, 10) || 0;
      const vpcNum = parseInt(uValvesPerCyl, 10) || 0;
      if (cylNum > 0 && vpcNum > 0) setTotalValves(String(cylNum * vpcNum));
    } else if (resetAmbiguous) {
      setValvesPerCylinder('');
      setTotalValves('');
    }

    const uValvetrain = uniqueValue(specs, (s) => s.valvetrain);
    if (uValvetrain) setValvetrain(uValvetrain);
    else if (resetAmbiguous) setValvetrain('');

    const uEuro = uniqueValue(specs, (s) => s.euroStandard);
    if (uEuro && EMISSION_STANDARDS.includes(uEuro)) setEmissionStandard(uEuro);
    else if (resetAmbiguous) setEmissionStandard('');

    const uTop = uniqueValue(specs, (s) => s.topSpeedKmh);
    if (uTop) setTopSpeed(uTop);
    else if (resetAmbiguous) setTopSpeed('');

    const uAcc = uniqueValue(specs, (s) => s.zeroToHundredS);
    if (uAcc) setAcceleration0to100(uAcc);
    else if (resetAmbiguous) setAcceleration0to100('');

    const uComb = uniqueValue(specs, (s) => s.fuelCombinedL100);
    if (uComb) setFuelConsumptionCombined(uComb);
    else if (resetAmbiguous) setFuelConsumptionCombined('');

    const uCity = uniqueValue(specs, (s) => s.fuelCityL100);
    if (uCity) setFuelConsumptionUrban(uCity);
    else if (resetAmbiguous) setFuelConsumptionUrban('');

    const uHwy = uniqueValue(specs, (s) => s.fuelHighwayL100);
    if (uHwy) setFuelConsumptionExtraUrban(uHwy);
    else if (resetAmbiguous) setFuelConsumptionExtraUrban('');

    const uCo2 = uniqueValue(specs, (s) => s.co2Gkm);
    if (uCo2) setCo2Emissions(uCo2);
    else if (resetAmbiguous) setCo2Emissions('');

    const uTank = uniqueValue(specs, (s) => s.fuelTankCapacityL);
    if (uTank) setFuelTankCapacity(uTank);
    else if (resetAmbiguous) setFuelTankCapacity('');

    const uDrv = uniqueValue(specs, (s) => s.mappedDrivetrain);
    if (uDrv && DRIVETRAIN_OPTIONS.includes(uDrv)) setDrivetrain(uDrv);
    else if (resetAmbiguous) setDrivetrain('');

    const uGb = uniqueValue(specs, (s) => s.mappedGearbox);
    if (uGb && GEARBOX_TYPES.includes(uGb)) setGearboxType(uGb);
    else if (resetAmbiguous) setGearboxType('');

    const uGears = uniqueValue(specs, (s) => s.mappedGears);
    if (uGears) setGears(uGears);
    else if (resetAmbiguous) setGears('');

    const uWeight = uniqueValue(specs, (s) => s.weight);
    if (uWeight) setWeight(uWeight);

    const uPf = uniqueValue(specs, (s) => s.particulateFilter);
    if (uPf) setParticulateFilter(uPf);
    else if (resetAmbiguous) setParticulateFilter('');

    const distinctAdBlue = Array.from(new Set(specs.map((s) => s.adBlue)));
    if (distinctAdBlue.length === 1) setAdBlue(distinctAdBlue[0]);
    else if (resetAmbiguous) setAdBlue(false);

    const distinctFacelift = Array.from(new Set(specs.map((s) => s.facelift)));
    if (distinctFacelift.length === 1) setFacelift(distinctFacelift[0]);
    else if (resetAmbiguous) setFacelift(false);

    const uFaceliftName = uniqueValue(specs, (s) => s.faceliftName);
    if (uFaceliftName) setFaceliftName(uFaceliftName);
    else if (resetAmbiguous) setFaceliftName('');
  };

  const cascadeNarrowSpecs = (overrides: {
    power?: string;
    powerUnit?: string;
    engineSize?: string;
    fuelType?: string;
    gearboxType?: string;
    gears?: string;
    drivetrain?: string;
    emissionStandard?: string;
  }) => {
    if (variantsForBadge.length === 0) return;
    const nextUnit = overrides.powerUnit ?? powerUnit;
    const narrowed = filterSpecs(variantsForBadge, {
      power: overrides.power ?? power,
      powerUnit: nextUnit,
      engineSize: overrides.engineSize ?? engineSize,
      fuelType: overrides.fuelType ?? fuelType,
      gearboxType: overrides.gearboxType ?? gearboxType,
      gears: overrides.gears ?? gears,
      drivetrain: overrides.drivetrain ?? drivetrain,
      emissionStandard: overrides.emissionStandard ?? emissionStandard,
    });
    applyUniqueSpecs(narrowed, false, nextUnit);
  };

  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [scannedModal, setScannedModal] = useState<{
    raw: ScannedCarData;
    items: { key: keyof ScannedCarData; label: string; displayValue: string; checked: boolean }[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showDiscardDialog) {
        e.stopPropagation();
        setShowDiscardDialog(false);
      } else if (scannedModal) {
        e.stopPropagation();
        setScannedModal(null);
      } else if (!saving && !scanning) {
        e.stopPropagation();
        setShowDiscardDialog(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showDiscardDialog, scannedModal, saving, scanning]);
  const { language, t } = useLanguage();
  const toOptions = (items: string[]) =>
    items.map((item) => ({ value: item, label: getCarOptionLabel(item, language) }));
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

      const candidateFields: {
        key: keyof ScannedCarData;
        label: string;
        value: unknown;
        unit?: string;
        group: string;
      }[] = [
        { key: 'make', label: 'Make', value: d.make, group: 'Identity' },
        { key: 'model', label: 'Model', value: d.model, group: 'Identity' },
        { key: 'generation', label: 'Generation', value: d.generation, group: 'Identity' },
        { key: 'engineVariant', label: 'Engine Badge', value: d.engineVariant, group: 'Identity' },
        { key: 'year', label: 'Year', value: d.year, group: 'Identity' },
        { key: 'color', label: 'Color', value: d.color, group: 'Identity' },
        { key: 'plateCountry', label: 'Plate Country', value: d.plateCountry, group: 'Identity' },
        { key: 'licensePlate', label: 'License Plate', value: d.licensePlate || d.registrationPlate, group: 'Identity' },
        { key: 'vin', label: 'VIN', value: d.vin, group: 'Identity' },
        { key: 'vehicleType', label: 'Vehicle Type', value: d.vehicleType, group: 'Identity' },
        { key: 'manufacturingCountry', label: 'Manufacturing Country', value: d.manufacturingCountry, group: 'Identity' },
        { key: 'fuelType', label: 'Fuel Type', value: d.fuelType, group: 'Engine' },
        { key: 'fuelSystem', label: 'Fuel System', value: d.fuelSystem, group: 'Engine' },
        { key: 'engineSize', label: 'Engine Size', value: d.engineSize, unit: 'cc', group: 'Engine' },
        { key: 'engineCode', label: 'Engine Code', value: d.engineCode, group: 'Engine' },
        { key: 'engineLayout', label: 'Engine Layout', value: d.engineLayout, group: 'Engine' },
        { key: 'cylinderLayout', label: 'Cylinder Layout', value: d.cylinderLayout, group: 'Engine' },
        { key: 'numberOfCylinders', label: 'Cylinders', value: d.numberOfCylinders, group: 'Engine' },
        { key: 'valvesPerCylinder', label: 'Valves / Cylinder', value: d.valvesPerCylinder, group: 'Engine' },
        { key: 'aspiration', label: 'Aspiration', value: d.aspiration, group: 'Engine' },
        { key: 'power', label: 'Power', value: d.power, unit: d.powerUnit || 'hp', group: 'Engine' },
        { key: 'torque', label: 'Torque', value: d.torque, unit: 'Nm', group: 'Engine' },
        { key: 'emissionStandard', label: 'Emission Standard', value: d.emissionStandard, group: 'Engine' },
        { key: 'co2Emissions', label: 'CO2 Emissions', value: d.co2Emissions, unit: 'g/km', group: 'Engine' },
        { key: 'fuelConsumptionCombined', label: 'Combined Consumption', value: d.fuelConsumptionCombined, unit: 'L/100km', group: 'Engine' },
        { key: 'fuelConsumptionUrban', label: 'Urban Consumption', value: d.fuelConsumptionUrban, unit: 'L/100km', group: 'Engine' },
        { key: 'fuelConsumptionExtraUrban', label: 'Extra-Urban Consumption', value: d.fuelConsumptionExtraUrban, unit: 'L/100km', group: 'Engine' },
        { key: 'fuelTankCapacity', label: 'Fuel Tank', value: d.fuelTankCapacity, unit: 'L', group: 'Engine' },
        { key: 'batteryCapacity', label: 'Battery Capacity', value: d.batteryCapacity, unit: 'kWh', group: 'Engine' },
        { key: 'gearboxType', label: 'Gearbox', value: d.gearboxType, group: 'Engine' },
        { key: 'gears', label: 'Gears', value: d.gears, group: 'Engine' },
        { key: 'drivetrain', label: 'Drivetrain', value: d.drivetrain, group: 'Engine' },
        { key: 'topSpeed', label: 'Top Speed', value: d.topSpeed, unit: 'km/h', group: 'Engine' },
        { key: 'acceleration0to100', label: '0-100 km/h', value: d.acceleration0to100, unit: 's', group: 'Engine' },
        { key: 'length', label: 'Length', value: d.length, unit: 'mm', group: 'Dimensions' },
        { key: 'width', label: 'Width', value: d.width, unit: 'mm', group: 'Dimensions' },
        { key: 'height', label: 'Height', value: d.height, unit: 'mm', group: 'Dimensions' },
        { key: 'wheelbase', label: 'Wheelbase', value: d.wheelbase, unit: 'mm', group: 'Dimensions' },
        { key: 'weight', label: 'Weight', value: d.weight, unit: 'kg', group: 'Dimensions' },
        { key: 'numberOfDoors', label: 'Doors', value: d.numberOfDoors, group: 'Dimensions' },
        { key: 'numberOfSeats', label: 'Seats', value: d.numberOfSeats, group: 'Dimensions' },
        { key: 'bootSpace', label: 'Boot Space', value: d.bootSpace, unit: 'L', group: 'Dimensions' },
        { key: 'frontSuspension', label: 'Front Suspension', value: d.frontSuspension, group: 'Dimensions' },
        { key: 'rearSuspension', label: 'Rear Suspension', value: d.rearSuspension, group: 'Dimensions' },
        { key: 'frontBrakes', label: 'Front Brakes', value: d.frontBrakes, group: 'Dimensions' },
        { key: 'rearBrakes', label: 'Rear Brakes', value: d.rearBrakes, group: 'Dimensions' },
        { key: 'tireWidth', label: 'Tire Width', value: d.tireWidth, unit: 'mm', group: 'Dimensions' },
        { key: 'tireAspectRatio', label: 'Tire Aspect Ratio', value: d.tireAspectRatio, unit: '%', group: 'Dimensions' },
        { key: 'tireDiameter', label: 'Tire Diameter', value: d.tireDiameter, unit: 'in', group: 'Dimensions' },
        { key: 'airbags', label: 'Airbags', value: d.airbags, group: 'Safety' },
        { key: 'hasAbs', label: 'ABS', value: d.hasAbs ? '✓ Enabled' : '', group: 'Safety' },
        { key: 'hasEsp', label: 'ESP', value: d.hasEsp ? '✓ Enabled' : '', group: 'Safety' },
        { key: 'hasAsr', label: 'ASR', value: d.hasAsr ? '✓ Enabled' : '', group: 'Safety' },
        { key: 'hasIsofix', label: 'ISOFIX', value: d.hasIsofix ? '✓ Enabled' : '', group: 'Safety' },
      ];

      const items = candidateFields
        .filter((f) => f.value !== undefined && f.value !== null && String(f.value).trim() !== '')
        .map((f) => {
          const rawStr = String(f.value).trim();
          const withUnit = f.unit && !rawStr.toLowerCase().includes(f.unit.toLowerCase())
            ? `${rawStr} ${f.unit}`
            : rawStr;
          return {
            key: f.key,
            label: f.label,
            displayValue: `[${f.group}] ${withUnit}`,
            checked: true,
          };
        });

      if (items.length === 0) {
        throw new Error('No recognizable specifications found in this document.');
      }

      setScannedModal({ raw: d, items });
    } catch (err: any) {
      setError(err?.message || 'Failed to decode document.');
    } finally {
      setScanning(false);
    }
  };

  const applyScannedSelection = () => {
    if (!scannedModal) return;
    const d = scannedModal.raw;
    const selectedKeys = new Set(
      scannedModal.items.filter((i) => i.checked).map((i) => i.key)
    );

    if (selectedKeys.has('make') && d.make) setMake(d.make);
    if (selectedKeys.has('model') && d.model) setModel(d.model);
    if (selectedKeys.has('generation') && d.generation) setGeneration(d.generation);
    if (selectedKeys.has('engineVariant') && d.engineVariant) setEngineVariant(d.engineVariant);
    if (selectedKeys.has('year') && d.year) setYear(String(d.year).replace(/\D/g, '').slice(0, 4));
    if (selectedKeys.has('color') && d.color) setColor(d.color);
    if (selectedKeys.has('plateCountry') && d.plateCountry) setPlateCountry(d.plateCountry.toUpperCase());
    const plate = d.licensePlate || d.registrationPlate;
    if (selectedKeys.has('licensePlate') && plate) setLicensePlate(plate.toUpperCase());
    if (selectedKeys.has('vin') && d.vin) setVin(d.vin.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17));
    if (selectedKeys.has('vehicleType') && d.vehicleType) setVehicleType(d.vehicleType);
    if (selectedKeys.has('manufacturingCountry') && d.manufacturingCountry) setManufacturingCountry(d.manufacturingCountry);

    if (selectedKeys.has('fuelType') && d.fuelType) setFuelType(d.fuelType);
    if (selectedKeys.has('fuelSystem') && d.fuelSystem) setFuelSystem(d.fuelSystem);
    if (selectedKeys.has('engineSize') && d.engineSize !== undefined && d.engineSize !== null) setEngineSize(String(d.engineSize));
    if (selectedKeys.has('engineCode') && d.engineCode) setEngineCode(d.engineCode);
    if (selectedKeys.has('engineLayout') && d.engineLayout) setEngineLayout(d.engineLayout);
    if (selectedKeys.has('cylinderLayout') && d.cylinderLayout) setCylinderLayout(d.cylinderLayout);
    if (selectedKeys.has('numberOfCylinders') && d.numberOfCylinders) setNumberOfCylinders(String(d.numberOfCylinders));
    if (selectedKeys.has('valvesPerCylinder') && d.valvesPerCylinder) setValvesPerCylinder(String(d.valvesPerCylinder));
    if (selectedKeys.has('aspiration') && d.aspiration) setAspiration(d.aspiration);
    if (selectedKeys.has('power') && d.power) setPower(String(Math.round(Number(d.power)) || ''));
    if (selectedKeys.has('powerUnit') && d.powerUnit) setPowerUnit(d.powerUnit);
    if (selectedKeys.has('torque') && d.torque) setTorque(String(Math.round(Number(d.torque)) || ''));
    if (selectedKeys.has('emissionStandard') && d.emissionStandard) setEmissionStandard(d.emissionStandard);
    if (selectedKeys.has('co2Emissions') && d.co2Emissions) setCo2Emissions(String(Math.round(Number(d.co2Emissions)) || ''));
    if (selectedKeys.has('fuelConsumptionCombined') && d.fuelConsumptionCombined) setFuelConsumptionCombined(String(d.fuelConsumptionCombined));
    if (selectedKeys.has('fuelConsumptionUrban') && d.fuelConsumptionUrban) setFuelConsumptionUrban(String(d.fuelConsumptionUrban));
    if (selectedKeys.has('fuelConsumptionExtraUrban') && d.fuelConsumptionExtraUrban) setFuelConsumptionExtraUrban(String(d.fuelConsumptionExtraUrban));
    if (selectedKeys.has('fuelTankCapacity') && d.fuelTankCapacity) setFuelTankCapacity(String(d.fuelTankCapacity));
    if (selectedKeys.has('batteryCapacity') && d.batteryCapacity) setBatteryCapacity(String(d.batteryCapacity));
    if (selectedKeys.has('gearboxType') && d.gearboxType) setGearboxType(d.gearboxType);
    if (selectedKeys.has('gears') && d.gears !== undefined && d.gears !== null) setGears(String(d.gears));
    if (selectedKeys.has('drivetrain') && d.drivetrain) setDrivetrain(d.drivetrain);

    if (selectedKeys.has('topSpeed') && d.topSpeed) setTopSpeed(String(d.topSpeed));
    if (selectedKeys.has('acceleration0to100') && d.acceleration0to100) setAcceleration0to100(String(d.acceleration0to100));
    if (selectedKeys.has('length') && d.length) setLength(String(d.length));
    if (selectedKeys.has('width') && d.width) setWidth(String(d.width));
    if (selectedKeys.has('height') && d.height) setHeight(String(d.height));
    if (selectedKeys.has('wheelbase') && d.wheelbase) setWheelbase(String(d.wheelbase));
    if (selectedKeys.has('weight') && d.weight) setWeight(String(d.weight));
    if (selectedKeys.has('numberOfDoors') && d.numberOfDoors) setNumberOfDoors(String(d.numberOfDoors));
    if (selectedKeys.has('numberOfSeats') && d.numberOfSeats) setNumberOfSeats(String(d.numberOfSeats));
    if (selectedKeys.has('bootSpace') && d.bootSpace) setBootSpace(String(d.bootSpace));
    if (selectedKeys.has('frontSuspension') && d.frontSuspension) setFrontSuspension(d.frontSuspension);
    if (selectedKeys.has('rearSuspension') && d.rearSuspension) setRearSuspension(d.rearSuspension);
    if (selectedKeys.has('frontBrakes') && d.frontBrakes) setFrontBrakes(d.frontBrakes);
    if (selectedKeys.has('rearBrakes') && d.rearBrakes) setRearBrakes(d.rearBrakes);
    if (selectedKeys.has('tireWidth') && d.tireWidth) setTireWidth(String(d.tireWidth));
    if (selectedKeys.has('tireAspectRatio') && d.tireAspectRatio) setTireAspectRatio(String(d.tireAspectRatio));
    if (selectedKeys.has('tireDiameter') && d.tireDiameter) setTireDiameter(String(d.tireDiameter));
    if (selectedKeys.has('airbags') && d.airbags) setAirbags(String(d.airbags));

    const nextEq = new Set(equipments);
    if (selectedKeys.has('hasAbs') && d.hasAbs) nextEq.add(CarEquipment.ABS);
    if (selectedKeys.has('hasEsp') && d.hasEsp) nextEq.add(CarEquipment.ESP);
    if (selectedKeys.has('hasAsr') && d.hasAsr) nextEq.add(CarEquipment.ASR);
    if (selectedKeys.has('hasIsofix') && d.hasIsofix) nextEq.add(CarEquipment.ISOFIX);
    setEquipments(Array.from(nextEq));

    setScannedModal(null);
    setScanSuccess(t('decodedSuccess'));
  };

  const toggleEquipment = (id: string) => {
    setEquipments((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const fuelSystemOptions = useMemo(() => {
    const base = FUEL_SYSTEMS_BY_FUEL[fuelType] ?? [];
    const matched = distinctValues(variantsForBadge, (s) => s.mappedFuelSystem).filter((fs) =>
      base.includes(fs)
    );
    return matched.length > 0 ? matched : base;
  }, [variantsForBadge, fuelType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!make.trim() || !model.trim()) {
      setError('Make and Model are required.');
      return;
    }

    setSaving(true);
    try {
      if (vin.trim()) {
        const duplicate = await isVinDuplicate(uid, vin, initialCar?.id);
        if (duplicate) {
          setError(
            language === 'ro'
              ? 'Există deja o mașină înregistrată cu acest VIN.'
              : 'A car with this VIN already exists.'
          );
          setSaving(false);
          return;
        }
      }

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
        enginePosition,
        engineLayout,
        cylinderLayout,
        numberOfCylinders: toInt(numberOfCylinders),
        valvesPerCylinder: toInt(valvesPerCylinder),
        valvetrain,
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
        approvedTires,
        airbags: toInt(airbags),
        euroNcapStars: Math.min(5, Math.max(0, toInt(euroNcapStars))),
        bodyStyleName,
        particulateFilter:
          fuelType === 'Diesel'
            ? particulateFilter.toUpperCase() === 'DPF'
              ? 'DPF'
              : 'None'
            : fuelType === 'Petrol' || fuelType === 'LPG'
            ? particulateFilter.toUpperCase() === 'GPF'
              ? 'GPF'
              : 'None'
            : '',
        adBlue: fuelType === 'Diesel' ? adBlue : false,
        facelift,
        faceliftName,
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
  const engineFilled = [fuelType, fuelSystem, engineSize, engineCode, engineLayout, cylinderLayout, numberOfCylinders, valvesPerCylinder, valvetrain, aspiration, power, torque].filter((v) => v.trim() !== '').length;
  const emissionsFilled = [emissionStandard, co2Emissions, fuelConsumptionCombined, fuelConsumptionUrban, fuelConsumptionExtraUrban].filter((v) => v.trim() !== '').length + (adBlue ? 1 : 0) + (particulateFilter && particulateFilter.toLowerCase() !== 'none' ? 1 : 0);
  const transmissionFilled = [gearboxType, gears, drivetrain, topSpeed, acceleration0to100].filter((v) => v.trim() !== '').length;
  const dimensionsFilled = [length, width, height, wheelbase, weight, numberOfDoors, numberOfSeats, bootSpace, fuelTankCapacity, batteryCapacity].filter((v) => v.trim() !== '').length;
  const chassisFilled = [frontSuspension, rearSuspension, frontBrakes, rearBrakes, tireWidth, tireAspectRatio, tireDiameter].filter((v) => v.trim() !== '').length;
  const safetyFilled = (airbags.trim() !== '' ? 1 : 0) + (euroNcapStars.trim() !== '' ? 1 : 0) + equipments.length;

  const tabs: { key: FormTab; label: string; count: number; icon: (a: boolean) => React.ReactNode }[] = [
    { key: 'identity', label: t('tabIdentity'), count: identityFilled, icon: (a) => <Tag size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'engine', label: t('tabEngine'), count: engineFilled, icon: (a) => <Cpu size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'emissions', label: t('tabEmissions'), count: emissionsFilled, icon: (a) => <Leaf size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'transmission', label: t('tabTransmission'), count: transmissionFilled, icon: (a) => <Gauge size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'dimensions', label: t('tabDimensions'), count: dimensionsFilled, icon: (a) => <Ruler size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'chassis', label: t('tabChassis'), count: chassisFilled, icon: (a) => <Disc size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    { key: 'safety', label: t('tabSafety'), count: safetyFilled, icon: (a) => <ShieldCheck size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
  ];

  const tabOrder: FormTab[] = ['identity', 'engine', 'emissions', 'transmission', 'dimensions', 'chassis', 'safety'];
  const currentTabIdx = tabOrder.indexOf(activeTab);

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
          e.preventDefault();
        }
      }}
      className="anim-fade-slide"
      style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1080px' }}
    >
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
          onClick={() => setShowDiscardDialog(true)}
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
          {isEditing ? t('editCar') : t('addNewCar')}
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
            {saving ? t('saving') : t('save')}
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
                        {tab.count} {t('filled')}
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
                label={t('fieldMake')}
                selectLabel={t('selectOption')}
                searchPlaceholder={t('searchBrand')}
                brands={availableBrands}
                value={make}
                onChange={(newMake) => {
                  if (newMake !== make) {
                    setMake(newMake);
                    setModel('');
                    setGeneration('');
                    setEngineVariant('');
                    setYear('');
                    clearEngineSpecs();
                  }
                }}
              />
              <ModelSelectField
                label={t('fieldModel')}
                selectLabel={t('selectOption')}
                chooseFromListLabel={t('chooseFromList')}
                otherCustomLabel={t('otherCustom')}
                models={modelsForBrand}
                value={model}
                onChange={(newModel) => {
                  if (newModel !== model) {
                    setModel(newModel);
                    setGeneration('');
                    setEngineVariant('');
                    setYear('');
                    clearEngineSpecs();
                  }
                }}
              />
              <ComboboxField
                label={t('fieldGeneration')}
                value={generation}
                options={generationsForModel}
                onChange={(val) => setGeneration(val)}
                onClear={() => {
                  setGeneration('');
                  setEngineVariant('');
                  setYear('');
                  clearEngineSpecs();
                }}
                onSelectOption={(genOption) => {
                  if (generation !== genOption) {
                    setEngineVariant('');
                    setYear('');
                    clearEngineSpecs();
                  }
                  setGeneration(genOption);
                  applyGenerationMeta(getGenerationMeta(modelData, genOption));
                }}
              />
              <ComboboxField
                label={t('fieldEngineBadge')}
                value={engineVariant}
                options={badgesForGen}
                onChange={(val) => setEngineVariant(val)}
                onClear={() => {
                  setEngineVariant('');
                  clearEngineSpecs();
                }}
                onSelectOption={(badge) => {
                  setEngineVariant(badge);
                  const matches = getVariants(modelData, generation, badge);
                  applyUniqueSpecs(matches, true);
                }}
              />
              <ComboboxField
                label={t('fieldYear')}
                value={year}
                options={yearCatalogOptions}
                numericOnly
                maxLength={4}
                onChange={(v) => setYear(v)}
              />
              <SelectField
                label={t('fieldColor')}
                placeholder={t('selectOption')}
                value={color}
                onChange={setColor}
                options={toOptions(CAR_COLORS)}
              />
              <CountrySelectField
                label={t('fieldPlateCountry')}
                selectLabel={t('selectOption')}
                searchPlaceholder={t('searchCountry')}
                value={plateCountry}
                mode="code"
                onChange={setPlateCountry}
              />
              <TextField
                label={t('fieldLicensePlate')}
                value={licensePlate}
                onChange={(v) => setLicensePlate(v.toUpperCase())}
              />
              <div>
                <TextField
                  label={t('fieldVin')}
                  value={vin}
                  onChange={(v) => {
                    const upper = v.toUpperCase();
                    const cleaned = upper.replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17);
                    if (upper.length > cleaned.length && /[^A-HJ-NPR-Z0-9]/.test(upper)) {
                      setVinWarning(
                        language === 'ro'
                          ? 'VIN nu poate conține I, O, Q sau caractere speciale.'
                          : 'VIN cannot contain I, O, Q, or special characters.'
                      );
                    } else {
                      setVinWarning(null);
                    }
                    setVin(cleaned);
                  }}
                  maxLength={17}
                />
                {vinWarning && (
                  <div style={{ fontSize: '11.5px', color: '#f59e0b', marginTop: '4px', fontWeight: 600 }}>
                    {vinWarning}
                  </div>
                )}
              </div>
              <SelectField
                label={t('fieldVehicleType')}
                placeholder={t('selectOption')}
                value={vehicleType}
                onChange={setVehicleType}
                options={toOptions(VEHICLE_TYPES)}
              />
              <CountrySelectField
                label={t('fieldMfgCountry')}
                selectLabel={t('selectOption')}
                searchPlaceholder={t('searchCountry')}
                value={manufacturingCountry}
                mode="name"
                onChange={setManufacturingCountry}
              />
            </div>
          )}

          {activeTab === 'engine' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <SelectField
                label={t('fieldFuelType')}
                placeholder={t('selectOption')}
                value={fuelType}
                onChange={(v) => {
                  setFuelType(v);
                  setFuelSystem('');
                  cascadeNarrowSpecs({ fuelType: v });
                }}
                options={toOptions(fuelCatalogOptions)}
              />
              {fuelSystemOptions.length > 0 ? (
                <SelectField
                  label={t('fieldFuelSystem')}
                  placeholder={t('selectOption')}
                  value={fuelSystem}
                  onChange={setFuelSystem}
                  options={toOptions(fuelSystemOptions)}
                />
              ) : (
                <TextField label={t('fieldFuelSystem')} value={fuelSystem} onChange={setFuelSystem} />
              )}
              <ComboboxField
                label={`${t('fieldEngineSize')} (L / cc)`}
                value={engineSize}
                options={engineSizeCatalogOptions}
                suffix="cc"
                onChange={(v) => setEngineSize(v)}
                onSelectOption={(v) => {
                  setEngineSize(v);
                  cascadeNarrowSpecs({ engineSize: v });
                }}
              />
              <TextField label={t('fieldEngineCode')} value={engineCode} onChange={setEngineCode} />
              <SelectField
                label={language === 'ro' ? 'Poziție motor' : 'Engine Position'}
                placeholder={t('selectOption')}
                value={enginePosition}
                onChange={setEnginePosition}
                options={toOptions(ENGINE_POSITIONS)}
              />
              <SelectField
                label={t('fieldEngineLayout')}
                placeholder={t('selectOption')}
                value={engineLayout}
                onChange={setEngineLayout}
                options={toOptions(ENGINE_LAYOUTS)}
              />
              <SelectField
                label={t('fieldCylinderLayout')}
                placeholder={t('selectOption')}
                value={cylinderLayout}
                onChange={setCylinderLayout}
                options={toOptions(cylinderLayoutCatalogOptions)}
              />
              <TextField
                label={t('fieldCylinders')}
                value={numberOfCylinders}
                onChange={(v) => {
                  const clean = v.replace(/\D/g, '');
                  setNumberOfCylinders(clean);
                  const cyl = parseInt(clean, 10) || 0;
                  const vpc = parseInt(valvesPerCylinder, 10) || 0;
                  const tot = parseInt(totalValves, 10) || 0;
                  if (cyl > 0 && vpc > 0) setTotalValves(String(cyl * vpc));
                  else if (cyl > 0 && tot > 0 && tot % cyl === 0) setValvesPerCylinder(String(tot / cyl));
                }}
              />
              <TextField
                label={t('fieldValves')}
                value={valvesPerCylinder}
                onChange={(v) => {
                  const clean = v.replace(/\D/g, '');
                  setValvesPerCylinder(clean);
                  const cyl = parseInt(numberOfCylinders, 10) || 0;
                  const vpc = parseInt(clean, 10) || 0;
                  const tot = parseInt(totalValves, 10) || 0;
                  if (cyl > 0 && vpc > 0) setTotalValves(String(cyl * vpc));
                  else if (vpc > 0 && tot > 0 && tot % vpc === 0) setNumberOfCylinders(String(tot / vpc));
                }}
              />
              <TextField
                label={t('fieldTotalValves')}
                value={totalValves}
                onChange={(v) => {
                  const clean = v.replace(/\D/g, '');
                  setTotalValves(clean);
                  const tot = parseInt(clean, 10) || 0;
                  const cyl = parseInt(numberOfCylinders, 10) || 0;
                  const vpc = parseInt(valvesPerCylinder, 10) || 0;
                  if (tot > 0 && cyl > 0 && tot % cyl === 0) setValvesPerCylinder(String(tot / cyl));
                  else if (tot > 0 && vpc > 0 && tot % vpc === 0) setNumberOfCylinders(String(tot / vpc));
                }}
              />
              <ComboboxField
                label={t('fieldValvetrain')}
                value={valvetrain}
                options={valvetrainCatalogOptions}
                onChange={setValvetrain}
              />
              <SelectField
                label={t('fieldAspiration')}
                placeholder={t('selectOption')}
                value={aspiration}
                onChange={setAspiration}
                options={toOptions(aspirationCatalogOptions)}
              />
              <ComboboxField
                label={t('fieldPower')}
                value={power}
                options={powerCatalogOptions}
                numericOnly
                suffix={powerUnit}
                onChange={(v) => setPower(v)}
                onSelectOption={(v) => {
                  setPower(v);
                  cascadeNarrowSpecs({ power: v });
                }}
              />
              <SelectField
                label={t('fieldPowerUnit')}
                placeholder={t('selectOption')}
                value={powerUnit}
                onChange={(nextUnit) => {
                  setPowerUnit(nextUnit);
                  if (variantsForBadge.length > 0) {
                    const narrowed = filterSpecs(variantsForBadge, {
                      powerUnit: nextUnit,
                      engineSize,
                      fuelType,
                      gearboxType,
                      gears,
                      drivetrain,
                      emissionStandard,
                      excludeField: 'power',
                    });
                    const uPower = uniqueValue(narrowed, (s) => powerForUnit(s, nextUnit));
                    if (uPower) setPower(uPower);
                  }
                }}
                options={toOptions(POWER_UNITS)}
              />
              <TextField label={`${t('fieldTorque')} (Nm)`} value={torque} onChange={(v) => setTorque(v.replace(/\D/g, ''))} />
            </div>
          )}

          {activeTab === 'emissions' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <SelectField
                label={t('fieldEmission')}
                placeholder={t('selectOption')}
                value={emissionStandard}
                onChange={(v) => {
                  setEmissionStandard(v);
                  cascadeNarrowSpecs({ emissionStandard: v });
                }}
                options={toOptions(emissionCatalogOptions)}
              />
              <TextField label={`${t('fieldCo2')} (${co2Label})`} value={co2Emissions} onChange={(v) => setCo2Emissions(v.replace(/\D/g, ''))} />
              {(fuelType === 'Petrol' || fuelType === 'LPG') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', alignSelf: 'end', paddingBottom: '6px' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={particulateFilter.toUpperCase() === 'GPF'}
                      onChange={(e) => setParticulateFilter(e.target.checked ? 'GPF' : 'None')}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }}
                    />
                    GPF
                  </label>
                </div>
              )}
              {fuelType === 'Diesel' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', alignSelf: 'end', paddingBottom: '6px' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={particulateFilter.toUpperCase() === 'DPF'}
                      onChange={(e) => setParticulateFilter(e.target.checked ? 'DPF' : 'None')}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }}
                    />
                    DPF
                  </label>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={adBlue}
                      onChange={(e) => setAdBlue(e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }}
                    />
                    {t('fieldAdBlue')}
                  </label>
                </div>
              )}
              <TextField label={`${t('fieldConsCombined')} (${consumptionLabel})`} value={fuelConsumptionCombined} onChange={setFuelConsumptionCombined} />
              <TextField label={`${t('fieldConsUrban')} (${consumptionLabel})`} value={fuelConsumptionUrban} onChange={setFuelConsumptionUrban} />
              <TextField label={`${t('fieldConsExtra')} (${consumptionLabel})`} value={fuelConsumptionExtraUrban} onChange={setFuelConsumptionExtraUrban} />
            </div>
          )}

          {activeTab === 'transmission' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <SelectField
                label={t('fieldGearbox')}
                placeholder={t('selectOption')}
                value={gearboxType}
                onChange={(v) => {
                  setGearboxType(v);
                  cascadeNarrowSpecs({ gearboxType: v });
                }}
                options={toOptions(gearboxCatalogOptions)}
              />
              <ComboboxField
                label={t('fieldGears')}
                value={gears}
                options={gearsCatalogOptions}
                onChange={(v) => setGears(v)}
                onSelectOption={(v) => {
                  setGears(v);
                  cascadeNarrowSpecs({ gears: v });
                }}
              />
              <SelectField
                label={t('fieldDrivetrain')}
                placeholder={t('selectOption')}
                value={drivetrain}
                onChange={(v) => {
                  setDrivetrain(v);
                  cascadeNarrowSpecs({ drivetrain: v });
                }}
                options={toOptions(drivetrainCatalogOptions)}
              />
              <TextField label={`${t('fieldTopSpeed')} (${speedLabel})`} value={topSpeed} onChange={setTopSpeed} />
              <TextField label={`${accelerationLabel} (s)`} value={acceleration0to100} onChange={setAcceleration0to100} />
            </div>
          )}

          {activeTab === 'dimensions' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <TextField label={`${t('fieldLength')} (${lengthLabel})`} value={length} onChange={(v) => setLength(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldWidth')} (${lengthLabel})`} value={width} onChange={(v) => setWidth(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldHeight')} (${lengthLabel})`} value={height} onChange={(v) => setHeight(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldWheelbase')} (${lengthLabel})`} value={wheelbase} onChange={(v) => setWheelbase(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldWeight')} (${weightLabel})`} value={weight} onChange={(v) => setWeight(v.replace(/\D/g, ''))} />
              <TextField label={t('fieldDoors')} value={numberOfDoors} onChange={(v) => setNumberOfDoors(v.replace(/\D/g, ''))} />
              <TextField label={t('fieldSeats')} value={numberOfSeats} onChange={(v) => setNumberOfSeats(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldBootSpace')} (L)`} value={bootSpace} onChange={(v) => setBootSpace(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldFuelTank')} (${volumeLabel})`} value={fuelTankCapacity} onChange={setFuelTankCapacity} />
              <TextField label={`${t('fieldBattery')} (kWh)`} value={batteryCapacity} onChange={setBatteryCapacity} />
            </div>
          )}

          {activeTab === 'chassis' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
              <SelectField
                label={t('fieldFrontSusp')}
                placeholder={t('selectOption')}
                value={frontSuspension}
                onChange={setFrontSuspension}
                options={toOptions(FRONT_SUSPENSION_OPTIONS)}
              />
              <SelectField
                label={t('fieldRearSusp')}
                placeholder={t('selectOption')}
                value={rearSuspension}
                onChange={setRearSuspension}
                options={toOptions(REAR_SUSPENSION_OPTIONS)}
              />
              <SelectField
                label={t('fieldFrontBrakes')}
                placeholder={t('selectOption')}
                value={frontBrakes}
                onChange={setFrontBrakes}
                options={toOptions(BRAKE_OPTIONS)}
              />
              <SelectField
                label={t('fieldRearBrakes')}
                placeholder={t('selectOption')}
                value={rearBrakes}
                onChange={setRearBrakes}
                options={toOptions(BRAKE_OPTIONS)}
              />
              <TextField label={`${t('fieldTireWidth')} (mm)`} value={tireWidth} onChange={(v) => setTireWidth(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldTireRatio')} (%)`} value={tireAspectRatio} onChange={(v) => setTireAspectRatio(v.replace(/\D/g, ''))} />
              <TextField label={`${t('fieldTireDiam')} (in)`} value={tireDiameter} onChange={(v) => setTireDiameter(v.replace(/\D/g, ''))} />
              <div style={{ gridColumn: '1 / -1', marginTop: '4px' }}>
                <label style={labelStyle}>
                  {language === 'ro' ? 'Anvelope omologate' : 'Approved Tires'}
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: approvedTires.length > 0 ? '8px' : '0' }}>
                  {approvedTires.map((tire) => (
                    <span
                      key={tire}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '5px 10px',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--bg-card-soft)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        fontSize: '12.5px',
                        fontWeight: 600,
                      }}
                    >
                      {tire}
                      <button
                        type="button"
                        onClick={() => setApprovedTires((prev) => prev.filter((item) => item !== tire))}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        title="Remove"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px', maxWidth: '340px' }}>
                  <input
                    type="text"
                    placeholder="215/60 R16"
                    value={newApprovedTire}
                    onChange={(e) => setNewApprovedTire(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = newApprovedTire.trim();
                        if (val && !approvedTires.includes(val)) {
                          setApprovedTires((prev) => [...prev, val]);
                          setNewApprovedTire('');
                        }
                      }
                    }}
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newApprovedTire.trim();
                      if (val && !approvedTires.includes(val)) {
                        setApprovedTires((prev) => [...prev, val]);
                        setNewApprovedTire('');
                      }
                    }}
                    style={{
                      padding: '0 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-strong)',
                      backgroundColor: 'var(--bg-card-soft)',
                      color: 'var(--accent-text)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'safety' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 220px))', gap: '12px' }}>
                <TextField label={t('fieldAirbags')} value={airbags} onChange={(v) => setAirbags(v.replace(/\D/g, ''))} />
                <TextField
                  label={`${t('fieldEuroNcap')} (1–5)`}
                  value={euroNcapStars}
                  onChange={(v) => {
                    const clean = v.replace(/[^1-5]/g, '').slice(0, 1);
                    setEuroNcapStars(clean);
                  }}
                />
              </div>
              <div>
                <label style={labelStyle}>{t('fieldSafetySystems')}</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '8px' }}>
                  {SAFETY_EQUIPMENTS.map((eq) => {
                    const active = equipments.includes(eq.id);
                    return (
                      <label
                        key={eq.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          borderRadius: '10px',
                          border: active ? '1px solid var(--accent)' : '1px solid var(--border-strong)',
                          backgroundColor: active ? 'var(--bg-badge)' : 'var(--bg-input)',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleEquipment(eq.id)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }}
                        />
                        {eq.label}
                      </label>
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
              {t('previous')}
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
              {t('next')}
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Extracted Specifications Modal */}
      {scannedModal &&
        createPortal(
          <div
            onClick={() => setScannedModal(null)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'var(--modal-overlay)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              zIndex: 1000,
            }}
          >
            <div
              className="anim-scale-in"
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: '18px',
                width: '100%',
                maxWidth: '740px',
                maxHeight: '84vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: 'var(--card-shadow)',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {t('confirmScannedTitle')}
                  </h3>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {scannedModal.items.filter((i) => i.checked).length} / {scannedModal.items.length} {t('selectedCount')}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const allChecked = scannedModal.items.every((i) => i.checked);
                      setScannedModal({
                        ...scannedModal,
                        items: scannedModal.items.map((i) => ({ ...i, checked: !allChecked })),
                      });
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9999px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--accent-text)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {scannedModal.items.every((i) => i.checked) ? t('deselectAll') : t('selectAll')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScannedModal(null)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* 2-Column Desktop Checklist */}
              <div style={{
                padding: '14px 20px',
                overflowY: 'auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '8px',
              }}>
                {scannedModal.items.map((item, idx) => {
                  const match = item.displayValue.match(/^\[([^\]]+)\]\s*(.*)$/);
                  const groupTag = match ? match[1] : '';
                  const valText = match ? match[2] : item.displayValue;
                  return (
                    <label
                      key={item.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '11px',
                        border: item.checked ? '1px solid var(--accent-bright)' : '1px solid var(--border-color)',
                        backgroundColor: item.checked ? 'var(--bg-card-soft)' : 'var(--bg-input)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => {
                            setScannedModal((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    items: prev.items.map((it, i) =>
                                      i === idx ? { ...it, checked: !it.checked } : it
                                    ),
                                  }
                                : null
                            );
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {item.label}
                          </div>
                          {groupTag && (
                            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                              {groupTag}
                            </div>
                          )}
                        </div>
                      </div>
                      <span style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--accent-text)',
                        textAlign: 'right',
                        wordBreak: 'break-word',
                      }}>
                        {valText}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Modal Footer */}
              <div style={{
                padding: '14px 20px',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
              }}>
                <button
                  type="button"
                  onClick={() => setScannedModal(null)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  disabled={scannedModal.items.every((i) => !i.checked)}
                  onClick={applyScannedSelection}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9999px',
                    border: 'none',
                    backgroundColor: 'var(--accent)',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: scannedModal.items.every((i) => !i.checked) ? 'not-allowed' : 'pointer',
                  }}
                >
                  {t('applySelected')} ({scannedModal.items.filter((i) => i.checked).length})
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      <ConfirmDialog
        open={showDiscardDialog}
        message={t('discardChangesMessage')}
        confirmLabel={t('discardChangesConfirm')}
        onConfirm={() => {
          setShowDiscardDialog(false);
          onCancel();
        }}
        onCancel={() => setShowDiscardDialog(false)}
      />
    </form>
  );
}
