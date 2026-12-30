import { test, expect, open, VILLAGE, landing } from "./site.js";

test("search goes to the place that was picked", async ({ page }) => {
  // A made-up answer, so the tests don't use up our searches
  await page.route("https://api.maptiler.com/geocoding/**", (route) =>
    route.fulfill({
      json: {
        features: [
          {
            type: "Feature",
            place_name: "Test place, Concord",
            properties: {},
            geometry: { type: "Point", coordinates: [-71.352, 42.4585] },
          },
        ],
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Search places" }).click();
  await page.getByPlaceholder("Enter address or location ...").fill("test place");
  await page.getByText("Test place, Concord").click();
  await expect(page).toHaveURL(/center:-71\.352000,42\.458500\$zoom:17/);
});

test("the photographs load and can be cleared", async ({ page }) => {
  await open(page, { center: VILLAGE });
  await page.locator(".control-tab", { hasText: "Research" }).click();
  await page.getByRole("button", { name: /Load data from/ }).click();
  await page.getByText("Historic photographs", { exact: true }).click();
  const badge = page.locator("#data-layer-badge");
  await expect(badge).toContainText(/[1-9]\d* points displayed from/);
  await badge.getByRole("button", { name: "Clear data" }).click();
  await expect(badge).toHaveCount(0);
});

test("the 1859 map brings its own points", async ({ page }) => {
  await open(page, { overlay: "concord-encampment-1859", center: [-71.3959, 42.462] });
  await expect(page.locator("#data-layer-badge")).toContainText(/[1-9]\d* points displayed/);
});

test("a point shows its title and description, with a link in the text", async ({ page }) => {
  const center = [-71.3959, 42.462];
  await page.route("**/points/concord-encampment-1859.geojson", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: { type: "Point", coordinates: center },
            properties: { title: "Test title", description: "Test [source](https://example.org/#part)." },
          },
        ],
      },
    }),
  );
  await open(page, { overlay: "concord-encampment-1859", center });
  await expect(page.locator("#data-layer-badge")).toContainText("1 point displayed");
  const popup = page.locator(".scratch-popup");
  await expect(async () => {
    await page.locator("#map-div").click();
    await expect(popup).toContainText("Test title", { timeout: 500 });
  }).toPass();
  await expect(popup).toContainText("Test source.");
  await expect(popup.locator("a")).toHaveAttribute("href", "https://example.org/#part");
  await expect(popup.locator("a")).toHaveAttribute("target", "_blank");
});

test("the landing page shows each year", async ({ page }) => {
  await page.goto("/");
  for (const year of [1794, 1830, 1852, 1875, 1889, 1906, 1918, 1950, 1987]) {
    await page.getByRole("button", { name: String(year), exact: true }).click();
    await expect(landing(page)).toContainText(String(year));
    await expect
      .poll(() => page.locator("img.old").evaluate((i) => i.complete && i.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("address changes send no extra page views, and a local copy sends none @live", async ({ page }) => {
  await open(page);
  await page.mouse.move(300, 200);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(1500);
  const sent = await page.evaluate(() =>
    (window.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[0] === "config" || a[1] === "page_view"),
  );
  expect(sent.length).toBe(process.env.LIVE ? 1 : 0);
  expect(JSON.stringify(sent)).not.toContain("view:share");
});
