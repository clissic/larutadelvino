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
import type { PurchasesByDayItem } from '../../types/dashboard';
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

interface PurchasesByDayChartProps {
  data: PurchasesByDayItem[];
}

export function PurchasesByDayChart({ data }: PurchasesByDayChartProps) {
  const theme = useChartTheme();
  const lineColor = theme.palette[5];

  const chartData = {
    labels: data.map((item) => String(item.day)),
    datasets: [
      {
        label: indicadorLabel('Monto comprado', 'con'),
        data: data.map((item) => item.total),
        borderColor: lineColor,
        backgroundColor: lineColor + '33',
        pointBackgroundColor: lineColor,
        borderWidth: 2,
        tension: 0.25,
        fill: true,
      },
    ],
  };

  return (
    <Line
      data={chartData}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const index = items[0]?.dataIndex ?? 0;
                const item = data[index];
                return item ? `Día ${item.day} — ${item.date}` : '';
              },
              label: (context) =>
                `Monto: ${formatMoneda(context.parsed.y ?? 0)}`,
              afterLabel: (context) => {
                const item = data[context.dataIndex];
                return item && item.purchases > 0
                  ? `Compras: ${item.purchases}`
                  : '';
              },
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
