import Icon from './Icon';
import Modal from './Modal';

export default function OtherItemsModal({ items, title, onClose }) {
  return (
    <Modal open={items?.length > 0} onClose={onClose} labelledBy="other-items-title">
      <div className="modal-header">
        <div>
          <span className="modal-eyebrow">Detalhamento</span>
          <h2 id="other-items-title">{title}</h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><Icon name="close" size={20} /></button>
      </div>
      <div className="modal-table-wrapper">
        <table className="modal-table">
          <thead><tr><th>Categoria</th><th>Quantidade</th></tr></thead>
          <tbody>{items?.map((item) => <tr key={item.label}><td>{item.label}</td><td className="num">{item.value}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="modal-footer"><span>{items?.length} categorias agrupadas</span><button className="btn btn-primary" type="button" onClick={onClose}>Fechar</button></div>
    </Modal>
  );
}
