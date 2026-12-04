import { defineConfig, devices } from '@playwright/test';

const puerto = process.env.E2E_PUERTO ?? '4180';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: { baseURL: `http://localhost:${puerto}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npx vite preview --port ${puerto} --strictPort`,
    url: `http://localhost:${puerto}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
