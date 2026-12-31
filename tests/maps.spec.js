import { test, expect, open, maps, infoButton, infoPage, tilesLoaded, link } from "./site.js";

test("the list holds the 20 historic maps", () => {
  expect(new Set(maps.map((m) => m.id)).size).toBe(maps.length);
  expect(maps.map((m) => Number(m.year))).toEqual([
    1794, 1830, 1852, 1859, 1875, 1887, 1889, 1889, 1892, 1897, 1903, 1906, 1909, 1918, 1918, 1928, 1950, 1950, 1970, 1987,
  ]);
});

for (const map of maps) {
  test(`${map.year} ${map.publisherShort} loads as overlay and as base @live`, async ({ page }) => {
    const loaded = tilesLoaded(page, map.id);
    await open(page, { overlay: map.id, center: map.center });
    await expect(page.getByRole("button", { name: new RegExp(`Overlay ${map.year}`) })).toBeVisible();
    await expect.poll(loaded).toBeGreaterThan(2);

    await page.goto("about:blank");
    const other = map.id === "concord-walker-1906" ? "concord-walling-1852" : "concord-walker-1906";
    const asBase = tilesLoaded(page, map.id);
    await open(page, { base: map.id, overlay: other, center: map.center });
    await expect(page.getByRole("button", { name: new RegExp(`Base ${map.year}`) })).toBeVisible();
    await expect.poll(asBase).toBeGreaterThan(2);
  });

  test(`${map.year} ${map.publisherShort} has a complete info page`, async ({ page }) => {
    await open(page, { overlay: map.id, center: map.center });
    await infoButton(page).click();
    const info = infoPage(page);
    await expect(info.getByRole("tab", { name: /Overlay layer/ })).toContainText(String(map.year));
    for (const heading of ["The story of this map", "Sources", "Copyright"]) {
      await expect(info.getByRole("heading", { name: heading })).toBeVisible();
    }
    await expect(info).toContainText(/(is|are) (very likely )?in the public domain\./);
    await expect(info).toContainText("CC0");
    await expect(info).toContainText(`https://data.concordmapbook.org/tiles/${map.id}`);
    for (const word of ["Please credit", "Discover Concord", "householders", "undefined"]) {
      await expect(info).not.toContainText(word);
    }
    await info.getByRole("tab", { name: /Base layer/ }).click();
    await expect(info.getByRole("heading", { name: "About this map" })).toBeVisible();
  });
}

test("the arrow leads to a map that is off the view", async ({ page }) => {
  await open(page, { overlay: "concord-encampment-1859", center: [-71.33, 42.47] });
  const arrow = page.getByRole("button", { name: /^1859 map: .*(miles?|feet)/ });
  await expect(arrow).toBeVisible();
  const loaded = tilesLoaded(page, "concord-encampment-1859");
  await arrow.click();
  await expect(arrow).toHaveCount(0);
  await expect.poll(loaded).toBeGreaterThan(0);
});

test("every map on the About page opens", async ({ page }) => {
  await page.goto("/about.html");
  const links = await page.locator('a[href*="overlay:"]').evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  const ids = links.map((l) => l.match(/overlay:([\w-]+)/)[1]);
  expect(ids.filter((id) => !maps.some((m) => m.id === id))).toEqual([]);
  expect(new Set(ids).size).toBeGreaterThan(12);
  await page.goto(links[0]);
  await expect(infoButton(page)).toBeVisible();
});
