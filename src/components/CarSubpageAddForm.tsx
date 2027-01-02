import { useEffect, useState } from 'react';
import { Check, ClipboardList, Disc, Save, X } from 'lucide-react';
import type {
  DurationUnit,
  FuelLog,
  Insurance,
  MaintenanceLog,
  MileageLog,
  TireSet,
  VehicleInspection,
  Vignette,
} from '../models/CarDetails';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { useToast } from './ToastContext';
import { getCarOptionLabel, SERVICE_OPERATIONS } from '../data/carOptions';
import { getTireBrandLogoUrl, getTireBrands } from '../services/tireSpecsRepository';
import {
  addFuelLog,
  addInspection,
  addInsurance,
  addMaintenanceLog,
  addMileageLog,
  addTireSet,
  addVignette,
  updateFuelLog,
  updateInspection,
  updateInsurance,
  updateMaintenanceLog,
  updateMileageLog,
  updateTireSet,
  updateVignette,
} from '../services/carsService';

export type AddableSubPage =
  | 'mileage_history'
  | 'inspection'
  | 'insurance'
  | 'vignette'
  | 'fuel_consumption'
  | 'service_history'
  | 'tire_management';

interface CarSubpageAddFormProps {
  uid: string;
  carId: string;
  subPage: AddableSubPage;
  mileageLogs?: MileageLog[];
  editingMileage?: MileageLog | null;
  editingInspection?: VehicleInspection | null;
  editingInsurance?: Insurance | null;
  editingVignette?: Vignette | null;
  editingFuel?: FuelLog | null;
  editingMaintenance?: MaintenanceLog | null;
  editingTire?: TireSet | null;
  suggestedTireSizes?: string[];
  onCancel: () => void;
  onSaved: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid var(--border-strong)',
  backgroundColor: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  fontSize: '13.5px',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '11.5px',
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: '4px',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseDateInput(value: string): Date {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function CarSubpageAddForm({
  uid,
  carId,
  subPage,
  mileageLogs = [],
  editingMileage = null,
  editingInspection = null,
  editingInsurance = null,
  editingVignette = null,
  editingFuel = null,
  editingMaintenance = null,
  editingTire = null,
  suggestedTireSizes = [],
  onCancel,
  onSaved,
}: CarSubpageAddFormProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const {
    convertDistance,
    distanceLabel,
    formatDistance,
    toCanonicalKm,
    unitSystem,
    volumeLabel,
  } = useUnits();
  const initialDateSource =
    editingMileage?.date ??
    editingInspection?.date ??
    editingInsurance?.date ??
    editingVignette?.date ??
    editingFuel?.date ??
    editingMaintenance?.date;
  const [date, setDate] = useState(
    initialDateSource ? initialDateSource.toISOString().slice(0, 10) : todayIso()
  );

  const initialKmCanonical =
    editingMileage?.km ??
    editingInspection?.mileage ??
    editingFuel?.km ??
    editingMaintenance?.km;
  const [km, setKm] = useState(
    initialKmCanonical !== undefined && initialKmCanonical > 0
      ? String(convertDistance(initialKmCanonical))
      : initialKmCanonical === 0 && editingMileage
        ? '0'
        : ''
  );

  const initialDurationSource = editingInspection ?? editingInsurance ?? editingVignette;
  const [durationValue, setDurationValue] = useState(
    initialDurationSource
      ? String(initialDurationSource.durationValue)
      : subPage === 'inspection'
        ? '1'
        : subPage === 'insurance'
          ? '6'
          : '1'
  );
  const [durationUnit, setDurationUnit] = useState<DurationUnit>(
    initialDurationSource
      ? initialDurationSource.durationUnit
      : subPage === 'inspection'
        ? 'YEARS'
        : 'MONTHS'
  );
  const [provider, setProvider] = useState(editingInsurance?.provider ?? '');
  const [country, setCountry] = useState(editingVignette?.country ?? 'RO');
  const [liters, setLiters] = useState(
    editingFuel
      ? unitSystem === 'imperial'
        ? (editingFuel.liters * 0.264172).toFixed(2)
        : String(editingFuel.liters)
      : ''
  );
  const [isFullTank, setIsFullTank] = useState(editingFuel ? editingFuel.isFullTank : true);
  const [category, setCategory] = useState(editingMaintenance?.category ?? 'Oil and Filter Change');
  const [description, setDescription] = useState(editingMaintenance?.description ?? '');

  // Tires
  const [season, setSeason] = useState(editingTire?.season ?? '');
  const existingBrand = editingTire?.brand ?? '';
  const [tireBrands, setTireBrands] = useState<string[]>([]);
  const [tireBrandSelect, setTireBrandSelect] = useState(existingBrand);
  const [customTireBrand, setCustomTireBrand] = useState('');
  const [showTireSizeModal, setShowTireSizeModal] = useState(false);
  const [selectedImportSize, setSelectedImportSize] = useState<string | null>(
    suggestedTireSizes[0] ?? null
  );

  useEffect(() => {
    if (subPage !== 'tire_management') return;
    let active = true;
    getTireBrands().then((brands) => {
      if (!active) return;
      setTireBrands(brands);
      if (existingBrand) {
        if (brands.includes(existingBrand)) {
          setTireBrandSelect(existingBrand);
          setCustomTireBrand('');
        } else {
          setTireBrandSelect('Other');
          setCustomTireBrand(existingBrand);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [subPage, existingBrand]);

  const [tireWidth, setTireWidth] = useState(editingTire?.width ? String(editingTire.width) : '');
  const [tireRatio, setTireRatio] = useState(editingTire?.ratio ? String(editingTire.ratio) : '');
  const [tireDiameter, setTireDiameter] = useState(editingTire?.diameter ? String(editingTire.diameter) : '');
  const [dotWeek, setDotWeek] = useState(editingTire?.dotWeek ? String(editingTire.dotWeek) : '');
  const [dotYear, setDotYear] = useState(editingTire?.dotYear ? String(editingTire.dotYear) : '');
  const [isActiveTire, setIsActiveTire] = useState(editingTire ? editingTire.isActive : true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateMileageAgainstHistory = (targetKm: number, targetDate: Date, ignoreId?: string) => {
    const targetDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
    for (const existing of mileageLogs) {
      if (ignoreId && existing.id === ignoreId) continue;
      const existingDay = new Date(
        existing.date.getFullYear(),
        existing.date.getMonth(),
        existing.date.getDate()
      ).getTime();
      if (existingDay <= targetDay && targetKm < existing.km) {
        throw new Error(`${t('mileageRollbackError')} (${formatDistance(existing.km)}).`);
      }
      if (existingDay > targetDay && targetKm > existing.km) {
        throw new Error(`${t('mileageFutureError')} (${formatDistance(existing.km)}).`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const parsedDate = parseDateInput(date);
      const rawDistance = Number(km.replace(',', '.')) || 0;
      const numKm = toCanonicalKm(rawDistance);

      if (subPage === 'mileage_history') {
        if (numKm <= 0) throw new Error(`Please enter a valid distance (${distanceLabel}).`);
        validateMileageAgainstHistory(numKm, parsedDate, editingMileage?.id);
        if (editingMileage) {
          await updateMileageLog(uid, carId, editingMileage.id, { km: numKm, date: parsedDate });
        } else {
          await addMileageLog(uid, carId, { km: numKm, date: parsedDate });
        }
      } else if (subPage === 'inspection') {
        if (numKm > 0) {
          validateMileageAgainstHistory(numKm, parsedDate, editingInspection?.mileageLogId || undefined);
        }
        const entry = {
          date: parsedDate,
          mileage: numKm,
          durationValue: Math.max(1, Number(durationValue) || 1),
          durationUnit,
        };
        if (editingInspection) {
          await updateInspection(uid, carId, editingInspection.id, {
            ...entry,
            mileageLogId: editingInspection.mileageLogId,
          });
        } else {
          await addInspection(uid, carId, entry);
        }
      } else if (subPage === 'insurance') {
        const entry = {
          date: parsedDate,
          durationValue: Math.max(1, Number(durationValue) || 1),
          durationUnit,
          provider,
        };
        if (editingInsurance) {
          await updateInsurance(uid, carId, editingInsurance.id, entry);
        } else {
          await addInsurance(uid, carId, entry);
        }
      } else if (subPage === 'vignette') {
        const entry = {
          date: parsedDate,
          durationValue: Math.max(1, Number(durationValue) || 1),
          durationUnit,
          country,
        };
        if (editingVignette) {
          await updateVignette(uid, carId, editingVignette.id, entry);
        } else {
          await addVignette(uid, carId, entry);
        }
      } else if (subPage === 'fuel_consumption') {
        if (numKm > 0) {
          validateMileageAgainstHistory(numKm, parsedDate, editingFuel?.mileageLogId || undefined);
        }
        const rawVol = Number(liters.replace(',', '.')) || 0;
        if (rawVol <= 0) throw new Error(`Please enter valid ${volumeLabel}.`);
        const canonicalLiters = unitSystem === 'imperial' ? rawVol / 0.264172 : rawVol;
        if (editingFuel) {
          await updateFuelLog(uid, carId, editingFuel.id, {
            date: parsedDate,
            km: numKm,
            liters: canonicalLiters,
            isFullTank,
            mileageLogId: editingFuel.mileageLogId,
          });
        } else {
          await addFuelLog(uid, carId, {
            date: parsedDate,
            km: numKm,
            liters: canonicalLiters,
            isFullTank,
          });
        }
      } else if (subPage === 'service_history') {
        if (numKm > 0) {
          validateMileageAgainstHistory(numKm, parsedDate, editingMaintenance?.mileageLogId || undefined);
        }
        const entry = {
          date: parsedDate,
          km: numKm,
          category,
          description,
        };
        if (editingMaintenance) {
          await updateMaintenanceLog(uid, carId, editingMaintenance.id, {
            ...entry,
            mileageLogId: editingMaintenance.mileageLogId,
          });
        } else {
          await addMaintenanceLog(uid, carId, entry);
        }
      } else if (subPage === 'tire_management') {
        if (!season) {
          setError(language === 'ro' ? 'Selectează sezonul.' : 'Please select a season.');
          setSaving(false);
          return;
        }
        const resolvedBrand = tireBrandSelect === 'Other' ? customTireBrand : tireBrandSelect;
        const entry = {
          season,
          brand: resolvedBrand,
          width: Number(tireWidth) || 0,
          ratio: Number(tireRatio) || 0,
          diameter: Number(tireDiameter) || 0,
          dotWeek: dotWeek ? Number(dotWeek) : null,
          dotYear: dotYear ? Number(dotYear) : null,
          isActive: isActiveTire,
        };
        if (editingTire) {
          await updateTireSet(uid, carId, editingTire.id, entry);
        } else {
          await addTireSet(uid, carId, entry);
        }
      }

      showToast(language === 'ro' ? 'Înregistrare salvată!' : 'Record saved!');
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        backgroundColor: 'var(--bg-card-soft)',
        border: '1px solid var(--border-color)',
        borderRadius: '14px',
        padding: '16px',
        marginBottom: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-text)' }}>
          {editingMileage ? t('editMileage') : t('addNewEntry')}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {subPage === 'tire_management' && suggestedTireSizes.length > 0 && (
            <button
              type="button"
              title={language === 'ro' ? 'Importă dimensiuni din fișa tehnică' : 'Import sizes from technical sheet'}
              onClick={() => {
                setSelectedImportSize(suggestedTireSizes[0] ?? null);
                setShowTireSizeModal(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                color: 'var(--accent-text)',
                cursor: 'pointer',
                padding: '4px 8px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <ClipboardList size={15} />
              {language === 'ro' ? 'Importă dimensiune' : 'Import size'}
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '2px',
            }}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            border: '1px solid var(--danger-border)',
            borderRadius: '8px',
            padding: '8px 10px',
            fontSize: '12px',
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '10px' }}>
        {subPage !== 'tire_management' && (
          <div>
            <label style={labelStyle}>{t('dateLabel')}</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
          </div>
        )}

        {(subPage === 'mileage_history' ||
          subPage === 'inspection' ||
          subPage === 'fuel_consumption' ||
          subPage === 'service_history') && (
          <div>
            <label style={labelStyle}>{t('mileageKmLabel').replace('(km)', `(${distanceLabel})`)}</label>
            <input
              type="number"
              min="0"
              value={km}
              onChange={(e) => setKm(e.target.value)}
              style={inputStyle}
            />
          </div>
        )}

        {(subPage === 'inspection' || subPage === 'insurance' || subPage === 'vignette') && (
          <>
            <div>
              <label style={labelStyle}>{t('durationLabel')}</label>
              <input
                type="number"
                min="1"
                value={durationValue}
                onChange={(e) => setDurationValue(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{t('unitLabel')}</label>
              <select
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
                style={inputStyle}
              >
                <option value="DAYS">Days</option>
                <option value="MONTHS">Months</option>
                <option value="YEARS">Years</option>
              </select>
            </div>
          </>
        )}

        {subPage === 'insurance' && (
          <div>
            <label style={labelStyle}>{t('providerLabel')}</label>
            <input
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              style={inputStyle}
            />
          </div>
        )}

        {subPage === 'vignette' && (
          <div>
            <label style={labelStyle}>{t('countryLabel')}</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value.toUpperCase())}
              style={inputStyle}
            />
          </div>
        )}

        {subPage === 'fuel_consumption' && (
          <>
            <div>
              <label style={labelStyle}>{unitSystem === 'imperial' ? 'Gallons (gal)' : `${t('litersLabel')} (L)`}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '20px' }}>
              <input
                id="full-tank-chk"
                type="checkbox"
                checked={isFullTank}
                onChange={(e) => setIsFullTank(e.target.checked)}
              />
              <label htmlFor="full-tank-chk" style={{ fontSize: '13px', fontWeight: 600 }}>
                {t('fullTank')}
              </label>
            </div>
          </>
        )}

        {subPage === 'service_history' && (
          <>
            <div>
              <label style={labelStyle}>{t('categoryLabel')}</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
                {category && !SERVICE_OPERATIONS.some((op) => op.value === category) && (
                  <option value={category}>{category}</option>
                )}
                {SERVICE_OPERATIONS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {language === 'ro' ? op.labelRo : op.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>{t('descriptionLabel')}</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={inputStyle}
              />
            </div>
          </>
        )}

        {subPage === 'tire_management' && (
          <>
            <div>
              <label style={labelStyle}>{t('seasonLabel')}</label>
              <select value={season} onChange={(e) => setSeason(e.target.value)} style={inputStyle}>
                <option value="">-- {t('selectOption')} --</option>
                <option value="SUMMER">{getCarOptionLabel('SUMMER', language)}</option>
                <option value="WINTER">{getCarOptionLabel('WINTER', language)}</option>
                <option value="ALL_SEASON">{getCarOptionLabel('ALL_SEASON', language)}</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>{t('brandLabel')}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {(() => {
                  const selectedLogo = getTireBrandLogoUrl(
                    tireBrandSelect === 'Other' ? customTireBrand : tireBrandSelect
                  );
                  return selectedLogo ? (
                    <img
                      src={selectedLogo}
                      alt={tireBrandSelect}
                      style={{ width: 28, height: 28, objectFit: 'contain', flexShrink: 0 }}
                    />
                  ) : null;
                })()}
                <select
                  value={tireBrandSelect}
                  onChange={(e) => setTireBrandSelect(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">-- {t('selectOption')} --</option>
                  {tireBrands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                  <option value="Other">{getCarOptionLabel('Other', language)}</option>
                </select>
              </div>
            </div>
            {tireBrandSelect === 'Other' && (
              <div>
                <label style={labelStyle}>{t('brandLabel')} (Custom)</label>
                <input
                  type="text"
                  value={customTireBrand}
                  onChange={(e) => setCustomTireBrand(e.target.value)}
                  style={inputStyle}
                />
              </div>
            )}
            <div>
              <label style={labelStyle}>{t('fieldTireWidth')} (mm)</label>
              <input type="number" placeholder="205" value={tireWidth} onChange={(e) => setTireWidth(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{t('fieldTireRatio')} (%)</label>
              <input type="number" placeholder="55" value={tireRatio} onChange={(e) => setTireRatio(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{t('fieldTireDiam')} (in)</label>
              <input type="number" placeholder="16" value={tireDiameter} onChange={(e) => setTireDiameter(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>DOT Week / Year</label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input type="number" placeholder="Wk" value={dotWeek} onChange={(e) => setDotWeek(e.target.value)} style={inputStyle} />
                <input type="number" placeholder="Yr" value={dotYear} onChange={(e) => setDotYear(e.target.value)} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '20px' }}>
              <input
                id="active-tire-chk"
                type="checkbox"
                checked={isActiveTire}
                onChange={(e) => setIsActiveTire(e.target.checked)}
              />
              <label htmlFor="active-tire-chk" style={{ fontSize: '13px', fontWeight: 600 }}>
                {t('currentlyMounted')}
              </label>
            </div>
          </>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
        <button
          type="button"
          onClick={onCancel}
          style={{
            padding: '8px 14px',
            borderRadius: '9999px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {t('cancel')}
        </button>
        <button
          type="submit"
          disabled={saving}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 16px',
            borderRadius: '9999px',
            border: 'none',
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: 700,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          <Save size={14} />
          {saving ? t('saving') : t('save')}
        </button>
      </div>

      {showTireSizeModal && (
        <div
          onClick={() => setShowTireSizeModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(400px, 92vw)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {language === 'ro' ? 'Dimensiuni din fișa tehnică' : 'Sizes from Technical Sheet'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
              {suggestedTireSizes.map((size) => {
                const isSelected = size === selectedImportSize;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedImportSize(size)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px',
                      borderRadius: '12px',
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border-color)'}`,
                      backgroundColor: isSelected ? 'var(--bg-badge)' : 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                      <Disc size={16} color={isSelected ? 'var(--accent)' : 'var(--text-muted)'} />
                      {size}
                    </span>
                    {isSelected && <Check size={16} color="var(--accent)" />}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowTireSizeModal(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)',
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
                disabled={!selectedImportSize}
                onClick={() => {
                  if (selectedImportSize) {
                    const m = selectedImportSize.match(/(\d+)\s*\/\s*(\d+)\s*[Rr]?\s*(\d+)/);
                    if (m) {
                      setTireWidth(m[1]);
                      setTireRatio(m[2]);
                      setTireDiameter(m[3]);
                    }
                  }
                  setShowTireSizeModal(false);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: selectedImportSize ? 'pointer' : 'not-allowed',
                }}
              >
                {language === 'ro' ? 'Aplică (1)' : 'Apply (1)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
