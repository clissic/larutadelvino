import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface CollectionsVsSalesChartProps {
  salesTotal: number;
  collectionsTotal: number;
}

export function CollectionsVsSalesChart({
  salesTotal,
  collectionsTotal,
}: CollectionsVsSalesChartProps) {
  const theme = useChartTheme();

  const chartData = {
    labels: [
      indicadorLabel('Ventas del mes', 'con'),
      indicadorLabel('Cobrado en el mes', 'con'),
    ],
    datasets: [
      {
        label: 'Monto',
        data: [salesTotal, collectionsTotal],
        backgroundColor: [theme.palette[0] + 'b3', theme.palette[2] + 'b3'],
        borderColor: [theme.palette[0], theme.palette[2]],
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  return (
    <Bar
      data={chartData}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => formatMoneda(context.parsed.y ?? 0),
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
