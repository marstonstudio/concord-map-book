import { test, expect, open, infoButton, infoPage } from "./site.js";

const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("the landing page fits a phone @live", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Search places" })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("the map, info page and Back work on a phone @live", async ({ page }) => {
  await open(page, { overlay: "concord-walling-1852" });
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await infoButton(page).click();
  await expect(infoPage(page)).toContainText("The story of this map");
  await page.goBack();
  await expect(infoPage(page)).toHaveCount(0);
});

test("the drag handle stays under a point's popup, and still drags", async ({ page }) => {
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
            properties: { title: "Test title", description: "A few words of text. ".repeat(12) },
          },
        ],
      },
    }),
  );
  await open(page, { overlay: "concord-encampment-1859", center });
  await expect(page.locator("#data-layer-badge")).toContainText("1 point displayed");
  const handle = page.locator("#drag-handle");
  const middle = async () => {
    const box = await handle.boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const onTop = ([x, y]) =>
    page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest("#drag-handle, .scratch-popup")?.className ?? "",
      [x, y],
    );

  const popup = page.locator(".scratch-popup");
  await expect(async () => {
    await page.locator("#map-div").click();
    await expect(popup).toContainText("Test title", { timeout: 500 });
  }).toPass();
  await expect.poll(async () => onTop(await middle())).toContain("scratch-popup");

  await page.getByRole("button", { name: "Close" }).click();
  const [x, y] = await middle();
  expect(await onTop([x, y])).toContain("cursor-move");
  const address = page.url();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 40, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await middle())[0] - x)).toBeGreaterThan(40);
  expect(page.url()).toBe(address);
});
