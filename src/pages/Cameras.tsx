import { useState, useRef, useEffect } from 'react';
import { Video, Plus, Trash2, VideoOff, Video as VideoIcon, Circle, Settings, Maximize2, X } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import type { CameraConfig } from '../types';

export function CamerasPage() {
  const { data, setData, toast } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [fullscreen, setFullscreen] = useState<CameraConfig | null>(null);

  const activeCameras = data.cameras.filter((c) => c.active);

  const toggleActive = (id: number) => {
    setData((prev) => ({
      ...prev,
      cameras: prev.cameras.map((c) => c.id === id ? { ...c, active: !c.active } : c),
    }));
  };

  const del = (id: number) => {
    setData((prev) => ({ ...prev, cameras: prev.cameras.filter((c) => c.id !== id) }));
    toast('Caméra supprimée', 'info');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flex: 1 }}>
          <Badge color="var(--green)" bg="var(--green-dim)" dot>{activeCameras.length} actives</Badge>
          <Badge color="var(--text-3)" bg="var(--ink-3)">{data.cameras.length} caméras</Badge>
        </div>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Ajouter une caméra</Btn>
      </div>

      {data.cameras.length === 0 ? (
        <Card><Empty icon={<Video size={40} />} title="Aucune caméra" subtitle="Ajoutez une caméra webcam ou IP pour surveiller votre garage." action={<Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Ajouter</Btn>} /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 16 }}>
          {data.cameras.map((cam, i) => (
            <CameraFeed key={cam.id} cam={cam} index={i} onToggle={toggleActive} onDelete={del} onFullscreen={() => setFullscreen(cam)} />
          ))}
        </div>
      )}

      <AddCameraModal open={showAdd} onClose={() => setShowAdd(false)} />
      <FullscreenView cam={fullscreen} onClose={() => setFullscreen(null)} />
    </div>
  );
}

function CameraFeed({ cam, index, onToggle, onDelete, onFullscreen }: {
  cam: CameraConfig;
  index: number;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onFullscreen: () => void;
}) {
  const [streamError, setStreamError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (cam.type !== 'webcam' || !cam.active) return;

    let cancelled = false;
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setStreamError(true));

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cam.type, cam.active]);

  return (
    <Card style={{ animation: `fadeInUp 0.4s ${index * 0.06}s both`, padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--wire)' }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: cam.active ? 'var(--green-dim)' : 'var(--ink-3)', color: cam.active ? 'var(--green)' : 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <VideoIcon size={16} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{cam.nom}</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{cam.zone} — {cam.type === 'webcam' ? 'Webcam locale' : 'Caméra IP'}</div>
        </div>
        {cam.active && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--red)', fontWeight: 700 }}>
            <Circle size={8} style={{ animation: 'pulseDot 1.5s infinite' }} /> LIVE
          </span>
        )}
      </div>

      <div style={{ position: 'relative', background: '#000', aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {cam.active ? (
          cam.type === 'webcam' ? (
            streamError ? (
              <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: 20 }}>
                <VideoOff size={28} style={{ margin: '0 auto 8px' }} />
                <div style={{ fontSize: 12 }}>Caméra inaccessible. Vérifiez les permissions.</div>
              </div>
            ) : (
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )
          ) : (
            <IPCameraView url={cam.url} />
          )
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: 20 }}>
            <VideoOff size={28} style={{ margin: '0 auto 8px' }} />
            <div style={{ fontSize: 12 }}>Caméra désactivée</div>
          </div>
        )}
        {cam.active && (
          <button onClick={onFullscreen} style={{ position: 'absolute', top: 8, right: 8, padding: '6px', borderRadius: 6, background: 'rgba(0,0,0,0.5)', color: 'var(--text)', opacity: '0.7', transition: 'opacity 0.15s' }} onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }} onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.7'; }}>
            <Maximize2 size={14} />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, padding: '10px 14px' }}>
        <Btn size="sm" variant={cam.active ? 'ghost' : 'subtle'} onClick={() => onToggle(cam.id)} icon={<Settings size={13} />}>
          {cam.active ? 'Désactiver' : 'Activer'}
        </Btn>
        <Btn size="sm" variant="subtle" onClick={() => onDelete(cam.id)} icon={<Trash2 size={13} />} style={{ color: 'var(--red)', marginLeft: 'auto' }}>
          Supprimer
        </Btn>
      </div>
    </Card>
  );
}

function IPCameraView({ url }: { url: string }) {
  const [error, setError] = useState(false);

  if (!url) {
    return (
      <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: 20 }}>
        <VideoOff size={28} style={{ margin: '0 auto 8px' }} />
        <div style={{ fontSize: 12 }}>Aucune URL configurée</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: 20 }}>
        <VideoOff size={28} style={{ margin: '0 auto 8px' }} />
        <div style={{ fontSize: 12 }}>Flux inaccessible. Caméra IP hors ligne.</div>
      </div>
    );
  }

  // MJPEG streams can be displayed directly via img tag
  return (
    <img
      src={url}
      alt="Caméra IP"
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      onError={() => setError(true)}
    />
  );
}

function FullscreenView({ cam, onClose }: { cam: CameraConfig | null; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!cam || cam.type !== 'webcam') return;
    let cancelled = false;
    navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cam]);

  if (!cam) return null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeInUp 0.2s' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 900, animation: 'fadeInUp 0.3s cubic-bezier(0.16,1,0.3,1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h2 className="cond" style={{ fontSize: 22, fontWeight: 600, margin: 0, color: '#fff' }}>{cam.nom}</h2>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', margin: '2px 0 0' }}>{cam.zone}</p>
          </div>
          <button onClick={onClose} style={{ color: 'rgba(255,255,255,0.7)' }}><X size={22} /></button>
        </div>
        <div style={{ borderRadius: 14, overflow: 'hidden', background: '#000', aspectRatio: '16/9' }}>
          {cam.type === 'webcam' ? (
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <img src={cam.url} alt={cam.nom} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          )}
        </div>
      </div>
    </div>
  );
}

function AddCameraModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ nom: '', zone: '', url: '', type: 'webcam' as 'webcam' | 'ip' });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.nom) { toast('Nom requis', 'error'); return; }
    const newId = Math.max(0, ...data.cameras.map((c) => c.id)) + 1;
    const cam: CameraConfig = {
      id: newId,
      nom: form.nom,
      zone: form.zone || '—',
      url: form.url,
      type: form.type,
      active: true,
    };
    setData((prev) => ({ ...prev, cameras: [...prev.cameras, cam] }));
    toast('Caméra ajoutée');
    onClose();
    setForm({ nom: '', zone: '', url: '', type: 'webcam' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Ajouter une caméra" subtitle="Webcam locale ou caméra IP (MJPEG)" icon={<Video size={18} />} footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Ajouter</Btn></>}>
      <Input label="Nom de la caméra" value={form.nom} onChange={(v) => set('nom', v)} required placeholder="Ex: Atelier principal" />
      <Input label="Zone / emplacement" value={form.zone} onChange={(v) => set('zone', v)} placeholder="Ex: Hall réparation" />
      <Select label="Type" value={form.type} onChange={(v) => set('type', v)} options={[{ value: 'webcam', label: 'Webcam locale (USB/caméra du poste)' }, { value: 'ip', label: 'Caméra IP (flux réseau MJPEG)' }]} />
      {form.type === 'ip' && (
        <Input label="URL du flux" value={form.url} onChange={(v) => set('url', v)} placeholder="http://192.168.1.100:8080/video" mono />
      )}
      {form.type === 'webcam' && (
        <div style={{ padding: '12px 14px', background: 'var(--amber-dim)', borderRadius: 10, fontSize: 12, color: 'var(--amber)', marginTop: 4 }}>
          La caméra locale du poste sera utilisée. Le navigateur demandera l'autorisation d'accès à la caméra.
        </div>
      )}
    </Modal>
  );
}
