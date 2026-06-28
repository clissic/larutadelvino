import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { PurchasesByDayItem, SalesByDayItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

interface SalesVsPurchasesChartProps {
  salesByDay: SalesByDayItem[];
  purchasesByDay: PurchasesByDayItem[];
}

export function SalesVsPurchasesChart({
  salesByDay,
  purchasesByDay,
}: SalesVsPurchasesChartProps) {
  const theme = useChartTheme();
  const salesColor = theme.palette[0];
  const purchasesColor = theme.palette[5];

  const chartData = {
    labels: salesByDay.map((item) => String(item.day)),
    datasets: [
      {
        label: indicadorLabel('Ventas', 'con'),
        data: salesByDay.map((item) => item.total),
        borderColor: salesColor,
        backgroundColor: salesColor + '22',
        borderWidth: 2,
        tension: 0.25,
      },
      {
        label: indicadorLabel('Compras', 'con'),
        data: purchasesByDay.map((item) => item.total),
        borderColor: purchasesColor,
        backgroundColor: purchasesColor + '22',
        borderWidth: 2,
        tension: 0.25,
      },
    ],
  };

  return (
    <Line
      data={chartData}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: { color: theme.text, usePointStyle: true },
          },
          tooltip: {
            callbacks: {
              label: (context) =>
                `${context.dataset.label}: ${formatMoneda(context.parsed.y ?? 0)}`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: theme.text, maxTicksLimit: 16 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: theme.text,
              callback: (value) =>
                new Intl.NumberFormat('es-AR', {
                  notation: 'compact',
                  maximumFractionDigits: 1,
                }).format(Number(value)),
            },
            grid: { color: theme.grid },
          },
        },
      }}
    />
  );
}
