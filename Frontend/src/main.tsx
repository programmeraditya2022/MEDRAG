import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './journal.css'
import App from './live/Portal.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
