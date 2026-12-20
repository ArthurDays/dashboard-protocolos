import { useDashboard } from '../hooks/useDashboard';
import Icon from './Icon';

export default function ErrorScreen() {
  const { errorMessage, errorColumn, refresh } = useDashboard();

  return (
    <div className="error-screen">
      <div className="error-icon"><Icon name="alert" size={56} /></div>
      <h1 className="error-title">A planilha mudou de formato</h1>
      <p className="error-message">
        {errorColumn ? (
          <>
            A coluna <span className="error-column-name">{errorColumn}</span> não
            foi encontrada na planilha. Verifique se o nome foi alterado
            acidentalmente no Caderno de Entrada.
          </>
        ) : (
          errorMessage
        )}
      </p>
      <button className="btn btn-primary" onClick={refresh}>
        <Icon name="refresh" size={16} />
        Tentar de novo
      </button>
    </div>
  );
}
