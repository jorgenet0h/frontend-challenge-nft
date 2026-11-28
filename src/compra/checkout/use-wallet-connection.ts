import { useState } from 'react'

export const WALLET_PROVIDERS = [
  { id: 'metamask', label: 'MetaMask' },
  { id: 'walletconnect', label: 'WalletConnect' },
  { id: 'coinbase', label: 'Coinbase Wallet' },
] as const
export type WalletProviderId = (typeof WALLET_PROVIDERS)[number]['id']

export type ConnectionStatus = 'disconnected' | 'requesting' | 'connected' | 'refused'

export interface WalletConnection {
  status: ConnectionStatus
  walletId: string | null
  providerId: WalletProviderId | null
}

const IDLE: WalletConnection = { status: 'disconnected', walletId: null, providerId: null }

/**
 * Conexão da carteira SIMULADA (estado local da UI, nada vem da API): conectar abre uma
 * solicitação que o usuário aprova ou recusa; conectado pode desconectar. Trocar de carteira ou
 * de provedor invalida a conexão.
 */
export function useWalletConnection(walletId: string | null, providerId: WalletProviderId) {
  const [state, setState] = useState<WalletConnection>(IDLE)
  const stale = state.walletId !== walletId || state.providerId !== providerId
  const current: WalletConnection = stale ? IDLE : state
  return {
    ...current,
    isConnected: current.status === 'connected',
    request: () => {
      if (walletId) setState({ status: 'requesting', walletId, providerId })
    },
    approve: () => setState((s) => (s.status === 'requesting' ? { ...s, status: 'connected' } : s)),
    refuse: () => setState((s) => (s.status === 'requesting' ? { ...s, status: 'refused' } : s)),
    disconnect: () => setState(IDLE),
  }
}
