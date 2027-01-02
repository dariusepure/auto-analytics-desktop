import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BatteryCharging,
  Bot,
  Calendar,
  Car as CarIcon,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cloud,
  Cog,
  Compass,
  Cpu,
  Disc,
  DoorOpen,
  Droplets,
  FileText,
  Flame,
  Fuel,
  Gauge,
  Globe,
  Hash,
  History,
  Info,
  Layers,
  Leaf,
  Package,
  Palette,
  Pencil,
  Plus,
  QrCode,
  Ruler,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Tag,
  Ticket,
  Timer,
  Trash2,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { getCarDisplayName, getCarFullName, type Car } from '../models/Car';
import {
  computeExpiryDate,
  type DurationUnit,
  type FuelLog,
  type Insurance,
  type MaintenanceLog,
  type MileageLog,
  type TireSet,
  type VehicleInspection,
  type Vignette,
} from '../models/CarDetails';
import {
  deleteCar,
  deleteFuelLog,
  deleteInspection,
  deleteInsurance,
  deleteMaintenanceLog,
  deleteMileageLog,
  deleteTireSet,
  deleteVignette,
  useCarDetails,
} from '../services/carsService';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { getBrandLogoUrl } from '../utils/brandLogos';
import { getTireBrandLogoUrl } from '../services/tireSpecsRepository';
import { exportMileageHistoryPdf, exportTechnicalSheetPdf } from '../utils/pdfExporter';
import { COUNTRIES, getServiceOperationLabel } from '../data/carOptions';
import { calculateFuelConsumption } from '../utils/fuelConsumption';
import AddEditCarForm from './AddEditCarForm';
import CarSubpageAddForm, { type AddableSubPage } from './CarSubpageAddForm';
import ConfirmDialog from './ConfirmDialog';
import FuelChart from './FuelChart';
import MileageChart from './MileageChart';
import MileageImportDialog from './MileageImportDialog';
import { useToast } from './ToastContext';
import VirtualMechanicChat from './VirtualMechanicChat';

interface CarFleetProps {
  uid: string | null;
  cars: Car[];
  loading: boolean;
  error: string | null;
  isGuest: boolean;
  selectedCarId?: string | null;
  onSelectCarId?: (carId: string | null) => void;
}

type DetailSubPage =
  | 'technical_sheet'
  | 'mileage_history'
  | 'inspection'
  | 'insurance'
  | 'vignette'
  | 'fuel_consumption'
  | 'service_history'
  | 'tire_management'
  | 'virtual_mechanic';

function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getValidityBadge(
  date: Date | undefined,
  durationValue: number,
  durationUnit: DurationUnit,
  validLabel: string,
  expiredLabel: string
): {
  label: string;
  status: 'none' | 'ok' | 'warn' | 'danger';
} {
  if (!date) return { label: 'N/A', status: 'none' };
  const expiry = computeExpiryDate(date, durationValue, durationUnit);
  const diffDays = Math.ceil((expiry.getTime() - Date.now()) / 86_400_000);
  const isExpired = diffDays < 0;
  const status: 'ok' | 'warn' | 'danger' = isExpired ? 'danger' : diffDays <= 30 ? 'warn' : 'ok';
  return {
    label: isExpired ? `${expiredLabel} (${formatDateShort(expiry)})` : `${validLabel} ${formatDateShort(expiry)}`,
    status,
  };
}

function BrandBadge({
  make,
  size = 48,
  radius = 12,
  iconSize = 22,
}: {
  make: string;
  size?: number;
  radius?: number;
  iconSize?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoUrl = getBrandLogoUrl(make);

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        backgroundColor: '#ffffff',
        border: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '6px',
        boxSizing: 'border-box',
        flexShrink: 0,
      }}
    >
      {logoUrl && !imgFailed ? (
        <img
          src={logoUrl}
          alt={make || 'Car brand'}
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      ) : (
        <CarIcon size={iconSize} color="#3b5984" />
      )}
    </div>
  );
}

function EngineIcon({ size = 13, color = 'var(--accent-text)' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d="M7 6h6" />
      <path d="M10 6v3" />
      <path d="M3 10v6" />
      <path d="M3 13h3" />
      <path d="M6 9h8l2 2h3v5h-2l-2 2H8l-2-2V9z" />
      <path d="M21 11v5" />
    </svg>
  );
}

function TireIcon({ size = 16, color = 'var(--accent-bright)' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="5.5" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 6.5v4" />
      <path d="M12 13.5v4" />
      <path d="M6.8 10.3l3.8 1.2" />
      <path d="M13.4 12.5l3.8 1.2" />
      <path d="M17.2 10.3l-3.8 1.2" />
      <path d="M10.6 12.5l-3.8 1.2" />
    </svg>
  );
}

function Chip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        backgroundColor: 'var(--bg-pill)',
        color: 'var(--text-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '4px 7px',
        fontSize: '11.5px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        minWidth: 0,
      }}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}

function CarDetailNavItem({
  title,
  icon,
  badge,
  badgeStatus = 'none',
  active = false,
  onClick,
}: {
  title: string;
  icon: React.ReactNode;
  badge?: string | null;
  badgeStatus?: 'none' | 'ok' | 'warn' | 'danger';
  active?: boolean;
  onClick: () => void;
}) {
  const badgeBg =
    badgeStatus === 'danger'
      ? 'var(--danger-bg)'
      : badgeStatus === 'warn'
        ? 'rgba(245, 158, 11, 0.16)'
        : badgeStatus === 'ok'
          ? 'rgba(16, 185, 129, 0.14)'
          : 'var(--bg-badge)';
  const badgeColor =
    badgeStatus === 'danger'
      ? 'var(--danger-text)'
      : badgeStatus === 'warn'
        ? '#f59e0b'
        : badgeStatus === 'ok'
          ? '#10b981'
          : 'var(--accent-text)';
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        backgroundColor: 'var(--bg-card-soft)',
        borderRadius: '14px',
        border: active ? '1.5px solid var(--accent-bright)' : '1px solid var(--border-color)',
        padding: '11px 14px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        color: 'var(--text-primary)',
        textAlign: 'left',
        transition: 'border-color 0.15s ease, transform 0.12s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor: active ? 'var(--accent-bright)' : 'var(--bg-badge)',
            color: active ? '#ffffff' : 'var(--accent-bright)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {title}
          </div>
          {badge && (
            <span
              style={{
                display: 'inline-block',
                marginTop: '3px',
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: badgeBg,
                color: badgeColor,
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              {badge}
            </span>
          )}
        </div>
      </div>
      <ChevronRight size={16} color={active ? 'var(--accent-bright)' : 'var(--text-muted)'} style={{ flexShrink: 0 }} />
    </button>
  );
}

export default function CarFleet({
  uid,
  cars,
  loading,
  error,
  isGuest,
  selectedCarId,
  onSelectCarId,
}: CarFleetProps) {
  const [internalSelectedCarId, setInternalSelectedCarId] = useState<string | null>(null);
  const resolvedSelectedId = selectedCarId !== undefined ? selectedCarId : internalSelectedCarId;
  const selectedCar = cars.find((c) => c.id === resolvedSelectedId) ?? null;
  const setSelectedCar = (car: Car | null) => {
    if (onSelectCarId) {
      onSelectCarId(car?.id ?? null);
    } else {
      setInternalSelectedCarId(car?.id ?? null);
    }
  };
  const [activeSubPage, setActiveSubPage] = useState<DetailSubPage>('technical_sheet');
  const [showAddSubEntry, setShowAddSubEntry] = useState(false);
  const [editingMileage, setEditingMileage] = useState<MileageLog | null>(null);
  const [editingInspection, setEditingInspection] = useState<VehicleInspection | null>(null);
  const [editingInsurance, setEditingInsurance] = useState<Insurance | null>(null);
  const [editingVignette, setEditingVignette] = useState<Vignette | null>(null);
  const [editingFuel, setEditingFuel] = useState<FuelLog | null>(null);
  const [editingMaintenance, setEditingMaintenance] = useState<MaintenanceLog | null>(null);
  const [editingTire, setEditingTire] = useState<TireSet | null>(null);
  const [showMileageImport, setShowMileageImport] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const clearEditingStates = () => {
    setEditingMileage(null);
    setEditingInspection(null);
    setEditingInsurance(null);
    setEditingVignette(null);
    setEditingFuel(null);
    setEditingMaintenance(null);
    setEditingTire(null);
  };

  const activeEditingId =
    editingMileage?.id ??
    editingInspection?.id ??
    editingInsurance?.id ??
    editingVignette?.id ??
    editingFuel?.id ??
    editingMaintenance?.id ??
    editingTire?.id ??
    null;
  const [editingTarget, setEditingTarget] = useState<Car | 'new' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'year' | 'power'>('name');
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const {
    accelerationLabel,
    consumptionLabel,
    convertDistance,
    distanceLabel,
    formatCo2,
    formatConsumption,
    formatDistance,
    formatLength,
    formatSpeed,
    formatVolume,
    formatWeight,
  } = useUnits();

  const { details, loading: detailsLoading, error: detailsError, refetch } = useCarDetails(
    uid,
    selectedCar?.id ?? null
  );

  const handleDeleteCar = (e: React.MouseEvent, car: Car) => {
    e.stopPropagation();
    if (!uid) return;
    setPendingConfirm({
      message: `Delete ${getCarDisplayName(car)}?`,
      onConfirm: async () => {
        await deleteCar(uid, car.id);
        if (selectedCar?.id === car.id) {
          setSelectedCar(null);
          setActiveSubPage('technical_sheet');
        }
      },
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (!selectedCar && !editingTarget) {
          e.preventDefault();
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
      } else if (e.key === 'Escape') {
        if (pendingConfirm) {
          setPendingConfirm(null);
        } else if (showMileageImport) {
          setShowMileageImport(false);
        } else if (showAddSubEntry || activeEditingId !== null) {
          setShowAddSubEntry(false);
          clearEditingStates();
        } else if (selectedCar && !editingTarget) {
          setSelectedCar(null);
          setActiveSubPage('technical_sheet');
        } else if (!selectedCar && !editingTarget && searchQuery) {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [selectedCar, editingTarget, pendingConfirm, showMileageImport, showAddSubEntry, activeEditingId, searchQuery]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? [...cars]
      : cars.filter((car) => {
          const displayName = getCarDisplayName(car).toLowerCase();
          return (
            displayName.includes(q) ||
            car.name.toLowerCase().includes(q) ||
            car.licensePlate.toLowerCase().includes(q) ||
            car.fuelType.toLowerCase().includes(q) ||
            car.vehicleType.toLowerCase().includes(q) ||
            String(car.year).includes(q)
          );
        });

    list.sort((a, b) => {
      if (sortBy === 'year') return b.year - a.year;
      if (sortBy === 'power') return b.power - a.power;
      return getCarDisplayName(a).localeCompare(getCarDisplayName(b));
    });
    return list;
  }, [cars, searchQuery, sortBy]);

  if (isGuest) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '18px',
          padding: '28px',
          color: 'var(--text-muted)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        {t('guestFleetMsg')}
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-muted)', padding: '28px 0', fontSize: '14px' }}>
        <div className="spinner" style={{ width: '24px', height: '24px', borderWidth: '2.5px' }} />
        <span>{t('loadingCars')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          backgroundColor: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          padding: '16px',
          borderRadius: '12px',
          border: '1px solid var(--danger-border)',
        }}
      >
        Error loading cars: {error}
      </div>
    );
  }

  if (editingTarget && uid) {
    return (
      <AddEditCarForm
        uid={uid}
        initialCar={editingTarget === 'new' ? null : editingTarget}
        onCancel={() => setEditingTarget(null)}
        onSaved={() => {
          setEditingTarget(null);
          setSelectedCar(null);
          setActiveSubPage('technical_sheet');
        }}
      />
    );
  }

  if (selectedCar) {
    const fullName = getCarFullName(selectedCar);
    const metaParts = [
      selectedCar.licensePlate
        ? `${selectedCar.plateCountry ? `${selectedCar.plateCountry} · ` : ''}${selectedCar.licensePlate}`
        : '',
      selectedCar.year > 0 ? String(selectedCar.year) : '',
      selectedCar.fuelType || '',
      selectedCar.power > 0 ? `${selectedCar.power} ${selectedCar.powerUnit || 'hp'}` : '',
    ].filter(Boolean);
    const latestInspection = details.inspections[0];
    const latestInsurance = details.insurances[0];
    const latestVignette = details.vignettes[0];

    const inspectionBadge = latestInspection
      ? getValidityBadge(latestInspection.date, latestInspection.durationValue, latestInspection.durationUnit, t('validUntil'), t('expired'))
      : { label: 'N/A', status: 'none' as const };
    const insuranceBadge = latestInsurance
      ? getValidityBadge(latestInsurance.date, latestInsurance.durationValue, latestInsurance.durationUnit, t('validUntil'), t('expired'))
      : { label: 'N/A', status: 'none' as const };
    const vignetteBadge = latestVignette
      ? getValidityBadge(latestVignette.date, latestVignette.durationValue, latestVignette.durationUnit, t('validUntil'), t('expired'))
      : { label: 'N/A', status: 'none' as const };

    const subPageTitles: Record<DetailSubPage, string> = {
      technical_sheet: t('technicalSheet'),
      mileage_history: t('mileageHistory'),
      inspection: t('inspection'),
      insurance: t('insurance'),
      vignette: t('vignette'),
      fuel_consumption: t('fuelConsumption'),
      service_history: t('serviceHistory'),
      tire_management: t('tireManagement'),
      virtual_mechanic: t('virtualMechanic'),
    };

    const navItems: {
      key: DetailSubPage;
      title: string;
      icon: (isActive: boolean) => React.ReactNode;
      badge?: string;
      badgeStatus?: 'none' | 'ok' | 'warn' | 'danger';
    }[] = [
      { key: 'technical_sheet', title: t('technicalSheet'), icon: (a) => <FileText size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'mileage_history', title: t('mileageHistory'), icon: (a) => <Gauge size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'inspection', title: t('inspection'), badge: inspectionBadge.label, badgeStatus: inspectionBadge.status, icon: (a) => <ClipboardCheck size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'insurance', title: t('insurance'), badge: insuranceBadge.label, badgeStatus: insuranceBadge.status, icon: (a) => <Shield size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'vignette', title: t('vignette'), badge: vignetteBadge.label, badgeStatus: vignetteBadge.status, icon: (a) => <Ticket size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'fuel_consumption', title: t('fuelConsumption'), icon: (a) => <Fuel size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'service_history', title: t('serviceHistory'), icon: (a) => <Wrench size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'tire_management', title: t('tireManagement'), icon: (a) => <TireIcon size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
      { key: 'virtual_mechanic', title: t('virtualMechanic'), icon: (a) => <Bot size={16} color={a ? '#fff' : 'var(--accent-bright)'} /> },
    ];

    return (
      <div key={selectedCar.id} className="anim-fade-slide" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Compact Desktop Car Header */}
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
            gap: '14px',
            boxShadow: 'var(--card-shadow)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
            <button
              type="button"
              onClick={() => {
                setSelectedCar(null);
                setActiveSubPage('technical_sheet');
              }}
              title="Back to Your cars"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={18} />
            </button>

            <BrandBadge make={selectedCar.make} size={46} radius={12} iconSize={22} />

            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {fullName}
              </h2>
              {metaParts.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                  {metaParts.map((part, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontWeight: idx === 0 && selectedCar.licensePlate ? 700 : 500,
                        color: idx === 0 && selectedCar.licensePlate ? 'var(--accent-text)' : 'var(--text-muted)',
                      }}
                    >
                      {idx > 0 ? `· ${part}` : part}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {uid && (
            <button
              type="button"
              onClick={() => setEditingTarget(selectedCar)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '9999px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-card-soft)',
                color: 'var(--accent-text)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Pencil size={14} />
              {t('editCar')}
            </button>
          )}
        </div>

        {/* Ergonomic Desktop 2-Column Split View */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '270px 1fr',
            gap: '18px',
            alignItems: 'start',
          }}
        >
          {/* Left Navigation Rail */}
          <nav
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {navItems.map((item) => {
              const isActive = activeSubPage === item.key;
              return (
                <CarDetailNavItem
                  key={item.key}
                  title={item.title}
                  icon={item.icon(isActive)}
                  badge={item.badge}
                  badgeStatus={item.badgeStatus}
                  active={isActive}
                  onClick={() => {
                    setActiveSubPage(item.key);
                    setShowAddSubEntry(false);
                    clearEditingStates();
                  }}
                />
              );
            })}
          </nav>

          {/* Right Content Pane */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '22px',
              minHeight: '420px',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {subPageTitles[activeSubPage]}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {detailsLoading && (
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('syncing')}</span>
                )}
                {activeSubPage === 'technical_sheet' && (
                  <button
                    type="button"
                    onClick={() =>
                      exportTechnicalSheetPdf(selectedCar, language, {
                        formatSpeed,
                        formatConsumption,
                      })
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <FileText size={14} color="var(--accent-bright)" />
                    Export PDF
                  </button>
                )}
                {activeSubPage === 'mileage_history' && details.mileageLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      exportMileageHistoryPdf(
                        selectedCar,
                        details.mileageLogs,
                        language,
                        convertDistance,
                        distanceLabel
                      )
                    }
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <FileText size={14} color="var(--accent-bright)" />
                    Export PDF
                  </button>
                )}
                {uid && activeSubPage === 'mileage_history' && (
                  <button
                    type="button"
                    onClick={() => setShowMileageImport(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <History size={14} color="var(--accent-bright)" />
                    {t('importMileage')}
                  </button>
                )}
                {uid &&
                  activeSubPage !== 'technical_sheet' &&
                  activeSubPage !== 'virtual_mechanic' && (
                    <button
                      type="button"
                      onClick={() => {
                        clearEditingStates();
                        setShowAddSubEntry((prev) => !prev);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 14px',
                        borderRadius: '9999px',
                        border: 'none',
                        backgroundColor: 'var(--accent)',
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={14} />
                      {t('add')}
                    </button>
                  )}
              </div>
            </div>

            {(showAddSubEntry || activeEditingId !== null) &&
              uid &&
              activeSubPage !== 'technical_sheet' &&
              activeSubPage !== 'virtual_mechanic' && (
                <div className="anim-scale-in">
                  <CarSubpageAddForm
                    key={`${activeSubPage}-${activeEditingId ?? 'new'}`}
                    uid={uid}
                    carId={selectedCar.id}
                    subPage={activeSubPage as AddableSubPage}
                    mileageLogs={details.mileageLogs}
                    editingMileage={activeSubPage === 'mileage_history' ? editingMileage : null}
                    editingInspection={activeSubPage === 'inspection' ? editingInspection : null}
                    editingInsurance={activeSubPage === 'insurance' ? editingInsurance : null}
                    editingVignette={activeSubPage === 'vignette' ? editingVignette : null}
                    editingFuel={activeSubPage === 'fuel_consumption' ? editingFuel : null}
                    editingMaintenance={activeSubPage === 'service_history' ? editingMaintenance : null}
                    editingTire={activeSubPage === 'tire_management' ? editingTire : null}
                    suggestedTireSizes={
                      activeSubPage === 'tire_management' &&
                      selectedCar.tireWidth > 0 &&
                      selectedCar.tireAspectRatio > 0 &&
                      selectedCar.tireDiameter > 0
                        ? [`${selectedCar.tireWidth}/${selectedCar.tireAspectRatio} R${selectedCar.tireDiameter}`]
                        : []
                    }
                    onCancel={() => {
                      setShowAddSubEntry(false);
                      clearEditingStates();
                    }}
                    onSaved={() => {
                      setShowAddSubEntry(false);
                      clearEditingStates();
                      refetch();
                    }}
                  />
                </div>
              )}

            <div key={activeSubPage} className="anim-slide-right">

            {detailsError && (
              <div
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--danger-border)',
                  marginBottom: '14px',
                  fontSize: '13px',
                }}
              >
                Error loading car subcollections: {detailsError}
              </div>
            )}

            {activeSubPage === 'technical_sheet' && (() => {
              const ic = 'var(--accent-bright)';
              type SpecRow = [string, React.ReactNode, React.ReactNode];
              const plateCode = selectedCar.plateCountry.trim();
              const mfgCountry = selectedCar.manufacturingCountry.trim();

              const identitySpecs: SpecRow[] = (
                [
                  [t('fieldMake'), selectedCar.make.trim(), <CarIcon size={15} color={ic} />],
                  [t('fieldModel'), selectedCar.model.trim(), <Tag size={15} color={ic} />],
                  [t('fieldEngineBadge'), selectedCar.engineVariant.trim(), <Award size={15} color={ic} />],
                  [t('fieldGeneration'), selectedCar.generation.trim(), <Layers size={15} color={ic} />],
                  [t('fieldYear'), selectedCar.year > 0 ? String(selectedCar.year) : '', <Calendar size={15} color={ic} />],
                  [t('fieldColor'), selectedCar.color.trim(), <Palette size={15} color={ic} />],
                  [
                    t('fieldLicensePlate'),
                    selectedCar.licensePlate ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {plateCode && <InlineCountryFlag value={plateCode} />}
                        <span>{selectedCar.licensePlate.trim()}</span>
                      </span>
                    ) : '',
                    <Hash size={15} color={ic} />,
                  ],
                  [t('fieldVin'), selectedCar.vin.trim(), <QrCode size={15} color={ic} />],
                  [t('fieldVehicleType'), selectedCar.vehicleType.trim(), <CarIcon size={15} color={ic} />],
                  [
                    t('fieldMfgCountry'),
                    mfgCountry ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <InlineCountryFlag value={mfgCountry} />
                        <span>{mfgCountry}</span>
                      </span>
                    ) : '',
                    <Globe size={15} color={ic} />,
                  ],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '' && value !== null && value !== undefined && value !== false);

              const engineSpecs: SpecRow[] = (
                [
                  [t('fieldEngineSize'), selectedCar.engineSize.trim(), <EngineIcon size={15} color={ic} />],
                  [t('fieldFuelType'), selectedCar.fuelType.trim(), <Fuel size={15} color={ic} />],
                  [t('fieldFuelSystem'), selectedCar.fuelSystem.trim(), <Droplets size={15} color={ic} />],
                  [t('fieldAspiration'), selectedCar.aspiration.trim(), <Flame size={15} color={ic} />],
                  [t('fieldPower'), selectedCar.power > 0 ? `${selectedCar.power} ${selectedCar.powerUnit || 'hp'}` : '', <Zap size={15} color={ic} />],
                  [t('fieldTorque'), selectedCar.torque > 0 ? `${selectedCar.torque} Nm` : '', <Gauge size={15} color={ic} />],
                  [t('fieldEngineCode'), selectedCar.engineCode.trim(), <Cpu size={15} color={ic} />],
                  [t('fieldEngineLayout'), selectedCar.engineLayout.trim(), <Sliders size={15} color={ic} />],
                  [t('fieldCylinders'), selectedCar.numberOfCylinders > 0 ? String(selectedCar.numberOfCylinders) : '', <EngineIcon size={15} color={ic} />],
                  [t('fieldValves'), selectedCar.valvesPerCylinder > 0 ? String(selectedCar.valvesPerCylinder) : '', <Cog size={15} color={ic} />],
                  [t('fieldTotalValves'), selectedCar.numberOfCylinders > 0 && selectedCar.valvesPerCylinder > 0 ? String(selectedCar.numberOfCylinders * selectedCar.valvesPerCylinder) : '', <Cog size={15} color={ic} />],
                  [t('fieldValvetrain'), (selectedCar.valvetrain ?? '').trim(), <Sliders size={15} color={ic} />],
                  [t('fieldCylinderLayout'), selectedCar.cylinderLayout.trim(), <Layers size={15} color={ic} />],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '');

              const emissionSpecs: SpecRow[] = (
                [
                  [t('fieldEmission'), selectedCar.emissionStandard.trim(), <Leaf size={15} color={ic} />],
                  [
                    t('fieldParticulateFilter'),
                    selectedCar.particulateFilter &&
                    selectedCar.particulateFilter.toLowerCase() !== 'none'
                      ? selectedCar.particulateFilter.trim()
                      : '',
                    <Leaf size={15} color={ic} />,
                  ],
                  [
                    t('fieldAdBlue'),
                    selectedCar.adBlue ? t('commonYes') : '',
                    <Droplets size={15} color={ic} />,
                  ],
                  [t('fieldCo2'), selectedCar.co2Emissions > 0 ? formatCo2(selectedCar.co2Emissions) : '', <Cloud size={15} color={ic} />],
                  [t('fieldConsUrban'), selectedCar.fuelConsumptionUrban > 0 ? formatConsumption(selectedCar.fuelConsumptionUrban) : '', <Fuel size={15} color={ic} />],
                  [t('fieldConsExtra'), selectedCar.fuelConsumptionExtraUrban > 0 ? formatConsumption(selectedCar.fuelConsumptionExtraUrban) : '', <Fuel size={15} color={ic} />],
                  [t('fieldConsCombined'), selectedCar.fuelConsumptionCombined > 0 ? formatConsumption(selectedCar.fuelConsumptionCombined) : '', <Fuel size={15} color={ic} />],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '');

              const transmissionSpecs: SpecRow[] = (
                [
                  [accelerationLabel, selectedCar.acceleration0to100 > 0 ? `${selectedCar.acceleration0to100} s` : '', <Timer size={15} color={ic} />],
                  [t('fieldTopSpeed'), selectedCar.topSpeed > 0 ? formatSpeed(selectedCar.topSpeed) : '', <Gauge size={15} color={ic} />],
                  [t('fieldGearbox'), [selectedCar.gearboxType, selectedCar.gears ? `${selectedCar.gears}` : ''].filter(Boolean).join(' · '), <Cog size={15} color={ic} />],
                  [t('fieldDrivetrain'), selectedCar.drivetrain.trim(), <Compass size={15} color={ic} />],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '');

              const dimensionSpecs: SpecRow[] = (
                [
                  [t('fieldLength'), selectedCar.length > 0 ? formatLength(selectedCar.length) : '', <Ruler size={15} color={ic} />],
                  [t('fieldWidth'), selectedCar.width > 0 ? formatLength(selectedCar.width) : '', <Ruler size={15} color={ic} />],
                  [t('fieldHeight'), selectedCar.height > 0 ? formatLength(selectedCar.height) : '', <Ruler size={15} color={ic} />],
                  [t('fieldWheelbase'), selectedCar.wheelbase > 0 ? formatLength(selectedCar.wheelbase) : '', <Ruler size={15} color={ic} />],
                  [t('fieldSeats'), selectedCar.numberOfSeats > 0 ? String(selectedCar.numberOfSeats) : '', <Users size={15} color={ic} />],
                  [t('fieldDoors'), selectedCar.numberOfDoors > 0 ? String(selectedCar.numberOfDoors) : '', <DoorOpen size={15} color={ic} />],
                  [t('fieldWeight'), selectedCar.weight > 0 ? formatWeight(selectedCar.weight) : '', <Scale size={15} color={ic} />],
                  [t('fieldBootSpace'), selectedCar.bootSpace > 0 ? `${selectedCar.bootSpace} L` : '', <Package size={15} color={ic} />],
                  [t('fieldFuelTank'), selectedCar.fuelTankCapacity > 0 ? formatVolume(selectedCar.fuelTankCapacity) : '', <Fuel size={15} color={ic} />],
                  [t('fieldBattery'), selectedCar.batteryCapacity > 0 ? `${selectedCar.batteryCapacity} kWh` : '', <BatteryCharging size={15} color={ic} />],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '');

              const chassisSpecs: SpecRow[] = (
                [
                  [t('fieldFrontSusp'), selectedCar.frontSuspension.trim(), <Sliders size={15} color={ic} />],
                  [t('fieldRearSusp'), selectedCar.rearSuspension.trim(), <Sliders size={15} color={ic} />],
                  [t('fieldFrontBrakes'), selectedCar.frontBrakes.trim(), <Disc size={15} color={ic} />],
                  [t('fieldRearBrakes'), selectedCar.rearBrakes.trim(), <Disc size={15} color={ic} />],
                  [
                    t('fieldTires'),
                    selectedCar.tireWidth > 0 && selectedCar.tireAspectRatio > 0 && selectedCar.tireDiameter > 0
                      ? `${selectedCar.tireWidth}/${selectedCar.tireAspectRatio} R${selectedCar.tireDiameter}`
                      : '',
                    <TireIcon size={15} color={ic} />,
                  ],
                ] as SpecRow[]
              ).filter(([, value]) => value !== '');

              const hasSafety =
                selectedCar.airbags > 0 ||
                selectedCar.euroNcapStars > 0 ||
                selectedCar.equipments.length > 0;

              if (
                identitySpecs.length === 0 &&
                engineSpecs.length === 0 &&
                emissionSpecs.length === 0 &&
                transmissionSpecs.length === 0 &&
                dimensionSpecs.length === 0 &&
                chassisSpecs.length === 0 &&
                !hasSafety
              ) {
                return (
                  <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                    {t('noTechSpecs')}
                  </div>
                );
              }

              const renderCategory = (title: string, catIcon: React.ReactNode, items: SpecRow[]) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--bg-badge)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {catIcon}
                    </div>
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--accent-text)' }}>
                      {title}
                    </h4>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {items.map(([label, value, icon]) => (
                      <div
                        key={label}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                        }}
                      >
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--bg-badge)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {icon}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginBottom: '2px' }}>{label}</div>
                          <div style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, wordBreak: 'break-word' }}>
                            {value}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {identitySpecs.length > 0 &&
                    renderCategory(t('tabIdentity'), <CarIcon size={15} color={ic} />, identitySpecs)}
                  {engineSpecs.length > 0 &&
                    renderCategory(t('tabEngine'), <EngineIcon size={15} color={ic} />, engineSpecs)}
                  {emissionSpecs.length > 0 &&
                    renderCategory(t('tabEmissions'), <Leaf size={15} color={ic} />, emissionSpecs)}
                  {transmissionSpecs.length > 0 &&
                    renderCategory(t('tabTransmission'), <Gauge size={15} color={ic} />, transmissionSpecs)}
                  {dimensionSpecs.length > 0 &&
                    renderCategory(t('tabDimensions'), <Ruler size={15} color={ic} />, dimensionSpecs)}
                  {chassisSpecs.length > 0 &&
                    renderCategory(t('tabChassis'), <Disc size={15} color={ic} />, chassisSpecs)}

                  {hasSafety && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--bg-badge)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <ShieldCheck size={15} color={ic} />
                        </div>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--accent-text)' }}>
                          {t('tabSafety')}
                        </h4>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {selectedCar.airbags > 0 && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              borderRadius: '10px',
                              backgroundColor: 'var(--bg-badge)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--accent-text)',
                              fontSize: '12.5px',
                              fontWeight: 700,
                            }}
                          >
                            <Shield size={14} color={ic} />
                            {t('fieldAirbags')}: {selectedCar.airbags}
                          </span>
                        )}
                        {selectedCar.euroNcapStars > 0 && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              borderRadius: '10px',
                              backgroundColor: 'rgba(245, 158, 11, 0.14)',
                              border: '1px solid rgba(245, 158, 11, 0.35)',
                              color: '#d97706',
                              fontSize: '12.5px',
                              fontWeight: 700,
                            }}
                          >
                            ★ {t('fieldEuroNcap')}: {selectedCar.euroNcapStars}/5
                          </span>
                        )}
                        {selectedCar.equipments.map((eq) => {
                          const labels: Record<string, string> = {
                            safety_abs: 'ABS',
                            safety_esp: 'ESP',
                            safety_asr: 'ASR',
                            safety_tpms: 'TPMS',
                            safety_isofix: 'ISOFIX',
                            safety_lane_assist: 'Lane Assist',
                            safety_aeb: 'AEB',
                            safety_blind_spot: 'Blind Spot',
                            safety_adaptive_cruise: 'Adaptive Cruise',
                          };
                          return (
                            <span
                              key={eq}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                borderRadius: '10px',
                                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                                border: '1px solid rgba(16, 185, 129, 0.35)',
                                color: '#10b981',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                letterSpacing: '0.02em',
                              }}
                            >
                              <CheckCircle2 size={14} color="#10b981" />
                              {labels[eq] ?? eq.replace(/^safety_/, '').replace(/_/g, ' ').toUpperCase()}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {activeSubPage === 'mileage_history' && (
              detailsLoading && details.mileageLogs.length === 0 ? (
                <SubpageSkeleton />
              ) : details.mileageLogs.length === 0 ? (
                <EmptySubpageState
                  icon={<Gauge size={24} color="var(--accent-bright)" />}
                  message={t('noMileage')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <>
                  <MileageChart logs={details.mileageLogs} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {details.mileageLogs.map((log) => (
                      <div
                        key={log.id}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          fontSize: '14px',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{formatDistance(log.km)}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            {formatDateShort(log.date)}
                          </div>
                        </div>
                        {uid && (
                          <SubpageRowActions
                            editTitle="Edit Mileage"
                            deleteTitle="Delete Mileage"
                            onEdit={() => {
                              setShowAddSubEntry(false);
                              setEditingMileage(log);
                            }}
                            onDelete={() => {
                              setPendingConfirm({
                                message: `Delete ${formatDistance(log.km)}?`,
                                onConfirm: async () => {
                                  await deleteMileageLog(uid, selectedCar.id, log.id);
                                  refetch();
                                },
                              });
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )
            )}

            {activeSubPage === 'inspection' && (
              detailsLoading && details.inspections.length === 0 ? (
                <SubpageSkeleton />
              ) : details.inspections.length === 0 ? (
                <EmptySubpageState
                  icon={<ClipboardCheck size={24} color="var(--accent-bright)" />}
                  message={t('noInspections')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <ExpirySummaryCards
                    latest={details.inspections[0]}
                    totalCount={details.inspections.length}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {details.inspections.map((item) => {
                    const expiry = computeExpiryDate(item.date, item.durationValue, item.durationUnit);
                    return (
                      <div
                        key={item.id}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '14px',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>
                            {formatDateShort(item.date)} → {formatDateShort(expiry)}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            Duration: {item.durationValue} {item.durationUnit.toLowerCase()}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {item.mileage > 0 ? formatDistance(item.mileage) : '—'}
                          </span>
                          {uid && (
                            <SubpageRowActions
                              editTitle="Edit Inspection"
                              deleteTitle="Delete Inspection"
                              onEdit={() => {
                                setShowAddSubEntry(false);
                                setEditingInspection(item);
                              }}
                              onDelete={() => {
                                setPendingConfirm({
                                  message: `Delete inspection (${formatDateShort(item.date)})?`,
                                  onConfirm: async () => {
                                    await deleteInspection(uid, selectedCar.id, item.id);
                                    refetch();
                                  },
                                });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              )
            )}

            {activeSubPage === 'insurance' && (
              detailsLoading && details.insurances.length === 0 ? (
                <SubpageSkeleton />
              ) : details.insurances.length === 0 ? (
                <EmptySubpageState
                  icon={<Shield size={24} color="var(--accent-bright)" />}
                  message={t('noInsurances')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <ExpirySummaryCards
                    latest={details.insurances[0]}
                    totalCount={details.insurances.length}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {details.insurances.map((item) => {
                    const expiry = computeExpiryDate(item.date, item.durationValue, item.durationUnit);
                    return (
                      <div
                        key={item.id}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '14px',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>{item.provider || 'Insurance Policy'}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            {formatDateShort(item.date)} → {formatDateShort(expiry)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {item.durationValue} {item.durationUnit.toLowerCase()}
                          </span>
                          {uid && (
                            <SubpageRowActions
                              editTitle="Edit Insurance"
                              deleteTitle="Delete Insurance"
                              onEdit={() => {
                                setShowAddSubEntry(false);
                                setEditingInsurance(item);
                              }}
                              onDelete={() => {
                                setPendingConfirm({
                                  message: `Delete ${item.provider || 'Insurance Policy'}?`,
                                  onConfirm: async () => {
                                    await deleteInsurance(uid, selectedCar.id, item.id);
                                    refetch();
                                  },
                                });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              )
            )}

            {activeSubPage === 'vignette' && (
              detailsLoading && details.vignettes.length === 0 ? (
                <SubpageSkeleton />
              ) : details.vignettes.length === 0 ? (
                <EmptySubpageState
                  icon={<Ticket size={24} color="var(--accent-bright)" />}
                  message={t('noVignettes')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <ExpirySummaryCards
                    latest={details.vignettes[0]}
                    totalCount={details.vignettes.length}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {details.vignettes.map((item) => {
                    const expiry = computeExpiryDate(item.date, item.durationValue, item.durationUnit);
                    return (
                      <div
                        key={item.id}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '14px',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>{item.country || 'Vignette'}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            {formatDateShort(item.date)} → {formatDateShort(expiry)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {item.durationValue} {item.durationUnit.toLowerCase()}
                          </span>
                          {uid && (
                            <SubpageRowActions
                              editTitle="Edit Vignette"
                              deleteTitle="Delete Vignette"
                              onEdit={() => {
                                setShowAddSubEntry(false);
                                setEditingVignette(item);
                              }}
                              onDelete={() => {
                                setPendingConfirm({
                                  message: `Delete ${item.country || 'Vignette'}?`,
                                  onConfirm: async () => {
                                    await deleteVignette(uid, selectedCar.id, item.id);
                                    refetch();
                                  },
                                });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              )
            )}

            {activeSubPage === 'fuel_consumption' && (() => {
              if (detailsLoading && details.fuelLogs.length === 0) {
                return <SubpageSkeleton />;
              }
              if (details.fuelLogs.length === 0) {
                return (
                  <EmptySubpageState
                    icon={<Fuel size={24} color="var(--accent-bright)" />}
                    message={t('noFuelLogs')}
                    canAdd={Boolean(uid)}
                    addLabel={t('add')}
                    onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                  />
                );
              }
              const { logs: fuelLogsWithCons, stats: fuelStats } = calculateFuelConsumption(details.fuelLogs);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <FuelChart logs={fuelLogsWithCons} />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                    <div
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                      }}
                    >
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        {t('avgConsumption')}
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-text)' }}>
                        {fuelStats.avgConsumptionLPer100km !== null
                          ? formatConsumption(Number(fuelStats.avgConsumptionLPer100km.toFixed(2)))
                          : `-- ${consumptionLabel}`}
                      </div>
                    </div>
                    <div
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                      }}
                    >
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        {t('totalFuel')}
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 700 }}>
                        {formatVolume(Number(fuelStats.totalLiters.toFixed(1)))}
                      </div>
                    </div>
                  </div>

                  {fuelStats.avgConsumptionLPer100km === null && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-secondary)',
                        fontSize: '13px',
                      }}
                    >
                      <Info size={16} color="var(--accent-bright)" style={{ flexShrink: 0 }} />
                      <span>{t('fuelAddFullTankHint')}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {fuelLogsWithCons.map(({ log, consumptionLPer100km }) => (
                      <div
                        key={log.id}
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px',
                          fontSize: '14px',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>
                            {formatDistance(log.km)}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            {formatVolume(Number(log.liters.toFixed(2)))} · {log.isFullTank ? t('fullTank') : t('partialTank')} · {formatDateShort(log.date)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                          {consumptionLPer100km !== null && (
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--accent-text)' }}>
                                {formatConsumption(Number(consumptionLPer100km.toFixed(2)))}
                              </div>
                            </div>
                          )}
                          {uid && (
                            <SubpageRowActions
                              editTitle="Edit Fuel Log"
                              deleteTitle="Delete Fuel Log"
                              onEdit={() => {
                                setShowAddSubEntry(false);
                                setEditingFuel(log);
                              }}
                              onDelete={() => {
                                setPendingConfirm({
                                  message: `Delete ${formatVolume(Number(log.liters.toFixed(2)))} (${formatDistance(log.km)})?`,
                                  onConfirm: async () => {
                                    await deleteFuelLog(uid, selectedCar.id, log.id);
                                    refetch();
                                  },
                                });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {activeSubPage === 'service_history' && (
              detailsLoading && details.maintenanceLogs.length === 0 ? (
                <SubpageSkeleton />
              ) : details.maintenanceLogs.length === 0 ? (
                <EmptySubpageState
                  icon={<Wrench size={24} color="var(--accent-bright)" />}
                  message={t('noServiceHistory')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {details.maintenanceLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        fontSize: '14px',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700 }}>{getServiceOperationLabel(log.category || 'General', language)}</div>
                        {log.description && (
                          <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '3px' }}>
                            {log.description}
                          </div>
                        )}
                        <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '3px' }}>
                          {formatDateShort(log.date)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {log.km > 0 ? formatDistance(log.km) : '—'}
                        </span>
                        {uid && (
                          <SubpageRowActions
                            editTitle="Edit Service Log"
                            deleteTitle="Delete Service Log"
                            onEdit={() => {
                              setShowAddSubEntry(false);
                              setEditingMaintenance(log);
                            }}
                            onDelete={() => {
                              setPendingConfirm({
                                message: `Delete ${getServiceOperationLabel(log.category || 'General', language)} (${formatDateShort(log.date)})?`,
                                onConfirm: async () => {
                                  await deleteMaintenanceLog(uid, selectedCar.id, log.id);
                                  refetch();
                                },
                              });
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {activeSubPage === 'tire_management' && (
              detailsLoading && details.tireSets.length === 0 ? (
                <SubpageSkeleton />
              ) : details.tireSets.length === 0 ? (
                <EmptySubpageState
                  icon={<TireIcon size={24} color="var(--accent-bright)" />}
                  message={t('noTireSets')}
                  canAdd={Boolean(uid)}
                  addLabel={t('add')}
                  onAdd={() => { clearEditingStates(); setShowAddSubEntry(true); }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <TireSummaryCards tireSets={details.tireSets} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {details.tireSets.map((tire) => (
                    <div
                      key={tire.id}
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                        {(() => {
                          const tireLogo = getTireBrandLogoUrl(tire.brand);
                          return tireLogo ? (
                            <img
                              src={tireLogo}
                              alt={tire.brand}
                              style={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }}
                            />
                          ) : (
                            <Disc size={22} color="var(--accent)" style={{ flexShrink: 0 }} />
                          );
                        })()}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>
                            {tire.brand || 'Tires'} · {tire.season}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                            {tire.width > 0 ? `${tire.width}/${tire.ratio} R${tire.diameter}` : 'Size N/A'}
                            {tire.dotWeek && tire.dotYear ? ` · DOT ${tire.dotWeek}/${tire.dotYear}` : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        {tire.isActive && (
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--bg-badge)',
                              color: 'var(--accent-text)',
                              fontSize: '12px',
                              fontWeight: 700,
                            }}
                          >
                            {t('active')}
                          </span>
                        )}
                        {uid && (
                          <SubpageRowActions
                            editTitle="Edit Tire Set"
                            deleteTitle="Delete Tire Set"
                            onEdit={() => {
                              setShowAddSubEntry(false);
                              setEditingTire(tire);
                            }}
                            onDelete={() => {
                              setPendingConfirm({
                                message: `Delete ${tire.brand || 'Tires'} (${tire.season})?`,
                                onConfirm: async () => {
                                  await deleteTireSet(uid, selectedCar.id, tire.id);
                                  refetch();
                                },
                              });
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                </div>
              )
            )}

            {activeSubPage === 'virtual_mechanic' && (
              <VirtualMechanicChat
                uid={uid}
                car={selectedCar}
                details={details}
                initialMessages={details.diagnosisMessages}
                onMessagesChanged={refetch}
              />
            )}
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={pendingConfirm !== null}
          message={pendingConfirm?.message ?? ''}
          onConfirm={async () => {
            const action = pendingConfirm?.onConfirm;
            setPendingConfirm(null);
            if (action) {
              await action();
              showToast(language === 'ro' ? 'Înregistrare ștearsă!' : 'Record deleted!', 'info');
            }
          }}
          onCancel={() => setPendingConfirm(null)}
        />

        {uid && showMileageImport && (
          <MileageImportDialog
            open={showMileageImport}
            uid={uid}
            carId={selectedCar.id}
            fuelLogs={details.fuelLogs}
            maintenanceLogs={details.maintenanceLogs}
            inspections={details.inspections}
            existingMileageLogs={details.mileageLogs}
            onClose={() => setShowMileageImport(false)}
            onImported={() => {
              setShowMileageImport(false);
              refetch();
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="anim-fade-slide">
      {/* Ergonomic Desktop Toolbar */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '20px',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search
            size={17}
            color="var(--accent-text)"
            style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={t('searchCars')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 16px 10px 40px',
              borderRadius: '9999px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '13.5px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'year' | 'power')}
            style={{
              padding: '10px 14px',
              borderRadius: '9999px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="name">{t('sortName')}</option>
            <option value="year">{t('sortYear')}</option>
            <option value="power">{t('sortPower')}</option>
          </select>

          {uid && (
            <button
              type="button"
              onClick={() => setEditingTarget('new')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '10px 18px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: 'var(--accent)',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Plus size={16} />
              {t('addCar')}
            </button>
          )}
        </div>
      </div>

      {filteredCars.length === 0 ? (
        <div
          style={{
            padding: '56px 24px',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <CarIcon size={48} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {cars.length === 0 ? t('noCarsYet') : t('noMatchingCars')}
          </h3>
          <p style={{ margin: '0 0 18px 0', fontSize: '14px' }}>
            {cars.length === 0
              ? t('tapAddCar')
              : t('trySearch')}
          </p>
          {cars.length === 0 && uid && (
            <button
              type="button"
              onClick={() => setEditingTarget('new')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 20px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: 'var(--accent)',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              Add car
            </button>
          )}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '16px',
          }}
        >
          {filteredCars.map((car) => {
            const displayName = getCarDisplayName(car);

            return (
              <div
                key={car.id}
                className="car-card"
                onClick={() => {
                  setSelectedCar(car);
                  setActiveSubPage('technical_sheet');
                }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '18px',
                  padding: '18px',
                  cursor: 'pointer',
                  boxShadow: 'var(--card-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                    <BrandBadge make={car.make} size={48} radius={12} iconSize={22} />
                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '17px',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {displayName}
                      </h3>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {uid && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTarget(car);
                          }}
                          title="Edit Car"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: 'var(--accent-bright)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCar(e, car)}
                          title="Delete Car"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: 'var(--danger-solid)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Spec Chips */}
                <div style={{ display: 'flex', flexWrap: 'nowrap', gap: '6px', overflow: 'hidden' }}>
                  {car.year > 0 && (
                    <Chip icon={<Calendar size={12} color="var(--accent-text)" />} label={String(car.year)} />
                  )}
                  {car.vehicleType && (
                    <Chip icon={<CarIcon size={12} color="var(--accent-text)" />} label={car.vehicleType} />
                  )}
                  {car.fuelType && (
                    <Chip icon={<Fuel size={12} color="var(--accent-text)" />} label={car.fuelType} />
                  )}
                  {car.power > 0 && (
                    <Chip
                      icon={<Gauge size={12} color="var(--accent-text)" />}
                      label={`${car.power} ${car.powerUnit || 'hp'}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingConfirm !== null}
        message={pendingConfirm?.message ?? ''}
        onConfirm={async () => {
          const action = pendingConfirm?.onConfirm;
          setPendingConfirm(null);
          if (action) await action();
        }}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}

function SubpageRowActions({
  editTitle,
  deleteTitle,
  onEdit,
  onDelete,
}: {
  editTitle: string;
  deleteTitle: string;
  onEdit: () => void;
  onDelete: () => void | Promise<void>;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
      <button
        type="button"
        onClick={onEdit}
        title={editTitle}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          border: 'none',
          backgroundColor: 'var(--accent-bright)',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Pencil size={14} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title={deleteTitle}
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          border: 'none',
          backgroundColor: 'var(--danger-solid)',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function ExpirySummaryCards({
  latest,
  totalCount,
}: {
  latest: { date: Date; durationValue: number; durationUnit: DurationUnit };
  totalCount: number;
}) {
  const { t } = useLanguage();
  const expiry = computeExpiryDate(latest.date, latest.durationValue, latest.durationUnit);
  const diffDays = Math.ceil((expiry.getTime() - Date.now()) / 86_400_000);
  const isExpired = diffDays < 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
          {t('statusLabel')}
        </div>
        <div
          style={{
            fontSize: '18px',
            fontWeight: 700,
            color: isExpired ? 'var(--danger-text)' : 'var(--accent-text)',
          }}
        >
          {isExpired ? t('expired') : t('active')}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
          {isExpired
            ? `${Math.abs(diffDays)} ${t('expiredDaysAgo')}`
            : `${diffDays} ${t('daysLeft')}`}
        </div>
      </div>
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
          {t('validUntil')}
        </div>
        <div style={{ fontSize: '18px', fontWeight: 700 }}>
          {formatDateShort(expiry)}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
          {totalCount} {t('records').toLowerCase()}
        </div>
      </div>
    </div>
  );
}

function TireSummaryCards({ tireSets }: { tireSets: TireSet[] }) {
  const { t } = useLanguage();
  const activeTire = tireSets.find((set) => set.isActive);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
          {t('currentlyMounted')}
        </div>
        <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-text)' }}>
          {activeTire ? `${activeTire.brand || 'Tires'} · ${activeTire.season}` : t('noneLabel')}
        </div>
        {activeTire && activeTire.width > 0 && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {activeTire.width}/{activeTire.ratio} R{activeTire.diameter}
          </div>
        )}
      </div>
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
          {t('totalSets')}
        </div>
        <div style={{ fontSize: '18px', fontWeight: 700 }}>
          {tireSets.length}
        </div>
      </div>
    </div>
  );
}

function InlineCountryFlag({ value }: { value: string }) {
  const [failed, setFailed] = useState(false);
  const q = value.trim().toLowerCase();
  const match = COUNTRIES.find(
    (c) => c.code.toLowerCase() === q || c.name.toLowerCase() === q
  );
  const code = match?.code ?? (/^[a-z]{2}$/i.test(q) ? q : '');
  if (!code || failed) return null;

  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt={code.toUpperCase()}
      onError={() => setFailed(true)}
      style={{
        width: '18px',
        height: '13px',
        objectFit: 'cover',
        borderRadius: '3px',
        border: '1px solid var(--border-color)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}

function SubpageSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="skeleton-shimmer" style={{ height: '64px' }} />
      <div className="skeleton-shimmer" style={{ height: '64px' }} />
      <div className="skeleton-shimmer" style={{ height: '64px' }} />
    </div>
  );
}

function EmptySubpageState({
  icon,
  message,
  canAdd,
  addLabel,
  onAdd,
}: {
  icon: React.ReactNode;
  message: string;
  canAdd: boolean;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '38px 20px',
        borderRadius: '14px',
        backgroundColor: 'var(--bg-input)',
        border: '1px dashed var(--border-strong)',
        gap: '12px',
      }}
    >
      <div
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '14px',
          backgroundColor: 'var(--bg-badge)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </div>
      <div style={{ color: 'var(--text-muted)', fontSize: '14px', fontWeight: 500 }}>
        {message}
      </div>
      {canAdd && (
        <button
          type="button"
          onClick={onAdd}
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
            cursor: 'pointer',
          }}
        >
          <Plus size={14} />
          {addLabel}
        </button>
      )}
    </div>
  );
}
