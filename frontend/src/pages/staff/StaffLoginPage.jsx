import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, FormInput } from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function StaffLoginPage() {
  const { isAuthenticated, isStaff, authError, signIn, sendPasswordReset } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/staff/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (isAuthenticated && isStaff) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (resetMode) {
        await sendPasswordReset(email.trim(), '/reset-password');
        toast.success('Password reset email sent if this staff account exists.');
        setResetMode(false);
      } else {
        await signIn(email.trim(), password, { requireStaff: true });
        toast.success('Signed in to Cream & Crumbs Staff Portal.');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setFormError(err.message || 'Staff sign in failed');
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
            Bakery Operations
          </p>
          <h1 className="text-3xl font-display font-semibold text-text mt-1">
            Staff Portal
          </h1>
          <p className="text-sm text-text-muted mt-1">
            {resetMode
              ? 'Enter your staff email to receive a password reset link.'
              : 'Sign in with your assigned Cream & Crumbs staff account.'}
          </p>
        </div>

        {(formError || authError) && (
          <div role="alert" className="mb-4 rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">
            {formError || authError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Staff Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {!resetMode && (
            <FormInput
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          <Button type="submit" className="w-full" loading={submitting}>
            {resetMode ? <Mail className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {resetMode ? 'Send Reset Link' : 'Sign In to Staff Portal'}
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
