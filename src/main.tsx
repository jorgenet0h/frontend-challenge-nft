import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { startMocks } from './mocks/browser'

// Os mocks (MSW) precisam estar ativos ANTES de o App carregar: o socket.io-client
// captura o WebSocket global ao ser avaliado.
await startMocks()
const { default: App } = await import('./App')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
