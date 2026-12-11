import { useEffect, useRef, useState } from 'react';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate, Link } from 'react-router-dom';
import { Bot, ClipboardCheck, Cloud, Eye, EyeOff, Fuel, LogIn, Moon, Sun } from 'lucide-react';
import { useAuth } from './useAuth';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import DevWorksBadge from '../components/DevWorksBadge';
import LanguageFlag from '../components/LanguageFlag';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const googleAttemptRef = useRef(0);

  const navigate = useNavigate();
  const { continueAsGuest } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    const ipc = (window as unknown as {
      ipcRenderer?: {
        on?: (channel: string, listener: (...args: unknown[]) => void) => void;
        off?: (channel: string, listener: (...args: unknown[]) => void) => void;
      };
    }).ipcRenderer;
    if (!ipc?.on) return;

    const handlePopupClosed = () => {
      setLoading(false);
    };

    ipc.on('auth-popup-closed', handlePopupClosed);
    return () => {
      ipc.off?.('auth-popup-closed', handlePopupClosed);
    };
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('Invalid email or password.');
      } else {
        setError(err.message || 'Failed to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    const attemptId = ++googleAttemptRef.current;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      googleAttemptRef.current++;
      navigate('/');
    } catch (err: any) {
      if (googleAttemptRef.current !== attemptId) return;
      console.error(err);
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        setError('');
      } else {
        setError(err?.message || 'Google Sign-In failed or was closed.');
      }
    } finally {
      if (googleAttemptRef.current === attemptId) {
        googleAttemptRef.current++;
      }
      setLoading(false);
    }
  };

  const handleOfflineMode = async () => {
    await continueAsGuest();
    navigate('/');
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      width: '100%',
      boxSizing: 'border-box',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--bg-app)',
      color: 'var(--text-primary)',
      padding: '24px',
    }}>
      <div
        className="anim-scale-in"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          width: '100%',
          maxWidth: '900px',
          margin: '0 auto',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '24px',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--card-shadow)',
          overflow: 'hidden',
        }}
      >
        {/* Left Feature Showcase Panel */}
        <div
          style={{
            padding: '28px 30px',
            background: 'linear-gradient(155deg, var(--bg-card-soft) 0%, var(--bg-input) 100%)',
            borderRight: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
              <img
                src="/logo.jpg"
                alt="Auto Analytics Logo"
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  objectFit: 'cover',
                  boxShadow: 'var(--card-shadow)',
                }}
              />
              <div>
                <div style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                  <span>Auto</span> <span style={{ color: 'var(--accent-text)' }}>Analytics</span>
                </div>
                <span
                  style={{
                    display: 'inline-block',
                    marginTop: '4px',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--bg-badge)',
                    color: 'var(--accent-text)',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {t('edition')}
                </span>
              </div>
            </div>

            <h2 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 800, lineHeight: 1.3, color: 'var(--text-primary)' }}>
              {t('signInHeroTitle')}
            </h2>
            <p style={{ margin: '0 0 22px 0', fontSize: '13.5px', lineHeight: 1.5, color: 'var(--text-muted)' }}>
              {t('signInHeroDesc')}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                {
                  icon: <Bot size={17} color="var(--accent-bright)" />,
                  title: t('featAiTitle'),
                  desc: t('featAiDesc'),
                },
                {
                  icon: <Fuel size={17} color="var(--accent-bright)" />,
                  title: t('featAnalyticsTitle'),
                  desc: t('featAnalyticsDesc'),
                },
                {
                  icon: <ClipboardCheck size={17} color="var(--accent-bright)" />,
                  title: t('featDocsTitle'),
                  desc: t('featDocsDesc'),
                },
                {
                  icon: <Cloud size={17} color="var(--accent-bright)" />,
                  title: t('featSyncTitle'),
                  desc: t('featSyncDesc'),
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '9px',
                      backgroundColor: 'var(--bg-badge)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {feat.icon}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {feat.title}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.4 }}>
                      {feat.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DevWorksBadge />
        </div>

        {/* Right Sign-In Form Panel */}
        <div
          style={{
            padding: '28px 30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '22px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                {t('signIn')}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginTop: '6px', marginBottom: 0 }}>
                {t('signInSubtitle')}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'ro' : 'en')}
                style={{
                  padding: '6px 10px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <LanguageFlag code={language === 'en' ? 'ro' : 'gb'} />
                <span>{language === 'en' ? 'RO' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                style={{
                  padding: '6px 10px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {theme === 'dark' ? <Sun size={14} color="#fbbf24" /> : <Moon size={14} color="#0284c7" />}
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>

        {/* Error Alert */}
        {error && (
          <div style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '14px',
            border: '1px solid var(--danger-border)'
          }}>
            {error}
          </div>
        )}

        {/* Sign In Form */}
        <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <input
              type="email"
              required
              disabled={loading}
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'transparent',
                color: 'var(--text-primary)',
                fontSize: '15px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={loading}
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '13px 44px 13px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-strong)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '15px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <Link to="/forgot-password" style={{ color: 'var(--accent-text)', fontSize: '13px', fontWeight: '600', textDecoration: 'none' }}>
                {t('forgotPassword')}
              </Link>
            </div>
          </div>

          {/* Primary Sign In Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '13px',
              borderRadius: '9999px',
              backgroundColor: 'var(--accent)',
              color: '#ffffff',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '6px'
            }}
          >
            {loading ? t('signingIn') : (
              <>
                <LogIn size={17} />
                {t('signIn')}
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0 4px 0' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>{t('orDivider')}</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
        </div>

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px',
            marginTop: '12px',
            borderRadius: '9999px',
            backgroundColor: 'transparent',
            color: 'var(--accent-text)',
            border: '1px solid var(--border-strong)',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '600',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.11 0-5.74-2.1-6.68-4.93H1.28v3.15C3.25 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.32 14.27c-.24-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.28C.46 8.21 0 10.05 0 12s.46 3.79 1.28 5.42l4.04-3.15z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.58l4.04 3.15c.94-2.83 3.57-4.98 6.68-4.98z"/>
          </svg>
          {t('continueWithGoogle')}
        </button>

        {/* Continue Offline (Guest Mode) Button */}
        <button
          type="button"
          onClick={handleOfflineMode}
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px',
            marginTop: '14px',
            borderRadius: '9999px',
            backgroundColor: 'transparent',
            color: 'var(--accent-text)',
            border: 'none',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {t('continueWithoutAccount')}
        </button>

        {/* Sign Up Link */}
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: 'var(--text-muted)' }}>
          {t('noAccount')}{' '}
          <Link to="/signup" style={{ color: 'var(--accent-text)', fontWeight: '600', textDecoration: 'none' }}>
            {t('signUp')}
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
