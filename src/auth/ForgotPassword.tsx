import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Mail } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import AuthSplitLayout from './AuthSplitLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { language } = useLanguage();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage(
        language === 'ro'
          ? 'Emailul de resetare a fost trimis! Verifică inbox-ul.'
          : 'Password reset email sent! Check your inbox.'
      );
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title={language === 'ro' ? 'Resetează parola' : 'Reset Password'}
      subtitle={
        language === 'ro'
          ? 'Introdu adresa de email pentru a primi instrucțiunile de resetare.'
          : 'Enter your email to receive password reset instructions.'
      }
      topAction={
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--text-muted)',
            textDecoration: 'none',
            fontSize: '13.5px',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} /> {language === 'ro' ? 'Înapoi la Autentificare' : 'Back to Sign In'}
        </Link>
      }
    >
      {error && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            padding: '11px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '13.5px',
            border: '1px solid var(--danger-border)',
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            color: '#34d399',
            padding: '11px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '13.5px',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <CheckCircle size={17} />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <input
          type="email"
          required
          disabled={loading}
          placeholder="Email"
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
            boxSizing: 'border-box',
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '13px',
            borderRadius: '9999px',
            backgroundColor: 'var(--accent)',
            color: '#fff',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '600',
            fontSize: '15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Mail size={16} />
          {loading
            ? language === 'ro'
              ? 'Se trimite...'
              : 'Sending email...'
            : language === 'ro'
              ? 'Trimite link de resetare'
              : 'Send Reset Link'}
        </button>
      </form>
    </AuthSplitLayout>
  );
}
