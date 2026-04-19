import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'

const FIELDS = [
  { key: 'screen_time_hours', label: 'Screen Time', unit: 'hours', min: 0, max: 24, step: 0.5, defaultVal: 5, icon: '📱' },
  { key: 'daily_unlocks', label: 'Daily Unlocks', unit: 'times', min: 0, max: 500, step: 1, defaultVal: 80, icon: '🔓' },
  { key: 'app_usage_social', label: 'Social Media Usage', unit: 'hours', min: 0, max: 24, step: 0.5, defaultVal: 2, icon: '💬' },
  { key: 'sleep_hours', label: 'Sleep Hours', unit: 'hours', min: 0, max: 24, step: 0.5, defaultVal: 7, icon: '😴' },
  { key: 'night_phone_usage', label: 'Night Phone Usage', unit: 'hours', min: 0, max: 24, step: 0.1, defaultVal: 0.5, icon: '🌙' },
  { key: 'call_frequency', label: 'Call Frequency', unit: 'calls/day', min: 0, max: 100, step: 1, defaultVal: 6, icon: '📞' },
  { key: 'message_frequency', label: 'Message Frequency', unit: 'msgs/day', min: 0, max: 500, step: 1, defaultVal: 35, icon: '✉️' },
]

const riskStyles = {
  Low: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.25)' },
  Medium: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.25)' },
  High: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.25)' },
}

export default function Prediction() {
  const [form, setForm] = useState(
    Object.fromEntries(FIELDS.map(f => [f.key, f.defaultVal]))
  )
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError(null)
    try {
      const res = await api.predict(form)
      setResult(res)
    } catch (e) {
      setError(e.json?.detail || e.message || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: Number(value) }))

  const style = result ? riskStyles[result.risk_level] || riskStyles.Medium : null

  // Compute max absolute SHAP value for scaling bars
  const maxShap = result?.shap_values?.length
    ? Math.max(...result.shap_values.map(s => Math.abs(s.impact)), 0.01)
    : 1

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-300 via-primary-400 to-blue-400 bg-clip-text text-transparent">
          Mental Health Risk Prediction
        </h1>
        <p className="text-white/50 mt-2 text-lg">
          Enter your smartphone usage patterns to assess mental health risk
        </p>
      </motion.div>

      {/* Form Card */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="glass-card p-8"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FIELDS.map((field, i) => (
              <motion.div
                key={field.key}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <label className="flex items-center gap-2 text-sm font-medium text-white/70 mb-2">
                  <span>{field.icon}</span>
                  <span>{field.label}</span>
                  <span className="text-white/30 text-xs ml-auto">{field.unit}</span>
                </label>
                <input
                  type="number"
                  step={field.step}
                  min={field.min}
                  max={field.max}
                  value={form[field.key]}
                  onChange={(e) => update(field.key, e.target.value)}
                  placeholder={`${field.min}–${field.max}`}
                />
              </motion.div>
            ))}
          </div>

          <div className="flex justify-center pt-2">
            <motion.button
              type="submit"
              disabled={loading}
              className="btn-primary text-base px-10 py-3.5"
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
            >
              <span className="flex items-center gap-2">
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Analyzing...
                  </>
                ) : (
                  <>🧠 Predict Mental Health Risk</>
                )}
              </span>
            </motion.button>
          </div>
        </form>
      </motion.div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-4 border-red-500/30 text-red-400 text-center"
          >
            ⚠️ {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="glass-card p-8"
          >
            <h2 className="text-xl font-semibold text-white/90 mb-6 text-center">
              Prediction Result
            </h2>

            {/* Score, Risk, Confidence */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {/* Mental Health Score */}
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="flex flex-col items-center"
              >
                <div className="relative w-32 h-32">
                  <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
                    <circle cx="64" cy="64" r="56" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                    <motion.circle
                      cx="64" cy="64" r="56" fill="none"
                      stroke={style?.color || '#8b5cf6'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 56}
                      initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - result.mental_health_score / 100) }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <motion.span
                      className="text-3xl font-bold"
                      style={{ color: style?.color }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                    >
                      {result.mental_health_score}
                    </motion.span>
                    <span className="text-white/40 text-xs">/ 100</span>
                  </div>
                </div>
                <span className="text-white/50 text-sm mt-2">Mental Health Score</span>
              </motion.div>

              {/* Risk Level */}
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
                className="flex flex-col items-center justify-center"
              >
                <div
                  className="px-6 py-3 rounded-xl text-lg font-bold"
                  style={{
                    color: style?.color,
                    backgroundColor: style?.bg,
                    border: `1px solid ${style?.border}`,
                  }}
                >
                  {result.risk_level} Risk
                </div>
                <span className="text-white/50 text-sm mt-2">Risk Level</span>
              </motion.div>

              {/* Confidence */}
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.4, type: 'spring' }}
                className="flex flex-col items-center justify-center"
              >
                <span className="text-3xl font-bold text-primary-400">
                  {result.confidence}%
                </span>
                <span className="text-white/50 text-sm mt-2">Confidence</span>
              </motion.div>
            </div>

            {/* SHAP Explanation — Signed Impact Bars */}
            {result.shap_values && result.shap_values.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <h3 className="text-lg font-semibold text-white/80 mb-1">
                  🔍 SHAP Feature Impact
                </h3>
                <p className="text-xs text-white/40 mb-4">
                  Top features affecting this prediction — sorted by absolute SHAP impact
                </p>
                <div className="space-y-3">
                  {result.shap_values.map((sv, i) => {
                    const isPositive = sv.impact >= 0
                    const barWidth = Math.min((Math.abs(sv.impact) / maxShap) * 100, 100)
                    const exp = result.explanation?.[i]

                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 + i * 0.08 }}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-white/70">{sv.feature}</span>
                          <span className={`text-xs font-mono font-medium ${isPositive ? 'text-red-400' : 'text-green-400'}`}>
                            {isPositive ? '+' : ''}{sv.impact.toFixed(4)}
                          </span>
                        </div>
                        {/* Bidirectional bar: center = 0, left = negative, right = positive */}
                        <div className="relative h-3 rounded-full bg-white/[0.06] overflow-hidden">
                          {isPositive ? (
                            <motion.div
                              className="absolute left-1/2 top-0 h-full rounded-r-full bg-gradient-to-r from-red-500/60 to-red-400"
                              initial={{ width: 0 }}
                              animate={{ width: `${barWidth / 2}%` }}
                              transition={{ duration: 0.8, delay: 0.8 + i * 0.08 }}
                            />
                          ) : (
                            <motion.div
                              className="absolute top-0 h-full rounded-l-full bg-gradient-to-l from-green-500/60 to-green-400"
                              style={{ right: '50%' }}
                              initial={{ width: 0 }}
                              animate={{ width: `${barWidth / 2}%` }}
                              transition={{ duration: 0.8, delay: 0.8 + i * 0.08 }}
                            />
                          )}
                          {/* Center line */}
                          <div className="absolute left-1/2 top-0 w-px h-full bg-white/20" />
                        </div>
                        {exp?.message && (
                          <p className="text-xs text-white/40 mt-1">{exp.message}</p>
                        )}
                      </motion.div>
                    )
                  })}
                </div>
                <div className="flex justify-between mt-3 text-xs text-white/30">
                  <span>← Decreases risk</span>
                  <span>Increases risk →</span>
                </div>
              </motion.div>
            )}

            {/* Fallback: show old-style explanations if no SHAP values */}
            {(!result.shap_values || result.shap_values.length === 0) && result.explanation?.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <h3 className="text-lg font-semibold text-white/80 mb-4">
                  🔍 Prediction Explanation
                </h3>
                <div className="space-y-3">
                  {result.explanation.map((exp, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.7 + i * 0.08 }}
                      className="flex items-center gap-4"
                    >
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-white/70">{exp.feature}</span>
                          <span className="text-xs text-white/40">{exp.importance}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-blue-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(exp.importance * 3, 100)}%` }}
                            transition={{ duration: 0.8, delay: 0.8 + i * 0.08 }}
                          />
                        </div>
                        <p className="text-xs text-white/40 mt-1">{exp.message}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
