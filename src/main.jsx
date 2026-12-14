import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { captureLeadAttributionFromLocation } from './utils/leadAttribution.js'
import './styles/index.css'

try {
  const h = window.location.hostname
  if ((h === 'www.4lia.com.br' || h === '4lia.com.br') && window.location.pathname.startsWith('/site-bomfim')) {
    window.location.replace(
      `https://bomfim-v2.4lia.com.br${window.location.pathname}${window.location.search}${window.location.hash}`,
    )
  }
} catch {
  /* ignore */
}

captureLeadAttributionFromLocation()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter>
  </React.StrictMode>,
)
