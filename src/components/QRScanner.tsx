import { useState, useRef, useEffect, useCallback } from 'react';
import { ScanLine, Camera, Keyboard, X, Check } from 'lucide-react';
import { BrowserMultiFormatReader } from '@zxing/browser';

interface QRScannerProps {
  onScan: (decoded: string) => void;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export function QRScanner({ onScan, onClose, title = 'Scanner QR', subtitle = 'Pointez la caméra vers le QR code' }: QRScannerProps) {
  const [error, setError] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(true);
  const [lastScan, setLastScan] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const lastScanTimeRef = useRef(0);

  const handleResult = useCallback((decoded: string) => {
    const now = Date.now();
    if (decoded === lastScan && now - lastScanTimeRef.current < 2000) return;
    lastScanTimeRef.current = now;
    setLastScan(decoded);
    setScanning(false);
    if (controlsRef.current) {
      controlsRef.current.stop();
      controlsRef.current = null;
    }
    onScan(decoded);
  }, [lastScan, onScan]);

  useEffect(() => {
    if (!scanning || manualMode) return;

    let cancelled = false;
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    reader.decodeFromVideoDevice(undefined, videoRef.current!, (result, err) => {
      if (cancelled) return;
      if (result) {
        handleResult(result.getText());
      }
      if (err && !(err as Error).message.includes('No MultiFormat Readers')) {
        // ignore non-fatal decode errors
      }
    }).then((controls) => {
      if (cancelled) {
        controls.stop();
      } else {
        controlsRef.current = controls;
      }
    }).catch((e) => {
      if (!cancelled) {
        setError('Impossible d\'accéder à la caméra. Vérifiez les permissions ou utilisez la saisie manuelle.');
        setManualMode(true);
      }
    });

    return () => {
      cancelled = true;
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
    };
  }, [scanning, manualMode, handleResult]);

  const submitManual = () => {
    if (manualCode.trim()) {
      handleResult(manualCode.trim());
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 250,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        animation: 'fadeInUp 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--ink-2)',
          border: '1px solid var(--wire)',
          borderRadius: 16,
          width: '100%',
          maxWidth: 440,
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          animation: 'fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--wire)' }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ScanLine size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 className="cond" style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>{title}</h2>
            <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '2px 0 0' }}>{subtitle}</p>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-3)' }}><X size={18} /></button>
        </div>

        <div style={{ padding: 20 }}>
          {!manualMode ? (
            <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#000', aspectRatio: '1' }}>
              <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'cover' }} autoPlay playsInline muted />
              {/* Scan overlay */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '70%', height: '70%', border: '2px solid var(--amber)', borderRadius: 12, boxShadow: '0 0 0 9999px rgba(0,0,0,0.4)' }}>
                  <div style={{ position: 'absolute', top: -2, left: -2, width: 24, height: 24, borderTop: '4px solid var(--amber)', borderLeft: '4px solid var(--amber)', borderTopLeftRadius: 12 }} />
                  <div style={{ position: 'absolute', top: -2, right: -2, width: 24, height: 24, borderTop: '4px solid var(--amber)', borderRight: '4px solid var(--amber)', borderTopRightRadius: 12 }} />
                  <div style={{ position: 'absolute', bottom: -2, left: -2, width: 24, height: 24, borderBottom: '4px solid var(--amber)', borderLeft: '4px solid var(--amber)', borderBottomLeftRadius: 12 }} />
                  <div style={{ position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderBottom: '4px solid var(--amber)', borderRight: '4px solid var(--amber)', borderBottomRightRadius: 12 }} />
                </div>
              </div>
              {scanning && (
                <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', background: 'rgba(0,0,0,0.6)', borderRadius: 99, fontSize: 11, color: 'var(--text-2)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', animation: 'pulseDot 1.5s infinite' }} />
                  Caméra active — en attente du QR...
                </div>
              )}
            </div>
          ) : (
            <div>
              {error && (
                <div style={{ padding: '10px 14px', background: 'var(--amber-dim)', borderRadius: 8, fontSize: 12, color: 'var(--amber)', marginBottom: 14 }}>
                  {error}
                </div>
              )}
              <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                Code technicien (CT-XXX)
              </label>
              <input
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitManual()}
                placeholder="Ex: CT-001"
                className="mono"
                style={{ width: '100%', padding: '12px 16px', background: 'var(--ink)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 16, color: 'var(--text)', outline: 'none', textAlign: 'center', letterSpacing: 2 }}
              />
              <button
                onClick={submitManual}
                disabled={!manualCode.trim()}
                style={{ width: '100%', marginTop: 12, padding: '12px', borderRadius: 10, background: 'var(--amber)', color: '#1a1206', fontSize: 14, fontWeight: 700, opacity: manualCode.trim() ? 1 : 0.4, transition: 'all 0.15s' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Check size={16} /> Valider</span>
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button
              onClick={() => setManualMode((m) => !m)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px', borderRadius: 9, background: 'var(--ink-3)', border: '1px solid var(--wire)', fontSize: 12, color: 'var(--text-2)', fontWeight: 500, transition: 'all 0.15s' }}
            >
              {manualMode ? <><Camera size={14} /> Caméra</> : <><Keyboard size={14} /> Saisie manuelle</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
