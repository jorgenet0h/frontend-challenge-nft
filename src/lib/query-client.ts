import { QueryClient } from '@tanstack/react-query'

/** Cliente de cache único do app (as fatias de sessão e tempo real o importam para limpar/invalidar). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
})
