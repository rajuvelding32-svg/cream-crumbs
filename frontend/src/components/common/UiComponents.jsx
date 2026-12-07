import { AlertTriangle, Inbox, Loader2, Search } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = {
    sm: 'h-9 px-4 text-xs',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-6 text-sm',
  };
  const variants = {
    primary: 'bg-primary text-footer-text hover:bg-primary-hover',
    secondary: 'bg-transparent border border-primary text-text hover:bg-surface',
    ghost: 'bg-transparent text-text-muted hover:bg-surface hover:text-text',
    danger: 'bg-error text-white hover:bg-error/90',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function DashboardCard({ title, value, subtitle, icon: Icon, accent = false }) {
  return (
    <div className="rounded-xl border border-border bg-surface-raised p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">{title}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-text">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-text-muted">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            accent ? 'bg-accent/15 text-accent' : 'bg-surface text-primary'
          }`}
        >
          <Icon className="w-5 h-5" strokeWidth={1.75} />
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const label = normalized.replace(/_/g, ' ');

  const styles = {
    active: 'bg-success/15 text-success border-success/30',
    confirmed: 'bg-success/15 text-success border-success/30',
    delivered: 'bg-success/15 text-success border-success/30',
    paid: 'bg-success/15 text-success border-success/30',
    ready_for_pickup: 'bg-accent/15 text-text border-accent/40',
    out_for_delivery: 'bg-accent/15 text-text border-accent/40',
    preparing: 'bg-surface text-primary border-border',
    pending: 'bg-surface text-text-muted border-border',
    partially_paid: 'bg-accent/15 text-text border-accent/40',
    inactive: 'bg-surface text-text-muted border-border',
    archived: 'bg-surface text-text-muted border-border',
    cancelled: 'bg-error/12 text-error border-error/30',
    failed: 'bg-error/12 text-error border-error/30',
    refunded: 'bg-surface text-text-muted border-border',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
        styles[normalized] || 'bg-surface text-text border-border'
      }`}
    >
      {label || '—'}
    </span>
  );
}

export function FormInput({ label, error, hint, id, className = '', ...props }) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wide text-text">
          {label}
          {props.required && <span className="text-error ml-1">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`min-h-11 rounded-lg border bg-surface-raised px-3.5 py-2 text-sm text-text placeholder:text-text-muted/70 ${
          error ? 'border-error' : 'border-input-border'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
      {error && <p className="text-xs text-error font-medium">{error}</p>}
    </div>
  );
}

export function FormTextarea({ label, error, id, className = '', ...props }) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wide text-text">
          {label}
          {props.required && <span className="text-error ml-1">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        className={`min-h-24 rounded-lg border bg-surface-raised px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted/70 ${
          error ? 'border-error' : 'border-input-border'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-error font-medium">{error}</p>}
    </div>
  );
}

export function FormSelect({ label, error, id, children, className = '', ...props }) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold uppercase tracking-wide text-text">
          {label}
          {props.required && <span className="text-error ml-1">*</span>}
        </label>
      )}
      <select
        id={inputId}
        className={`min-h-11 rounded-lg border bg-surface-raised px-3 py-2 text-sm text-text ${
          error ? 'border-error' : 'border-input-border'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-error font-medium">{error}</p>}
    </div>
  );
}

export function SearchBar({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div className="relative flex-1 min-w-52">
      <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-h-11 rounded-full border border-input-border bg-surface-raised pl-10 pr-4 text-sm text-text placeholder:text-text-muted/70"
      />
    </div>
  );
}

export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="rounded-xl border border-border bg-surface-raised p-10 flex flex-col items-center justify-center gap-3 text-text-muted">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="rounded-xl border border-border bg-surface-raised p-10 flex flex-col items-center justify-center text-center gap-2">
      <div className="w-11 h-11 rounded-full bg-surface flex items-center justify-center text-text-muted mb-1">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-lg font-display font-semibold text-text">{title}</h3>
      {description && <p className="text-sm text-text-muted max-w-md">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="rounded-xl border border-error/30 bg-surface-raised p-8 flex flex-col items-center justify-center text-center gap-2">
      <AlertTriangle className="w-6 h-6 text-error" />
      <p className="text-sm font-medium text-error">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
          Try Again
        </Button>
      )}
    </div>
  );
}

export function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-text-muted">
      <span>
        Page <strong className="text-text">{page}</strong> of <strong className="text-text">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
