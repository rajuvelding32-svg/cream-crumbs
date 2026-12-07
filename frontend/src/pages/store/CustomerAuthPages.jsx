import { Lock, Mail, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, FormInput } from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function CustomerLoginPage() {
  const { isAuthenticated, signIn, sendPasswordReset } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (forgotMode) {
        await sendPasswordReset(email.trim(), '/reset-password');
        toast.success('Password reset instructions sent if this email is registered.');
        setForgotMode(false);
      } else {
        await signIn(email.trim(), password);
        toast.success('Signed in to Cream & Crumbs!');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Welcome Back
          </p>
          <h1 className="text-3xl font-display font-semibold text-text">
            {forgotMode ? 'Reset Password' : 'Customer Sign In'}
          </h1>
          <p className="text-sm text-text-muted">
            {forgotMode
              ? 'Receive a secure link to choose a new password.'
              : 'Access your orders, saved addresses, and wishlist.'}
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="Email Address"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {!forgotMode && (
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
            {forgotMode ? <Mail className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {forgotMode ? 'Send Reset Email' : 'Sign In'}
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => {
              setError('');
              setForgotMode((v) => !v);
            }}
            className="text-primary font-medium hover:underline cursor-pointer"
          >
            {forgotMode ? 'Back to Sign In' : 'Forgot password?'}
          </button>
          <Link to="/register" className="text-primary font-semibold hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { isAuthenticated, signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      if (res.needsEmailVerification) {
        setVerificationSent(true);
        toast.success('Verification email sent! Please check your inbox.');
      } else {
        toast.success('Account created! Welcome to Cream & Crumbs.');
        navigate('/account', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Join Cream &amp; Crumbs
          </p>
          <h1 className="text-3xl font-display font-semibold text-text">Create Account</h1>
        </div>

        {verificationSent ? (
          <div className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm text-text space-y-3 text-center">
            <p className="font-semibold text-success">Verify Your Email</p>
            <p>
              We sent a confirmation link to <strong>{email}</strong>. Once verified, you can sign in.
            </p>
            <Link to="/login" className="inline-block">
              <Button size="sm">Go to Sign In</Button>
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormInput
                label="Full Name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <FormInput
                label="Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <FormInput
                label="Password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FormInput
                label="Confirm Password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button type="submit" className="w-full" loading={submitting}>
                <UserPlus className="w-4 h-4" />
                Register
              </Button>
            </form>
          </>
        )}

        <p className="text-center text-xs text-text-muted pt-2 border-t border-border">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      await updatePassword(password);
      toast.success('Password updated! You may now continue.');
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 space-y-4">
        <h1 className="text-3xl font-display font-semibold text-text text-center">
          Set New Password
        </h1>
        {error && (
          <div className="rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            label="New Password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" className="w-full" loading={saving}>
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
