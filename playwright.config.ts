import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'phone', use: devices['iPhone 15'] },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    port: 4173,
  },
})
