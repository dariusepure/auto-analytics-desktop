import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import SignIn from './auth/SignIn';
import SignUp from './auth/SignUp';
import ForgotPassword from './auth/ForgotPassword';
import ProtectedRoute from './auth/ProtectedRoute';
import { useAuth } from './auth/useAuth';
import { Car, Settings, LogOut, UserCheck, WifiOff, Sun, Moon, Bell, Shield, Ticket, User, KeyRound, Ruler, Globe } from 'lucide-react';
import { useCars } from './services/carsService';
import CarFleet from './components/CarFleet';
import DevWorksBadge from './components/DevWorksBadge';
import {
  getLocalGeminiKeyOverride,
  loadGeminiConfig,
  setLocalGeminiKeyOverride,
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
  const [inspectionAlerts, setInspectionAlerts] = useState(true);
  const [insuranceAlerts, setInsuranceAlerts] = useState(true);
  const [vignetteAlerts, setVignetteAlerts] = useState(true);
  const [geminiOverride, setGeminiOverride] = useState(() => getLocalGeminiKeyOverride());
  const [remoteGeminiInfo, setRemoteGeminiInfo] = useState<GeminiRemoteConfig | null>(null);
  const [keySavedMsg, setKeySavedMsg] = useState('');

  useEffect(() => {
    loadGeminiConfig().then(setRemoteGeminiInfo);
  }, []);
  const { currentUser, isGuest, exitGuestMode } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { unitSystem, setUnitSystem } = useUnits();
  const { cars, loading: carsLoading, error: carsError } = useCars(
    isGuest ? null : currentUser?.uid ?? null
  );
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
            onClick={() => setActiveTab('dashboard')}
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
        </nav>

        {/* Theme Toggle & User Info & Logout */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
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
        <header style={{ marginBottom: '30px', borderBottom: '1px solid var(--border-color)', paddingBottom: '15px' }}>
          <h1 style={{ margin: 0, fontSize: '24px' }}>Welcome to Auto Analytics Pro</h1>
          <p style={{ color: 'var(--text-muted)', margin: '6px 0 0 0' }}>
            {isGuest ? 'Running in Offline Mode' : `Logged in as ${currentUser?.email}`}
          </p>
        </header>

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
            <CarFleet
              uid={isGuest ? null : currentUser?.uid ?? null}
              cars={cars}
              loading={carsLoading}
              error={carsError}
              isGuest={isGuest}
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
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as 'en' | 'ro')}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <option value="en">🇺🇸 English</option>
                      <option value="ro">🇷🇴 Română</option>
                    </select>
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
                              ? `Remote Config (${remoteGeminiInfo.modelName})`
                              : remoteGeminiInfo?.source === 'local_override'
                              ? `Local override (${remoteGeminiInfo.modelName})`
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
                        placeholder={t('geminiPlaceholder')}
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
                        onClick={async () => {
                          setLocalGeminiKeyOverride(geminiOverride);
                          const updated = await loadGeminiConfig();
                          setRemoteGeminiInfo(updated);
                          setKeySavedMsg('Saved');
                        }}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'var(--accent)',
                          color: '#ffffff',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {t('save')}
                      </button>
                    </div>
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
                      <span style={{ fontWeight: 600 }}>Auto Analytics Pro · Desktop</span>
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
              </div>
            </div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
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
  );
}
