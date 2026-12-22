import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import vercel from './vercel.json' with { type: 'json' }

// The preview sends the same site-wide headers as Vercel, so the browser tests cover them.
const siteWide = vercel.headers.find(({ source }) => source === '/(.*)')!.headers

export default defineConfig({
  plugins: [vue()],
  preview: { headers: Object.fromEntries(siteWide.map(({ key, value }) => [key, value])) },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
