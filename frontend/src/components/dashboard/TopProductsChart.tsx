import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { TopProductItem } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { useChartTheme } from './useChartTheme';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const TOP_LIMIT = 10;

interface TopProductsChartProps {
  data: TopProductItem[];
}

export function TopProductsChart({ data }: TopProductsChartProps) {
  const theme = useChartTheme();
  const barColor = theme.palette[1];

  const topProducts = [...data]
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, TOP_LIMIT);

  const chartData = {
    labels: topProducts.map((item) => item.productName),
    datasets: [
      {
        label: 'Cantidad vendida',
        data: topProducts.map((item) => item.quantitySold),
        backgroundColor: barColor + 'b3',
        borderColor: barColor,
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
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
                const product = topProducts[index];
                return product?.productName ?? '';
              },
              label: (context) =>
                `Cantidad vendida: ${formatCantidad(context.parsed.x ?? 0)}`,
              afterLabel: (context) => {
                const product = topProducts[context.dataIndex];
                if (!product) {
                  return '';
                }
                return [
                  `Código: ${product.productCode}`,
                  `Total vendido: ${formatMoneda(product.totalSold)}`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              color: theme.text,
              precision: 0,
            },
            grid: { color: theme.grid },
            title: {
              display: true,
              text: 'Cantidad vendida',
              color: theme.text,
              font: { weight: 'bold' },
            },
          },
          y: {
            ticks: {
              color: theme.text,
              autoSkip: false,
            },
            grid: { display: false },
            title: {
              display: true,
              text: 'Producto',
              color: theme.text,
              font: { weight: 'bold' },
            },
          },
        },
      }}
    />
  );
}
