import type { CSSProperties, ReactNode } from 'react'

/**
 * Hand-built component equivalents for the spec's UI Kit list (Phase 6,
 * Custom UI decision): Badge, Button, Modal, Spinner, EmptyState,
 * SectionMessage + form controls. Styling lives in styles.css (.echo-*).
 */

export function Badge({
  label,
  color,
  background,
}: {
  label: string
  color?: string
  background?: string
}): React.JSX.Element {
  const style: CSSProperties = {}
  if (color !== undefined) style['color'] = color
  if (background !== undefined) style['background'] = background
  return (
    <span className="echo-badge" style={style}>
      {label}
    </span>
  )
}

export function Button({
  label,
  onClick,
  variant = 'default',
  disabled = false,
}: {
  label: string
  onClick?: () => void
  variant?: 'default' | 'primary' | 'danger' | 'subtle'
  disabled?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={`echo-btn echo-btn-${variant}`}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }): React.JSX.Element {
  return (
    <div className="echo-spinner-row" role="status" aria-live="polite">
      <span className="echo-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}): React.JSX.Element {
  return (
    <div className="echo-empty">
      <div className="echo-empty-title">{title}</div>
      {description !== undefined && <div className="echo-muted">{description}</div>}
      {children}
    </div>
  )
}

export type SectionMessageTone = 'info' | 'success' | 'warning' | 'error'

export function SectionMessage({
  tone = 'info',
  title,
  children,
}: {
  tone?: SectionMessageTone
  title: string
  children?: ReactNode
}): React.JSX.Element {
  return (
    <div className={`echo-section-message echo-tone-${tone}`} role="status">
      <div className="echo-section-message-title">{title}</div>
      {children !== undefined && <div>{children}</div>}
    </div>
  )
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}): React.JSX.Element | null {
  if (!open) return null
  return (
    <div className="echo-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="echo-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => {
          event.stopPropagation()
        }}
      >
        <div className="echo-modal-header">
          <span className="echo-modal-title">{title}</span>
          <button type="button" className="echo-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="echo-modal-body">{children}</div>
        {footer !== undefined && <div className="echo-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  min,
  max,
  step,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  min?: number
  max?: number
  step?: number
}): React.JSX.Element {
  return (
    <label className="echo-field">
      <span className="echo-field-label">{label}</span>
      <input
        className="echo-input"
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
    </label>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  onChange: (value: string) => void
}): React.JSX.Element {
  return (
    <label className="echo-field">
      <span className="echo-field-label">{label}</span>
      <select
        className="echo-input"
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <section className="echo-section">
      <h2 className="echo-section-title">{title}</h2>
      {children}
    </section>
  )
}
