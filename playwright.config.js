import { defineConfig, devices } from "@playwright/test";

// LIVE=1 tests the public site; otherwise the site code is built and served here
const live = Boolean(process.env.LIVE);
const local = "http://localhost:4173";

export default defineConfig({
  testDir: "tests",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: live ? "https://concordmapbook.org" : local,
    channel: "chrome",
    viewport: { width: 1280, height: 800 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", testIgnore: /phone/ },
    {
      name: "phone",
      testMatch: /phone/,
      use: { ...devices["Pixel 7"], channel: "chrome" },
    },
  ],
  webServer: live
    ? undefined
    : {
        command: "npm run build && npm run preview -- --port 4173 --strictPort",
        url: local,
        reuseExistingServer: false,
        timeout: 60_000,
      },
});
