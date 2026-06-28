import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { useState } from 'react';
import { Bar } from 'react-chartjs-2';
import type { TopProductItem } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { useChartTheme } from './useChartTheme';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const TOP_LIMIT = 10;

type TopProductsMode = 'quantity' | 'amount';

interface TopProductsChartProps {
  data: TopProductItem[];
}

export function TopProductsChart({ data }: TopProductsChartProps) {
  const theme = useChartTheme();
  const barColor = theme.palette[1];
  const [mode, setMode] = useState<TopProductsMode>('quantity');

  const topProducts = [...data]
    .sort((a, b) =>
      mode === 'quantity'
        ? b.quantitySold - a.quantitySold
        : b.totalSold - a.totalSold,
    )
    .slice(0, TOP_LIMIT);

  const chartData = {
    labels: topProducts.map((item) => item.productName),
    datasets: [
      {
        label:
          mode === 'quantity'
            ? 'Cantidad vendida'
            : indicadorLabel('Monto vendido', 'sin'),
        data: topProducts.map((item) =>
          mode === 'quantity' ? item.quantitySold : item.totalSold,
        ),
        backgroundColor: barColor + 'b3',
        borderColor: barColor,
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };

  return (
    <div className="h-100 d-flex flex-column">
      <div className="btn-group btn-group-sm align-self-end mb-2" role="group">
        <button
          type="button"
          className={`btn ${mode === 'quantity' ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => setMode('quantity')}
        >
          Por unidades
        </button>
        <button
          type="button"
          className={`btn ${mode === 'amount' ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={() => setMode('amount')}
        >
          Por monto
        </button>
      </div>

      <div className="flex-grow-1" style={{ minHeight: 280 }}>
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
                  title: (items) => {
                    const index = items[0]?.dataIndex ?? 0;
                    return topProducts[index]?.productName ?? '';
                  },
                  label: (context) => {
                    const product = topProducts[context.dataIndex];
                    if (!product) {
                      return '';
                    }
                    if (mode === 'quantity') {
                      return [
                        `Cantidad: ${formatCantidad(product.quantitySold)}`,
                        `Monto: ${formatMoneda(product.totalSold)}`,
                      ];
                    }
                    return [
                      `Monto: ${formatMoneda(product.totalSold)}`,
                      `Cantidad: ${formatCantidad(product.quantitySold)}`,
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
                  callback: (value) =>
                    mode === 'amount'
                      ? new Intl.NumberFormat('es-AR', {
                          notation: 'compact',
                          maximumFractionDigits: 1,
                        }).format(Number(value))
                      : Number(value),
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
      </div>
    </div>
  );
}
