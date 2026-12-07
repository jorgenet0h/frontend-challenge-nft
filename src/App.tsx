import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { SessionProvider } from '@/auth/session-provider'
import { ToastProvider } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'
import { queryClient as defaultQueryClient } from '@/lib/query-client'
import { RealtimeProvider } from '@/realtime/realtime-provider'
import { router as defaultRouter } from '@/router'

interface AppProps {
  /** Injetáveis para testes (histórico em memória, cache isolado). */
  router?: typeof defaultRouter
  queryClient?: QueryClient
}

export default function App({ router = defaultRouter, queryClient = defaultQueryClient }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ToastProvider>
          <RealtimeProvider>
            <TooltipProvider delayDuration={200}>
              <RouterProvider router={router} />
            </TooltipProvider>
          </RealtimeProvider>
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  )
}
