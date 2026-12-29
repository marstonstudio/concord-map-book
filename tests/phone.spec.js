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
