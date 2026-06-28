import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import type { StockByLocationItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';


ChartJS.register(ArcElement, Tooltip, Legend);

interface StockByLocationChartProps {
  data: StockByLocationItem[];
}

export function StockByLocationChart({ data }: StockByLocationChartProps) {
  const theme = useChartTheme();
  const sortedData = [...data].sort((a, b) => b.value - a.value);
  const colors = sortedData.map(
    (_, index) => theme.palette[index % theme.palette.length],
  );

  return (
    <Doughnut
      data={{
        labels: sortedData.map((item) => item.locationName),
        datasets: [
          {
            data: sortedData.map((item) => item.value),
            backgroundColor: colors.map((color) => color + 'cc'),
            borderColor: colors,
            borderWidth: 1,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        cutout: '55%',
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
                  text: `${item.locationName} — ${item.percentage}% (${formatMoneda(item.value)})`,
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
                return item
                  ? [
                      `${indicadorLabel('Valor', 'sin')}: ${formatMoneda(item.value)}`,
                      `Participación: ${item.percentage}%`,
                    ]
                  : '';
              },
            },
          },
        },
      }}
    />
  );
}
