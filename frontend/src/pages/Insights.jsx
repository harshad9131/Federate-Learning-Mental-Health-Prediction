import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js'
import { Bar, Scatter } from 'react-chartjs-2'
import api from '../api/api'

ChartJS.register(CategoryScale, LinearScale, PointElement, BarElement, Title, Tooltip, Legend, Filler)

const riskColors = {
    Low: 'rgba(34,197,94,0.7)',
    Medium: 'rgba(245,158,11,0.7)',
    High: 'rgba(239,68,68,0.7)',
}

const chartOptions = (title) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: false },
        title: { display: true, text: title, color: 'rgba(255,255,255,0.6)', font: { size: 14 } },
        tooltip: {
            backgroundColor: 'rgba(15,15,30,0.95)',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            titleColor: 'rgba(255,255,255,0.9)',
            bodyColor: 'rgba(255,255,255,0.7)',
        }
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
})

function buildBarData(history, featureKey, label) {
    // Group by risk level and compute average
    const groups = { Low: [], Medium: [], High: [] }
    history.forEach(h => {
        if (groups[h.risk_level] !== undefined) {
            groups[h.risk_level].push(h[featureKey])
        }
    })
    const avg = (arr) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : 0
    return {
        labels: ['Low Risk', 'Medium Risk', 'High Risk'],
        datasets: [{
            label,
            data: [avg(groups.Low), avg(groups.Medium), avg(groups.High)],
            backgroundColor: [riskColors.Low, riskColors.Medium, riskColors.High],
            borderRadius: 8,
            borderSkipped: false,
        }],
    }
}

function buildScatterData(history, featureKey) {
    const datasets = Object.entries(riskColors).map(([risk, color]) => ({
        label: risk,
        data: history
            .filter(h => h.risk_level === risk)
            .map(h => ({ x: h[featureKey], y: h.mental_health_score })),
        backgroundColor: color,
        pointRadius: 5,
    }))
    return { datasets }
}

export default function Insights() {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        api.getHistory(200)
            .then(data => setHistory(data))
            .catch(() => { })
            .finally(() => setLoading(false))
    }, [])

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto text-center py-20">
                <svg className="animate-spin h-8 w-8 mx-auto mb-3 text-primary-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <p className="text-white/40">Loading insights...</p>
            </div>
        )
    }

    if (history.length < 2) {
        return (
            <div className="max-w-5xl mx-auto space-y-8">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                        Data Insights
                    </h1>
                    <p className="text-white/50 mt-2 text-lg">Visualize patterns between smartphone usage and mental health risk</p>
                </motion.div>
                <div className="glass-card p-12 text-center">
                    <div className="text-4xl mb-3">💡</div>
                    <p className="text-white/50">Make at least 2 predictions to see insights and charts.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                    Data Insights
                </h1>
                <p className="text-white/50 mt-2 text-lg">
                    Patterns from {history.length} predictions
                </p>
            </motion.div>

            {/* Summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['Low', 'Medium', 'High'].map((risk, i) => {
                    const count = history.filter(h => h.risk_level === risk).length
                    const pct = ((count / history.length) * 100).toFixed(0)
                    return (
                        <motion.div
                            key={risk}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="glass-card p-5 text-center"
                        >
                            <div className="text-2xl font-bold" style={{ color: riskColors[risk].replace('0.7', '1') }}>
                                {count}
                            </div>
                            <div className="text-white/40 text-sm mt-1">{risk} Risk ({pct}%)</div>
                        </motion.div>
                    )
                })}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="glass-card p-6"
                >
                    <div className="h-64">
                        <Bar data={buildBarData(history, 'screen_time_hours', 'Avg Screen Time (h)')} options={chartOptions('Screen Time vs Risk Level')} />
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-card p-6"
                >
                    <div className="h-64">
                        <Bar data={buildBarData(history, 'sleep_hours', 'Avg Sleep (h)')} options={chartOptions('Sleep Hours vs Risk Level')} />
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="glass-card p-6"
                >
                    <div className="h-64">
                        <Bar data={buildBarData(history, 'app_usage_social', 'Avg Social Media (h)')} options={chartOptions('Social Media Usage vs Risk Level')} />
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="glass-card p-6"
                >
                    <div className="h-64">
                        <Scatter
                            data={buildScatterData(history, 'screen_time_hours')}
                            options={{
                                ...chartOptions('Screen Time vs Mental Health Score'),
                                scales: {
                                    x: {
                                        title: { display: true, text: 'Screen Time (hours)', color: 'rgba(255,255,255,0.4)' },
                                        ticks: { color: 'rgba(255,255,255,0.4)' },
                                        grid: { color: 'rgba(255,255,255,0.03)' },
                                    },
                                    y: {
                                        title: { display: true, text: 'Risk Score', color: 'rgba(255,255,255,0.4)' },
                                        ticks: { color: 'rgba(255,255,255,0.4)' },
                                        grid: { color: 'rgba(255,255,255,0.03)' },
                                        min: 0,
                                        max: 100,
                                    },
                                },
                                plugins: {
                                    ...chartOptions('').plugins,
                                    legend: { display: true, labels: { color: 'rgba(255,255,255,0.5)' } },
                                },
                            }}
                        />
                    </div>
                </motion.div>
            </div>
        </div>
    )
}
