import { useState, useEffect, useRef } from 'react';
import { Clock, LogIn, LogOut, Calendar, QrCode, ScanLine, Printer, X, ScanFace, ShieldCheck, ShieldAlert } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../store';
import { Card, Badge, Btn } from '../components/ui';
import { Modal } from '../components/Modal';
import { QRScanner } from '../components/QRScanner';
import { PresenceCheck } from '../components/PresenceCheck';
import { TODAY, NOW, calcHours } from '../utils';

// Durée pendant laquelle une présence confirmée par caméra reste valable, avant
// de devoir la reconfirmer (empêche de pointer "à distance" pour toute la journée).
const PRESENCE_VALID_MS = 5 * 60 * 1000;

const TECH_PREFIX = 'CT-';

export function PointagePage() {
  const { data, setData, toast, activeTech } = useApp();
  const [date, setDate] = useState(TODAY());
  const [showScanner, setShowScanner] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [scanResult, setScanResult] = useState<{ tech: string; action: string } | null>(null);

  // Le pointage n'est autorisé que si la caméra de l'atelier a confirmé une présence récente.
  const [presenceVerifiedAt, setPresenceVerifiedAt] = useState<number | null>(null);
  const [showPresenceCheck, setShowPresenceCheck] = useState(false);
  const pendingTechIdRef = useRef<number | null>(null);
  const isPresenceValid = !!presenceVerifiedAt && Date.now() - presenceVerifiedAt < PRESENCE_VALID_MS;

  const isAdmin = activeTech?.type === 'admin';
  const dayPointages = data.pointages.filter((p) => p.date === date);
  const techName = (id: number) => data.techniciens.find((t) => t.id === id)?.nom || '—';

  // Exécute réellement le pointage (appelé une fois la présence caméra confirmée).
  const applyPointage = (techId: number) => {
    const existing = data.pointages.find((p) => p.techId === techId && p.date === date);
    const now = NOW();
    const isLate = now > '08:00';
    let action = '';

    if (existing) {
      if (existing.arrivee && !existing.depart) {
        setData((prev) => ({
          ...prev,
          pointages: prev.pointages.map((p) => p.id === existing.id ? { ...p, depart: now, statut: 'Présent' } : p),
        }));
        action = 'Sortie';
      } else if (!existing.arrivee) {
        setData((prev) => ({
          ...prev,
          pointages: prev.pointages.map((p) => p.id === existing.id ? { ...p, arrivee: now, statut: isLate ? 'Retard' : 'Présent' } : p),
        }));
        action = isLate ? 'Arrivée (retard)' : 'Arrivée';
      } else {
        toast(`${techName(techId)} a déjà pointé arrivée et départ`, 'info');
        return;
      }
    } else {
      setData((prev) => ({
        ...prev,
        pointages: [...prev.pointages, { id: prev.nextPointageId, techId, date, arrivee: now, depart: null, statut: isLate ? 'Retard' : 'Présent' }],
        nextPointageId: prev.nextPointageId + 1,
      }));
      action = isLate ? 'Arrivée (retard)' : 'Arrivée';
    }
    toast(`${action} enregistrée — ${techName(techId)}`);
    setScanResult({ tech: techName(techId), action });
    setTimeout(() => setScanResult(null), 3000);
  };

  // Porte d'accès : n'autorise le pointage que si la présence dans l'atelier a été
  // confirmée par la caméra ; sinon ouvre la vérification et rejoue l'action après succès.
  const doPointer = (techId: number) => {
    if (!isAdmin && techId !== activeTech?.id) {
      toast('Action non autorisée.', 'error');
      return;
    }
    if (!isPresenceValid) {
      pendingTechIdRef.current = techId;
      setShowPresenceCheck(true);
      toast('Vérification de présence requise avant de pointer.', 'info');
      return;
    }
    applyPointage(techId);
  };

  const handlePresenceVerified = () => {
    setPresenceVerifiedAt(Date.now());
    setShowPresenceCheck(false);
    toast('Présence confirmée par la caméra de l\'atelier');
    const pending = pendingTechIdRef.current;
    pendingTechIdRef.current = null;
    if (pending != null) {
      applyPointage(pending);
    }
  };

  const handleScan = (decoded: string) => {
    const code = decoded.trim().toUpperCase();
    let techId: number | null = null;

    if (code.startsWith(TECH_PREFIX)) {
      techId = Number(code.slice(TECH_PREFIX.length));
    } else if (!isNaN(Number(code))) {
      techId = Number(code);
    }

    const tech = data.techniciens.find((t) => t.id === techId);
    if (!tech) {
      toast(`QR code invalide: "${decoded}". Technicien introuvable.`, 'error');
      return;
    }
    if (!isAdmin && tech.id !== activeTech?.id) {
      toast('Vous ne pouvez pointer que votre propre badge.', 'error');
      return;
    }
    doPointer(tech.id);
    setShowScanner(false);
  };

  const present = dayPointages.filter((p) => p.statut === 'Présent').length;
  const late = dayPointages.filter((p) => p.statut === 'Retard').length;
  const absent = data.techniciens.length - dayPointages.filter((p) => p.arrivee).length;

  const visibleTechs = isAdmin
    ? data.techniciens
    : data.techniciens.filter((t) => t.id === activeTech?.id);

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10 }}>
          <Calendar size={16} style={{ color: 'var(--text-3)' }} />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ background: 'transparent', border: 'none', color: 'var(--text)', fontSize: 13, outline: 'none' }} />
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 8, flex: 1 }}>
            <Badge color="var(--green)" bg="var(--green-dim)" dot>{present} présents</Badge>
            <Badge color="var(--amber)" bg="var(--amber-dim)">{late} retards</Badge>
            <Badge color="var(--red)" bg="var(--red-dim)">{absent} absents</Badge>
          </div>
        )}
        {isAdmin && <Btn variant="ghost" icon={<QrCode size={16} />} onClick={() => setShowBadges(true)}>Badges QR</Btn>}
        <Btn icon={<ScanLine size={16} />} onClick={() => setShowScanner(true)}>{isAdmin ? 'Scanner QR' : 'Scanner mon badge'}</Btn>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10, background: isPresenceValid ? 'var(--green-dim)' : 'var(--amber-dim)', color: isPresenceValid ? 'var(--green)' : 'var(--amber)', fontSize: 12, fontWeight: 600 }}>
        {isPresenceValid ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
        <span style={{ flex: 1 }}>
          {isPresenceValid
            ? 'Présence dans l\'atelier confirmée par la caméra — pointage autorisé.'
            : 'Le pointage n\'est autorisé que si la caméra détecte votre présence dans l\'atelier.'}
        </span>
        <Btn size="sm" variant={isPresenceValid ? 'ghost' : 'primary'} icon={<ScanFace size={14} />} onClick={() => setShowPresenceCheck(true)}>
          {isPresenceValid ? 'Revérifier' : 'Vérifier ma présence'}
        </Btn>
      </div>

      {scanResult && (
        <div style={{ padding: '14px 18px', background: 'var(--green-dim)', border: '1px solid var(--green)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, animation: 'fadeInUp 0.3s' }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <LogIn size={18} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{scanResult.action} — {scanResult.tech}</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Pointage enregistré à {NOW()}</div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
        {visibleTechs.map((tech, i) => {
          const p = dayPointages.find((x) => x.techId === tech.id);
          const hours = p ? calcHours(p) : 0;
          return (
            <Card key={tech.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: p?.arrivee ? 'var(--green-dim)' : 'var(--ink-3)', color: p?.arrivee ? 'var(--green)' : 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                  {tech.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{tech.nom}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{tech.role}</div>
                </div>
                {p && <Badge color={statutColorForPointage(p.statut)} bg={statutBgForPointage(p.statut)}>{p.statut}</Badge>}
              </div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 14, fontSize: 12 }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Arrivée</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{p?.arrivee || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Départ</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{p?.depart || '—'}</div>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Heures</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: 'var(--amber)' }}>{hours.toFixed(1)}h</div>
                </div>
              </div>
              <Btn
                variant={!!p?.arrivee && !!p?.depart ? 'subtle' : 'ghost'}
                onClick={() => doPointer(tech.id)}
                disabled={!!p?.arrivee && !!p?.depart}
                icon={p?.arrivee && !p?.depart ? <LogOut size={15} /> : <LogIn size={15} />}
                style={{ width: '100%' }}
              >
                {!!p?.arrivee && !!p?.depart ? 'Journée terminée' : p?.arrivee ? 'Pointer la sortie' : 'Pointer l\'arrivée'}
              </Btn>
            </Card>
          );
        })}
      </div>

      {showScanner && <QRScanner onScan={handleScan} onClose={() => setShowScanner(false)} title="Pointage par QR" subtitle={isAdmin ? 'Scannez le badge QR du technicien' : 'Scannez votre badge QR'} />}
      {showPresenceCheck && (
        <PresenceCheck
          onVerified={handlePresenceVerified}
          onClose={() => { setShowPresenceCheck(false); pendingTechIdRef.current = null; }}
        />
      )}
      <BadgeModal open={showBadges} onClose={() => setShowBadges(false)} />
    </div>
  );
}

function BadgeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useApp();

  const print = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html><head><title>Badges QR — Cartrack</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; padding: 20px; background: #f4f5f7; }
        .badges { display: flex; flex-wrap: wrap; gap: 16px; }
        .badge { width: 280px; border: 2px solid #111520; border-radius: 14px; overflow: hidden; background: #fff; }
        .badge-head { background: #111520; color: #f59e0b; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; }
        .badge-head .logo { font-weight: 800; font-size: 18px; letter-spacing: 1px; }
        .badge-body { padding: 20px; text-align: center; }
        .badge-body canvas { margin: 0 auto; }
        .badge-name { font-size: 18px; font-weight: 700; margin-top: 12px; color: #111520; }
        .badge-role { font-size: 12px; color: #64748b; margin-top: 4px; }
        .badge-code { font-family: monospace; font-size: 14px; font-weight: 700; color: #f59e0b; margin-top: 8px; }
        .badge-foot { background: #f8fafc; padding: 8px 16px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; }
        @media print { body { background: #fff; padding: 0; } .badges { gap: 0; } .badge { border: 1px solid #ccc; } }
      </style></head><body>
      <div class="badges" id="badges"></div>
      <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
      <script>
        const techs = ${JSON.stringify(data.techniciens.map((t) => ({ id: t.id, nom: t.nom, role: t.role })))};
        const prefix = 'CT-';
        const container = document.getElementById('badges');
        techs.forEach((t) => {
          const el = document.createElement('div');
          el.className = 'badge';
          el.innerHTML = '<div class="badge-head"><span class="logo">CARTRACK</span><span>ATELIER</span></div>' +
            '<div class="badge-body"><canvas id="qr-' + t.id + '"></canvas>' +
            '<div class="badge-name">' + t.nom + '</div>' +
            '<div class="badge-role">' + t.role + '</div>' +
            '<div class="badge-code">' + prefix + String(t.id).padStart(3, '0') + '</div></div>' +
            '<div class="badge-foot">Badge de pointage — À présenter au scanner</div>';
          container.appendChild(el);
        });
        function renderQR() {
          if (typeof QRCode === 'undefined') { setTimeout(renderQR, 100); return; }
          techs.forEach((t) => {
            QRCode.toCanvas(document.getElementById('qr-' + t.id), prefix + String(t.id).padStart(3, '0'), { width: 160, margin: 1 }, () => {});
          });
        }
        renderQR();
      </script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <Modal open={open} onClose={onClose} title="Badges QR techniciens" subtitle="Imprimez les badges QR pour le pointage par scan" icon={<QrCode size={18} />} wide footer={<><Btn variant="ghost" onClick={onClose}>Fermer</Btn><Btn icon={<Printer size={16} />} onClick={print}>Imprimer les badges</Btn></>}>
      <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 16 }}>
        Chaque technicien possède un code unique au format <span className="mono" style={{ color: 'var(--amber)', fontWeight: 700 }}>CT-XXX</span>. Imprimez les badges, plastifiez-les, et les techniciens pourront pointer en scannant leur badge avec la caméra.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
        {data.techniciens.map((t) => (
          <QRBadgePreview key={t.id} id={t.id} nom={t.nom} role={t.role} />
        ))}
      </div>
    </Modal>
  );
}

function QRBadgePreview({ id, nom, role }: { id: number; nom: string; role: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const code = `${TECH_PREFIX}${String(id).padStart(3, '0')}`;

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, code, { width: 140, margin: 1 }, () => {});
    }
  }, [code]);

  return (
    <div style={{ border: '2px solid var(--wire)', borderRadius: 12, overflow: 'hidden', background: 'var(--ink)' }}>
      <div style={{ background: 'var(--ink-2)', color: 'var(--amber)', padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--wire)' }}>
        <span className="cond" style={{ fontWeight: 800, fontSize: 14 }}>CARTRACK</span>
        <span style={{ fontSize: 9, color: 'var(--text-3)' }}>ATELIER</span>
      </div>
      <div style={{ padding: 16, textAlign: 'center' }}>
        <canvas ref={canvasRef} style={{ borderRadius: 8 }} />
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginTop: 10 }}>{nom}</div>
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{role}</div>
        <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--amber)', marginTop: 6 }}>{code}</div>
      </div>
    </div>
  );
}

function statutColorForPointage(s: string): string {
  if (s === 'Présent') return 'var(--green)';
  if (s === 'Retard') return 'var(--amber)';
  if (s === 'Absent') return 'var(--red)';
  return 'var(--text-3)';
}
function statutBgForPointage(s: string): string {
  if (s === 'Présent') return 'var(--green-dim)';
  if (s === 'Retard') return 'var(--amber-dim)';
  if (s === 'Absent') return 'var(--red-dim)';
  return 'var(--ink-3)';
}
