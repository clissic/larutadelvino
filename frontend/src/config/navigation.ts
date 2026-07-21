export interface NavItem {
  path: string;
  label: string;
  icon: string;
  end?: boolean;
  adminOnly?: boolean;
  devOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { path: '/productos', label: 'Productos', icon: 'bi-box-seam' },
  { path: '/clientes', label: 'Clientes', icon: 'bi-people' },
  { path: '/proveedores', label: 'Proveedores', icon: 'bi-building' },
  { path: '/compras', label: 'Compras', icon: 'bi-cart-plus' },
  { path: '/notas-credito', label: 'Notas de crédito', icon: 'bi-file-earmark-minus' },
  { path: '/ventas', label: 'Ventas', icon: 'bi-receipt' },
  { path: '/stock', label: 'Stock', icon: 'bi-boxes' },
  { path: '/caja', label: 'Caja', icon: 'bi-safe' },
  { path: '/usuarios', label: 'Usuarios', icon: 'bi-person-gear', adminOnly: true },
  {
    path: '/desarrollador',
    label: 'Desarrollador',
    icon: 'bi-code-slash',
    devOnly: true,
  },
];
