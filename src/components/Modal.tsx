import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

export function Modal({ open, onClose, title, subtitle, icon, children, footer, wide }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onEsc);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(6px)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '5vh 16px',
        overflowY: 'auto',
        animation: 'fadeInUp 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={wide ? 'modal-wide' : ''}
        style={{
          background: 'var(--ink-2)',
          border: '1px solid var(--wire)',
          borderRadius: 16,
          width: '100%',
          maxWidth: wide ? 920 : 560,
          boxShadow: '0 24px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.02)',
          animation: 'fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '18px 22px',
            borderBottom: '1px solid var(--wire)',
          }}
        >
          {icon && (
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'var(--amber-dim)',
                color: 'var(--amber)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {icon}
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2
              className="cond"
              style={{ fontSize: 22, fontWeight: 600, margin: 0, lineHeight: 1.1 }}
            >
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '2px 0 0' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-3)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--ink-3)';
              e.currentTarget.style.color = 'var(--text)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'none';
              e.currentTarget.style.color = 'var(--text-3)';
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="resp-modal-pad" style={{ padding: '22px', maxHeight: '65vh', overflowY: 'auto' }}>{children}</div>

        {footer && (
          <div
            className="resp-modal-pad"
            style={{
              padding: '14px 22px',
              borderTop: '1px solid var(--wire)',
              display: 'flex',
              gap: 10,
              justifyContent: 'flex-end',
              background: 'var(--ink)',
              flexWrap: 'wrap',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
