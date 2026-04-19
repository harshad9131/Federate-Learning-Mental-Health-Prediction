import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bar } from 'react-chartjs-2'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js'
import api from '../api/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

export default function FederatedDashboard() {
    const [status, setStatus] = useState(null)
    const [modelInfo, setModelInfo] = useState(null)
    const [loading, setLoading] = useState(false)
    const [trainConfig, setTrainConfig] = useState({
        num_rounds: 3,
        num_clients: 5,
        dp_noise_std: 0.01,
    })
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)

    const loadStatus = async () => {
        try {
            const [s, m] = await Promise.all([
                api.getTrainingStatus(),
                api.getModelInfo(),
            ])
            setStatus(s)
            setModelInfo(m)
        } catch (e) {
            console.error('Failed to load status:', e)
        }
    }

    useEffect(() => {
        loadStatus()
        const interval = setInterval(loadStatus, 3000) // poll every 3s
        return () => clearInterval(interval)
    }, [])

    const startTraining = async () => {
        setLoading(true)
        setError(null)
        setSuccess(null)
        try {
            const res = await api.startTraining(trainConfig)
            setSuccess(res.message)
        } catch (e) {
            setError(e.message || 'Failed to start training')
        } finally {
            setLoading(false)
        }
    }

    const roundAccuracies = status?.history?.length
        ? status.history[status.history.length - 1]?.rounds || []
        : []

    const chartData = {
        labels: roundAccuracies.map((r) => `Round ${r.round}`),
        datasets: [
            {
                label: 'Loss',
                data: roundAccuracies.map((r) => r.loss),
                backgroundColor: 'rgba(239,68,68,0.5)',
                borderRadius: 6,
            },
        ],
    }

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: true, labels: { color: 'rgba(255,255,255,0.5)' } },
            title: { display: true, text: 'Training Loss per Round', color: 'rgba(255,255,255,0.6)' },
        },
        scales: {
            x: { ticks: { color: 'rgba(255,255,255,0.4)' }, grid: { color: 'rgba(255,255,255,0.03)' } },
            y: { ticks: { color: 'rgba(255,255,255,0.4)' }, grid: { color: 'rgba(255,255,255,0.03)' } },
        },
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                    Federated Learning Dashboard
                </h1>
                <p className="text-white/50 mt-2 text-lg">
                    Train the global model using privacy-preserving distributed learning
                </p>
            </motion.div>

            {/* Model Info + Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-5 text-center">
                    <div className="text-2xl mb-1">🤖</div>
                    <div className="text-xl font-bold text-white/90">{modelInfo?.model_class || '—'}</div>
                    <div className="text-white/40 text-sm mt-1">Model Type</div>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-5 text-center">
                    <div className="text-2xl mb-1">📊</div>
                    <div className="text-xl font-bold text-primary-400">{modelInfo?.accuracy ? `${(modelInfo.accuracy * 100).toFixed(1)}%` : '—'}</div>
                    <div className="text-white/40 text-sm mt-1">Model Accuracy</div>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-5 text-center">
                    <div className="text-2xl mb-1">🔖</div>
                    <div className="text-xl font-bold text-white/90">v{modelInfo?.version || 0}</div>
                    <div className="text-white/40 text-sm mt-1">Model Version</div>
                </motion.div>
            </div>

            {/* Training Controls */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass-card p-8">
                <h2 className="text-lg font-semibold text-white/80 mb-6 flex items-center gap-2">
                    🔄 Start Federated Training
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                    <div>
                        <label className="block text-sm text-white/60 mb-2">Training Rounds</label>
                        <input type="number" min={1} max={20} value={trainConfig.num_rounds}
                            onChange={(e) => setTrainConfig(prev => ({ ...prev, num_rounds: parseInt(e.target.value) || 3 }))} />
                    </div>
                    <div>
                        <label className="block text-sm text-white/60 mb-2">Number of Clients</label>
                        <input type="number" min={2} max={10} value={trainConfig.num_clients}
                            onChange={(e) => setTrainConfig(prev => ({ ...prev, num_clients: parseInt(e.target.value) || 5 }))} />
                    </div>
                    <div>
                        <label className="block text-sm text-white/60 mb-2">DP Noise (σ)</label>
                        <input type="number" min={0} max={1} step={0.001} value={trainConfig.dp_noise_std}
                            onChange={(e) => setTrainConfig(prev => ({ ...prev, dp_noise_std: parseFloat(e.target.value) || 0 }))} />
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <motion.button
                        onClick={startTraining}
                        disabled={loading || status?.is_training}
                        className="btn-primary px-8 py-3"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <span className="flex items-center gap-2">
                            {(loading || status?.is_training) ? (
                                <>
                                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Training in Progress...
                                </>
                            ) : '🚀 Start Federated Training'}
                        </span>
                    </motion.button>

                    {status?.is_training && (
                        <span className="text-primary-400 text-sm animate-pulse">
                            Round {status.current_round}/{status.total_rounds} — {status.num_clients} clients
                        </span>
                    )}
                </div>

                <AnimatePresence>
                    {error && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                            ⚠️ {error}
                        </motion.div>
                    )}
                    {success && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
                            ✅ {success}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Architecture Diagram (text) */}
                <div className="mt-6 p-4 rounded-lg bg-white/[0.03] text-xs text-white/40 font-mono leading-relaxed">
                    <p className="text-white/60 text-sm font-sans font-medium mb-2">Federated Learning Architecture</p>
                    <pre>{`Client 1 ──┐                        ┌── Updated Model
Client 2 ──┤  → Flower Server →     ├── to Client 1
Client 3 ──┤    (FedAvg + DP)       ├── to Client 2
Client 4 ──┤                        ├── to Client 3
Client 5 ──┘                        └── Global Model (.pkl)`}</pre>
                </div>
            </motion.div>

            {/* Round History Chart */}
            {roundAccuracies.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
                    <div className="h-64">
                        <Bar data={chartData} options={chartOptions} />
                    </div>
                </motion.div>
            )}

            {/* Training History */}
            {status?.history?.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-white/80 mb-4">📜 Training History</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/[0.06]">
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">#</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Rounds</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Clients</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">DP Noise</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Accuracy</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {status.history.map((h, i) => (
                                    <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                                        className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                                        <td className="py-3 px-4 text-white/50">{i + 1}</td>
                                        <td className="py-3 px-4 text-white/70">{h.num_rounds}</td>
                                        <td className="py-3 px-4 text-white/70">{h.num_clients}</td>
                                        <td className="py-3 px-4 text-white/50">{h.dp_noise_std}</td>
                                        <td className="py-3 px-4 text-primary-400 font-semibold">{(h.final_accuracy * 100).toFixed(1)}%</td>
                                        <td className="py-3 px-4">
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${h.status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                                {h.status}
                                            </span>
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            )}
        </div>
    )
}
