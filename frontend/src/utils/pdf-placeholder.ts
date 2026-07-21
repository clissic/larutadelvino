const TOAST_CONTAINER_ID = 'app-toast-container';

const DOCUMENTO_LABELS: Record<string, string> = {
  venta: 'venta',
  compra: 'compra',
  cobranza: 'cobranza',
  'nota-credito': 'nota de crédito',
};

function ensureToastContainer(): HTMLElement {
  let container = document.getElementById(TOAST_CONTAINER_ID);

  if (!container) {
    container = document.createElement('div');
    container.id = TOAST_CONTAINER_ID;
    container.className =
      'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '1090';
    document.body.appendChild(container);
  }

  return container;
}

function showToast(message: string, variant: 'info' | 'warning' = 'info') {
  const container = ensureToastContainer();
  const toastId = `toast-${crypto.randomUUID()}`;

  const toast = document.createElement('div');
  toast.id = toastId;
  toast.className = `toast align-items-center text-bg-${variant} border-0`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('aria-live', 'assertive');
  toast.setAttribute('aria-atomic', 'true');
  toast.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
    </div>
  `;

  container.appendChild(toast);

  const Toast = window.bootstrap?.Toast;
  if (Toast) {
    const instance = Toast.getOrCreateInstance(toast, { delay: 4000 });
    toast.addEventListener('hidden.bs.toast', () => toast.remove());
    instance.show();
  } else {
    setTimeout(() => toast.remove(), 4000);
  }
}

export function solicitarPdf(documento: string, estado?: string): void {
  const label = DOCUMENTO_LABELS[documento] ?? documento;
  const estadoTexto = estado ? ` (${estado})` : '';
  showToast(
    `La descarga de PDF para ${label}${estadoTexto} estará disponible próximamente.`,
    'info',
  );
}
