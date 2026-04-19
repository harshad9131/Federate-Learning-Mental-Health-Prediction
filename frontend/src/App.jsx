import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import AnimatedBackground from './components/AnimatedBackground'
import Prediction from './pages/Prediction'
import BatchUpload from './pages/BatchUpload'
import History from './pages/History'
import Insights from './pages/Insights'
import FederatedDashboard from './pages/FederatedDashboard'
import Clients from './pages/Clients'

function App() {
  return (
    <BrowserRouter>
      <AnimatedBackground />
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 px-4 py-8">
          <Routes>
            <Route path="/" element={<Prediction />} />
            <Route path="/batch" element={<BatchUpload />} />
            <Route path="/history" element={<History />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/training" element={<FederatedDashboard />} />
            <Route path="/clients" element={<Clients />} />
          </Routes>
        </main>
        <footer className="text-center py-4 text-white/20 text-xs">
          MindSense — Privacy-Preserving Federated Mental Health Risk Detection
        </footer>
      </div>
    </BrowserRouter>
  )
}

export default App
