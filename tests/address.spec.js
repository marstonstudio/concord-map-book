import { test, expect, open, pick, link, infoButton, infoPage, landing } from "./site.js";

const has = (text) => new RegExp(text.replaceAll("$", "\\$"));

const longitude = (page) => Number(page.url().match(/center:([-\d.]+)/)[1]);

async function drag(page, x) {
  const before = longitude(page);
  await page.mouse.move(300, 200);
  await page.mouse.down();
  await page.mouse.move(300 + x, 200, { steps: 8 });
  await page.mouse.up();
  // The address must follow
  await expect.poll(() => Math.abs(longitude(page) - before)).toBeGreaterThan(0.0003);
}

test("the plain address opens the landing page @live", async ({ page }) => {
  await page.goto("/");
  await expect(landing(page)).toBeEnabled();
  expect(new URL(page.url()).hash).toBe("");
});

test("the address follows the map, and a reload keeps the view @live", async ({ page }) => {
  await open(page, { overlay: "concord-walling-1852" });
  await drag(page, 150);
  const address = page.url();
  await page.reload();
  await expect(infoButton(page)).toBeVisible();
  await expect(landing(page)).toHaveCount(0);
  await expect(page).toHaveURL(address);
  await expect(page.getByRole("button", { name: /Overlay 1852/ })).toBeVisible();
});

test("a bookmark opens the same view in a new tab", async ({ page, context }) => {
  await open(page);
  await pick(page, "Overlay", 1830);
  await expect(page).toHaveURL(has("overlay:concord-hales-1830"));
  const address = page.url();
  await page.goto("about:blank");
  await page.goto(address);
  await expect(page.getByRole("button", { name: /Overlay 1830/ })).toBeVisible();
  await expect(page).toHaveURL(address);
});

test("Back and Forward step through map changes and keep the place @live", async ({ page }) => {
  await open(page);
  await pick(page, "Overlay", 1852);
  await expect(page).toHaveURL(has("overlay:concord-walling-1852"));
  await pick(page, "Base", 2021);
  await expect(page).toHaveURL(has("base:massgis-orthos-2021"));
  await drag(page, 150);
  const place = page.url().match(/center:[^$]+/)[0];

  await page.goBack();
  await expect(page).toHaveURL(has("base:massgis-basemap$overlay:concord-walling-1852"));
  await page.goBack();
  await expect(page).toHaveURL(has("overlay:concord-walker-1906"));
  await expect(page).toHaveURL(has(place));
  await page.goForward();
  await expect(page).toHaveURL(has("overlay:concord-walling-1852"));
});

test("moving the map adds no Back steps", async ({ page }) => {
  await open(page);
  const steps = await page.evaluate(() => history.length);
  await drag(page, 120);
  await drag(page, -60);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => history.length)).toBe(steps);
});

test("Back closes the info page, and a reload keeps it open", async ({ page }) => {
  await open(page);
  await infoButton(page).click();
  await expect(infoPage(page)).toBeVisible();
  await page.reload();
  await expect(infoPage(page)).toBeVisible();
  await page.goBack();
  await expect(infoPage(page)).toHaveCount(0);
  await expect(infoButton(page)).toBeVisible();
});

test("Back returns to the landing page", async ({ page }) => {
  await page.goto("/");
  await landing(page).click();
  await expect(page).toHaveURL(has("view:share"));
  await page.goBack();
  await expect(landing(page)).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
});

test("a link pasted into an open tab works", async ({ page }) => {
  await open(page);
  await page.evaluate((l) => { location.hash = l.slice(1); }, link({ overlay: "concord-hales-1830", zoom: 15 }));
  await expect(page.getByRole("button", { name: /Overlay 1830/ })).toBeVisible();
  await expect(page).toHaveURL(has("zoom:15.00"));
});

test("a broken link opens the default view", async ({ page }) => {
  await page.goto("/#/view:share$mode:odd$center:here$zoom:-3$base:none$overlay:gone");
  await expect(page).toHaveURL(has("mode:glass"));
  await expect(page).toHaveURL(has("base:massgis-basemap$overlay:concord-walker-1906"));
});

test("an older link with coded signs still works", async ({ page }) => {
  await page.goto(link({ overlay: "concord-walling-1852" }).replaceAll("$", "%24"));
  await expect(page.getByRole("button", { name: /Overlay 1852/ })).toBeVisible();
});
