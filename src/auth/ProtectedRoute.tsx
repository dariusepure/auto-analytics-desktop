import { Navigate } from 'react-router-dom';
import { useAuth } from './useAuth';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { currentUser, isGuest, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--accent-text)',
        fontFamily: 'sans-serif',
        fontSize: '18px',
        fontWeight: 'bold'
      }}>
        Loading Auto Analytics Pro...
      </div>
    );
  }

  // If there is no logged in user AND guest mode is not active, redirect to login
  if (!currentUser && !isGuest) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
