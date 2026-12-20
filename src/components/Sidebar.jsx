import { useEffect, useState } from 'react';
import { useDashboard } from '../hooks/useDashboard';
import Icon from './Icon';
import Modal from './Modal';

const SECTIONS = [
  { id: 'visao-geral', label: 'Visão geral', icon: 'dashboard' },
  { id: 'evolucao', label: 'Evolução', icon: 'trend' },
  { id: 'distribuicao', label: 'Distribuição', icon: 'pie' },
  { id: 'protocolos', label: 'Protocolos', icon: 'list' },
  { id: 'triagem', label: 'Triagem', icon: 'bot', demo: true },
];

const SOURCE_LABELS = { live: 'Planilha Caderno de Entrada', cache: 'Cópia salva da última leitura', mock: 'Dados de exemplo' };

// Ativo = último bloco cujo topo já passou do cabeçalho fixo; no fim da página, o último bloco.
const headerOffset = () => (document.querySelector('.header')?.offsetHeight ?? 72) + 24;

function useActiveSection() {
  const [active, setActive] = useState(SECTIONS[0].id);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const offset = headerOffset();
      let current = SECTIONS[0].id;
      for (const section of SECTIONS) {
        const node = document.getElementById(section.id);
        if (node && node.getBoundingClientRect().top <= offset) current = section.id;
      }
      setActive(atBottom ? SECTIONS.at(-1).id : current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return active;
}

function SidebarContent({ active, onNavigate }) {
  const { protocolosFiltrados, source } = useDashboard();
  return (
    <>
      <div className="sidebar-brand">
        <div className="header-logo-icon"><Icon name="clipboard" size={22} /></div>
        <div>
          <div className="sidebar-title">Protocolos</div>
          <div className="header-subtitle">Caderno de Entrada 2026</div>
        </div>
      </div>
      <nav className="sidebar-nav" aria-label="Seções do painel">
        <ul>
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="sidebar-link" aria-current={active === section.id ? 'true' : undefined} onClick={onNavigate}>
                <Icon name={section.icon} />
                <span className="sidebar-link-label">{section.label}</span>
                {section.id === 'protocolos' && <span className="sidebar-count num">{protocolosFiltrados.length}</span>}
                {section.demo && <span className="sidebar-tag">demo</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sidebar-footer">
        <Icon name="database" size={16} />
        <div>
          <span>Fonte dos dados</span>
          <strong>{SOURCE_LABELS[source] || 'Carregando…'}</strong>
        </div>
      </div>
    </>
  );
}

// Fixa no computador; no celular abre como gaveta a partir do botão de menu do cabeçalho.
export default function Sidebar({ drawerOpen, onCloseDrawer }) {
  const active = useActiveSection();
  return (
    <>
      <aside className="sidebar">
        <SidebarContent active={active} />
      </aside>
      <Modal open={drawerOpen} onClose={onCloseDrawer} label="Menu do painel" className="drawer">
        <div className="drawer-header">
          <button className="modal-close" type="button" onClick={onCloseDrawer} aria-label="Fechar menu"><Icon name="close" size={20} /></button>
        </div>
        <SidebarContent active={active} onNavigate={onCloseDrawer} />
      </Modal>
    </>
  );
}
