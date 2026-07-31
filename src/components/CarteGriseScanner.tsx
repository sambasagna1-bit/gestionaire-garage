import { useState, useRef, useCallback } from 'react';
import { FileText, Upload, Camera, Loader2, Check, X, ScanText, ImageIcon, RotateCw, CheckCircle2 } from 'lucide-react';
import { Modal } from './Modal';
import { Btn } from './ui';
import { parseCarteGrise, type CarteGriseData } from '../utils/ocrParser';

interface CarteGriseScannerProps {
  open: boolean;
  onClose: () => void;
  onParsed: (data: CarteGriseData) => void;
}

type Phase = 'idle' | 'processing' | 'review' | 'error';

export function CarteGriseScanner({ open, onClose, onParsed }: CarteGriseScannerProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
  const [parsedData, setParsedData] = useState<CarteGriseData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setPhase('idle');
    setProgress(0);
    setPreviewUrl('');
    setParsedData(null);
    setErrorMsg('');
  }, []);

  const handleClose = () => {
    reset();
    onClose();
  };

  const processImage = useCallback(async (file: File) => {
    setPhase('processing');
    setProgress(0);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    try {
      // Dynamically import Tesseract to keep initial bundle smaller
      const Tesseract = await import('tesseract.js');

      const result = await Tesseract.recognize(file, 'fra+eng', {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round(m.progress * 100));
          }
        },
      });

      const rawText = result.data.text;
      const parsed = parseCarteGrise(rawText);

      if (parsed.confidence < 0.15) {
        setErrorMsg('Le document n\'a pas pu être reconnu comme une carte grise. Assurez-vous que la photo est nette et bien cadrée.');
        setPhase('error');
        return;
      }

      setParsedData(parsed);
      setPhase('review');
    } catch {
      setErrorMsg('Erreur lors de l\'analyse OCR. Vérifiez que l\'image est lisible.');
      setPhase('error');
    }
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) processImage(file);
  };

  const onCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
  };

  const acceptData = () => {
    if (parsedData) {
      onParsed(parsedData);
      handleClose();
    }
  };

  const retry = () => {
    URL.revokeObjectURL(previewUrl);
    reset();
  };

  const fields: { label: string; value: string; key: keyof CarteGriseData }[] = parsedData ? [
    { label: 'Immatriculation', value: parsedData.immat, key: 'immat' },
    { label: 'Châssis (VIN)', value: parsedData.chassis, key: 'chassis' },
    { label: 'Marque', value: parsedData.marque, key: 'marque' },
    { label: 'Modèle', value: parsedData.model, key: 'model' },
    { label: 'Année', value: parsedData.annee, key: 'annee' },
    { label: 'Kilométrage', value: parsedData.km, key: 'km' },
    { label: 'Carburant', value: parsedData.carb, key: 'carb' },
    { label: 'Boîte', value: parsedData.bvt, key: 'bvt' },
    { label: 'Puissance', value: parsedData.puissance ? `${parsedData.puissance} kW` : '', key: 'puissance' },
    { label: 'Cylindrée', value: parsedData.cylindree ? `${parsedData.cylindree} cc` : '', key: 'cylindree' },
    { label: 'Couleur', value: parsedData.couleur, key: 'couleur' },
    { label: 'Prénom titulaire', value: parsedData.prenom, key: 'prenom' },
    { label: 'Nom titulaire', value: parsedData.nom, key: 'nom' },
  ] : [];

  const foundFields = fields.filter((f) => f.value).length;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Scanner carte grise"
      subtitle="Prenez en photo la carte grise pour remplir automatiquement"
      icon={<ScanText size={18} />}
      wide
      footer={
        phase === 'review' ? (
          <>
            <Btn variant="ghost" onClick={retry} icon={<RotateCw size={16} />}>Re-scanner</Btn>
            <Btn onClick={acceptData} icon={<Check size={16} />}>Remplir le formulaire</Btn>
          </>
        ) : phase === 'error' ? (
          <Btn variant="ghost" onClick={retry} icon={<RotateCw size={16} />}>Réessayer</Btn>
        ) : undefined
      }
    >
      {/* IDLE: Upload zone */}
      {phase === 'idle' && (
        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          style={{
            border: '2px dashed var(--wire-2)',
            borderRadius: 14,
            padding: '40px 24px',
            textAlign: 'center',
            transition: 'all 0.2s',
            cursor: 'pointer',
          }}
          onClick={() => fileInputRef.current?.click()}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--amber)'; e.currentTarget.style.background = 'var(--amber-dim)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--wire-2)'; e.currentTarget.style.background = 'transparent'; }}
        >
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <FileText size={30} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Déposez la photo de la carte grise ici
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 20 }}>
            ou choisissez une option ci-dessous
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Btn variant="ghost" icon={<Upload size={15} />} onClick={() => fileInputRef.current?.click()}>
              Importer un fichier
            </Btn>
            <Btn icon={<Camera size={15} />} onClick={() => document.getElementById('cg-camera-input')?.click()}>
              Prendre une photo
            </Btn>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileSelect} style={{ display: 'none' }} />
          <input id="cg-camera-input" type="file" accept="image/*" capture="environment" onChange={onCameraCapture} style={{ display: 'none' }} />
          <div style={{ marginTop: 18, fontSize: 11, color: 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ImageIcon size={12} /> JPG, PNG, HEIC — L'analyse se fait directement sur votre appareil
          </div>
        </div>
      )}

      {/* PROCESSING: OCR in progress */}
      {phase === 'processing' && (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          {previewUrl && (
            <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', marginBottom: 20, maxWidth: 400, margin: '0 auto 20px' }}>
              <img src={previewUrl} alt="Carte grise" style={{ width: '100%', display: 'block' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Loader2 size={32} style={{ color: '#fff', animation: 'spin 1s linear infinite' }} />
              </div>
            </div>
          )}
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Analyse de la carte grise en cours...
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16 }}>
            Extraction du texte via reconnaissance optique de caractères (OCR)
          </div>
          <div style={{ maxWidth: 320, margin: '0 auto' }}>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--ink-3)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: 'var(--amber)', borderRadius: 3, transition: 'width 0.3s' }} />
            </div>
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber)', marginTop: 8 }}>{progress}%</div>
          </div>
        </div>
      )}

      {/* REVIEW: Show parsed fields */}
      {phase === 'review' && parsedData && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--green-dim)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{foundFields} champ(s) détecté(s)</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
                Confiance: {Math.round(parsedData.confidence * 100)}% — Vérifiez avant de remplir
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 16, marginBottom: 16 }}>
            {previewUrl && (
              <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--wire)' }}>
                <img src={previewUrl} alt="Carte grise" style={{ width: '100%', display: 'block' }} />
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', alignContent: 'start' }}>
              {fields.map((f) => (
                <div key={f.key} style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: f.value ? 'var(--green-dim)' : 'var(--ink)',
                  border: `1px solid ${f.value ? 'var(--green)' : 'var(--wire)'}`,
                }}>
                  <div style={{ fontSize: 9, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>
                    {f.label}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: f.value ? 'var(--text)' : 'var(--text-3)' }} className={f.key === 'immat' || f.key === 'chassis' || f.key === 'km' ? 'mono' : ''}>
                    {f.value || '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding: '10px 14px', background: 'var(--amber-dim)', borderRadius: 10, fontSize: 11, color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ImageIcon size={14} />
            Les champs détectés rempliront le formulaire. Vous pourrez corriger les valeurs manuellement.
          </div>
        </div>
      )}

      {/* ERROR */}
      {phase === 'error' && (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--red-dim)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <X size={28} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>Analyse impossible</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', maxWidth: 380, margin: '0 auto' }}>{errorMsg}</div>
        </div>
      )}
    </Modal>
  );
}
