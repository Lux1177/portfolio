import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4192',
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4192 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4192',
    reuseExistingServer: false,
  },
})
