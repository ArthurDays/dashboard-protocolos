import { useState } from 'react';
import { DashboardProvider } from './context/DashboardContext';
import { useDashboard } from './hooks/useDashboard';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import KPICards from './components/KPICards';
import VolumeChart from './components/VolumeChart';
import BreakdownCharts from './components/BreakdownCharts';
import RecentTable from './components/RecentTable';
import TriageCenter from './components/TriageCenter';
import ErrorScreen from './components/ErrorScreen';
import Sidebar from './components/Sidebar';
import './App.css';

function DashboardContent() {
  const { status, errorType, isRefreshing } = useDashboard();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Loading state
  if (status === 'loading' && isRefreshing) {
    return (
      <div className="loading-screen" role="status">
        <div className="loading-spinner" aria-hidden="true" />
        <p className="loading-text">Carregando dados do Caderno de Entrada…</p>
      </div>
    );
  }

  // Structural error (EC02)
  if (errorType === 'structure') {
    return (
      <>
        <Header />
        <ErrorScreen />
      </>
    );
  }

  // A triagem é uma demonstração com números simulados: fica depois dos dados reais.
  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Sidebar drawerOpen={drawerOpen} onCloseDrawer={() => setDrawerOpen(false)} />
      <div className="app-column">
        <Header onOpenMenu={() => setDrawerOpen(true)} />
        <FilterBar />
        <main className="main-content" id="conteudo" tabIndex={-1}>
          <KPICards />
          <VolumeChart />
          <BreakdownCharts />
          <RecentTable />
          <TriageCenter />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  );
}
