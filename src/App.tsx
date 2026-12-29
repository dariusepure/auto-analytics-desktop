import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { auth } from './firebase';
import SignIn from './auth/SignIn';
import SignUp from './auth/SignUp';
import ForgotPassword from './auth/ForgotPassword';
import ProtectedRoute from './auth/ProtectedRoute';
import { useAuth } from './auth/useAuth';
import { Car, Settings, LogOut, UserCheck, WifiOff, Sun, Moon, Bell, Shield, Ticket, User, KeyRound, Ruler, Globe, Plus, X, Check, Lock, Trash2, AlertTriangle } from 'lucide-react';
import { useCars, useExpirationAlerts } from './services/carsService';
import CarFleet from './components/CarFleet';
import ConfirmDialog from './components/ConfirmDialog';
import DevWorksBadge from './components/DevWorksBadge';
import LanguageFlag from './components/LanguageFlag';
import { ToastProvider, useToast } from './components/ToastContext';
import {
  AI_PROVIDER_META,
  detectProviderFromKey,
  fetchAvailableModels,
  getLocalGeminiKeyOverride,
  getLocalModelOverride,
  loadGeminiConfig,
  setLocalGeminiKeyOverride,
  setLocalModelOverride,
  setLocalProviderOverride,
  type AiProviderId,
  type GeminiRemoteConfig,
} from './services/geminiService';
import { useLanguage } from './i18n/LanguageContext';
import { useTheme } from './theme/ThemeContext';
import { useUnits } from './theme/UnitsContext';

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      style={{
        width: '48px',
        height: '28px',
        borderRadius: '9999px',
        border: checked ? 'none' : '2px solid var(--border-strong)',
        backgroundColor: checked ? 'var(--accent)' : 'var(--bg-input)',
        padding: '3px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background-color 0.2s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: '20px',
          height: '20px',
          borderRadius: '50%',
          backgroundColor: checked ? '#ffffff' : 'var(--text-muted)',
          display: 'block',
        }}
      />
    </button>
  );
}

function DashboardLayout() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [inspectionAlerts, setInspectionAlerts] = useState(() => window.localStorage.getItem('alert_itp') !== 'false');
  const [insuranceAlerts, setInsuranceAlerts] = useState(() => window.localStorage.getItem('alert_insurance') !== 'false');
  const [vignetteAlerts, setVignetteAlerts] = useState(() => window.localStorage.getItem('alert_vignette') !== 'false');
  const [geminiOverride, setGeminiOverride] = useState(() => getLocalGeminiKeyOverride());
  const [remoteGeminiInfo, setRemoteGeminiInfo] = useState<GeminiRemoteConfig | null>(null);
  const [keySavedMsg, setKeySavedMsg] = useState('');
  const [detectingModels, setDetectingModels] = useState(false);
  const [modelPickerModal, setModelPickerModal] = useState<{
    provider: AiProviderId;
    models: string[];
    selected: string;
    query: string;
    usedFallback: boolean;
    error?: string;
  } | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const [deletePwd, setDeletePwd] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    window.localStorage.setItem('alert_itp', String(inspectionAlerts));
  }, [inspectionAlerts]);

  useEffect(() => {
    window.localStorage.setItem('alert_insurance', String(insuranceAlerts));
  }, [insuranceAlerts]);

  useEffect(() => {
    window.localStorage.setItem('alert_vignette', String(vignetteAlerts));
  }, [vignetteAlerts]);

  useEffect(() => {
    loadGeminiConfig().then(setRemoteGeminiInfo);
  }, []);
  const { currentUser, isGuest, exitGuestMode } = useAuth();
  const isPasswordUser = Boolean(
    currentUser?.providerData.some((p) => p.providerId === 'password')
  );
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const { unitSystem, setUnitSystem } = useUnits();
  const { cars, loading: carsLoading, error: carsError } = useCars(
    isGuest ? null : currentUser?.uid ?? null
  );
  const expirationAlerts = useExpirationAlerts(
    isGuest ? null : currentUser?.uid ?? null,
    cars,
    { inspection: inspectionAlerts, insurance: insuranceAlerts, vignette: vignetteAlerts }
  );
  const [alertsDismissed, setAlertsDismissed] = useState(false);
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [showQuickPicker, setShowQuickPicker] = useState(false);
  const pinnedStorageKey = `pinned_quick_cars_${isGuest ? 'guest' : currentUser?.uid ?? 'guest'}`;
  const [pinnedCarIds, setPinnedCarIds] = useState<string[] | null>(() => {
    try {
      const raw = window.localStorage.getItem(pinnedStorageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(pinnedStorageKey);
      if (!raw) {
        setPinnedCarIds(null);
      } else {
        const parsed = JSON.parse(raw);
        setPinnedCarIds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : null);
      }
    } catch {
      setPinnedCarIds(null);
    }
  }, [pinnedStorageKey]);

  const quickCars =
    pinnedCarIds !== null
      ? cars.filter((c) => pinnedCarIds.includes(c.id))
      : cars.slice(0, 4);

  const togglePinnedCar = (carId: string) => {
    const baseIds = pinnedCarIds !== null ? pinnedCarIds : cars.slice(0, 4).map((c) => c.id);
    const nextIds = baseIds.includes(carId)
      ? baseIds.filter((id) => id !== carId)
      : [...baseIds, carId];
    setPinnedCarIds(nextIds);
    try {
      window.localStorage.setItem(pinnedStorageKey, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota errors
    }
  };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showQuickPicker) setShowQuickPicker(false);
      if (showLogoutConfirm) setShowLogoutConfirm(false);
      if (showChangePassword && !pwdSaving) setShowChangePassword(false);
      if (showDeleteAccount && !deletingAccount) setShowDeleteAccount(false);
      if (modelPickerModal) setModelPickerModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQuickPicker, showLogoutConfirm, showChangePassword, pwdSaving, showDeleteAccount, deletingAccount, modelPickerModal]);

  const navigate = useNavigate();

  const handleLogout = async () => {
    if (currentUser) {
      await signOut(auth);
    }
    exitGuestMode();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, system-ui, -apple-system, sans-serif', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      {/* Sidebar */}
      <aside style={{ width: '240px', flexShrink: 0, backgroundColor: 'var(--bg-surface)', padding: '20px 16px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <img
            src="/logo.jpg"
            alt="Auto Analytics Logo"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              objectFit: 'cover',
              display: 'block',
            }}
          />
          <div>
            <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
              Auto <span style={{ color: 'var(--accent-text)' }}>Analytics</span>
            </h2>
            <p style={{ color: 'var(--text-subtle)', fontSize: '12px', margin: 0 }}>{t('edition')}</p>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <button
            onClick={() => {
              setActiveTab('dashboard');
              setSelectedCarId(null);
            }}
            style={{
              padding: '12px 16px',
              textAlign: 'left',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: activeTab === 'dashboard' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'dashboard' ? '#ffffff' : 'var(--text-primary)',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <Car size={18} /> {t('navFleet')}
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            style={{
              padding: '12px 16px',
              textAlign: 'left',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: activeTab === 'settings' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'settings' ? '#ffffff' : 'var(--text-primary)',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <Settings size={18} /> {t('navSettings')}
          </button>

          {/* Quick Vehicle List */}
          {cars.length > 0 && (
            <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '5px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {language === 'ro' ? 'Acces Rapid' : 'Quick Access'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowQuickPicker(true)}
                  title={language === 'ro' ? 'Alege mașini în lista rapidă' : 'Customize quick list'}
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-app)',
                    color: 'var(--accent-text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <Plus size={13} />
                </button>
              </div>
              {quickCars.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowQuickPicker(true)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px dashed var(--border-strong)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    fontSize: '12px',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  {language === 'ro' ? '+ Adaugă mașini' : '+ Add vehicles'}
                </button>
              ) : (
                quickCars.map((car) => {
                  const isActiveCar = activeTab === 'dashboard' && selectedCarId === car.id;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => {
                        setActiveTab('dashboard');
                        setSelectedCarId(car.id);
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: `1px solid ${isActiveCar ? 'var(--accent-bright)' : 'var(--border-color)'}`,
                        backgroundColor: isActiveCar ? 'var(--bg-card-soft)' : 'var(--bg-app)',
                        color: isActiveCar ? 'var(--accent-text)' : 'var(--text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <span style={{ fontSize: '12.5px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {car.make} {car.model}
                      </span>
                      {car.year > 0 && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>
                          {car.year}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </nav>

        {/* Quick Controls + Theme Toggle + User Info + Logout */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '8px' }}>
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ro' : 'en')}
              style={{
                padding: '7px 8px',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
              }}
            >
              <LanguageFlag code={language === 'en' ? 'gb' : 'ro'} />
              {language === 'en' ? 'EN' : 'RO'}
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem(unitSystem === 'metric' ? 'imperial' : 'metric')}
              style={{
                padding: '7px 8px',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
              }}
            >
              <Ruler size={13} color="var(--accent-bright)" />
              {unitSystem === 'metric' ? 'km / L' : 'mi / gal'}
            </button>
          </div>
          <button
            onClick={toggleTheme}
            style={{
              width: '100%',
              padding: '9px 12px',
              marginBottom: '12px',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {theme === 'dark' ? <Sun size={15} color="#fbbf24" /> : <Moon size={15} color="#0284c7" />}
            {theme === 'dark' ? t('lightMode') : t('darkMode')}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            {isGuest ? (
              <WifiOff size={16} color="#fbbf24" />
            ) : (
              <UserCheck size={16} color="#34d399" />
            )}
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {isGuest ? t('offlineGuestMode') : currentUser?.email}
            </span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              border: '1px solid var(--danger-border)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <LogOut size={16} />
            {isGuest ? t('exitGuestMode') : t('logOut')}
          </button>
          <div style={{ marginTop: '8px' }}>
            <DevWorksBadge compact />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '28px 34px', overflowY: 'auto' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {activeTab === 'dashboard' && (
          <section key="tab-dashboard" className="anim-fade-slide">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <h2 style={{ margin: 0, fontSize: '26px', fontWeight: 800 }}>{t('yourCars')}</h2>
              {!isGuest && !carsLoading && (
                <span style={{
                  backgroundColor: 'var(--bg-pill)',
                  color: 'var(--accent-text)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '9999px',
                }}>
                  {cars.length}
                </span>
              )}
            </div>

            {!selectedCarId && expirationAlerts.length > 0 && !alertsDismissed && (
              <div
                className="anim-fade-slide"
                style={{
                  marginBottom: '18px',
                  padding: '12px 16px',
                  borderRadius: '14px',
                  backgroundColor: 'var(--bg-surface)',
                  border: `1px solid ${expirationAlerts.some((a) => a.daysLeft < 0) ? 'var(--danger-border)' : 'rgba(245, 158, 11, 0.45)'}`,
                  boxShadow: 'var(--card-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    <Bell size={15} color={expirationAlerts.some((a) => a.daysLeft < 0) ? 'var(--danger-text)' : '#f59e0b'} />
                    <span>
                      {language === 'ro'
                        ? `Alerte expirare (${expirationAlerts.length})`
                        : `Expiration Alerts (${expirationAlerts.length})`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAlertsDismissed(true)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                  >
                    <X size={15} />
                  </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {expirationAlerts.map((alert) => {
                    const isExpired = alert.daysLeft < 0;
                    const kindLabel =
                      alert.kind === 'inspection'
                        ? t('inspection')
                        : alert.kind === 'insurance'
                          ? t('insurance')
                          : t('vignette');
                    return (
                      <button
                        key={`${alert.carId}-${alert.kind}`}
                        type="button"
                        onClick={() => setSelectedCarId(alert.carId)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '9999px',
                          border: `1px solid ${isExpired ? 'var(--danger-border)' : 'rgba(245, 158, 11, 0.4)'}`,
                          backgroundColor: isExpired ? 'var(--danger-bg)' : 'rgba(245, 158, 11, 0.14)',
                          color: isExpired ? 'var(--danger-text)' : '#f59e0b',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {alert.carName} · {kindLabel}:{' '}
                        {isExpired
                          ? `${t('expired')} (${Math.abs(alert.daysLeft)}d)`
                          : `${alert.daysLeft}d`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <CarFleet
              uid={isGuest ? null : currentUser?.uid ?? null}
              cars={cars}
              loading={carsLoading}
              error={carsError}
              isGuest={isGuest}
              selectedCarId={selectedCarId}
              onSelectCarId={setSelectedCarId}
            />
          </section>
        )}

        {activeTab === 'settings' && (
          <section key="tab-settings" className="anim-fade-slide" style={{ maxWidth: '1240px' }}>
            <h2 style={{ margin: '0 0 18px 0', fontSize: '26px', fontWeight: 800 }}>{t('settingsTitle')}</h2>

            {/* Full-width Profile Banner */}
            <div style={{
              backgroundColor: 'var(--bg-card-soft)',
              border: '1px solid var(--border-color)',
              borderRadius: '18px',
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              marginBottom: '22px',
              boxShadow: 'var(--card-shadow)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <User size={24} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {isGuest ? t('sessionLabel') : t('signedInAs')}
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {isGuest ? t('offlineGuest') : (currentUser?.displayName || 'Auto Analytics User')}
                  </div>
                  {!isGuest && currentUser?.email && (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentUser.email}
                    </div>
                  )}
                </div>
              </div>

              <span style={{
                padding: '6px 12px',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-badge)',
                color: 'var(--accent-text)',
                fontSize: '12px',
                fontWeight: 700,
              }}>
                {isGuest ? t('offlineModeBadge') : t('firebaseSyncedBadge')}
              </span>
            </div>

            {/* 2-Column Desktop Settings Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: '20px',
              alignItems: 'start',
            }}>
              {/* Left Column: Appearance + Notifications */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('appearanceSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    <div style={{
                      padding: '16px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Moon size={18} color="var(--text-secondary)" />
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 600 }}>{t('darkMode')}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {t('darkModeDesc')}
                          </div>
                        </div>
                      </div>
                      <ToggleSwitch checked={theme === 'dark'} onChange={toggleTheme} />
                    </div>

                    <div style={{
                      padding: '16px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      borderTop: '1px solid var(--border-color)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Ruler size={18} color="var(--text-secondary)" />
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 600 }}>{t('measurementUnits')}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {unitSystem === 'metric' ? t('metricDesc') : t('imperialDesc')}
                          </div>
                        </div>
                      </div>
                      <div style={{
                        display: 'inline-flex',
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '9999px',
                        padding: '3px',
                        gap: '2px',
                      }}>
                        {(['metric', 'imperial'] as const).map((unit) => {
                          const active = unitSystem === unit;
                          return (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => setUnitSystem(unit)}
                              style={{
                                padding: '5px 12px',
                                borderRadius: '9999px',
                                border: 'none',
                                backgroundColor: active ? 'var(--accent)' : 'transparent',
                                color: active ? '#ffffff' : 'var(--text-muted)',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                textTransform: 'capitalize',
                              }}
                            >
                              {unit === 'metric' ? t('metricLabel') : t('imperialLabel')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('regionalSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    padding: '16px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <Globe size={18} color="var(--text-secondary)" />
                      <span style={{ fontSize: '15px', fontWeight: 600 }}>{t('languageLabel')}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {(
                        [
                          { value: 'en', label: 'English', flag: 'gb' },
                          { value: 'ro', label: 'Română', flag: 'ro' },
                        ] as const
                      ).map((opt) => {
                        const active = language === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setLanguage(opt.value)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '7px',
                              padding: '7px 12px',
                              borderRadius: '10px',
                              border: `1px solid ${active ? 'var(--accent-bright)' : 'var(--border-color)'}`,
                              backgroundColor: active ? 'var(--bg-card-soft)' : 'var(--bg-input)',
                              color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <LanguageFlag code={opt.flag} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('notificationsSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    {[
                      { label: t('inspectionAlerts'), icon: <Bell size={18} color="var(--text-secondary)" />, value: inspectionAlerts, toggle: () => setInspectionAlerts((v) => !v) },
                      { label: t('insuranceAlerts'), icon: <Shield size={18} color="var(--text-secondary)" />, value: insuranceAlerts, toggle: () => setInsuranceAlerts((v) => !v) },
                      { label: t('vignetteAlerts'), icon: <Ticket size={18} color="var(--text-secondary)" />, value: vignetteAlerts, toggle: () => setVignetteAlerts((v) => !v) },
                    ].map((item, idx) => (
                      <div
                        key={item.label}
                        style={{
                          padding: '15px 18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderTop: idx > 0 ? '1px solid var(--border-color)' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          {item.icon}
                          <span style={{ fontSize: '15px', fontWeight: 600 }}>{item.label}</span>
                        </div>
                        <ToggleSwitch checked={item.value} onChange={item.toggle} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Gemini AI & Remote Config + App Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('geminiSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-muted)' }}>
                        <KeyRound size={16} color="var(--accent-text)" />
                        <span>
                          Status:{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {remoteGeminiInfo?.source === 'remote_config'
                              ? `Remote Config · ${remoteGeminiInfo.providerLabel} (${remoteGeminiInfo.modelName})`
                              : remoteGeminiInfo?.source === 'local_override'
                              ? `${remoteGeminiInfo.providerLabel} (${remoteGeminiInfo.modelName})`
                              : 'No key in Remote Config'}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await loadGeminiConfig();
                          setRemoteGeminiInfo(updated);
                          setKeySavedMsg('Synced from Remote Config');
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-input)',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {t('syncBtn')}
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="password"
                        placeholder={
                          language === 'ro'
                            ? 'Cheie API (Gemini, OpenAI, Groq, OpenRouter, Claude, xAI)...'
                            : 'API key (Gemini, OpenAI, Groq, OpenRouter, Claude, xAI)...'
                        }
                        value={geminiOverride}
                        onChange={(e) => {
                          setGeminiOverride(e.target.value);
                          setKeySavedMsg('');
                        }}
                        style={{
                          flex: 1,
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-input)',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        disabled={detectingModels}
                        onClick={async () => {
                          const trimmed = geminiOverride.trim();
                          if (!trimmed) {
                            setLocalGeminiKeyOverride('');
                            const updated = await loadGeminiConfig();
                            setRemoteGeminiInfo(updated);
                            setKeySavedMsg(
                              language === 'ro'
                                ? 'Resetat la Firebase Remote Config'
                                : 'Reset to Firebase Remote Config'
                            );
                            showToast(
                              language === 'ro'
                                ? 'Folosești din nou Remote Config'
                                : 'Switched back to Remote Config',
                              'info'
                            );
                            return;
                          }

                          const detected = detectProviderFromKey(trimmed);
                          setDetectingModels(true);
                          setKeySavedMsg(
                            language === 'ro'
                              ? `Detectat: ${AI_PROVIDER_META[detected].label} — se încarcă modelele...`
                              : `Detected: ${AI_PROVIDER_META[detected].label} — loading models...`
                          );
                          try {
                            setLocalGeminiKeyOverride(trimmed);
                            setLocalProviderOverride(detected);
                            const { models, usedFallback, error } = await fetchAvailableModels(detected, trimmed);
                            const existingModel = getLocalModelOverride();
                            const initialSelected =
                              existingModel && models.includes(existingModel)
                                ? existingModel
                                : models.includes(AI_PROVIDER_META[detected].defaultModel)
                                  ? AI_PROVIDER_META[detected].defaultModel
                                  : models[0];
                            setModelPickerModal({
                              provider: detected,
                              models,
                              selected: initialSelected,
                              query: '',
                              usedFallback,
                              error,
                            });
                            setKeySavedMsg('');
                          } finally {
                            setDetectingModels(false);
                          }
                        }}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'var(--accent)',
                          color: '#ffffff',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: detectingModels ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {detectingModels ? '...' : t('save')}
                      </button>
                    </div>
                    {geminiOverride.trim() && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {language === 'ro' ? 'Provider detectat: ' : 'Detected provider: '}
                        <strong style={{ color: 'var(--accent-text)' }}>
                          {AI_PROVIDER_META[detectProviderFromKey(geminiOverride)].label}
                        </strong>
                      </div>
                    )}
                    {keySavedMsg && (
                      <div style={{ fontSize: '12px', color: 'var(--accent-text)' }}>{keySavedMsg}</div>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('applicationSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    padding: '16px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    fontSize: '13px',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t('appLabel')}</span>
                      <span style={{ fontWeight: 600 }}>Auto Analytics · Desktop</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t('firebaseProjectLabel')}</span>
                      <span style={{ fontWeight: 600 }}>car-activity-log</span>
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                      <DevWorksBadge compact />
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)', marginBottom: '10px' }}>
                    {t('accountSection')}
                  </div>
                  <div style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    boxShadow: 'var(--card-shadow)',
                  }}>
                    <button
                      type="button"
                      onClick={() => setShowLogoutConfirm(true)}
                      style={{
                        width: '100%',
                        padding: '14px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: '14.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <LogOut size={17} color="var(--text-secondary)" />
                      <span>{isGuest ? t('exitGuestMode') : t('logOut')}</span>
                    </button>

                    {!isGuest && isPasswordUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPwd('');
                          setNewPwd('');
                          setConfirmPwd('');
                          setPwdError('');
                          setShowChangePassword(true);
                        }}
                        style={{
                          width: '100%',
                          padding: '14px 18px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          border: 'none',
                          borderTop: '1px solid var(--border-color)',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '14.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Lock size={17} color="var(--accent-bright)" />
                        <span>{t('changePassword')}</span>
                      </button>
                    )}

                    {!isGuest && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeletePwd('');
                          setDeleteError('');
                          setShowDeleteAccount(true);
                        }}
                        style={{
                          width: '100%',
                          padding: '14px 18px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          border: 'none',
                          borderTop: '1px solid var(--border-color)',
                          backgroundColor: 'transparent',
                          color: 'var(--danger-text)',
                          fontSize: '14.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Trash2 size={17} color="var(--danger-text)" />
                        <span>{t('deleteAccount')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
        </div>
      </main>

      {showQuickPicker && (
        <div
          onClick={() => setShowQuickPicker(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2, 6, 23, 0.7)',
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
              width: '100%',
              maxWidth: '420px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '18px',
              padding: '18px 20px',
              boxShadow: 'var(--card-shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              maxHeight: '80vh',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                {language === 'ro' ? 'Alege mașini pentru Acces Rapid' : 'Choose Quick Access Vehicles'}
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickPicker(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto' }}>
              {cars.map((car) => {
                const isPinned = quickCars.some((q) => q.id === car.id);
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => togglePinnedCar(car.id)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: `1px solid ${isPinned ? 'var(--accent-bright)' : 'var(--border-color)'}`,
                      backgroundColor: isPinned ? 'var(--bg-card-soft)' : 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                        {car.make} {car.model}
                      </div>
                      {car.year > 0 && (
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {car.year}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '6px',
                        border: `1px solid ${isPinned ? 'var(--accent-bright)' : 'var(--border-strong)'}`,
                        backgroundColor: isPinned ? 'var(--accent-bright)' : 'transparent',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isPinned && <Check size={13} />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowQuickPicker(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {language === 'ro' ? 'Gata' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modelPickerModal && (
        <div
          onClick={() => setModelPickerModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2, 6, 23, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050,
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in"
            style={{
              width: '100%',
              maxWidth: '460px',
              maxHeight: '80vh',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '18px',
              padding: '20px',
              boxShadow: 'var(--card-shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  {language === 'ro'
                    ? `Alege modelul (${AI_PROVIDER_META[modelPickerModal.provider].label})`
                    : `Choose Model (${AI_PROVIDER_META[modelPickerModal.provider].label})`}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {language === 'ro'
                    ? `${modelPickerModal.models.length} modele disponibile`
                    : `${modelPickerModal.models.length} model(s) available`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModelPickerModal(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {modelPickerModal.usedFallback && modelPickerModal.error && (
              <div style={{
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                color: '#f59e0b',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '10px',
                padding: '8px 10px',
                fontSize: '12px',
              }}>
                {language === 'ro'
                  ? 'Nu am putut încărca lista live — afișăm modelele recomandate.'
                  : 'Could not load live model list — showing recommended models.'}
              </div>
            )}

            <input
              type="text"
              placeholder={language === 'ro' ? 'Caută model...' : 'Search model...'}
              value={modelPickerModal.query}
              onChange={(e) =>
                setModelPickerModal((prev) => (prev ? { ...prev, query: e.target.value } : null))
              }
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', maxHeight: '280px' }}>
              {modelPickerModal.models
                .filter((m) => m.toLowerCase().includes(modelPickerModal.query.trim().toLowerCase()))
                .map((modelId) => {
                  const active = modelPickerModal.selected === modelId;
                  return (
                    <button
                      key={modelId}
                      type="button"
                      onClick={() =>
                        setModelPickerModal((prev) => (prev ? { ...prev, selected: modelId } : null))
                      }
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: `1px solid ${active ? 'var(--accent-bright)' : 'var(--border-color)'}`,
                        backgroundColor: active ? 'var(--bg-card-soft)' : 'var(--bg-input)',
                        color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                        fontSize: '13px',
                        fontWeight: active ? 700 : 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {modelId}
                      </span>
                      {active && <Check size={15} color="var(--accent-bright)" />}
                    </button>
                  );
                })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setModelPickerModal(null)}
                style={{
                  padding: '8px 14px',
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
                onClick={async () => {
                  const { provider, selected } = modelPickerModal;
                  setLocalProviderOverride(provider);
                  setLocalModelOverride(selected);
                  const updated = await loadGeminiConfig();
                  setRemoteGeminiInfo(updated);
                  setModelPickerModal(null);
                  setKeySavedMsg(`${AI_PROVIDER_META[provider].label} · ${selected}`);
                  showToast(`${AI_PROVIDER_META[provider].label}: ${selected}`);
                }}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {language === 'ro' ? 'Confirmă modelul' : 'Confirm Model'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showLogoutConfirm}
        message={t('logoutConfirmMsg')}
        confirmLabel={isGuest ? t('exitGuestMode') : t('logOut')}
        onConfirm={async () => {
          setShowLogoutConfirm(false);
          await handleLogout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {showChangePassword && (
        <div
          onClick={() => !pwdSaving && setShowChangePassword(false)}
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
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdError('');
              if (newPwd.length < 6) {
                setPwdError(t('passwordMinLengthError'));
                return;
              }
              if (newPwd !== confirmPwd) {
                setPwdError(t('passwordMismatchError'));
                return;
              }
              if (!currentUser || !currentUser.email) return;
              setPwdSaving(true);
              try {
                const cred = EmailAuthProvider.credential(currentUser.email, currentPwd);
                await reauthenticateWithCredential(currentUser, cred);
                await updatePassword(currentUser, newPwd);
                setShowChangePassword(false);
                showToast(t('passwordUpdatedMsg'));
              } catch (err: any) {
                setPwdError(err?.message || 'Failed to update password.');
              } finally {
                setPwdSaving(false);
              }
            }}
            className="anim-scale-in"
            style={{
              width: '100%',
              maxWidth: '400px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '18px',
              padding: '20px',
              boxShadow: 'var(--card-shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>{t('changePassword')}</h3>
              <button
                type="button"
                onClick={() => setShowChangePassword(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            {pwdError && (
              <div style={{
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
                border: '1px solid var(--danger-border)',
                borderRadius: '10px',
                padding: '9px 12px',
                fontSize: '12.5px',
              }}>
                {pwdError}
              </div>
            )}
            <input
              type="password"
              required
              placeholder={t('currentPasswordLabel')}
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                outline: 'none',
              }}
            />
            <input
              type="password"
              required
              placeholder={t('newPasswordLabel')}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                outline: 'none',
              }}
            />
            <input
              type="password"
              required
              placeholder={t('confirmPasswordLabel')}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowChangePassword(false)}
                style={{
                  padding: '8px 14px',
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
                type="submit"
                disabled={pwdSaving}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: pwdSaving ? 'not-allowed' : 'pointer',
                }}
              >
                {pwdSaving ? t('saving') : t('save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {showDeleteAccount && (
        <div
          onClick={() => !deletingAccount && setShowDeleteAccount(false)}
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
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!currentUser) return;
              setDeleteError('');
              setDeletingAccount(true);
              try {
                if (isPasswordUser && currentUser.email) {
                  const cred = EmailAuthProvider.credential(currentUser.email, deletePwd);
                  await reauthenticateWithCredential(currentUser, cred);
                }
                await deleteUser(currentUser);
                setShowDeleteAccount(false);
                exitGuestMode();
                navigate('/login');
              } catch (err: any) {
                setDeleteError(err?.message || 'Failed to delete account.');
              } finally {
                setDeletingAccount(false);
              }
            }}
            className="anim-scale-in"
            style={{
              width: '100%',
              maxWidth: '400px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--danger-border)',
              borderRadius: '18px',
              padding: '20px',
              boxShadow: 'var(--card-shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <AlertTriangle size={18} />
              </div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--danger-text)' }}>
                {t('deleteAccount')}
              </h3>
            </div>
            <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {t('deleteAccountConfirmMsg')}
            </div>
            {deleteError && (
              <div style={{
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
                border: '1px solid var(--danger-border)',
                borderRadius: '10px',
                padding: '9px 12px',
                fontSize: '12.5px',
              }}>
                {deleteError}
              </div>
            )}
            {isPasswordUser && (
              <input
                type="password"
                required
                placeholder={t('enterPasswordToDelete')}
                value={deletePwd}
                onChange={(e) => setDeletePwd(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '13.5px',
                  outline: 'none',
                }}
              />
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowDeleteAccount(false)}
                style={{
                  padding: '8px 14px',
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
                type="submit"
                disabled={deletingAccount}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: 'var(--danger-solid)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: deletingAccount ? 'not-allowed' : 'pointer',
                }}
              >
                {deletingAccount ? t('saving') : t('deleteAccount')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </ToastProvider>
  );
}
