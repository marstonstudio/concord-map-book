import { readFile } from "node:fs/promises";
import { test as base, expect } from "@playwright/test";
import * as topojson from "topojson-client";

import instance from "../src/config/instance.json" with { type: "json" };

// The published map list, or a local one that isn't published yet:
// MAP_LIST=path/to/volume-extents.topojson npm test
const localList = process.env.LIVE ? null : process.env.MAP_LIST;
export const topology = JSON.parse(
  localList
    ? await readFile(localList, "utf8")
    : await fetch(instance.volumeExtentsFile).then((r) => r.text()),
);
const [name] = Object.keys(topology.objects);

// Every historic map in our list, with a place that is on it
export const maps = topojson
  .feature(topology, topology.objects[name])
  .features.filter((f) => f.geometry)
  .map(({ properties: p, geometry: g }) => {
    // The piece with the most corners is the main part of the map
    const rings = g.type === "Polygon" ? [g.coordinates[0]] : g.coordinates.map((c) => c[0]);
    const ring = rings.toSorted((a, b) => b.length - a.length)[0];
    const middle = (i) => {
      const values = ring.map((c) => c[i]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    };
    return { ...p, id: p.identifier, center: [middle(0), middle(1)] };
  })
  .sort((a, b) => a.year - b.year);

export const VILLAGE = [-71.3493, 42.4605];

export const link = ({
  overlay = "concord-walker-1906",
  base = "massgis-basemap",
  center = VILLAGE,
  zoom = 16,
  mode = "glass",
} = {}) =>
  `/#/view:share$mode:${mode}$center:${center.join(",")}$zoom:${zoom}$base:${base}$overlay:${overlay}`;

// No test ever reaches Google Analytics, and any error on the page fails it
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(
      /google-analytics\.com|googletagmanager\.com|analytics\.google\.com|doubleclick\.net/,
      (route) => route.abort(),
    );
    if (localList) {
      await page.route(instance.volumeExtentsFile, (route) =>
        route.fulfill({
          path: localList,
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
        }),
      );
    }
    await use(page);
    expect(errors, "errors on the page").toEqual([]);
  },
});
export { expect };

export const infoButton = (page) =>
  page.getByRole("button", { name: "Bibliographic information" });
export const infoPage = (page) => page.locator("#bibliographic-info-modal");
export const landing = (page) => page.getByRole("button", { name: /Explore the full/ });

// A share link opens the layer panel by itself
export async function open(page, options) {
  await page.goto(link(options));
  await expect(infoButton(page)).toBeVisible();
}

// The menus are named Overlay and Base in the glass view
export const menuButton = (page, slot) =>
  page.getByRole("button", { name: new RegExp(`^${slot} `) });

// Name a map by its year, or by the start of its row when two maps share a year
export async function pick(page, slot, name) {
  await menuButton(page, slot).click();
  const menu = page.locator(".layer-menu");
  const back = menu.getByRole("button", { name: /All categories/ });
  if (await back.isVisible()) await back.click();
  await menu.getByRole("button", { name: /^Timeline/ }).click();
  await menu.getByRole("button", { name: new RegExp(`^${name} `) }).click();
}

export const tilesLoaded = (page, id) => {
  let count = 0;
  page.on("response", (r) => {
    if (r.url().includes(`/tiles/${id}/tiles/`) && r.ok()) count += 1;
  });
  return () => count;
};
