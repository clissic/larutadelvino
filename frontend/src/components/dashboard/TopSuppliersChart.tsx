import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { TopSupplierItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';


ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface TopSuppliersChartProps {
  data: TopSupplierItem[];
}

export function TopSuppliersChart({ data }: TopSuppliersChartProps) {
  const theme = useChartTheme();
  const barColor = theme.palette[5];

  const chartData = {
    labels: data.map((item) => item.supplierName),
    datasets: [
      {
        label: indicadorLabel('Monto comprado', 'con'),
        data: data.map((item) => item.total),
        backgroundColor: barColor + 'b3',
        borderColor: barColor,
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  };

  return (
    <Bar
      data={chartData}
      options={{
        indexAxis: 'y' as const,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const item = data[context.dataIndex];
                return item
                  ? [
                      `Proveedor: ${item.supplierName}`,
                      `Monto: ${formatMoneda(item.total)}`,
                    ]
                  : '';
              },
            },
          },
        },
        scales: {
          x: {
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
          y: {
            ticks: { color: theme.text, autoSkip: false },
            grid: { display: false },
          },
        },
      }}
    />
  );
}
