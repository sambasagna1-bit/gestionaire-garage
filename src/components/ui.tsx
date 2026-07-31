import { type ReactNode, type CSSProperties } from 'react';

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  onClick?: () => void;
  hover?: boolean;
  className?: string;
}

export function Card({ children, style, onClick, hover, className }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={className}
      style={{
        background: 'var(--ink-2)',
        border: '1px solid var(--wire)',
        borderRadius: 14,
        padding: 20,
        transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)',
        cursor: onClick ? 'pointer' : 'default',
        ...(hover
          ? {
              borderColor: 'var(--wire-2)',
            }
          : {}),
        ...style,
      }}
      onMouseEnter={(e) => {
        if (hover) {
          e.currentTarget.style.borderColor = 'var(--amber)';
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
          e.currentTarget.style.transform = 'translateY(-2px)';
        }
      }}
      onMouseLeave={(e) => {
        if (hover) {
          e.currentTarget.style.borderColor = 'var(--wire)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.transform = 'none';
        }
      }}
    >
      {children}
    </div>
  );
}

interface StatTileProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  trend?: string;
  color?: string;
  onClick?: () => void;
}

export function StatTile({ label, value, icon, trend, color = 'var(--amber)', onClick }: StatTileProps) {
  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--ink-2)',
        border: '1px solid var(--wire)',
        borderRadius: 14,
        padding: 18,
        position: 'relative',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)',
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = color;
          e.currentTarget.style.transform = 'translateY(-2px)';
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = 'var(--wire)';
          e.currentTarget.style.transform = 'none';
        }
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: 80,
          height: 80,
          background: `radial-gradient(circle, ${color.replace('var(--', 'var(--').replace(')', '-dim)')} 0%, transparent 70%)`,
          opacity: 0.6,
          pointerEvents: 'none',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 500 }}>
          {label}
        </span>
        {icon && (
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: color.replace(')', '-dim)').replace('var(--', 'var(--'),
              color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="cond" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1, color: 'var(--strong)' }}>
        {value}
      </div>
      {trend && (
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>{trend}</div>
      )}
    </div>
  );
}

interface BadgeProps {
  children: ReactNode;
  color?: string;
  bg?: string;
  dot?: boolean;
}

export function Badge({ children, color = 'var(--text-3)', bg, dot }: BadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 500,
        color,
        background: bg || 'var(--ink-3)',
        whiteSpace: 'nowrap',
        border: `1px solid ${color}22`,
      }}
    >
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: color,
            animation: 'pulseDot 2s infinite',
          }}
        />
      )}
      {children}
    </span>
  );
}

interface BtnProps {
  children?: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'subtle';
  size?: 'sm' | 'md';
  icon?: ReactNode;
  disabled?: boolean;
  style?: CSSProperties;
  type?: 'button' | 'submit';
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  style,
  type = 'button',
}: BtnProps) {
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    fontWeight: 600,
    fontFamily: 'inherit',
    fontSize: size === 'sm' ? 12 : 13,
    padding: size === 'sm' ? '7px 14px' : '10px 18px',
    transition: 'all 0.18s cubic-bezier(0.16,1,0.3,1)',
    border: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    whiteSpace: 'nowrap',
  };

  const variants: Record<string, CSSProperties> = {
    primary: {
      background: 'var(--amber)',
      color: '#1a1206',
    },
    ghost: {
      background: 'var(--ink-3)',
      color: 'var(--text)',
      border: '1px solid var(--wire)',
    },
    danger: {
      background: 'var(--red-dim)',
      color: 'var(--red)',
    },
    subtle: {
      background: 'transparent',
      color: 'var(--text-3)',
    },
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ ...base, ...variants[variant], ...style }}
      onMouseEnter={(e) => {
        if (disabled) return;
        if (variant === 'primary') e.currentTarget.style.filter = 'brightness(1.1)';
        if (variant === 'ghost') {
          e.currentTarget.style.borderColor = 'var(--wire-2)';
          e.currentTarget.style.background = 'var(--ink-4)';
        }
        if (variant === 'danger') e.currentTarget.style.background = 'var(--red)';
        e.currentTarget.style.color = variant === 'danger' ? '#fff' : base.color as string;
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        e.currentTarget.style.filter = 'none';
        e.currentTarget.style.background = variants[variant].background as string;
        e.currentTarget.style.color = variants[variant].color as string;
        e.currentTarget.style.borderColor = variants[variant].border as string;
      }}
    >
      {icon}
      {children}
    </button>
  );
}

interface InputProps {
  label?: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  style?: CSSProperties;
  mono?: boolean;
  disabled?: boolean;
}

export function Input({ label, value, onChange, type = 'text', placeholder, required, style, mono, disabled }: InputProps) {
  return (
    <label style={{ display: 'block', marginBottom: 14, ...style }}>
      {label && (
        <span style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500 }}>
          {label}{required && <span style={{ color: 'var(--red)' }}> *</span>}
        </span>
      )}
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={mono ? 'mono' : ''}
        style={{
          width: '100%',
          padding: '10px 14px',
          background: disabled ? 'var(--ink-3)' : 'var(--ink)',
          border: '1px solid var(--wire)',
          borderRadius: 10,
          fontSize: 14,
          color: disabled ? 'var(--text-3)' : 'var(--text)',
          outline: 'none',
          cursor: disabled ? 'not-allowed' : 'text',
          transition: 'border 0.15s, box-shadow 0.15s',
        }}
        onFocus={(e) => {
          if (disabled) return;
          e.currentTarget.style.borderColor = 'var(--amber)';
          e.currentTarget.style.boxShadow = '0 0 0 3px var(--amber-dim)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'var(--wire)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      />
    </label>
  );
}

interface SelectProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
  style?: CSSProperties;
}

export function Select({ label, value, onChange, options, required, style }: SelectProps) {
  return (
    <label style={{ display: 'block', marginBottom: 14, ...style }}>
      {label && (
        <span style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500 }}>
          {label}{required && <span style={{ color: 'var(--red)' }}> *</span>}
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          padding: '10px 14px',
          background: 'var(--ink)',
          border: '1px solid var(--wire)',
          borderRadius: 10,
          fontSize: 14,
          color: 'var(--text)',
          outline: 'none',
          cursor: 'pointer',
          appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a8299' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 12px center',
          paddingRight: 36,
          transition: 'border 0.15s, box-shadow 0.15s',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'var(--amber)';
          e.currentTarget.style.boxShadow = '0 0 0 3px var(--amber-dim)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'var(--wire)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

interface TextareaProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}

export function Textarea({ label, value, onChange, placeholder, rows = 3 }: TextareaProps) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      {label && (
        <span style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500 }}>
          {label}
        </span>
      )}
      <textarea
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          padding: '10px 14px',
          background: 'var(--ink)',
          border: '1px solid var(--wire)',
          borderRadius: 10,
          fontSize: 14,
          color: 'var(--text)',
          outline: 'none',
          resize: 'vertical',
          fontFamily: 'inherit',
          transition: 'border 0.15s, box-shadow 0.15s',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'var(--amber)';
          e.currentTarget.style.boxShadow = '0 0 0 3px var(--amber-dim)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'var(--wire)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      />
    </label>
  );
}

interface ProgressBarProps {
  value: number;
  color?: string;
  height?: number;
}

export function ProgressBar({ value, color = 'var(--amber)', height = 6 }: ProgressBarProps) {
  return (
    <div
      style={{
        width: '100%',
        height,
        background: 'var(--ink-3)',
        borderRadius: 99,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          height: '100%',
          background: color,
          borderRadius: 99,
          transition: 'width 0.6s cubic-bezier(0.16,1,0.3,1)',
        }}
      />
    </div>
  );
}

interface EmptyProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function Empty({ icon, title, subtitle, action }: EmptyProps) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '48px 20px',
        color: 'var(--text-3)',
      }}
    >
      {icon && (
        <div style={{ marginBottom: 14, color: 'var(--dim)' }}>{icon}</div>
      )}
      <p className="cond" style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-2)', margin: '0 0 4px' }}>
        {title}
      </p>
      {subtitle && <p style={{ fontSize: 13, margin: '0 0 16px' }}>{subtitle}</p>}
      {action}
    </div>
  );
}
