import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import type { SalesByCategoryItem } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';

ChartJS.register(ArcElement, Tooltip, Legend);

interface SalesByCategoryChartProps {
  data: SalesByCategoryItem[];
}

export function SalesByCategoryChart({ data }: SalesByCategoryChartProps) {
  const theme = useChartTheme();

  const sortedData = [...data].sort((a, b) => b.total - a.total);

  const colors = sortedData.map(
    (_, index) => theme.palette[index % theme.palette.length],
  );

  const chartData = {
    labels: sortedData.map((item) => item.categoryName),
    datasets: [
      {
        label: 'Ventas por categoría',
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
              padding: 14,
              usePointStyle: true,
              pointStyle: 'circle',
              generateLabels: (chart) => {
                const dataset = chart.data.datasets[0];
                if (!dataset) {
                  return [];
                }

                return sortedData.map((item, index) => {
                  const backgroundColor = Array.isArray(dataset.backgroundColor)
                    ? dataset.backgroundColor[index]
                    : dataset.backgroundColor;
                  const borderColor = Array.isArray(dataset.borderColor)
                    ? dataset.borderColor[index]
                    : dataset.borderColor;

                  return {
                    text: `${item.categoryName} — ${item.percentage}% (${formatMoneda(item.total)})`,
                    fillStyle:
                      typeof backgroundColor === 'string'
                        ? backgroundColor
                        : '#ccc',
                    strokeStyle:
                      typeof borderColor === 'string' ? borderColor : '#ccc',
                    lineWidth: 1,
                    fontColor: theme.text,
                    hidden: false,
                    index,
                  };
                });
              },
            },
          },
          tooltip: {
            titleColor: theme.text,
            bodyColor: theme.text,
            callbacks: {
              title: (items) => {
                const index = items[0]?.dataIndex ?? 0;
                return sortedData[index]?.categoryName ?? '';
              },
              label: (context) => {
                const item = sortedData[context.dataIndex];
                if (!item) {
                  return '';
                }
                return [
                  `Porcentaje: ${item.percentage}%`,
                  indicadorLabel('Monto vendido', 'sin') +
                    `: ${formatMoneda(item.total)}`,
                ];
              },
            },
          },
        },
      }}
    />
  );
}
