import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import type { SalesByLocationItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';


ChartJS.register(ArcElement, Tooltip, Legend);

interface SalesByLocationChartProps {
  data: SalesByLocationItem[];
}

export function SalesByLocationChart({ data }: SalesByLocationChartProps) {
  const theme = useChartTheme();
  const sortedData = [...data].sort((a, b) => b.total - a.total);
  const colors = sortedData.map(
    (_, index) => theme.palette[index % theme.palette.length],
  );

  const chartData = {
    labels: sortedData.map((item) => item.locationName),
    datasets: [
      {
        data: sortedData.map((item) => item.total),
        backgroundColor: colors.map((color) => color + 'cc'),
        borderColor: colors,
        borderWidth: 1,
        hoverOffset: 8,
      },
    ],
  };

  return (
    <Pie
      data={chartData}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              color: theme.text,
              boxWidth: 14,
              padding: 12,
              usePointStyle: true,
              generateLabels: () =>
                sortedData.map((item, index) => ({
                  text: `${item.locationName} — ${item.percentage}% (${formatMoneda(item.total)})`,
                  fillStyle: colors[index] + 'cc',
                  strokeStyle: colors[index],
                  lineWidth: 1,
                  fontColor: theme.text,
                  hidden: false,
                  index,
                })),
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const item = sortedData[context.dataIndex];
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
      }}
    />
  );
}
