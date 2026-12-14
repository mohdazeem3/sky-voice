import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { session, adminUser, loading, authError, isConfigured, signIn, clearAuthError } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!loading && session && adminUser) {
    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
    return <Navigate to={redirectTo} replace />;
  }

  const displayError = localError || authError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(trimmedEmail, password);
    setSubmitting(false);

    if (result.ok) {
      const redirectTo =
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
      navigate(redirectTo, { replace: true });
    } else if (result.error) {
      setLocalError(result.error);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark brand-mark-lg" aria-hidden="true">
            SV
          </div>
          <div>
            <h1 className="login-title">Sky Voice Languages</h1>
            <p className="login-subtitle">Admin Dashboard Sign In</p>
          </div>
        </div>

        {!isConfigured && (
          <div className="alert-banner alert-warning" role="alert">
            <AlertCircle size={18} />
            <div>
              <strong>Supabase connection required.</strong> Configure{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code>admin-dashboard/.env</code> to enable authentication and live data.
            </div>
          </div>
        )}

        {displayError && (
          <div className="alert-banner alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{displayError}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="admin-email" className="form-label">
              Admin Email
            </label>
            <div className="input-with-icon">
              <Mail size={17} className="input-icon" />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                className="form-input form-input-icon"
                placeholder="admin@skyvoicelanguages.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting || !isConfigured}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="admin-password" className="form-label">
              Password
            </label>
            <div className="input-with-icon">
              <Lock size={17} className="input-icon" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="form-input form-input-icon form-input-icon-right"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting || !isConfigured}
                required
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || loading || !isConfigured}
          >
            {submitting ? 'Verifying Credentials...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="login-security-note">
          <ShieldCheck size={16} className="accent-icon" />
          <span>
            Restricted access. Only explicitly authorized administrator accounts can sign in.
            Public registration is disabled.
          </span>
        </div>
      </div>
    </div>
  );
}
