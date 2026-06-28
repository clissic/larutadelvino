export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
  impuestosIva: Number(import.meta.env.VITE_IMPUESTOS_IVA ?? '22'),
} as const;
