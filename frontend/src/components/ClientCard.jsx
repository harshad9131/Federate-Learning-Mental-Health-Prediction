import { motion } from 'framer-motion'

const statusConfig = {
    idle: { color: 'bg-gray-500/20 text-gray-400 border-gray-500/30', dot: 'bg-gray-400', label: 'Idle' },
    training: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', dot: 'bg-yellow-400 animate-pulse', label: 'Training' },
    completed: { color: 'bg-green-500/20 text-green-400 border-green-500/30', dot: 'bg-green-400', label: 'Completed' },
}

export default function ClientCard({ client }) {
    const { client_id, dataset_size, status, accuracy, loss } = client
    const cfg = statusConfig[status] || statusConfig.idle
    const progressPercent = status === 'completed' ? 100 : status === 'training' ? 60 : 0

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: client_id * 0.08 }}
            className="glass-card p-5 flex flex-col gap-3"
        >
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/30 to-blue-500/30 flex items-center justify-center text-lg border border-white/10">
                        📱
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-white/90">Client {client_id}</div>
                        <div className="text-xs text-white/40">{dataset_size} samples</div>
                    </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 ${cfg.color}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}></span>
                    {cfg.label}
                </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-white/[0.06] rounded-full h-1.5 overflow-hidden">
                <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-primary-500 to-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.8, ease: 'easeInOut' }}
                />
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/[0.03] rounded-lg p-2.5 text-center">
                    <div className="text-xs text-white/40 mb-0.5">Accuracy</div>
                    <div className={`text-sm font-bold ${status === 'completed' ? 'text-green-400' : 'text-white/30'}`}>
                        {status === 'completed' ? `${(accuracy * 100).toFixed(1)}%` : '—'}
                    </div>
                </div>
                <div className="bg-white/[0.03] rounded-lg p-2.5 text-center">
                    <div className="text-xs text-white/40 mb-0.5">Loss</div>
                    <div className={`text-sm font-bold ${status === 'completed' ? 'text-red-400' : 'text-white/30'}`}>
                        {status === 'completed' ? loss.toFixed(4) : '—'}
                    </div>
                </div>
            </div>
        </motion.div>
    )
}
