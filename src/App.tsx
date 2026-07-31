import { useState, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './store';
import { Sidebar, Topbar, MobileNav, ProfileGate } from './components/Layout';
import { Toasts } from './components/Toasts';
import { canAccessPage } from './components/nav';
import type { PageId } from './types';

// Chargement paresseux de chaque page : au démarrage, l'app ne télécharge plus
// tout le code de toutes les pages (dont les grosses librairies PDF utilisées
// uniquement par Devis/Salaire) avant même l'écran de connexion. Chaque page
// n'est chargée que lorsqu'on y navigue, ce qui rend le démarrage bien plus rapide.
const DashboardPage = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.DashboardPage })));
const FluxPage = lazy(() => import('./pages/Flux').then((m) => ({ default: m.FluxPage })));
const CamerasPage = lazy(() => import('./pages/Cameras').then((m) => ({ default: m.CamerasPage })));
const DiagnosticPage = lazy(() => import('./pages/Diagnostic').then((m) => ({ default: m.DiagnosticPage })));
const InterventionsPage = lazy(() => import('./pages/Interventions').then((m) => ({ default: m.InterventionsPage })));
const TachesPage = lazy(() => import('./pages/Taches').then((m) => ({ default: m.TachesPage })));
const PointagePage = lazy(() => import('./pages/Pointage').then((m) => ({ default: m.PointagePage })));
const PerformancePage = lazy(() => import('./pages/Performance').then((m) => ({ default: m.PerformancePage })));
const SalairePage = lazy(() => import('./pages/Salaire').then((m) => ({ default: m.SalairePage })));
const FinancesPage = lazy(() => import('./pages/Finances').then((m) => ({ default: m.FinancesPage })));
const AlertesPage = lazy(() => import('./pages/Alertes').then((m) => ({ default: m.AlertesPage })));
const ClientsPage = lazy(() => import('./pages/Clients').then((m) => ({ default: m.ClientsPage })));
const DevisPage = lazy(() => import('./pages/Devis').then((m) => ({ default: m.DevisPage })));
const StockPage = lazy(() => import('./pages/Stock').then((m) => ({ default: m.StockPage })));
const ComptesPage = lazy(() => import('./pages/Comptes').then((m) => ({ default: m.ComptesPage })));

const PAGES: Record<PageId, React.ComponentType> = {
  dashboard: DashboardPage,
  flux: FluxPage,
  cameras: CamerasPage,
  diagnostic: DiagnosticPage,
  interventions: InterventionsPage,
  taches: TachesPage,
  pointage: PointagePage,
  performance: PerformancePage,
  salaire: SalairePage,
  finances: FinancesPage,
  alertes: AlertesPage,
  clients: ClientsPage,
  devis: DevisPage,
  stock: StockPage,
  comptes: ComptesPage,
};

function PageLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 0', color: 'var(--text-3)', fontSize: 13 }}>
      Chargement...
    </div>
  );
}

function Shell() {
  const { activeTech, loginTech, page, setPage } = useApp();
  const [mobileNav, setMobileNav] = useState(false);

  if (!activeTech) {
    return (
      <>
        <ProfileGate onLogin={loginTech} />
        <Toasts />
      </>
    );
  }

  const isAdmin = activeTech.type === 'admin';
  if (!canAccessPage(page, isAdmin)) {
    // Un mécano n'a accès qu'à son périmètre : entrée véhicule/scan, tâches, pointage, diagnostic.
    setPage(isAdmin ? 'dashboard' : 'flux');
    return null;
  }

  const Page = PAGES[page];

  return (
    <>
      <Sidebar />
      <Topbar onMenu={() => setMobileNav(true)} />
      <MobileNav open={mobileNav} onClose={() => setMobileNav(false)} />
      <main
        className="main-content"
        style={{
          marginLeft: 'var(--sidebar-w)',
          paddingTop: 'calc(var(--topbar-h) + 24px)',
          paddingBottom: 32,
          minHeight: '100vh',
        }}
      >
        <div className="main-inner" style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
          <Suspense fallback={<PageLoading />}>
            <Page />
          </Suspense>
        </div>
      </main>
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
