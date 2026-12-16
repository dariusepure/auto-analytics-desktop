import type { ReactNode } from 'react';
import { Bot, ClipboardCheck, Cloud, Fuel, Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import DevWorksBadge from '../components/DevWorksBadge';
import LanguageFlag from '../components/LanguageFlag';

interface AuthSplitLayoutProps {
  title: string;
  subtitle: string;
  topAction?: ReactNode;
  children: ReactNode;
}

export default function AuthSplitLayout({
  title,
  subtitle,
  topAction,
  children,
}: AuthSplitLayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        boxSizing: 'border-box',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        padding: '24px',
      }}
    >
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

        {/* Right Form Panel */}
        <div
          style={{
            padding: '28px 30px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {topAction && <div style={{ marginBottom: '12px' }}>{topAction}</div>}

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '22px',
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                {title}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginTop: '6px', marginBottom: 0 }}>
                {subtitle}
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

          {children}
        </div>
      </div>
    </div>
  );
}
