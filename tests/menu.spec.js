import instance from "../src/config/instance.json" with { type: "json" };
import {
  expect,
  infoButton,
  infoPage,
  maps,
  menuButton,
  open,
  pick,
  test,
  topology,
} from "./site.js";

const menu = (page) => page.locator(".layer-menu");
const row = (page, name) => menu(page).getByRole("button", { name });

test("the first list counts the maps in the timeline and in each category", async ({ page }) => {
  await open(page);
  await menuButton(page, "Overlay").click();
  // Every historic map, and the two modern layers
  await expect(row(page, /^Timeline/)).toContainText(`${maps.length + 2} maps`);
  const names = [...new Set(maps.map((m) => m.category))];
  expect(names).not.toContain(undefined);
  for (const name of names) {
    const members = maps.filter((m) => m.category === name);
    await expect(row(page, new RegExp(`^${name}`))).toContainText(
      `${members.length} ${members.length === 1 ? "map" : "maps"}`,
    );
  }
});

test("a category describes its maps, and the menu opens there next time", async ({ page }) => {
  await open(page);
  await menuButton(page, "Overlay").click();
  await row(page, /^Fire Insurance Maps/).click();
  for (const map of maps.filter((m) => m.category === "Fire Insurance Maps")) {
    await expect(row(page, new RegExp(`^${map.year} `))).toContainText(map.description);
  }
  await row(page, /^1903 /).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(menuButton(page, "Overlay")).toContainText("1903");

  await menuButton(page, "Overlay").click();
  await expect(row(page, /^1903 /)).toHaveAttribute("aria-current", "true");
  await row(page, /All categories/).click();
  await expect(row(page, /^Town Maps/)).toBeVisible();
});

test("the timeline has every map in order, and opens again after a pick", async ({ page }) => {
  await open(page);
  await pick(page, "Overlay", 1830);
  await expect(menuButton(page, "Overlay")).toContainText("1830");
  await menuButton(page, "Overlay").click();
  const years = (await menu(page).locator("li").allInnerTexts()).map((t) => parseInt(t));
  expect(years).toHaveLength(maps.length + 2);
  expect(years).toEqual(years.toSorted((a, b) => a - b));
  await expect(row(page, /^1830 /)).toHaveAttribute("aria-current", "true");
});

test("Escape and a click on the map close the menu", async ({ page }) => {
  await open(page);
  await menuButton(page, "Overlay").click();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await menuButton(page, "Overlay").click();
  await page.locator("#map-div").click({ position: { x: 20, y: 200 } });
  await expect(menu(page)).toHaveCount(0);
});

test("only the base menu loads an Allmaps annotation", async ({ page }) => {
  await open(page);
  await menuButton(page, "Overlay").click();
  await expect(row(page, /^Allmaps/)).toHaveCount(0);
  await menuButton(page, "Base").click();
  await expect(menu(page)).toHaveCount(1);
  await row(page, /^Allmaps/).click();
  await expect(page.locator("#allmaps-url-modal")).toBeVisible();
});

test("the menu stays inside windows of any width", async ({ page }) => {
  await open(page);
  for (const width of [375, 640, 700, 800, 1000]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(infoButton(page)).toBeVisible();
    for (const slot of ["Base", "Overlay"]) {
      await menuButton(page, slot).click();
      const box = await menu(page).boundingBox();
      expect(box.x, `${slot} at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${slot} at ${width}`).toBeLessThanOrEqual(width);
      expect(box.y, `${slot} at ${width}`).toBeGreaterThanOrEqual(0);
      await page.keyboard.press("Escape");
    }
  }
});

test("two maps of the same year are told apart", async ({ page }) => {
  const list = structuredClone(topology);
  const [{ geometries }] = Object.values(list.objects);
  const twin = structuredClone(geometries.find((g) => g.properties.identifier === "concord-usgs-1950"));
  Object.assign(twin.properties, { identifier: "test-usgs-1918", year: "1918" });
  geometries.push(twin);
  await page.route(instance.volumeExtentsFile, (route) =>
    route.fulfill({ json: list, headers: { "access-control-allow-origin": "*" } }),
  );

  await open(page, { base: "concord-usgs-1950" });
  await pick(page, "Overlay", "1918 USGS");
  await expect(menuButton(page, "Overlay")).toContainText("1918 USGS");
  await expect(menuButton(page, "Base")).not.toContainText("USGS");
  await pick(page, "Base", "1918 Sanborn");
  await expect(menuButton(page, "Base")).toContainText("1918 Sanborn");
  await expect(page).toHaveURL(/base:concord-sanborn-1918\$overlay:test-usgs-1918/);

  await infoButton(page).click();
  await expect(infoPage(page).getByRole("tab", { name: /Overlay layer/ })).toContainText("1918 · USGS");
  await expect(infoPage(page).getByRole("tab", { name: /Base layer/ })).toContainText("1918 · Sanborn");
});
