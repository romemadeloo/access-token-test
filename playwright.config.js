// @ts-check
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests', // Folder where your test files are stored
  timeout: 60 * 1000, // 60 seconds per test
  expect: {
    timeout: 5000, // Timeout for assertions
  },
  fullyParallel: true, // Run tests in parallel
  forbidOnly: !!process.env.CI, // Prevent .only() in CI
  retries: process.env.CI ? 2 : 0, // Retry failed tests in CI
  reporter: [
    ['list'], // Show basic list in terminal
    ['html', { outputFolder: 'playwright-report', open: 'never' }], // Generate HTML report
  ],
  use: {
    baseURL: 'https://www.ozstickerprinting.com/', // Default URL, can override per test
    headless: false, // Set to false if you want to see the browser
    viewport: { width: 960, height: 1080 },
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure', // Take screenshot when test fails
    video: 'retain-on-failure', // Record video on failure
  },

//   projects: [
//     {
//       name: 'chromium',
//       use: { ...devices['Desktop Chrome'] },
//     },
//     {
//       name: 'firefox',
//       use: { ...devices['Desktop Firefox'] },
//     },
//   ],

  // Optional: web server setup if you're testing local apps
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
