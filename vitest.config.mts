import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Testes de componente e de rota (*.spec.ts[x]). Os testes de funções puras continuam em
// node:test (*.test.mjs, `pnpm test`); os dois conjuntos não se misturam.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    testTimeout: 20000,
    include: ['**/*.spec.{ts,tsx}'],
    exclude: ['node_modules/**', '.next/**'],
    setupFiles: ['./vitest.setup.ts'],
  },
})
