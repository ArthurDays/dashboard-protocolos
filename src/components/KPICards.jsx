import { useEffect, useRef, useState } from 'react';
import { useKPIs } from '../hooks/useKPIs';
import Icon from './Icon';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function AnimatedNumber({ value, duration = 800 }) {
  const [display, setDisplay] = useState(value);
  const ref = useRef(null);

  useEffect(() => {
    const target = Number(value);
    if (Number.isNaN(target) || prefersReducedMotion()) {
      setDisplay(value);
      return undefined;
    }
    const startTime = performance.now();
    function animate(currentTime) {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setDisplay(Math.round((1 - Math.pow(1 - progress, 3)) * target));
      if (progress < 1) ref.current = requestAnimationFrame(animate);
    }
    ref.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(ref.current);
  }, [value, duration]);

  return <>{display}</>;
}

function Delta({ value }) {
  if (value === null) return <span>protocolos no período</span>;
  const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  const sign = value > 0 ? '+' : '';
  // Subir ou descer não é bom nem ruim por si: a cor fica neutra e o texto diz a direção.
  return <span className={`kpi-delta kpi-delta-${direction}`}>{sign}{value}% sobre o período anterior</span>;
}

export default function KPICards() {
  const { totalGeral, mediaDiaria, comparativo, variacao } = useKPIs();

  return (
    <div className="kpi-row" id="visao-geral">
      <section className="glass-card kpi-card" aria-labelledby="kpi-total">
        <div className="kpi-header">
          <h2 className="kpi-label" id="kpi-total">Total no período</h2>
          <div className="kpi-icon"><Icon name="file" size={20} /></div>
        </div>
        <div className="kpi-value"><AnimatedNumber value={totalGeral} /></div>
        <div className="kpi-footer"><Delta value={variacao} /></div>
      </section>

      <section className="glass-card kpi-card" aria-labelledby="kpi-media">
        <div className="kpi-header">
          <h2 className="kpi-label" id="kpi-media">Média diária</h2>
          <div className="kpi-icon"><Icon name="calendar" size={20} /></div>
        </div>
        <div className="kpi-value">{mediaDiaria}</div>
        <div className="kpi-footer"><span>entradas por dia útil</span></div>
      </section>

      <section className="glass-card kpi-card" aria-labelledby="kpi-canais">
        <div className="kpi-header">
          <h2 className="kpi-label" id="kpi-canais">Digital vs Físico</h2>
          <div className="kpi-icon"><Icon name="arrows" size={20} /></div>
        </div>
        <div className="kpi-comparison">
          <div className="kpi-comp-item">
            <span className="kpi-comp-label">Digital</span>
            <span className="kpi-comp-value"><AnimatedNumber value={comparativo.digital} /></span>
            <div className="kpi-comp-bar"><div className="kpi-comp-bar-fill digital" style={{ width: `${comparativo.digitalPct}%` }} /></div>
            <span className="kpi-footer">{comparativo.digitalPct}%</span>
          </div>
          <div className="kpi-comp-item">
            <span className="kpi-comp-label">Físico</span>
            <span className="kpi-comp-value"><AnimatedNumber value={comparativo.fisico} /></span>
            <div className="kpi-comp-bar"><div className="kpi-comp-bar-fill fisico" style={{ width: `${comparativo.fisicoPct}%` }} /></div>
            <span className="kpi-footer">{comparativo.fisicoPct}%</span>
          </div>
        </div>
        {comparativo.outros > 0 && <div className="kpi-footer">{comparativo.outros} em outros canais</div>}
      </section>
    </div>
  );
}
