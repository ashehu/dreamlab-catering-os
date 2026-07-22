import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { cloudflare } from '@cloudflare/vite-plugin'
import vinext from 'vinext'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins:
    mode === 'test' || mode === 'pages'
      ? [react()]
      : [
          vinext(),
          cloudflare({
            viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
          }),
        ],
  test: {
    environment: 'jsdom',
  },
}))
