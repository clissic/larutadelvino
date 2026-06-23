import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
      onClick={toggleTheme}
      aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
    >
      <i className={`bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} />
      <span className="d-none d-md-inline">
        {isDark ? 'Modo claro' : 'Modo oscuro'}
      </span>
    </button>
  );
}
