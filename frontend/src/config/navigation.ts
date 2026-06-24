export interface NavItem {
  path: string;
  label: string;
  icon: string;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { path: '/productos', label: 'Productos', icon: 'bi-box-seam' },
  { path: '/clientes', label: 'Clientes', icon: 'bi-people' },
  { path: '/proveedores', label: 'Proveedores', icon: 'bi-building' },
  { path: '/compras', label: 'Compras', icon: 'bi-cart-plus' },
  { path: '/ventas', label: 'Ventas', icon: 'bi-receipt' },
  { path: '/stock', label: 'Stock', icon: 'bi-boxes' },
  { path: '/cobranzas', label: 'Cobranzas', icon: 'bi-cash-coin' },
  { path: '/usuarios', label: 'Usuarios', icon: 'bi-person-gear' },
];
