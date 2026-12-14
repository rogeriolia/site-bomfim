import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { captureLeadAttributionFromLocation } from './utils/leadAttribution.js'
import './styles/index.css'

captureLeadAttributionFromLocation()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter>
  </React.StrictMode>,
)
