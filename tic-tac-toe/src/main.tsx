import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <footer className="site-footer" aria-label="Site footer">
      Built by Arnav Agarwal
    </footer>
  </React.StrictMode>,
)
