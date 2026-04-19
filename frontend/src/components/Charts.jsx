/**
 * Chart components — shared chart configurations for data visualization.
 * These charts only visualize user data, NOT model training metrics.
 */
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, Title, Tooltip, Legend, Filler)

/**
 * Simple bar chart for comparing a metric across risk levels.
 */
export function RiskComparisonChart({ data, title }) {
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: !!title,
        text: title,
        color: 'rgba(255,255,255,0.6)',
        font: { size: 14 },
      },
    },
    scales: {
      x: {
        ticks: { color: 'rgba(255,255,255,0.4)' },
        grid: { color: 'rgba(255,255,255,0.03)' },
      },
      y: {
        ticks: { color: 'rgba(255,255,255,0.4)' },
        grid: { color: 'rgba(255,255,255,0.03)' },
      },
    },
  }
  return (
    <div className="h-64">
      <Bar data={data} options={options} />
    </div>
  )
}
