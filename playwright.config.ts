import { defineConfig } from '@playwright/test';

// ブラウザのダウンロードを避けるため、インストール済みの Chrome (channel: 'chrome') を使う
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  use: { baseURL: 'http://localhost:4183', channel: 'chrome', headless: true, viewport: { width: 1280, height: 800 } },
  webServer: { command: 'npm run preview', url: 'http://localhost:4183', reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
});
