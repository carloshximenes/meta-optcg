import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function closeOnBackdropClick(event) {
  const dialog = event.currentTarget;
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    dialog.close();
  }
}

function CardDialog({ src, name, onClose }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', closeOnBackdropClick);
      return () => dialog.removeEventListener('click', closeOnBackdropClick);
    }
  }, []);

  return createPortal(
    <dialog ref={ref} closedby="any" aria-label={`Carta ${name}`} onClose={onClose}
      className="card-zoom-dialog m-auto max-h-[95dvh] max-w-[95vw] overflow-auto rounded-box border border-line bg-sheet p-3 text-ink shadow-xl backdrop:bg-black/80">
      <div className="flex items-center justify-between gap-3 pb-2">
        <h1 className="text-ui font-semibold">{name}</h1>
        <form method="dialog">
          <button type="submit" autoFocus aria-label="Fechar ampliação" className="rounded-full px-3 py-1 text-data text-ink-2 hover:bg-sheet-2 hover:text-ink">Fechar</button>
        </form>
      </div>
      {failed ? <p role="status" className="p-6 text-data">Não foi possível carregar a imagem da carta.</p>
        : <img src={src} alt={name} onError={() => setFailed(true)} className="block max-h-[80dvh] max-w-full rounded-md object-contain" />}
    </dialog>,
    document.body,
  );
}

export function CardZoom({ src, name, code, className = '', children }) {
  const [preview, setPreview] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!preview) return;
    const hide = () => setPreview(null);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [preview]);

  function showPreview(event) {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(260, window.innerWidth - 16);
    const height = width * 838 / 600;
    const left = rect.right + 8 + width <= window.innerWidth ? rect.right + 8 : Math.max(8, rect.left - width - 8);
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8));
    setPreview({ left, top, width });
  }

  return (
    <>
      <button type="button" aria-label={`Ampliar carta ${name} (${code})`} className={className}
        onMouseEnter={showPreview} onMouseLeave={() => setPreview(null)}
        onClick={() => { setPreview(null); setOpen(true); }}>
        {children}
      </button>
      {preview && !open && createPortal(
        <img src={src} alt="" aria-hidden="true" onError={() => setPreview(null)}
          className="pointer-events-none fixed z-50 rounded-md border border-line shadow-xl"
          style={{ left: preview.left, top: preview.top, width: preview.width, maxHeight: 'calc(100vh - 16px)', objectFit: 'contain' }} />,
        document.body,
      )}
      {open && <CardDialog src={src} name={name} onClose={() => setOpen(false)} />}
    </>
  );
}
