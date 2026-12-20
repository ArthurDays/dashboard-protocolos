import { useEffect, useRef, useState } from 'react';

// <dialog> nativo: Esc fecha, o foco fica preso dentro e volta ao botão que abriu.
export default function Modal({ open, onClose, labelledBy, label, className = '', children }) {
  const ref = useRef(null);
  // O conteúdo fica na tela até o <dialog> fechar de fato, para a animação de saída ter o que mostrar.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);

  useEffect(() => {
    const dialog = ref.current;
    if (open) {
      dialog.classList.remove('is-closing');
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open) return;
    dialog.classList.add('is-closing');
    // Espera a animação de saída que a classe tiver; sem nenhuma, fecha na hora. Reabrir no meio cancela.
    Promise.all(dialog.getAnimations().map((animation) => animation.finished)).then(() => {
      if (!dialog.classList.contains('is-closing')) return;
      dialog.classList.remove('is-closing');
      dialog.close();
    }, () => {});
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`modal-card ${className}`}
      aria-labelledby={labelledBy}
      aria-label={label}
      // Esc passa pelo mesmo caminho do botão de fechar, então também anima.
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClose={() => { setShown(false); onClose(); }}
      // Clique no fundo escurecido: o alvo é o próprio <dialog>, nunca o conteúdo.
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      {shown && children}
    </dialog>
  );
}
