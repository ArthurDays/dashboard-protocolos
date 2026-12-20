import { useDashboard } from '../hooks/useDashboard';
import Icon from './Icon';

export default function Header({ onOpenMenu }) {
  const { status, lastSync, isRefreshing, refresh, errorMessage } = useDashboard();

  const syncLabel = lastSync
    ? new Date(lastSync).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  const dotClass = [
    'sync-dot',
    status === 'stale' && 'stale',
    status === 'error' && 'error',
    isRefreshing && 'loading',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="header-left">
            {onOpenMenu && (
              <button className="btn btn-ghost menu-button" type="button" onClick={onOpenMenu} aria-label="Abrir menu" aria-haspopup="dialog">
                <Icon name="menu" size={20} />
              </button>
            )}
            <div className="header-logo">
              <div className="header-logo-icon"><Icon name="clipboard" size={22} /></div>
              <div>
                <h1 className="header-title">Painel de Protocolos</h1>
                <div className="header-subtitle">Caderno de Entrada 2026</div>
              </div>
            </div>
          </div>

          <div className="header-right">
            <div className="sync-status" role="status" aria-live="polite">
              <span className={dotClass} aria-hidden="true" />
              <span>
                {status === 'stale'
                  ? 'Dados do cache'
                  : status === 'error'
                  ? 'Offline'
                  : isRefreshing
                  ? 'Atualizando…'
                  : `Sincronizado às ${syncLabel}`}
              </span>
            </div>

            <button
              className="btn btn-primary"
              onClick={refresh}
              disabled={isRefreshing}
              >
              {isRefreshing ? (
                <>
                  <span className="spinner spinner-sm" aria-hidden="true" />
                  Atualizando…
                </>
              ) : (
                <>
                  <Icon name="refresh" size={16} />
                  Atualizar agora
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* EC01: Banner de dados desatualizados */}
      {status === 'stale' && errorMessage && (
        <div className="stale-banner-container">
          <div className="banner banner-warning" role="alert">
            <span className="banner-icon"><Icon name="alert" /></span>
            <span className="banner-text">
              Aviso: {errorMessage}
            </span>
            <button className="btn btn-ghost banner-action" onClick={refresh}>
              Tentar de novo
            </button>
          </div>
        </div>
      )}
    </>
  );
}
