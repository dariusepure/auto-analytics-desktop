import { useState } from 'react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import AuthSplitLayout from './AuthSplitLayout';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { language } = useLanguage();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      return setError(language === 'ro' ? 'Parolele nu corespund.' : 'Passwords do not match.');
    }
    if (password.length < 6) {
      return setError(
        language === 'ro'
          ? 'Parola trebuie să aibă cel puțin 6 caractere.'
          : 'Password should be at least 6 characters.'
      );
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      if (name.trim() !== '') {
        await updateProfile(userCredential.user, { displayName: name });
      }
      navigate('/');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError(
          language === 'ro'
            ? 'Această adresă de email este deja înregistrată.'
            : 'This email address is already registered.'
        );
      } else {
        setError(err.message || 'Failed to create account.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid var(--border-strong)',
    backgroundColor: 'transparent',
    color: 'var(--text-primary)',
    fontSize: '14.5px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <AuthSplitLayout
      title={language === 'ro' ? 'Creează cont' : 'Create Account'}
      subtitle={
        language === 'ro'
          ? 'Alătură-te Auto Analytics pentru a-ți gestiona mașinile.'
          : 'Join Auto Analytics to manage your fleet.'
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

      <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input
          type="text"
          required
          disabled={loading}
          placeholder={language === 'ro' ? 'Nume complet' : 'Full Name'}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={inputStyle}
        />

        <input
          type="email"
          required
          disabled={loading}
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />

        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            required
            disabled={loading}
            placeholder={language === 'ro' ? 'Parolă' : 'Password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ ...inputStyle, paddingRight: '42px' }}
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
            }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            required
            disabled={loading}
            placeholder={language === 'ro' ? 'Confirmă parola' : 'Confirm Password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={{ ...inputStyle, paddingRight: '42px' }}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
            }}
          >
            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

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
            marginTop: '6px',
          }}
        >
          {loading
            ? language === 'ro'
              ? 'Se creează contul...'
              : 'Creating account...'
            : (
              <>
                <UserPlus size={17} />
                {language === 'ro' ? 'Înregistrare' : 'Sign Up'}
              </>
            )}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '14px', color: 'var(--text-muted)' }}>
        {language === 'ro' ? 'Ai deja cont?' : 'Already have an account?'}{' '}
        <Link to="/login" style={{ color: 'var(--accent-text)', fontWeight: '600', textDecoration: 'none' }}>
          {language === 'ro' ? 'Autentifică-te' : 'Sign In'}
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
