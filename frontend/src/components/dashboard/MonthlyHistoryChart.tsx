import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import type { MonthlyHistoryItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

interface MonthlyHistoryChartProps {
  data: MonthlyHistoryItem[];
}

export function MonthlyHistoryChart({ data }: MonthlyHistoryChartProps) {
  const theme = useChartTheme();
  const salesColor = theme.palette[0];
  const profitColor = theme.palette[2];
  const arColor = theme.palette[4];

  const chartData = {
    labels: data.map((item) => item.label),
    datasets: [
      {
        type: 'bar' as const,
        label: indicadorLabel('Ventas', 'con'),
        data: data.map((item) => item.salesTotal),
        backgroundColor: salesColor + '99',
        borderColor: salesColor,
        borderWidth: 1,
        borderRadius: 4,
        yAxisID: 'y',
      },
      {
        type: 'line' as const,
        label: indicadorLabel('Ganancia bruta', 'sin'),
        data: data.map((item) => item.grossProfit),
        borderColor: profitColor,
        backgroundColor: profitColor,
        borderWidth: 2,
        tension: 0.25,
        yAxisID: 'y',
      },
      {
        type: 'line' as const,
        label: indicadorLabel('Cuentas por cobrar', 'con'),
        data: data.map((item) => item.accountsReceivable),
        borderColor: arColor,
        backgroundColor: arColor,
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.25,
        yAxisID: 'y',
      },
    ],
  };

  return (
    <Chart
      type="bar"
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
            labels: {
              color: theme.text,
              boxWidth: 12,
              padding: 12,
              usePointStyle: true,
            },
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
            ticks: { color: theme.text },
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
