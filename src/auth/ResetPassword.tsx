import { useEffect, useState } from 'react';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Eye, EyeOff, KeyRound } from 'lucide-react';
import { auth } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import AuthSplitLayout from './AuthSplitLayout';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('oobCode') ?? '';

  const [oobCode, setOobCode] = useState(initialCode);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { language } = useLanguage();

  useEffect(() => {
    if (!initialCode) return;
    verifyPasswordResetCode(auth, initialCode)
      .then((email) => setVerifiedEmail(email))
      .catch(() => {
        setError(
          language === 'ro'
            ? 'Codul de resetare este invalid sau a expirat.'
            : 'The reset code is invalid or has expired.'
        );
      });
  }, [initialCode, language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const code = oobCode.trim();
    if (!code) {
      setError(
        language === 'ro'
          ? 'Introdu codul de resetare primit pe email.'
          : 'Please enter the reset code from your email.'
      );
      return;
    }
    if (newPassword.length < 6) {
      setError(
        language === 'ro'
          ? 'Parola trebuie să aibă cel puțin 6 caractere.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (newPassword !== confirmPwd) {
      setError(
        language === 'ro'
          ? 'Parolele nu coincid.'
          : 'Passwords do not match.'
      );
      return;
    }

    setLoading(true);
    try {
      await verifyPasswordResetCode(auth, code);
      await confirmPasswordReset(auth, code, newPassword);
      setSuccess(true);
    } catch (err: any) {
      setError(
        err?.message ||
          (language === 'ro'
            ? 'Nu s-a putut reseta parola. Verifică codul și încearcă din nou.'
            : 'Failed to reset password. Check the code and try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title={language === 'ro' ? 'Setează o parolă nouă' : 'Set New Password'}
      subtitle={
        verifiedEmail
          ? language === 'ro'
            ? `Resetezi parola pentru ${verifiedEmail}`
            : `Resetting password for ${verifiedEmail}`
          : language === 'ro'
          ? 'Introdu codul de resetare din email și alege noua parolă.'
          : 'Enter the reset code from your email and choose a new password.'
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

      {success ? (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            color: '#34d399',
            padding: '14px 16px',
            borderRadius: '12px',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <CheckCircle size={18} />
            <span>
              {language === 'ro'
                ? 'Parola a fost resetată cu succes!'
                : 'Your password has been reset!'}
            </span>
          </div>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '11px 16px',
              borderRadius: '9999px',
              backgroundColor: 'var(--accent)',
              color: '#fff',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 700,
            }}
          >
            {language === 'ro' ? 'Mergi la Autentificare' : 'Go to Sign In'}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!initialCode && (
            <input
              type="text"
              required
              disabled={loading}
              placeholder={language === 'ro' ? 'Cod resetare (oobCode)' : 'Reset code (oobCode)'}
              value={oobCode}
              onChange={(e) => setOobCode(e.target.value)}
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
          )}

          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              disabled={loading}
              placeholder={language === 'ro' ? 'Parolă nouă' : 'New password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '13px 44px 13px 16px',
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
              type="button"
              onClick={() => setShowPassword((v) => !v)}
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
                alignItems: 'center',
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <input
            type={showPassword ? 'text' : 'password'}
            required
            disabled={loading}
            placeholder={language === 'ro' ? 'Confirmă parola nouă' : 'Confirm new password'}
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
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
              color: '#ffffff',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: 600,
              fontSize: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <KeyRound size={17} />
            {loading
              ? language === 'ro'
                ? 'Se salvează...'
                : 'Saving...'
              : language === 'ro'
              ? 'Resetează parola'
              : 'Reset Password'}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
