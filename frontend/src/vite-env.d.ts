/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_IMPUESTOS_IVA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  bootstrap?: {
    Offcanvas: {
      getOrCreateInstance(element: Element): { hide(): void };
    };
    Popover: {
      getOrCreateInstance(
        element: Element,
        options?: { content?: string; trigger?: string; placement?: string },
      ): { dispose(): void };
    };
    Toast: {
      getOrCreateInstance(
        element: Element,
        options?: { delay?: number },
      ): { show(): void };
    };
  };
}
