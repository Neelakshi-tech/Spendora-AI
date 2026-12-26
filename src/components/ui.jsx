import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';

export function Button({ variant = 'primary', size, loading, className = '', children, ...rest }) {
  return (
    <button className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}

export function Field({ label, error, hint, children, className = '' }) {
  const id = useId();
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="label">{label}</label>}
      {typeof children === 'function' ? children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': error ? `${id}-err` : undefined }) : children}
      {hint && !error && <p className="text-3 mt-1 text-xs">{hint}</p>}
      {error && <p id={`${id}-err`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) { // keep focus inside the dialog
        const f = [...ref.current.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')];
        if (!f.length) return; const first = f[0]; const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector('[data-autofocus]')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fade-in absolute inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />
      <div ref={ref} className={`sheet-in card relative flex max-h-[92vh] w-full flex-col rounded-b-none sm:rounded-b-[22px] ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="icon-btn -mr-2" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}>{footer}</div>}
      </div>
    </div>, document.body);
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Delete', onConfirm, onClose, busy }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<><Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button><Button variant="danger" onClick={onConfirm} loading={busy} data-autofocus>{confirmLabel}</Button></>}>
      <p className="text-2 text-sm leading-relaxed">{message}</p>
    </Modal>
  );
}

export function ProgressBar({ pct, state = 'ok', label }) {
  const color = state === 'over' ? 'var(--bad)' : state === 'warn' ? 'var(--warn)' : state === 'done' ? 'var(--good)' : 'linear-gradient(90deg, var(--accent), var(--accent-2))';
  return <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, pct))} aria-label={label}><span style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: color }} /></div>;
}

export function Skeleton({ className = '' }) { return <div className={`skeleton ${className}`} aria-hidden />; }

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl" style={{ background: 'linear-gradient(135deg, var(--accent-soft), var(--peach))' }}>{Icon && <Icon className="h-7 w-7" style={{ color: 'var(--accent)' }} aria-hidden />}</div>
      <h3 className="text-base font-bold">{title}</h3>
      {text && <p className="text-2 mt-1.5 max-w-sm text-sm leading-relaxed">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-10 text-center" role="alert">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: 'var(--bad-soft)' }}><AlertTriangle className="h-6 w-6" style={{ color: 'var(--bad)' }} /></div>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="text-2 mt-1.5 text-sm">{message}</p>
      {onRetry && <Button className="mt-4" variant="soft" onClick={onRetry}><RefreshCw className="h-4 w-4" /> Try again</Button>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="text-[1.7rem] font-extrabold leading-tight sm:text-3xl">{title}</h1>{subtitle && <p className="text-2 mt-1 text-sm">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div className="inline-flex rounded-2xl p-1" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className="rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors"
          style={value === o.value ? { background: 'var(--surface)', color: 'var(--accent)', boxShadow: '0 2px 8px -3px rgba(0,0,0,.3)' } : { color: 'var(--text-2)' }}>{o.label}</button>
      ))}
    </div>
  );
}

export function Spinner({ className = '' }) { return <Loader2 className={`animate-spin ${className}`} aria-label="Loading" />; }
