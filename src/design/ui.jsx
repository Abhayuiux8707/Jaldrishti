import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Info, Loader2, TriangleAlert, X, XCircle } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');
export { cx };

export function Button({ variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, loading = false, block = false, className, children, ...props }) {
  const variantClass = { primary: 'btn-primary', secondary: '', ghost: 'btn-ghost', soft: 'btn-soft', danger: 'btn-danger', success: 'btn-success' }[variant];
  return <button type="button" className={cx('btn', variantClass, size === 'sm' && 'btn-sm', size === 'lg' && 'btn-lg', block && 'btn-block', className)} disabled={loading || props.disabled} aria-busy={loading || undefined} {...props}>
    {loading ? <Loader2 className="spin" aria-hidden="true" /> : Icon && <Icon aria-hidden="true" />}
    {children}
    {IconRight && <IconRight aria-hidden="true" />}
  </button>;
}

export function IconButton({ icon: Icon, label, outlined = false, className, ...props }) {
  return <button type="button" className={cx('icon-btn', outlined && 'outlined', className)} aria-label={label} title={label} {...props}><Icon aria-hidden="true" /></button>;
}

export function Badge({ tone = 'neutral', icon: Icon, size, dot, children, className, ...props }) {
  return <span className={cx('badge', `tone-${tone}`, size === 'lg' && 'badge-lg', className)} {...props}>
    {dot && <span className="dot" aria-hidden="true" />}
    {Icon && <Icon aria-hidden="true" />}{children}
  </span>;
}

export function Card({ as: Tag = 'section', pad = false, className, children, ...props }) {
  return <Tag className={cx('card', pad && 'card-pad', className)} {...props}>{children}</Tag>;
}

export function CardHeader({ title, eyebrow, subtitle, action, as: Heading = 'h2' }) {
  return <div className="card-header">
    <div className="stack gap-1">
      {eyebrow && <span className="t-eyebrow">{eyebrow}</span>}
      <Heading className="card-title">{title}</Heading>
      {subtitle && <p className="t-sm t-muted">{subtitle}</p>}
    </div>
    {action}
  </div>;
}

const calloutIcons = { info: Info, success: CheckCircle2, warning: TriangleAlert, critical: XCircle, advisory: TriangleAlert, neutral: Info, demo: Info, brand: Info };
export function Callout({ tone = 'info', title, icon, children, className, ...props }) {
  const Icon = icon ?? calloutIcons[tone] ?? Info;
  return <div className={cx('callout', `tone-${tone}`, className)} role={tone === 'critical' ? 'alert' : undefined} {...props}>
    <Icon aria-hidden="true" />
    <div className="stack gap-1">{title && <span className="callout-title">{title}</span>}<div>{children}</div></div>
  </div>;
}

export function Field({ label, hint, error, children, htmlFor, optional }) {
  const generated = useId();
  const id = htmlFor ?? generated;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return <div className="field">
    <label className="field-label" htmlFor={id}>{label}{optional && <span className="t-muted" style={{ fontWeight: 400 }}> · optional</span>}</label>
    {React.isValidElement(children) ? React.cloneElement(children, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }) : children}
    {hint && !error && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
    {error && <span className="field-error" id={`${id}-error`} role="alert">{error}</span>}
  </div>;
}

export function Select({ options, className, ...props }) {
  return <select className={cx('select', className)} {...props}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}

export function Segmented({ value, onChange, options, label, block }) {
  return <div className={cx('seg', block && 'seg-block')} role="group" aria-label={label}>
    {options.map((o) => <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.icon && <o.icon aria-hidden="true" />}{o.label}</button>)}
  </div>;
}

export function Tabs({ value, onChange, tabs, label }) {
  const refs = useRef([]);
  function onKey(event, index) {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    const next = (index + delta + tabs.length) % tabs.length;
    onChange(tabs[next].value); refs.current[next]?.focus();
  }
  return <div className="tabs" role="tablist" aria-label={label}>
    {tabs.map((t, i) => <button key={t.value} ref={(el) => { refs.current[i] = el; }} role="tab" type="button" aria-selected={value === t.value} tabIndex={value === t.value ? 0 : -1} onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}>
      {t.icon && <t.icon size={16} aria-hidden="true" />}{t.label}{t.count != null && <span className="tab-count">{t.count}</span>}
    </button>)}
  </div>;
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return <div className="empty">{Icon && <div className="empty-icon"><Icon aria-hidden="true" /></div>}<h3>{title}</h3>{children && <p>{children}</p>}{action}</div>;
}

export function Skeleton({ height = 14, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />;
}

export function Stat({ label, value, icon: Icon, foot, tone }) {
  return <Card className={cx('stat', tone && `tone-${tone}`)}>
    <span className="stat-label">{Icon && <Icon aria-hidden="true" />}{label}</span>
    <span className="stat-value t-num">{value}</span>
    {foot && <span className="stat-foot">{foot}</span>}
  </Card>;
}

export function Dialog({ open, onClose, title, description, children, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const node = ref.current;
    node?.querySelector('input, textarea, select, button:not([data-close])')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && node) {
        const focusable = [...node.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled);
        if (!focusable.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return <>
    <div className="scrim" onClick={onClose} aria-hidden="true" />
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" ref={ref}>
      <div className="dialog-head"><div className="stack gap-1"><h2 className="t-h4" id="dialog-title">{title}</h2>{description && <p className="t-sm t-muted">{description}</p>}</div><IconButton icon={X} label="Close" onClick={onClose} data-close /></div>
      <div className="dialog-body">{children}</div>
      {footer && <div className="dialog-foot">{footer}</div>}
    </div>
  </>;
}

const ToastContext = createContext(() => {});
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((all) => [...all, { id, message, tone }]);
    window.setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), 4800);
  }, []);
  return <ToastContext.Provider value={push}>
    {children}
    <div className="toast-region" role="status" aria-live="polite">
      {toasts.map((t) => { const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'critical' ? XCircle : Info; return <div key={t.id} className="toast"><Icon aria-hidden="true" /><span>{t.message}</span></div>; })}
    </div>
  </ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);

export function Progress({ value, label }) {
  return <div className="progress" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}
