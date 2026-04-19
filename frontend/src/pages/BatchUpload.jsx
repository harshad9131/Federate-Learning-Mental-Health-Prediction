import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'

const riskStyles = {
    Low: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
    Medium: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    High: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
}

export default function BatchUpload() {
    const [file, setFile] = useState(null)
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [dragActive, setDragActive] = useState(false)
    const fileRef = useRef(null)

    const handleDrag = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(e.type === 'dragenter' || e.type === 'dragover')
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (e.dataTransfer.files?.[0]) {
            setFile(e.dataTransfer.files[0])
            setResults(null)
            setError(null)
        }
    }

    const handleFileChange = (e) => {
        if (e.target.files?.[0]) {
            setFile(e.target.files[0])
            setResults(null)
            setError(null)
        }
    }

    const handleUpload = async () => {
        if (!file) return
        setLoading(true)
        setError(null)
        setResults(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await api.batchPredict(formData)
            setResults(res)
        } catch (e) {
            setError(e.json?.detail || e.message || 'Batch prediction failed')
        } finally {
            setLoading(false)
        }
    }

    const downloadCSV = () => {
        if (!results?.predictions) return
        const headers = ['User', 'Risk Level', 'Score', 'Confidence']
        const rows = results.predictions.map(p => [
            p.user, p.risk_level || 'Error', p.mental_health_score ?? '-', p.confidence ?? '-'
        ])
        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'prediction_results.csv'
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
            >
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                    Batch CSV Prediction
                </h1>
                <p className="text-white/50 mt-2 text-lg">
                    Upload a CSV file to predict mental health risk for multiple users
                </p>
            </motion.div>

            {/* Upload Area */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-card p-8"
            >
                <div
                    className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${dragActive
                            ? 'border-primary-400 bg-primary-500/10'
                            : 'border-white/10 hover:border-white/20'
                        }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                >
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="hidden"
                    />
                    <div className="text-4xl mb-3">📂</div>
                    {file ? (
                        <div>
                            <p className="text-white/80 font-medium">{file.name}</p>
                            <p className="text-white/40 text-sm mt-1">
                                {(file.size / 1024).toFixed(1)} KB — Click or drag to replace
                            </p>
                        </div>
                    ) : (
                        <div>
                            <p className="text-white/60 font-medium">Drop your CSV file here</p>
                            <p className="text-white/30 text-sm mt-1">or click to browse</p>
                        </div>
                    )}
                </div>

                <div className="mt-4 p-4 rounded-lg bg-white/[0.03] text-sm text-white/40">
                    <p className="font-medium text-white/50 mb-1">Required CSV columns:</p>
                    <code className="text-primary-400/80 text-xs">
                        screen_time_hours, daily_unlocks, app_usage_social, sleep_hours, night_phone_usage, call_frequency, message_frequency
                    </code>
                </div>

                {file && (
                    <div className="flex justify-center mt-6">
                        <motion.button
                            onClick={handleUpload}
                            disabled={loading}
                            className="btn-primary px-8 py-3"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            <span className="flex items-center gap-2">
                                {loading ? (
                                    <>
                                        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                        Processing...
                                    </>
                                ) : (
                                    <>📊 Run Batch Prediction</>
                                )}
                            </span>
                        </motion.button>
                    </div>
                )}
            </motion.div>

            {/* Error */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="glass-card p-4 border-red-500/30 text-red-400 text-center"
                    >
                        ⚠️ {error}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Results Table */}
            <AnimatePresence>
                {results?.predictions && (
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="glass-card p-6"
                    >
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-semibold text-white/90">
                                Results ({results.total} users)
                            </h2>
                            <motion.button
                                onClick={downloadCSV}
                                className="btn-secondary flex items-center gap-2"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                            >
                                ⬇️ Download CSV
                            </motion.button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/[0.06]">
                                        <th className="text-left py-3 px-4 text-white/50 font-medium">User</th>
                                        <th className="text-left py-3 px-4 text-white/50 font-medium">Risk Level</th>
                                        <th className="text-left py-3 px-4 text-white/50 font-medium">Score</th>
                                        <th className="text-left py-3 px-4 text-white/50 font-medium">Confidence</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.predictions.map((p, i) => {
                                        const s = riskStyles[p.risk_level] || {}
                                        return (
                                            <motion.tr
                                                key={i}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.03 }}
                                                className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
                                            >
                                                <td className="py-3.5 px-4 text-white/70">{p.user}</td>
                                                <td className="py-3.5 px-4">
                                                    {p.error ? (
                                                        <span className="text-red-400 text-xs">Error</span>
                                                    ) : (
                                                        <span
                                                            className="px-3 py-1 rounded-full text-xs font-medium"
                                                            style={{ color: s.color, backgroundColor: s.bg }}
                                                        >
                                                            {p.risk_level}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-white/70 font-medium">{p.mental_health_score ?? '-'}</td>
                                                <td className="py-3.5 px-4 text-white/50">{p.confidence ? `${p.confidence}%` : '-'}</td>
                                            </motion.tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
