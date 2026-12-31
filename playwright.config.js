import { defineConfig, devices } from "@playwright/test";

// LIVE=1 tests the public site; otherwise the site code is built and served here
const live = Boolean(process.env.LIVE);
const local = "http://localhost:4173";

export default defineConfig({
  testDir: "tests",
  // Each run empties its own folder, so a live run and a local one can go side by side
  outputDir: live ? "test-results/live" : "test-results/local",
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
        // Its own folder: dist stays the build that was published
        command:
          "npx vite build --outDir test-results/site && npx vite preview --outDir test-results/site --port 4173 --strictPort",
        url: local,
        reuseExistingServer: false,
        timeout: 60_000,
      },
});
