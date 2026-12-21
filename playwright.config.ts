import { defineConfig, devices } from '@playwright/test'

// Set BASE_URL to test a server that is already running.
const { BASE_URL } = process.env

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  use: { baseURL: BASE_URL ?? 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'phone', use: devices['iPhone 15'] },
  ],
  webServer: BASE_URL
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --strictPort',
        port: 4173,
      },
})
