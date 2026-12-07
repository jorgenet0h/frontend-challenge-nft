// Ativação dos mocks no navegador: VITE_MOCKS=on (também no build de demonstração).
// Aceita ?scenario=<nome> e ?reset=1 na URL.
import { initDb, resetDb } from './db'
import { SCENARIO_STORAGE_KEY, mockControl } from './control'
import { rescheduleSettlements, setScenario } from './runtime'
import { isScenarioName } from './scenarios'

export async function startMocks(): Promise<void> {
  if (import.meta.env.VITE_MOCKS !== 'on') return

  const params = new URLSearchParams(window.location.search)
  let stored: string | null = null
  try {
    stored = localStorage.getItem(SCENARIO_STORAGE_KEY)
  } catch {
    /* ignora */
  }
  const requested = params.get('scenario') ?? stored ?? 'default'
  const scenario = setScenario(isScenarioName(requested) ? requested : 'default')
  try {
    localStorage.setItem(SCENARIO_STORAGE_KEY, scenario)
  } catch {
    /* ignora */
  }

  if (params.get('reset') === '1') await resetDb(scenario)
  else await initDb(scenario)
  rescheduleSettlements()

  window.__mock = mockControl

  const [{ setupWorker }, { handlers }] = await Promise.all([import('msw/browser'), import('./handlers')])
  const worker = setupWorker(...handlers)
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
}
