import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'
import ClientCard from '../components/ClientCard'

export default function Clients() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)
    const [trainConfig, setTrainConfig] = useState({
        num_rounds: 3,
        num_clients: 5,
        dp_noise_std: 0.01,
    })

    const fetchClients = async () => {
        try {
            const res = await api.getClients()
            setData(res)
        } catch (e) {
            console.error('Failed to fetch clients:', e)
        }
    }

    useEffect(() => {
        fetchClients()
        const interval = setInterval(fetchClients, 2000)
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

    const clients = data?.clients || []
    const aggregation = data?.aggregation || 'idle'
    const currentRound = data?.round || 0
    const totalRounds = data?.total_rounds || 0
    const isTraining = data?.is_training || false
    const globalAccuracy = data?.global_accuracy || 0
    const globalLoss = data?.global_loss || 0
    const completedClients = clients.filter(c => c.status === 'completed').length
    const trainingClients = clients.filter(c => c.status === 'training').length

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 to-blue-400 bg-clip-text text-transparent">
                    Federated Clients
                </h1>
                <p className="text-white/50 mt-2 text-lg">
                    Monitor distributed training across simulated devices
                </p>
            </motion.div>

            {/* Round + Status Bar */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                    <div>
                        <div className="text-xs text-white/40">Federated Round</div>
                        <div className="text-xl font-bold text-white/90">{currentRound}/{totalRounds || '—'}</div>
                    </div>
                    <div className="w-px h-10 bg-white/10"></div>
                    <div>
                        <div className="text-xs text-white/40">Clients Active</div>
                        <div className="text-xl font-bold text-primary-400">{trainingClients + completedClients}/{clients.length || '—'}</div>
                    </div>
                    <div className="w-px h-10 bg-white/10"></div>
                    <div>
                        <div className="text-xs text-white/40">Aggregation</div>
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border mt-0.5 ${aggregation === 'completed' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                aggregation === 'in_progress' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30 animate-pulse' :
                                    'bg-white/[0.06] text-white/40 border-white/10'
                            }`}>
                            {aggregation === 'in_progress' ? 'Aggregating...' : aggregation}
                        </span>
                    </div>
                </div>
                {aggregation === 'completed' && globalAccuracy > 0 && (
                    <div className="flex items-center gap-4">
                        <div className="text-center">
                            <div className="text-xs text-white/40">Global Accuracy</div>
                            <div className="text-lg font-bold text-green-400">{(globalAccuracy * 100).toFixed(1)}%</div>
                        </div>
                        <div className="text-center">
                            <div className="text-xs text-white/40">Global Loss</div>
                            <div className="text-lg font-bold text-red-400">{globalLoss.toFixed(4)}</div>
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Aggregation Flow Visualization */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="glass-card p-6">
                <h2 className="text-sm font-semibold text-white/60 mb-4">Aggregation Pipeline</h2>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                    {/* Client nodes */}
                    <div className="flex flex-col gap-1.5">
                        {(clients.length > 0 ? clients : Array.from({ length: 5 }, (_, i) => ({ client_id: i + 1, status: 'idle' }))).map(c => (
                            <motion.div
                                key={c.client_id}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${c.status === 'completed' ? 'bg-green-500/15 border-green-500/30 text-green-400' :
                                        c.status === 'training' ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-400' :
                                            'bg-white/[0.04] border-white/10 text-white/40'
                                    }`}
                                animate={c.status === 'training' ? { scale: [1, 1.05, 1] } : {}}
                                transition={{ repeat: Infinity, duration: 1.2 }}
                            >
                                📱 Client {c.client_id}
                            </motion.div>
                        ))}
                    </div>

                    {/* Arrows */}
                    <div className="flex flex-col items-center gap-1 mx-3">
                        {[0, 1, 2].map(i => (
                            <motion.div
                                key={i}
                                className={`w-8 h-0.5 rounded ${aggregation === 'in_progress' ? 'bg-yellow-400' : aggregation === 'completed' ? 'bg-green-400' : 'bg-white/15'}`}
                                animate={aggregation === 'in_progress' ? { opacity: [0.3, 1, 0.3] } : {}}
                                transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                            />
                        ))}
                    </div>

                    {/* Server */}
                    <motion.div
                        className={`px-4 py-4 rounded-xl border text-center min-w-[100px] ${aggregation === 'in_progress' ? 'bg-yellow-500/15 border-yellow-500/30' :
                                aggregation === 'completed' ? 'bg-green-500/15 border-green-500/30' :
                                    'bg-white/[0.04] border-white/10'
                            }`}
                        animate={aggregation === 'in_progress' ? { scale: [1, 1.05, 1] } : {}}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                        <div className="text-lg mb-1">🖥️</div>
                        <div className={`text-xs font-semibold ${aggregation === 'in_progress' ? 'text-yellow-400' :
                                aggregation === 'completed' ? 'text-green-400' : 'text-white/50'
                            }`}>
                            {aggregation === 'in_progress' ? 'Aggregating...' : 'FL Server'}
                        </div>
                    </motion.div>

                    {/* Arrow to global model */}
                    <div className="flex flex-col items-center gap-1 mx-3">
                        {[0, 1, 2].map(i => (
                            <motion.div
                                key={i}
                                className={`w-8 h-0.5 rounded ${aggregation === 'completed' ? 'bg-green-400' : 'bg-white/15'}`}
                                animate={aggregation === 'completed' ? { opacity: [0.4, 1, 0.4] } : {}}
                                transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                            />
                        ))}
                    </div>

                    {/* Global Model */}
                    <motion.div
                        className={`px-4 py-4 rounded-xl border text-center min-w-[100px] ${aggregation === 'completed' ? 'bg-primary-500/15 border-primary-500/30' : 'bg-white/[0.04] border-white/10'
                            }`}
                        animate={aggregation === 'completed' ? { scale: [1, 1.03, 1] } : {}}
                        transition={{ repeat: Infinity, duration: 2 }}
                    >
                        <div className="text-lg mb-1">🤖</div>
                        <div className={`text-xs font-semibold ${aggregation === 'completed' ? 'text-primary-400' : 'text-white/50'}`}>
                            Global Model
                        </div>
                    </motion.div>
                </div>
            </motion.div>

            {/* Start Training Controls */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                className="glass-card p-6">
                <h2 className="text-lg font-semibold text-white/80 mb-5 flex items-center gap-2">
                    🚀 Start Distributed Training
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                    <div>
                        <label className="block text-sm text-white/60 mb-2">Rounds</label>
                        <input type="number" min={1} max={20} value={trainConfig.num_rounds}
                            onChange={e => setTrainConfig(p => ({ ...p, num_rounds: parseInt(e.target.value) || 3 }))} />
                    </div>
                    <div>
                        <label className="block text-sm text-white/60 mb-2">Clients</label>
                        <input type="number" min={2} max={10} value={trainConfig.num_clients}
                            onChange={e => setTrainConfig(p => ({ ...p, num_clients: parseInt(e.target.value) || 5 }))} />
                    </div>
                    <div>
                        <label className="block text-sm text-white/60 mb-2">DP Noise (σ)</label>
                        <input type="number" min={0} max={1} step={0.001} value={trainConfig.dp_noise_std}
                            onChange={e => setTrainConfig(p => ({ ...p, dp_noise_std: parseFloat(e.target.value) || 0 }))} />
                    </div>
                </div>
                <motion.button
                    onClick={startTraining}
                    disabled={loading || isTraining}
                    className="btn-primary px-8 py-3"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    <span className="flex items-center gap-2">
                        {(loading || isTraining) ? (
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

                <AnimatePresence>
                    {error && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                            ⚠️ {error}
                        </motion.div>
                    )}
                    {success && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="mt-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
                            ✅ {success}
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Client Cards Grid */}
            <div>
                <h2 className="text-lg font-semibold text-white/80 mb-4 flex items-center gap-2">
                    📱 Simulated Devices
                    {clients.length > 0 && (
                        <span className="text-xs text-white/40 font-normal">({completedClients}/{clients.length} completed)</span>
                    )}
                </h2>
                {clients.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                        {clients.map(client => (
                            <ClientCard key={client.client_id} client={client} />
                        ))}
                    </div>
                ) : (
                    <div className="glass-card p-10 text-center">
                        <div className="text-3xl mb-3">📱</div>
                        <div className="text-white/50 text-sm">No clients yet. Start a training round to see simulated devices.</div>
                    </div>
                )}
            </div>
        </div>
    )
}
