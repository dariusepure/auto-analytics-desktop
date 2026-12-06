import { Navigate } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from './useAuth';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { currentUser, isGuest, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}>
        <img
          src="/logo.jpg"
          alt="Auto Analytics Pro"
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            objectFit: 'cover',
            boxShadow: 'var(--card-shadow)',
          }}
        />
        <div className="spinner" />
        <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>
          {t('loadingApp')}
        </span>
      </div>
    );
  }

  // If there is no logged in user AND guest mode is not active, redirect to login
  if (!currentUser && !isGuest) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
