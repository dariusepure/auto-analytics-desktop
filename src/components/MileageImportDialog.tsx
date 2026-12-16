import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  FuelLog,
  MaintenanceLog,
  MileageLog,
  VehicleInspection,
} from '../models/CarDetails';
import { addMileageLog } from '../services/carsService';
import { useLanguage } from '../i18n/LanguageContext';
import { useUnits } from '../theme/UnitsContext';
import { useToast } from './ToastContext';

interface PotentialMileageLog {
  key: string;
  km: number;
  date: Date;
  source: 'FUEL' | 'SERVICE' | 'INSPECTION';
}

interface MileageImportDialogProps {
  open: boolean;
  uid: string;
  carId: string;
  fuelLogs: FuelLog[];
  maintenanceLogs: MaintenanceLog[];
  inspections: VehicleInspection[];
  existingMileageLogs: MileageLog[];
  onClose: () => void;
  onImported: () => void;
}

export default function MileageImportDialog({
  open,
  uid,
  carId,
  fuelLogs,
  maintenanceLogs,
  inspections,
  existingMileageLogs,
  onClose,
  onImported,
}: MileageImportDialogProps) {
  const { language, t } = useLanguage();
  const { formatDistance } = useUnits();
  const { showToast } = useToast();

  const potentialLogs = useMemo(() => {
    const existingKms = new Set(existingMileageLogs.map((l) => Math.round(l.km)));
    const seenKms = new Set<number>();
    const list: PotentialMileageLog[] = [];

    const pushIfNew = (km: number, date: Date, source: PotentialMileageLog['source']) => {
      const rounded = Math.round(km);
      if (rounded <= 0 || existingKms.has(rounded) || seenKms.has(rounded)) return;
      seenKms.add(rounded);
      list.push({
        key: `${source}-${rounded}-${date.getTime()}`,
        km,
        date,
        source,
      });
    };

    fuelLogs.forEach((f) => pushIfNew(f.km, f.date, 'FUEL'));
    maintenanceLogs.forEach((m) => pushIfNew(m.km, m.date, 'SERVICE'));
    inspections.forEach((i) => pushIfNew(i.mileage, i.date, 'INSPECTION'));

    return list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [fuelLogs, maintenanceLogs, inspections, existingMileageLogs]);

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(potentialLogs.map((l) => l.key))
  );
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, importing, onClose]);

  if (!open) return null;

  const allChecked = potentialLogs.length > 0 && potentialLogs.every((l) => selectedKeys.has(l.key));

  const toggleAll = () => {
    if (allChecked) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(potentialLogs.map((l) => l.key)));
    }
  };

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const getSourceLabel = (source: PotentialMileageLog['source']) => {
    if (source === 'FUEL') return t('mileageSourceFuel');
    if (source === 'SERVICE') return t('mileageSourceService');
    return t('mileageSourceInspection');
  };

  const handleImport = async () => {
    const chosen = potentialLogs.filter((l) => selectedKeys.has(l.key));
    if (chosen.length === 0 || importing) return;
    setImporting(true);
    try {
      await Promise.all(
        chosen.map((item) => addMileageLog(uid, carId, { km: item.km, date: item.date }))
      );
      showToast(
        language === 'ro'
          ? `${chosen.length} kilometraje importate!`
          : `Imported ${chosen.length} mileage record(s)!`
      );
      onImported();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 6, 23, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-scale-in"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '680px',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--card-shadow)',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {t('mileageImportTitle')}
            </h3>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {selectedKeys.size} / {potentialLogs.length} {t('selectedCount')}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {potentialLogs.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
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
                {allChecked ? t('deselectAll') : t('selectAll')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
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

        {/* Modal Body */}
        {potentialLogs.length === 0 ? (
          <div style={{ padding: '24px 20px', fontSize: '13.5px', color: 'var(--text-muted)' }}>
            {t('mileageImportEmpty')}
          </div>
        ) : (
          <div
            style={{
              padding: '14px 20px',
              overflowY: 'auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '8px',
            }}
          >
            {potentialLogs.map((item) => {
              const isSelected = selectedKeys.has(item.key);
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
                    border: isSelected ? '1px solid var(--accent-bright)' : '1px solid var(--border-color)',
                    backgroundColor: isSelected ? 'var(--bg-card-soft)' : 'var(--bg-input)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleKey(item.key)}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {getSourceLabel(item.source)}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {item.date.toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--accent-text)',
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatDistance(item.km)}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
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
          {potentialLogs.length > 0 && (
            <button
              type="button"
              disabled={importing || selectedKeys.size === 0}
              onClick={handleImport}
              style={{
                padding: '9px 18px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor:
                  importing || selectedKeys.size === 0 ? 'var(--border-color)' : 'var(--accent)',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: importing || selectedKeys.size === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {importing ? t('saving') : `${t('importMileage')} (${selectedKeys.size})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
