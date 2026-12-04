import React, { createContext, useContext } from 'react';

const TextScaleContext = createContext('standard');

const typography = {
  'display-s': { small: 'ux4g-display-xs-default', standard: 'ux4g-display-s-default', large: 'ux4g-display-m-default' },
  'heading-xl': { small: 'ux4g-heading-l-default', standard: 'ux4g-heading-xl-default', large: 'ux4g-heading-2xl-default' },
  'heading-l': { small: 'ux4g-heading-m-default', standard: 'ux4g-heading-l-default', large: 'ux4g-heading-xl-default' },
  'heading-m': { small: 'ux4g-heading-s-default', standard: 'ux4g-heading-m-default', large: 'ux4g-heading-l-default' },
  'heading-s': { small: 'ux4g-heading-xs-default', standard: 'ux4g-heading-s-default', large: 'ux4g-heading-m-default' },
  'heading-xs': { small: 'ux4g-heading-2xs-default', standard: 'ux4g-heading-xs-default', large: 'ux4g-heading-s-default' },
  'title-m': { small: 'ux4g-title-s-default', standard: 'ux4g-title-m-default', large: 'ux4g-title-l-default' },
  'title-s': { small: 'ux4g-title-s-default', standard: 'ux4g-title-s-default', large: 'ux4g-title-m-default' },
  'body-l': { small: 'ux4g-body-m-default', standard: 'ux4g-body-l-default', large: 'ux4g-body-l-default' },
  'body-m': { small: 'ux4g-body-s-default', standard: 'ux4g-body-m-default', large: 'ux4g-body-l-default' },
  'body-s': { small: 'ux4g-body-xs-default', standard: 'ux4g-body-s-default', large: 'ux4g-body-m-default' },
  'body-xs': { small: 'ux4g-body-xs-default', standard: 'ux4g-body-xs-default', large: 'ux4g-body-s-default' },
  'label-l': { small: 'ux4g-label-m-default', standard: 'ux4g-label-l-default', large: 'ux4g-label-xl-default' },
  'label-m': { small: 'ux4g-label-s-default', standard: 'ux4g-label-m-default', large: 'ux4g-label-l-default' },
  'label-s': { small: 'ux4g-label-s-default', standard: 'ux4g-label-s-default', large: 'ux4g-label-m-default' },
};

export function TextScaleProvider({ value, children }) {
  return <TextScaleContext.Provider value={value}>{children}</TextScaleContext.Provider>;
}

export function Text({ as: Component = 'p', scale = 'body-m', strong = false, className = '', children, ...props }) {
  const preference = useContext(TextScaleContext);
  const sizeClass = typography[scale]?.[preference] ?? 'ux4g-body-m-default';
  const weightClass = strong ? sizeClass.replace('-default', '-strong') : sizeClass;
  return <Component className={`${weightClass} ux4g-text-neutral-primary ${className}`.trim()} {...props}>{children}</Component>;
}

export function Icon({ children, className = '', ...props }) {
  return <span className={`ux4g-icon-outlined ${className}`.trim()} aria-hidden="true" {...props}>{children}</span>;
}

const buttonVariants = {
  primary: 'ux4g-btn-primary',
  outline: 'ux4g-btn-outline-primary',
  neutral: 'ux4g-btn-outline-neutral',
  quiet: 'ux4g-btn-text-neutral',
  danger: 'ux4g-btn-danger',
};

export function Button({ variant = 'primary', size = 'm', icon, className = '', children, ...props }) {
  return (
    <button className={`ux4g-btn ${buttonVariants[variant] ?? buttonVariants.primary} ux4g-btn-${size} ${className}`.trim()} {...props}>
      {icon && <Icon>{icon}</Icon>}
      {children}
    </button>
  );
}

export function IconButton({ label, icon, className = '', ...props }) {
  return (
    <button className={`ux4g-icon-btn ux4g-icon-btn-outline-primary ux4g-icon-btn-m ${className}`.trim()} aria-label={label} title={label} {...props}>
      <Icon>{icon}</Icon>
    </button>
  );
}

const tagColors = {
  warning: 'warning', error: 'error', success: 'success', info: 'info', neutral: 'neutral',
};

export function StatusTag({ tone = 'neutral', children, className = '' }) {
  return <span className={`ux4g-tag ux4g-tag-tonal-${tagColors[tone] ?? 'neutral'} ux4g-tag-s ${className}`.trim()}>{children}</span>;
}

export function Alert({ tone = 'info', icon = 'info', children, className = '', ...props }) {
  const variant = { info: 'info', warning: 'warning', error: 'error', success: 'success' }[tone] ?? 'info';
  return <div className={`ux4g-alert ux4g-alert-${variant} ${className}`.trim()} role={tone === 'error' ? 'alert' : 'status'} {...props}>
    <Icon>{icon}</Icon><div className="ux4g-grid ux4g-gap-xs">{children}</div>
  </div>;
}

export function Card({ as: Component = 'section', className = '', children, ...props }) {
  return <Component className={`ux4g-card ux4g-card-solid ux4g-card-vertical ${className}`.trim()} {...props}>{children}</Component>;
}

export function Field({ label, id, hint, error, children, className = '' }) {
  return <div className={`ux4g-form-group ux4g-grid ux4g-gap-xs field-group ${className}`.trim()}>
    <label className="ux4g-label-m-default" htmlFor={id}>{label}</label>
    {children}
    {hint && !error && <span className="ux4g-input-helper-text">{hint}</span>}
    {error && <span className="ux4g-input-helper" role="alert">{error}</span>}
  </div>;
}

export function SelectField({ id, label, value, options, onChange, hint, error, className = '' }) {
  return <Field id={id} label={label} hint={hint} error={error} className={className}>
    <select id={id} className="ux4g-form-select ux4g-form-select-m ux4g-w-100" value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined}>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </Field>;
}

export function SectionTitle({ eyebrow, title, description, action, className = '' }) {
  return <div className={`section-title ux4g-d-flex ux4g-ai-start ux4g-jc-between ux4g-gap-m ${className}`.trim()}>
    <div>
      {eyebrow && <Text as="p" scale="label-s" className="section-eyebrow">{eyebrow}</Text>}
      <Text as="h1" scale="heading-l" strong>{title}</Text>
      {description && <Text scale="body-s" className="section-description">{description}</Text>}
    </div>
    {action}
  </div>;
}
