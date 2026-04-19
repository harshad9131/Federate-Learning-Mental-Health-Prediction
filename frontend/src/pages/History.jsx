import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'

const riskStyles = {
    Low: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
    Medium: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    High: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
}

export default function History() {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const loadHistory = async () => {
        setLoading(true)
        setError(null)
        try {
            const data = await api.getHistory()
            setHistory(data)
        } catch (e) {
            setError(e.message || 'Failed to load history')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { loadHistory() }, [])

    const handleClear = async () => {
        if (!confirm('Clear all prediction history?')) return
        try {
            await api.clearHistory()
            setHistory([])
        } catch (e) {
            setError('Failed to clear history')
        }
    }

    const formatDate = (iso) => {
        if (!iso) return '-'
        const d = new Date(iso)
        return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
    }

    const formatTime = (iso) => {
        if (!iso) return ''
        const d = new Date(iso)
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
            >
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                    Prediction History
                </h1>
                <p className="text-white/50 mt-2 text-lg">
                    View all past mental health risk predictions
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-card p-6"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-white/80">
                        {history.length} prediction{history.length !== 1 ? 's' : ''}
                    </h2>
                    <div className="flex gap-3">
                        <motion.button
                            onClick={loadHistory}
                            className="btn-secondary text-sm"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                        >
                            🔄 Refresh
                        </motion.button>
                        {history.length > 0 && (
                            <motion.button
                                onClick={handleClear}
                                className="btn-secondary text-sm text-red-400 border-red-500/20 hover:bg-red-500/10"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                            >
                                🗑️ Clear All
                            </motion.button>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="text-center text-white/40 py-12">
                        <svg className="animate-spin h-8 w-8 mx-auto mb-3 text-primary-400" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Loading history...
                    </div>
                ) : error ? (
                    <div className="text-center text-red-400 py-8">⚠️ {error}</div>
                ) : history.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="text-4xl mb-3">📋</div>
                        <p className="text-white/40">No predictions yet. Make your first prediction!</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/[0.06]">
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Date</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Risk Level</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Score</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Confidence</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Screen</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Sleep</th>
                                    <th className="text-left py-3 px-4 text-white/50 font-medium">Social</th>
                                </tr>
                            </thead>
                            <tbody>
                                <AnimatePresence>
                                    {history.map((item, i) => {
                                        const s = riskStyles[item.risk_level] || {}
                                        return (
                                            <motion.tr
                                                key={item.id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.03 }}
                                                className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div className="text-white/70">{formatDate(item.created_at)}</div>
                                                    <div className="text-white/30 text-xs">{formatTime(item.created_at)}</div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span
                                                        className="px-3 py-1 rounded-full text-xs font-medium"
                                                        style={{ color: s.color, backgroundColor: s.bg }}
                                                    >
                                                        {item.risk_level}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-white/80 font-semibold">{item.mental_health_score}</td>
                                                <td className="py-3.5 px-4 text-white/50">{item.confidence}%</td>
                                                <td className="py-3.5 px-4 text-white/50">{item.screen_time_hours}h</td>
                                                <td className="py-3.5 px-4 text-white/50">{item.sleep_hours}h</td>
                                                <td className="py-3.5 px-4 text-white/50">{item.app_usage_social}h</td>
                                            </motion.tr>
                                        )
                                    })}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                )}
            </motion.div>
        </div>
    )
}
