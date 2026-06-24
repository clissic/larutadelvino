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
import type { SalesByDayItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { useChartTheme } from './useChartTheme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

interface SalesByDayChartProps {
  data: SalesByDayItem[];
}

export function SalesByDayChart({ data }: SalesByDayChartProps) {
  const theme = useChartTheme();
  const lineColor = theme.palette[0];

  const chartData = {
    labels: data.map((item) => String(item.day)),
    datasets: [
      {
        label: 'Monto vendido',
        data: data.map((item) => item.total),
        borderColor: lineColor,
        backgroundColor: lineColor + '33',
        pointBackgroundColor: lineColor,
        pointBorderColor: lineColor,
        pointHoverBackgroundColor: lineColor,
        pointHoverBorderColor: '#fff',
        pointRadius: 3,
        pointHoverRadius: 5,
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
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              color: theme.text,
              boxWidth: 12,
              padding: 16,
              usePointStyle: true,
            },
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const index = items[0]?.dataIndex ?? 0;
                const item = data[index];
                if (!item) {
                  return '';
                }
                return `Día ${item.day} — ${item.date}`;
              },
              label: (context) =>
                `Monto vendido: ${formatMoneda(context.parsed.y ?? 0)}`,
              afterLabel: (context) => {
                const item = data[context.dataIndex];
                if (!item || item.orders === 0) {
                  return '';
                }
                return `Pedidos: ${item.orders}`;
              },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: theme.text,
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 16,
            },
            grid: { display: false },
            title: {
              display: true,
              text: 'Días del mes',
              color: theme.text,
              font: { weight: 'bold' },
            },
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
            title: {
              display: true,
              text: 'Monto vendido',
              color: theme.text,
              font: { weight: 'bold' },
            },
          },
        },
      }}
    />
  );
}
