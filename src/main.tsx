import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { installInferenceFetchProxy } from './inferenceFetch'
import './index.css'
import App from './App.tsx'

installInferenceFetchProxy()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
