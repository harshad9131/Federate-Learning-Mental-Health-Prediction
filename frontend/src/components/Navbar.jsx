import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'

const links = [
  { to: '/', label: 'Predict', icon: '🧠' },
  { to: '/batch', label: 'Batch', icon: '📊' },
  { to: '/history', label: 'History', icon: '📋' },
  { to: '/insights', label: 'Insights', icon: '💡' },
  { to: '/training', label: 'Training', icon: '🔄' },
  { to: '/clients', label: 'Clients', icon: '📱' },
]

export default function Navbar() {
  const location = useLocation()
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/[0.03] border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-blue-500 flex items-center justify-center text-sm transition-transform group-hover:scale-110">
              🧠
            </div>
            <span className="text-lg font-bold bg-gradient-to-r from-primary-400 to-blue-400 bg-clip-text text-transparent">
              MindSense
            </span>
          </Link>
          <div className="flex gap-1">
            {links.map(({ to, label, icon }) => {
              const isActive = location.pathname === to
              return (
                <Link key={to} to={to} className="relative">
                  <motion.div
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive
                      ? 'text-white'
                      : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
                      }`}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <span className="text-sm">{icon}</span>
                    <span>{label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute inset-0 bg-white/[0.08] rounded-lg border border-white/[0.1]"
                        style={{ zIndex: -1 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}
