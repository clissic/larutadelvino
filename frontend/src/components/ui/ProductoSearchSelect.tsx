import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import type { Producto } from '../../services/productos.service';
import { formatProductoOption } from '../../types/producto';

interface ProductoSearchSelectProps {
  value: string;
  options: Producto[];
  disabled?: boolean;
  placeholder?: string;
  onChange: (productoId: string) => void;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function ProductoSearchSelect({
  value,
  options,
  disabled = false,
  placeholder = 'Seleccionar producto...',
  onChange,
}: ProductoSearchSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const selected = options.find((producto) => producto.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) {
      return options;
    }

    return options.filter((producto) => {
      const label = normalizeSearch(
        formatProductoOption(producto.codigo, producto),
      );
      const codigo = normalizeSearch(producto.codigo);
      const nombre = normalizeSearch(producto.nombre ?? '');
      return label.includes(q) || codigo.includes(q) || nombre.includes(q);
    });
  }, [options, query]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    function updatePosition() {
      const trigger = triggerRef.current;
      if (!trigger) {
        return;
      }

      const rect = trigger.getBoundingClientRect();
      const minWidth = 256;
      const width = Math.max(rect.width, minWidth);
      const left = Math.min(
        rect.left,
        Math.max(8, window.innerWidth - width - 8),
      );
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const preferBelow = spaceBelow >= 240 || spaceBelow >= spaceAbove;
      const maxHeight = Math.min(280, preferBelow ? spaceBelow : spaceAbove);

      setMenuStyle({
        position: 'fixed',
        top: preferBelow ? rect.bottom + 4 : undefined,
        bottom: preferBelow ? undefined : window.innerHeight - rect.top + 4,
        left,
        width,
        maxHeight,
        zIndex: 1080,
      });
    }

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setQuery('');
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      searchRef.current?.focus();
    }
  }, [open]);

  function handleSelect(productoId: string) {
    onChange(productoId);
    setOpen(false);
    setQuery('');
  }

  function handleClear(event: ReactMouseEvent) {
    event.stopPropagation();
    onChange('');
    setQuery('');
  }

  const menu =
    open && !disabled ? (
      <div
        ref={menuRef}
        className="producto-search-select__menu shadow-sm"
        id={listId}
        style={menuStyle}
        role="listbox"
      >
        <div className="p-2 border-bottom producto-search-select__search">
          <div className="input-group input-group-sm">
            <span className="input-group-text">
              <i className="bi bi-search" aria-hidden />
            </span>
            <input
              ref={searchRef}
              type="search"
              className="form-control"
              placeholder="Buscar por código o nombre..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            {value ? (
              <button
                type="button"
                className="btn btn-outline-secondary"
                title="Quitar producto"
                onClick={handleClear}
              >
                <i className="bi bi-x-lg" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>
        <ul className="list-unstyled mb-0 producto-search-select__list">
          <li>
            <button
              type="button"
              className={`dropdown-item small${value === '' ? ' active' : ''}`}
              onClick={() => handleSelect('')}
            >
              {placeholder}
            </button>
          </li>
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-muted small">Sin resultados</li>
          ) : (
            filtered.map((producto) => (
              <li key={producto.id}>
                <button
                  type="button"
                  className={`dropdown-item small${
                    producto.id === value ? ' active' : ''
                  }`}
                  onClick={() => handleSelect(producto.id)}
                >
                  {formatProductoOption(producto.codigo, producto)}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    ) : null;

  return (
    <div className="producto-search-select" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`form-select form-select-sm text-start producto-search-select__trigger${
          !selected ? ' text-muted' : ''
        }`}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (disabled) {
            return;
          }
          setOpen((current) => !current);
        }}
      >
        <span className="producto-search-select__label text-truncate">
          {selected
            ? formatProductoOption(selected.codigo, selected)
            : placeholder}
        </span>
      </button>

      {menu ? createPortal(menu, document.body) : null}
    </div>
  );
}
