import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  expect: { timeout: 7000 },
  workers: 2,
  reporter: "list",
  use: { baseURL: "http://localhost:4173", actionTimeout: 10000, screenshot: "only-on-failure", trace: { mode: "retain-on-failure", screenshots: false } },
  projects: [
    // Chromium's silent output still advances its native media clock on
    // headless Macs where the physical audio device is idle.
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], launchOptions:{args:["--disable-audio-output"]}, viewport: { width: 1440, height: 900 } } },
    { name: "iphone-webkit", use: { ...devices["iPhone 15 Pro Max"], defaultBrowserType: "webkit", viewport: { width: 430, height: 932 } } },
  ],
  webServer: { command: "npm run preview -- --port 4173", url: "http://localhost:4173", reuseExistingServer: !process.env.CI },
});
