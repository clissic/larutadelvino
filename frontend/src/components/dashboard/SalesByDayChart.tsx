import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import type { SalesByDayItem } from '../../types/dashboard';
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

interface SalesByDayChartProps {
  data: SalesByDayItem[];
}

export function SalesByDayChart({ data }: SalesByDayChartProps) {
  const theme = useChartTheme();
  const salesColor = theme.palette[0];
  const ordersColor = theme.palette[2];
  const cumulativeColor = theme.palette[4];

  const cumulative = useMemo(() => {
    let running = 0;
    return data.map((item) => {
      running += item.total;
      return running;
    });
  }, [data]);

  const chartData = {
    labels: data.map((item) => String(item.day)),
    datasets: [
      {
        label: indicadorLabel('Monto vendido', 'con'),
        data: data.map((item) => item.total),
        borderColor: salesColor,
        backgroundColor: salesColor + '33',
        pointBackgroundColor: salesColor,
        pointBorderColor: salesColor,
        borderWidth: 2,
        tension: 0.25,
        fill: true,
        yAxisID: 'y',
      },
      {
        label: indicadorLabel('Acumulado del mes', 'con'),
        data: cumulative,
        borderColor: cumulativeColor,
        backgroundColor: 'transparent',
        pointRadius: 0,
        borderWidth: 2,
        borderDash: [6, 4],
        tension: 0.25,
        yAxisID: 'y',
      },
      {
        label: 'Pedidos',
        data: data.map((item) => item.orders),
        borderColor: ordersColor,
        backgroundColor: ordersColor,
        pointRadius: 2,
        borderWidth: 2,
        tension: 0.25,
        yAxisID: 'y1',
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
              padding: 12,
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
              label: (context) => {
                const value = context.parsed.y ?? 0;
                if (context.dataset.label === 'Pedidos') {
                  return `Pedidos: ${value}`;
                }
                return `${context.dataset.label}: ${formatMoneda(value)}`;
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
            type: 'linear',
            position: 'left',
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
              text: 'Monto ($)',
              color: theme.text,
              font: { weight: 'bold' },
            },
          },
          y1: {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            ticks: {
              color: theme.text,
              precision: 0,
            },
            grid: { display: false },
            title: {
              display: true,
              text: 'Pedidos',
              color: theme.text,
              font: { weight: 'bold' },
            },
          },
        },
      }}
    />
  );
}
