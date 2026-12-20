import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Chart as ChartJS } from 'chart.js'
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './index.css'
import App from './App.jsx'

// Quem pediu menos movimento no sistema recebe os gráficos já desenhados, sem animação.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) ChartJS.defaults.animation = false

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
