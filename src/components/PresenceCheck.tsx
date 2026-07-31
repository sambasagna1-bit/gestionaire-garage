import { useEffect, useRef, useState } from 'react';
import { ScanFace, X, CheckCircle2, AlertTriangle } from 'lucide-react';

interface PresenceCheckProps {
  onVerified: () => void;
  onClose: () => void;
}

type Phase = 'starting' | 'scanning' | 'detected' | 'error';

// Détection de présence : utilise l'API native FaceDetector (visage) quand le
// navigateur la supporte, sinon retombe sur une détection de mouvement par
// différence d'images successives (une personne qui bouge devant la caméra).
export function PresenceCheck({ onVerified, onClose }: PresenceCheckProps) {
  const [phase, setPhase] = useState<Phase>('starting');
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const hitsRef = useRef(0);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    stoppedRef.current = false;
    let cancelled = false;

    navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setPhase('scanning');
            runDetection();
          };
        }
      })
      .catch(() => setPhase('error'));

    return () => {
      cancelled = true;
      stoppedRef.current = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const succeed = () => {
    if (stoppedRef.current) return;
    stoppedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setPhase('detected');
    setTimeout(onVerified, 700);
  };

  const runDetection = () => {
    // 1) API native de détection de visage (Chrome/Edge — Shape Detection API).
    const FaceDetectorCtor = (window as unknown as { FaceDetector?: new (opts: { fastMode: boolean }) => { detect: (i: CanvasImageSource) => Promise<unknown[]> } }).FaceDetector;

    if (FaceDetectorCtor) {
      const detector = new FaceDetectorCtor({ fastMode: true });
      const loop = async () => {
        if (stoppedRef.current || !videoRef.current) return;
        try {
          const faces = await detector.detect(videoRef.current);
          if (faces.length > 0) {
            hitsRef.current += 1;
            setProgress(Math.min(100, (hitsRef.current / 5) * 100));
            if (hitsRef.current >= 5) { succeed(); return; }
          } else {
            hitsRef.current = Math.max(0, hitsRef.current - 1);
            setProgress(Math.min(100, (hitsRef.current / 5) * 100));
          }
        } catch {
          // Le navigateur annonce l'API mais échoue à l'exécution : bascule sur le mode mouvement.
          runMotionDetection();
          return;
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
      return;
    }

    runMotionDetection();
  };

  // 2) Repli : détection de présence par mouvement (différence de pixels entre images).
  const runMotionDetection = () => {
    const canvas = canvasRef.current;
    canvas.width = 96;
    canvas.height = 72;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) { setPhase('error'); return; }

    const loop = () => {
      if (stoppedRef.current || !videoRef.current) return;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

      // Vérifie que l'image n'est pas noire (caméra obstruée) : luminosité moyenne.
      let brightness = 0;
      for (let i = 0; i < frame.length; i += 4) {
        brightness += (frame[i] + frame[i + 1] + frame[i + 2]) / 3;
      }
      brightness /= frame.length / 4;

      if (prevFrameRef.current && brightness > 15) {
        let changed = 0;
        const prev = prevFrameRef.current;
        for (let i = 0; i < frame.length; i += 4) {
          const diff = Math.abs(frame[i] - prev[i]) + Math.abs(frame[i + 1] - prev[i + 1]) + Math.abs(frame[i + 2] - prev[i + 2]);
          if (diff > 45) changed++;
        }
        const ratio = changed / (frame.length / 4);
        // Une silhouette qui bouge devant la caméra modifie une portion notable de l'image.
        if (ratio > 0.015 && ratio < 0.85) {
          hitsRef.current += 1;
          setProgress(Math.min(100, (hitsRef.current / 6) * 100));
          if (hitsRef.current >= 6) { succeed(); return; }
        } else {
          hitsRef.current = Math.max(0, hitsRef.current - 1);
          setProgress(Math.min(100, (hitsRef.current / 6) * 100));
        }
      }
      prevFrameRef.current = frame;
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', zIndex: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeInUp 0.2s ease' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 16, width: '100%', maxWidth: 440, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.5)', animation: 'fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--wire)' }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ScanFace size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 className="cond" style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>Vérification de présence</h2>
            <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '2px 0 0' }}>Caméra de l'atelier — confirmez que vous êtes sur place</p>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-3)' }}><X size={18} /></button>
        </div>

        <div style={{ padding: 20 }}>
          <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#000', aspectRatio: '4/3' }}>
            <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'cover', display: phase === 'error' ? 'none' : 'block' }} autoPlay playsInline muted />
            {phase !== 'error' && (
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '60%', height: '75%', border: `2px solid ${phase === 'detected' ? 'var(--green)' : 'var(--amber)'}`, borderRadius: '50% / 40%', transition: 'border-color 0.2s' }} />
              </div>
            )}
            {phase === 'detected' && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'var(--green)', background: 'rgba(0,0,0,0.5)', padding: '14px 20px', borderRadius: 12 }}>
                  <CheckCircle2 size={32} />
                  <span style={{ fontSize: 13, fontWeight: 700 }}>Présence confirmée</span>
                </div>
              </div>
            )}
            {phase === 'error' && (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--red)', padding: 20, textAlign: 'center' }}>
                <AlertTriangle size={28} />
                <span style={{ fontSize: 12 }}>Caméra inaccessible. Vérifiez les permissions du navigateur puis réessayez.</span>
              </div>
            )}
          </div>

          {phase === 'scanning' && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textAlign: 'center', marginBottom: 8 }}>
                Restez visible face à la caméra quelques secondes...
              </div>
              <div style={{ height: 6, borderRadius: 99, background: 'var(--ink-3)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progress}%`, background: 'var(--amber)', transition: 'width 0.15s' }} />
              </div>
            </div>
          )}
          {phase === 'starting' && (
            <div style={{ marginTop: 14, fontSize: 12, color: 'var(--text-3)', textAlign: 'center' }}>Activation de la caméra...</div>
          )}
        </div>
      </div>
    </div>
  );
}
