import { useState } from 'react';
import {
  LayoutDashboard, CarFront, Stethoscope, Wrench, ListChecks, Clock,
  Gauge, Wallet, Euro, Bell, Users, FileText, Package, Wrench as Logo,
  Moon, Sun, LogOut, Menu, X, ChevronRight, Video, UserCog, Lock, Eye, EyeOff, ArrowLeft,
} from 'lucide-react';
import { useApp } from '../store';
import { NAV_ITEMS, PAGE_META, canAccessPage } from './nav';
import type { PageId } from '../types';

import type { LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, CarFront, Stethoscope, Wrench, ListChecks, Clock,
  Gauge, Wallet, Euro, Bell, Users, FileText, Package, Video, UserCog,
};

export function Sidebar() {
  const { page, setPage, theme, toggleTheme, activeTech, logoutTech } = useApp();
  const isAdmin = activeTech?.type === 'admin';
  const items = NAV_ITEMS.filter((n) => canAccessPage(n.id, isAdmin));
  const groups: string[] = [];
  items.forEach((n) => { if (n.group && !groups.includes(n.group)) groups.push(n.group); });

  return (
    <aside
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
        width: 'var(--sidebar-w)',
        background: 'var(--ink-2)',
        borderRight: '1px solid var(--wire)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 50,
      }}
    >
      <div
        style={{
          height: 'var(--topbar-h)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '0 18px',
          borderBottom: '1px solid var(--wire)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 9,
            background: 'linear-gradient(135deg, var(--amber) 0%, #d97706 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1a1206',
            flexShrink: 0,
            boxShadow: '0 4px 12px var(--amber-glow)',
          }}
        >
          <Logo size={18} />
        </div>
        <div>
          <div className="cond" style={{ fontSize: 17, fontWeight: 800, lineHeight: 1, color: 'var(--strong)' }}>
            CARTRACK
          </div>
          <div style={{ fontSize: 9, color: 'var(--text-3)', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 2 }}>
            Atelier Pro
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
        {groups.map((g) => (
          <div key={g} style={{ marginBottom: 6 }}>
            <div
              style={{
                fontSize: 9,
                fontWeight: 600,
                color: 'var(--dim)',
                textTransform: 'uppercase',
                letterSpacing: 1.4,
                padding: '10px 12px 6px',
              }}
            >
              {g}
            </div>
            {items.filter((n) => n.group === g).map((item) => {
              const Icon = ICONS[item.icon] || LayoutDashboard;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 9,
                    fontSize: 13,
                    fontWeight: active ? 600 : 400,
                    color: active ? 'var(--amber)' : 'var(--text-2)',
                    background: active ? 'var(--amber-dim)' : 'transparent',
                    marginBottom: 2,
                    transition: 'all 0.15s',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    if (!active) {
                      e.currentTarget.style.background = 'var(--ink-3)';
                      e.currentTarget.style.color = 'var(--text)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!active) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--text-2)';
                    }
                  }}
                >
                  {active && (
                    <span
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 3,
                        height: 20,
                        background: 'var(--amber)',
                        borderRadius: 99,
                      }}
                    />
                  )}
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div
        style={{
          padding: 12,
          borderTop: '1px solid var(--wire)',
          flexShrink: 0,
        }}
      >
        {activeTech && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 9,
              background: 'var(--ink-3)',
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'var(--amber-dim)',
                color: 'var(--amber)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {activeTech.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeTech.nom}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{activeTech.role}</div>
            </div>
            <button
              onClick={logoutTech}
              style={{ color: 'var(--text-3)' }}
              title="Déconnexion"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
        <button
          onClick={toggleTheme}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            width: '100%',
            padding: '9px 12px',
            borderRadius: 9,
            fontSize: 12,
            color: 'var(--text-2)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--ink-3)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
        </button>
      </div>
    </aside>
  );
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { page } = useApp();
  const meta = PAGE_META[page];
  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 'var(--sidebar-w)',
        right: 0,
        height: 'var(--topbar-h)',
        background: 'color-mix(in srgb, var(--ink-2) 85%, transparent)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--wire)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '0 24px',
        zIndex: 40,
      }}
    >
      <button
        onClick={onMenu}
        className="md-hide"
        style={{ color: 'var(--text-2)', display: 'none', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 9, background: 'var(--ink-3)' }}
      >
        <Menu size={20} />
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1
          className="cond"
          style={{ fontSize: 22, fontWeight: 600, margin: 0, lineHeight: 1, color: 'var(--strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {meta.title}
        </h1>
        <p style={{ fontSize: 11, color: 'var(--text-3)', margin: '2px 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {meta.subtitle}
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="mono" style={{ fontSize: 12, color: 'var(--text-3)' }}>
          {new Date().toLocaleDateString('fr-BE', { weekday: 'short', day: '2-digit', month: 'short' })}
        </div>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: 'var(--green-dim)',
            color: 'var(--green)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', animation: 'pulseDot 2s infinite' }} />
        </div>
      </div>
    </header>
  );
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { page, setPage, activeTech } = useApp();
  const isAdmin = activeTech?.type === 'admin';
  const items = NAV_ITEMS.filter((n) => canAccessPage(n.id, isAdmin));
  return (
    <>
      {open && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 60,
            animation: 'fadeInUp 0.2s',
          }}
        />
      )}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: '280px',
          background: 'var(--ink-2)',
          borderRight: '1px solid var(--wire)',
          zIndex: 70,
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.16,1,0.3,1)',
          overflowY: 'auto',
          paddingTop: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 16px 12px' }}>
          <button onClick={onClose} style={{ color: 'var(--text-3)' }}>
            <X size={20} />
          </button>
        </div>
        {items.map((item) => {
          const Icon = ICONS[item.icon] || LayoutDashboard;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { setPage(item.id); onClose(); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                width: '100%',
                padding: '11px 16px',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                color: active ? 'var(--amber)' : 'var(--text-2)',
                background: active ? 'var(--amber-dim)' : 'transparent',
                transition: 'all 0.15s',
              }}
            >
              <Icon size={17} />
              {item.label}
              {active && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function ProfileGate({ onLogin }: { onLogin: (id: number) => void }) {
  const { data, theme, toggleTheme } = useApp();
  const [selected, setSelected] = useState<number | null>(null);
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const selectedTech = data.techniciens.find((t) => t.id === selected) || null;

  const pick = (id: number) => {
    setSelected(id);
    setPassword('');
    setError('');
  };

  const back = () => {
    setSelected(null);
    setPassword('');
    setError('');
  };

  const submit = () => {
    if (!selectedTech) return;
    if (password !== selectedTech.motDePasse) {
      setError('Mot de passe incorrect.');
      return;
    }
    onLogin(selectedTech.id);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'var(--ink)',
      }}
    >
      <div style={{ position: 'fixed', top: 20, right: 20 }}>
        <button onClick={toggleTheme} style={{ color: 'var(--text-3)' }}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
      <div
        style={{
          width: '100%',
          maxWidth: 380,
          animation: 'fadeInUp 0.5s cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: 'linear-gradient(135deg, var(--amber) 0%, #d97706 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#1a1206',
              marginBottom: 16,
              boxShadow: '0 8px 24px var(--amber-glow)',
            }}
          >
            <Logo size={30} />
          </div>
          <h1 className="cond" style={{ fontSize: 32, fontWeight: 800, margin: 0, color: 'var(--strong)' }}>
            CARTRACK
          </h1>
          <p style={{ fontSize: 12, color: 'var(--text-3)', letterSpacing: 2, textTransform: 'uppercase', marginTop: 4 }}>
            Atelier Pro
          </p>
        </div>
        <div
          style={{
            background: 'var(--ink-2)',
            border: '1px solid var(--wire)',
            borderRadius: 16,
            padding: 24,
          }}
        >
          <p style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 14, fontWeight: 500 }}>
            {selectedTech ? 'Mot de passe' : 'Sélectionnez votre profil'}
          </p>

          {!selectedTech ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.techniciens.map((t) => (
                <button
                  key={t.id}
                  onClick={() => pick(t.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 11,
                    background: 'var(--ink)',
                    border: '1px solid var(--wire)',
                    transition: 'all 0.15s',
                    textAlign: 'left',
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: 'var(--ink-3)',
                      color: 'var(--text-2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      fontWeight: 700,
                      flexShrink: 0,
                      transition: 'all 0.15s',
                    }}
                  >
                    {t.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{t.nom}</span>
                      {t.type === 'admin' && (
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, padding: '2px 7px', borderRadius: 5, background: 'var(--amber-dim)', color: 'var(--amber)', border: '1px solid var(--amber)' }}>Admin</span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{t.role}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--amber-dim)', border: '1px solid var(--amber)', marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--amber)', color: '#1a1206', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                  {selectedTech.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{selectedTech.nom}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{selectedTech.role}</div>
                </div>
                <button onClick={back} title="Changer de profil" style={{ color: 'var(--text-2)' }}>
                  <ArrowLeft size={16} />
                </button>
              </div>

              <label style={{ display: 'block', marginBottom: 6 }}>
                <span style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: 500 }}>
                  Mot de passe
                </span>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    onKeyDown={(e) => e.key === 'Enter' && submit()}
                    autoFocus
                    placeholder="••••••••"
                    style={{ width: '100%', padding: '10px 42px', background: 'var(--ink)', border: `1px solid ${error ? 'var(--red)' : 'var(--wire)'}`, borderRadius: 10, fontSize: 14, color: 'var(--text)', outline: 'none' }}
                  />
                  <button type="button" onClick={() => setShowPwd((s) => !s)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}>
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>
              {error && <div style={{ fontSize: 12, color: 'var(--red)', marginTop: 4 }}>{error}</div>}
            </div>
          )}

          <button
            onClick={() => (selectedTech ? submit() : undefined)}
            disabled={!selectedTech}
            style={{
              width: '100%',
              marginTop: 18,
              padding: '12px',
              borderRadius: 11,
              background: 'var(--amber)',
              color: '#1a1206',
              fontSize: 14,
              fontWeight: 700,
              transition: 'all 0.18s',
              cursor: selectedTech ? 'pointer' : 'not-allowed',
              opacity: selectedTech ? 1 : 0.4,
            }}
            onMouseEnter={(e) => { if (selectedTech) e.currentTarget.style.filter = 'brightness(1.1)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
          >
            Accéder à l'atelier
          </button>
        </div>
      </div>
    </div>
  );
}
