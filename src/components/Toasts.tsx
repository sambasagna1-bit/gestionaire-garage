import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { useApp } from '../store';

export function Toasts() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 300,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        pointerEvents: 'none',
      }}
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? <CheckCircle2 size={18} /> :
          t.type === 'error' ? <XCircle size={18} /> :
          <Info size={18} />;
        const color =
          t.type === 'success' ? 'var(--green)' :
          t.type === 'error' ? 'var(--red)' :
          'var(--blue)';
        return (
          <div
            key={t.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 16px',
              background: 'var(--ink-2)',
              border: `1px solid ${color}`,
              borderLeftWidth: 3,
              borderRadius: 10,
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              color: 'var(--text)',
              fontSize: 13,
              pointerEvents: 'auto',
              animation: 'slideInRight 0.25s cubic-bezier(0.16,1,0.3,1)',
              maxWidth: 340,
            }}
          >
            <span style={{ color, flexShrink: 0 }}>{icon}</span>
            <span style={{ flex: 1 }}>{t.msg}</span>
            <button
              onClick={() => dismissToast(t.id)}
              style={{ color: 'var(--text-3)', flexShrink: 0 }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
