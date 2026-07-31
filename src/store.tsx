import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { AppData, Theme, PageId, Technicien } from './types';
import { defaultData } from './data';

const DATA_KEY = 'cartrack_data_v2';
const THEME_KEY = 'cartrack_theme_v2';
const TECH_KEY = 'cartrack_tech_v2';

interface Toast {
  id: number;
  msg: string;
  type: 'success' | 'error' | 'info';
}

interface Ctx {
  data: AppData;
  setData: (updater: AppData | ((prev: AppData) => AppData)) => void;
  theme: Theme;
  toggleTheme: () => void;
  activeTech: Technicien | null;
  loginTech: (id: number) => void;
  logoutTech: () => void;
  page: PageId;
  setPage: (p: PageId) => void;
  toasts: Toast[];
  toast: (msg: string, type?: Toast['type']) => void;
  dismissToast: (id: number) => void;
}

const AppCtx = createContext<Ctx | null>(null);

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      const merged = { ...defaultData, ...parsed };
      // Migration douce : les comptes créés avant l'ajout du mot de passe en reçoivent un par défaut.
      merged.techniciens = (merged.techniciens || []).map((t) => ({
        ...t,
        motDePasse: t.motDePasse || 'cartrack123',
      }));
      // Migration douce : fusionne les paramètres de salaire pour que les nouveaux champs
      // (ex: prime de performance) reçoivent une valeur par défaut sur les données existantes.
      merged.salarySettings = { ...defaultData.salarySettings, ...(parsed.salarySettings || {}) };
      return merged;
    }
  } catch {}
  return defaultData;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<AppData>(loadData);
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(THEME_KEY) as Theme) || 'dark'
  );
  const [activeTechId, setActiveTechId] = useState<number | null>(() => {
    const raw = localStorage.getItem(TECH_KEY);
    return raw ? Number(raw) : null;
  });
  const [page, setPage] = useState<PageId>('dashboard');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Persistance différée : on évite de sérialiser/écrire tout l'objet `data` en
  // localStorage de façon synchrone à chaque changement d'état (ce qui saccadait
  // l'interface sur les jeux de données volumineux). On regroupe les écritures
  // rapprochées en un seul write, ~250ms après la dernière modification.
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    }, 250);
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, [data]);

  useEffect(() => {
    const flush = () => localStorage.setItem(DATA_KEY, JSON.stringify(data));
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, [data]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-bg', theme === 'dark' ? 'dark' : 'light');
  }, [theme]);

  useEffect(() => {
    if (activeTechId != null) localStorage.setItem(TECH_KEY, String(activeTechId));
    else localStorage.removeItem(TECH_KEY);
  }, [activeTechId]);

  const setData = useCallback(
    (updater: AppData | ((prev: AppData) => AppData)) => {
      setDataState(updater);
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const loginTech = useCallback((id: number) => setActiveTechId(id), []);
  const logoutTech = useCallback(() => setActiveTechId(null), []);

  const toast = useCallback((msg: string, type: Toast['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback(
    (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)),
    []
  );

  const activeTech = useMemo(
    () => data.techniciens.find((t) => t.id === activeTechId) || null,
    [data.techniciens, activeTechId]
  );

  // Le contexte n'est mémorisé qu'une fois par changement réel d'une de ses valeurs.
  // Avant ce correctif, un nouvel objet `value` était recréé à CHAQUE rendu du
  // Provider (ex: toast qui apparaît/disparaît toutes les 3.5s, saisie clavier
  // ailleurs dans l'app...), ce qui forçait TOUS les composants consommant
  // useApp() à se re-render en cascade — la cause principale du manque de
  // fluidité ressenti dans l'app.
  const value: Ctx = useMemo(
    () => ({
      data,
      setData,
      theme,
      toggleTheme,
      activeTech,
      loginTech,
      logoutTech,
      page,
      setPage,
      toasts,
      toast,
      dismissToast,
    }),
    [data, setData, theme, toggleTheme, activeTech, loginTech, logoutTech, page, toasts, toast, dismissToast]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
