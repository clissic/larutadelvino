import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';

export function useChartTheme() {
  const { isDark } = useTheme();

  return useMemo(
    () => ({
      text: isDark ? '#dee2e6' : '#495057',
      grid: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
      palette: isDark
        ? ['#6ea8fe', '#75b798', '#ffda6a', '#ea868f', '#a98eda', '#66d9e8']
        : ['#0d6efd', '#198754', '#ffc107', '#dc3545', '#6f42c1', '#0dcaf0'],
    }),
    [isDark],
  );
}
