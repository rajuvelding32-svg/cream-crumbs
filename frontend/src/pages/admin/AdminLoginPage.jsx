import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, FormInput } from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { isSupabaseConfigured } from '../../utils/supabase.js';

export function AdminLoginPage() {
  const { isAuthenticated, isAdmin, authError, signIn, sendPasswordReset } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/admin/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (isAuthenticated && isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (resetMode) {
        await sendPasswordReset(email.trim(), '/admin/login');
        toast.success('Password reset instructions sent if this email exists.');
        setResetMode(false);
      } else {
        await signIn(email.trim(), password, { requireAdmin: true });
        toast.success('Welcome back to Cream & Crumbs Admin.');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setFormError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/emblem.png"
            alt="Cream & Crumbs Emblem"
            className="w-20 h-20 rounded-full object-cover border border-border bg-white mb-3"
          />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            Owner Administration
          </p>
          <h1 className="text-3xl font-display font-semibold text-text mt-1">
            Cream &amp; Crumbs
          </h1>
          <p className="text-sm text-text-muted mt-1">
            {resetMode
              ? 'Enter your admin email to receive a password reset link.'
              : 'Sign in with your administrator credentials.'}
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-xl border border-error/40 bg-error/10 p-3 text-xs text-error">
            Supabase environment variables are missing. Configure <code>frontend/.env</code> first.
          </div>
        )}

        {(formError || authError) && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error"
          >
            {formError || authError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Admin Email"
            type="email"
            required
            autoComplete="email"
            placeholder="owner@creamandcrumbs.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {!resetMode && (
            <FormInput
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          <Button type="submit" className="w-full" loading={submitting} disabled={!isSupabaseConfigured}>
            {resetMode ? <Mail className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {resetMode ? 'Send Reset Link' : 'Sign In to Dashboard'}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setResetMode((v) => !v);
            }}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            {resetMode ? 'Back to Sign In' : 'Forgot password?'}
          </button>
        </div>
      </div>
    </div>
  );
}
