/**
 * Mevron design-system primitives.
 *
 * Inline-styled against the CSS custom properties in `styles/tokens.css`, the
 * same approach the Mevron Talent Platform uses — the tokens stay the single
 * source of truth and theming flows through variables rather than class names.
 */

import {
  useEffect,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';

// ── Button ──────────────────────────────────────────────────────────────────

export type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const buttonBase: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontFamily: 'var(--font-brand)',
  fontWeight: 600,
  letterSpacing: '-0.005em',
  border: '1px solid transparent',
  borderRadius: 'var(--radius-lg)',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  transition:
    'background var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)',
};

const buttonSizes: Record<ButtonSize, CSSProperties> = {
  sm: { height: 32, padding: '0 12px', fontSize: 13 },
  md: { height: 40, padding: '0 16px', fontSize: 14 },
  lg: { height: 46, padding: '0 22px', fontSize: 15 },
};

const buttonVariants: Record<ButtonVariant, CSSProperties> = {
  primary: { background: 'var(--action-primary-bg)', color: 'var(--action-primary-text)' },
  brand: { background: 'var(--action-brand-bg)', color: 'var(--action-brand-text)' },
  secondary: {
    background: 'var(--action-secondary-bg)',
    color: 'var(--action-secondary-text)',
    borderColor: 'var(--action-secondary-border)',
  },
  ghost: { background: 'transparent', color: 'var(--text-strong)' },
  danger: { background: 'var(--mv-danger)', color: '#fff' },
};

const buttonHover: Record<ButtonVariant, string> = {
  primary: 'var(--action-primary-bg-hover)',
  brand: 'var(--action-brand-bg-hover)',
  secondary: 'var(--action-secondary-bg-hover)',
  ghost: 'var(--surface-hover)',
  danger: '#b8381f',
};

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  /** Shows a spinner and blocks clicks, but keeps full opacity. */
  loading?: boolean;
  type?: 'button' | 'submit';
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  onClick?: () => void;
  title?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth,
  disabled,
  loading,
  type = 'button',
  iconLeft,
  iconRight,
  onClick,
  title,
  style,
  children,
}: ButtonProps) {
  const [hover, setHover] = useState(false);
  const [active, setActive] = useState(false);
  const blocked = disabled || loading;

  return (
    <button
      type={type}
      title={title}
      disabled={blocked}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setActive(false);
      }}
      onMouseDown={() => setActive(true)}
      onMouseUp={() => setActive(false)}
      style={{
        ...buttonBase,
        ...buttonSizes[size],
        ...buttonVariants[variant],
        width: fullWidth ? '100%' : undefined,
        ...(hover && !blocked ? { background: buttonHover[variant] } : null),
        ...(active && !blocked ? { transform: 'translateY(1px)' } : null),
        ...(disabled ? { opacity: 0.45, cursor: 'not-allowed' } : null),
        ...(loading && !disabled ? { cursor: 'default' } : null),
        ...style,
      }}
    >
      {loading ? <Spinner size={14} /> : iconLeft}
      {children}
      {iconRight}
    </button>
  );
}

/** Square icon-only button, for table row actions. */
export function IconButton({
  label,
  onClick,
  variant = 'secondary',
  disabled,
  loading,
  children,
}: {
  label: string;
  onClick?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      variant={variant}
      size="sm"
      title={label}
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      style={{ width: 32, padding: 0 }}
    >
      {loading ? null : children}
    </Button>
  );
}

// ── Surfaces ────────────────────────────────────────────────────────────────

export function Card({
  padding = 20,
  children,
  style,
}: {
  padding?: number | string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-xl)',
        boxShadow: 'var(--shadow-sm)',
        padding,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
        marginBottom: 22,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 'var(--text-h3)' }}>{title}</h1>
        {subtitle ? (
          <p style={{ margin: '5px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
      }}
    >
      <span className="mv-eyebrow">{children}</span>
      {action}
    </div>
  );
}

// ── Form controls ───────────────────────────────────────────────────────────

export function Field({
  label,
  hint,
  children,
  style,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <label style={{ display: 'block', marginBottom: 16, ...style }}>
      <span
        style={{
          display: 'block',
          fontSize: 12.5,
          fontWeight: 600,
          fontFamily: 'var(--font-brand)',
          color: 'var(--text-strong)',
          marginBottom: 6,
        }}
      >
        {label}
      </span>
      {children}
      {hint ? (
        <span
          style={{
            display: 'block',
            fontSize: 11.5,
            color: 'var(--text-subtle)',
            marginTop: 5,
            lineHeight: 1.45,
          }}
        >
          {hint}
        </span>
      ) : null}
    </label>
  );
}

const control: CSSProperties = {
  width: '100%',
  height: 40,
  padding: '0 12px',
  background: 'var(--surface-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  color: 'var(--text-body)',
  fontSize: 14,
};

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...control, ...props.style }} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      style={{
        ...control,
        height: 'auto',
        minHeight: 96,
        padding: '10px 12px',
        lineHeight: 1.55,
        resize: 'vertical',
        ...props.style,
      }}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ ...control, cursor: 'pointer', ...props.style }} />;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  style,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  style?: CSSProperties;
}) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--text-subtle)"
        strokeWidth="2.2"
        aria-hidden="true"
        style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <Input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        style={{ paddingLeft: 34 }}
      />
    </div>
  );
}

/** Enter-to-add token editor, for free-text lists (roles, locations, block-lists). */
export function ChipInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');

  const commit = () => {
    const value = draft.trim();
    if (!value) return;
    // Case-insensitive de-dupe: "Remote" and "remote" are the same filter.
    if (!values.some((existing) => existing.toLowerCase() === value.toLowerCase())) {
      onChange([...values, value]);
    }
    setDraft('');
  };

  return (
    <div>
      {values.length ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {values.map((value) => (
            <span
              key={value}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px 4px 11px',
                background: 'var(--surface-brand-tint)',
                color: 'var(--mv-black)',
                borderRadius: 'var(--radius-pill)',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {value}
              <button
                type="button"
                aria-label={`Remove ${value}`}
                onClick={() => onChange(values.filter((item) => item !== value))}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontSize: 15,
                  lineHeight: 1,
                  padding: 0,
                  color: 'var(--mv-ink-700)',
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      <Input
        value={draft}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            commit();
          }
          if (event.key === 'Backspace' && !draft && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
      />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange(!checked)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onChange(!checked);
        }
      }}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 14,
        cursor: 'pointer',
        marginBottom: 16,
      }}
    >
      <div>
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            fontFamily: 'var(--font-brand)',
            color: 'var(--text-strong)',
          }}
        >
          {label}
        </div>
        {hint ? (
          <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 2, lineHeight: 1.45 }}>
            {hint}
          </div>
        ) : null}
      </div>
      <span
        style={{
          flexShrink: 0,
          width: 40,
          height: 23,
          borderRadius: 'var(--radius-pill)',
          background: checked ? 'var(--mv-orange)' : 'var(--mv-ink-300)',
          position: 'relative',
          transition: 'background var(--dur-base) var(--ease-out)',
          marginTop: 2,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 3,
            left: checked ? 20 : 3,
            width: 17,
            height: 17,
            borderRadius: '50%',
            background: '#fff',
            boxShadow: 'var(--shadow-xs)',
            transition: 'left var(--dur-base) var(--ease-out)',
          }}
        />
      </span>
    </div>
  );
}

/** Multi-select rendered as toggleable pills. */
export function PillGroup<T extends string>({
  options,
  selected,
  onToggle,
}: {
  options: readonly T[];
  selected: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
      {options.map((option) => {
        const active = selected.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(option)}
            style={{
              padding: '6px 13px',
              borderRadius: 'var(--radius-pill)',
              border: `1px solid ${active ? 'var(--mv-orange)' : 'var(--border-default)'}`,
              background: active ? 'var(--surface-brand-tint)' : 'var(--surface-card)',
              color: active ? 'var(--mv-black)' : 'var(--text-muted)',
              fontSize: 12.5,
              fontWeight: active ? 600 : 400,
              cursor: 'pointer',
              textTransform: 'capitalize',
              transition: 'all var(--dur-fast) var(--ease-out)',
            }}
          >
            {option.replace('-', ' ')}
          </button>
        );
      })}
    </div>
  );
}

// ── Status & feedback ───────────────────────────────────────────────────────

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

const tones: Record<Tone, CSSProperties> = {
  neutral: { background: 'var(--mv-ink-100)', color: 'var(--mv-ink-700)' },
  success: { background: 'var(--mv-success-bg)', color: 'var(--mv-success)' },
  warning: { background: 'var(--mv-warning-bg)', color: 'var(--mv-warning)' },
  danger: { background: 'var(--mv-danger-bg)', color: 'var(--mv-danger)' },
  info: { background: 'var(--mv-info-bg)', color: 'var(--mv-info)' },
  brand: { background: 'var(--surface-brand-tint)', color: 'var(--mv-black)' },
};

/**
 * A badge always renders its label as text — colour is a redundant cue, never
 * the only one. That is what keeps status readable for colour-blind users.
 */
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '3px 9px',
        borderRadius: 'var(--radius-pill)',
        fontSize: 11.5,
        fontWeight: 600,
        fontFamily: 'var(--font-brand)',
        whiteSpace: 'nowrap',
        ...tones[tone],
      }}
    >
      {children}
    </span>
  );
}

export function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: Tone;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
        padding: '11px 14px',
        borderRadius: 'var(--radius-md)',
        fontSize: 13,
        lineHeight: 1.5,
        marginBottom: 16,
        ...tones[tone],
      }}
    >
      <span>{children}</span>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          style={{
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            fontSize: 16,
            lineHeight: 1,
            color: 'inherit',
            opacity: 0.7,
          }}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}

export function Spinner({ size = 16, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <span
      className="mv-spin"
      role="status"
      aria-label="Loading"
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        border: `2px solid ${color}`,
        borderTopColor: 'transparent',
        borderRadius: '50%',
        flexShrink: 0,
      }}
    />
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: 48,
        color: 'var(--text-subtle)',
        fontSize: 13,
      }}
    >
      <Spinner size={18} color="var(--mv-orange)" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 24px' }}>
      <div
        style={{
          fontFamily: 'var(--font-brand)',
          fontWeight: 700,
          fontSize: 15,
          color: 'var(--text-muted)',
          marginBottom: 5,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 13,
          color: 'var(--text-subtle)',
          lineHeight: 1.55,
          maxWidth: 420,
          margin: '0 auto',
        }}
      >
        {body}
      </div>
      {action ? <div style={{ marginTop: 18 }}>{action}</div> : null}
    </div>
  );
}

// ── Modal ───────────────────────────────────────────────────────────────────

export function Modal({
  open,
  title,
  onClose,
  children,
  width = 480,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    // Stop the page behind the scrim from scrolling with the modal open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(20, 20, 19, 0.42)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        animation: 'mvScrim 0.16s var(--ease-out)',
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: width,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-lg)',
          animation: 'mvPop 0.2s var(--ease-out)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '18px 20px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <h2 style={{ fontSize: 'var(--text-h4)' }}>{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 22,
              lineHeight: 1,
              color: 'var(--text-muted)',
              padding: 0,
            }}
          >
            ×
          </button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}

// ── Table ───────────────────────────────────────────────────────────────────

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="mv-table-scroll">
      <table style={{ minWidth: 640, fontSize: 13.5 }}>{children}</table>
    </div>
  );
}

export function Th({
  children,
  align = 'left',
  width,
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
}) {
  return (
    <th
      scope="col"
      style={{
        textAlign: align,
        padding: '10px 14px',
        fontFamily: 'var(--font-brand)',
        fontSize: 11.5,
        fontWeight: 600,
        letterSpacing: 'var(--tracking-caps)',
        textTransform: 'uppercase',
        color: 'var(--text-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
        whiteSpace: 'nowrap',
        width,
      }}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  align = 'left',
  style,
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  style?: CSSProperties;
}) {
  return (
    <td
      style={{
        textAlign: align,
        padding: '13px 14px',
        borderBottom: '1px solid var(--border-subtle)',
        color: 'var(--text-body)',
        verticalAlign: 'middle',
        ...style,
      }}
    >
      {children}
    </td>
  );
}

// ── Pagination ──────────────────────────────────────────────────────────────

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPage: (next: number) => void;
}) {
  if (pageCount <= 1) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  // Show at most 5 numbered pages, centred on the current one.
  const start = Math.max(1, Math.min(page - 2, pageCount - 4));
  const pages = Array.from({ length: Math.min(5, pageCount) }, (_, index) => start + index);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        padding: '14px 4px 2px',
      }}
    >
      <span style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
        Showing {first}–{last} of {total}
      </span>
      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
        <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        {pages.map((entry) => (
          <button
            key={entry}
            type="button"
            aria-current={entry === page ? 'page' : undefined}
            onClick={() => onPage(entry)}
            style={{
              minWidth: 32,
              height: 32,
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${entry === page ? 'var(--mv-black)' : 'var(--border-default)'}`,
              background: entry === page ? 'var(--mv-black)' : 'var(--surface-card)',
              color: entry === page ? 'var(--mv-white)' : 'var(--text-muted)',
              fontFamily: 'var(--font-brand)',
              fontWeight: 600,
              fontSize: 12.5,
              cursor: 'pointer',
            }}
          >
            {entry}
          </button>
        ))}
        <Button
          size="sm"
          variant="secondary"
          disabled={page === pageCount}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
