import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// socket.io-client: usar o build de navegador, pois o build de Node usa
// binaryType = nodebuffer, que o WebSocket interceptado pelo MSW não entrega.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'socket.io-client': fileURLToPath(
        new URL('./node_modules/socket.io-client/dist/socket.io.esm.min.js', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/*.d.ts', 'src/mocks/**'],
      reporter: ['text-summary', 'text', 'lcov'],
      // Mínimo exigido pelo CI (base medida: 93,4 / 90,0 / 90,8 / 94,6). Ver docs/CI.md.
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
