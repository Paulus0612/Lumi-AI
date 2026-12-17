import React from 'react'
import {createRoot} from 'react-dom/client'
import App from './App.jsx'
import './android.js'
import './style.css'

const packaged=import.meta.env.MODE==='packaged'
createRoot(document.getElementById('root')).render(<App/>)
if (import.meta.env.PROD && !packaged && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}
