import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { SalesByPaymentMethodItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';


ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface SalesByPaymentMethodChartProps {
  data: SalesByPaymentMethodItem[];
}

export function SalesByPaymentMethodChart({
  data,
}: SalesByPaymentMethodChartProps) {
  const theme = useChartTheme();
  const barColor = theme.palette[3];

  const chartData = {
    labels: data.map((item) => item.paymentMethodLabel),
    datasets: [
      {
        label: indicadorLabel('Monto vendido', 'con'),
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
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const item = data[context.dataIndex];
                if (!item) {
                  return '';
                }
                return [
                  `${indicadorLabel('Monto', 'con')}: ${formatMoneda(item.total)}`,
                  `Pedidos: ${item.orders}`,
                  `Participación: ${item.percentage}%`,
                ];
              },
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
