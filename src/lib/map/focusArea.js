import instanceVariables from "../../config/instance.json";
import { mapState } from "../state.svelte.js";
import { getLayerDataById } from "./layerSwitching.js";
import { traceFootprint } from "./footprintPath.js";

// Optional area the instance is about (`map.focusArea`). Modern maps are tinted
// outside it, and layer coverage is measured within it.
const settings = instanceVariables.map.focusArea ?? null;

// About the average of a street map, so a plain fill matches a tinted one
const BLANK_MAP_COLOR = "#d2d6c8";

let focusArea = null;

export const getFocusArea = () => focusArea;

// Resolves to true once the boundary is available, false if there is none.
export async function loadFocusArea() {
  if (!settings) return false;
  try {
    const response = await fetch(settings.boundaryFile);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    focusArea = (await response.json()).features[0];
    return true;
  } catch (error) {
    console.error("Focus area boundary load error:", error);
    return false;
  }
}

export function clipToFocusArea(ctx, coordinateToPixel) {
  if (!focusArea) return;
  ctx.beginPath();
  traceFootprint(ctx, focusArea, coordinateToPixel);
  ctx.clip("evenodd");
}

// Fills everything outside the focus area once per blend mode, color and
// opacity.
function fillSurround(event, fills) {
  const ctx = event.context;
  const BIG = 100000;

  ctx.save();
  ctx.setTransform(...event.inversePixelTransform);
  ctx.beginPath();
  ctx.rect(-BIG, -BIG, 2 * BIG, 2 * BIG);
  traceFootprint(ctx, focusArea, event.frameState.coordinateToPixelTransform);
  for (const [blendMode, color, opacity] of fills) {
    ctx.globalCompositeOperation = blendMode;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fill("evenodd");
  }
  ctx.restore();
}

// Fills the canvas behind a historic map on the base slot with the map's paper
// color, so places it doesn't reach aren't left black.
function fillPaper(event, color) {
  const ctx = event.context;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

const showsModernMap = (slot) =>
  getLayerDataById(mapState.layers[slot].id)?.properties.globalExtent;

// How far to remove the map's colors before the tint is multiplied in, so the two
// steps together look like one tinted copy laid over the map at `opacity`. The
// multiply dims the remaining color too, which this allows for.
function colorRemoval(tint, opacity) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16));
  const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const remaining = 1 - opacity;
  return 1 - remaining / (remaining + opacity * lightness);
}

// Tints a slot's modern map: its colors are removed first, so the tint keeps its
// own hue and the map shows through as lighter and darker shades of it. Behind a
// historic map on the base slot the tint is a plain fill, so nothing is hidden.
export function createSurroundHandlers(slot) {
  const tint = settings?.surroundTint;
  const opacity = settings?.surroundOpacity ?? 1;
  return {
    prerender: (event) => {
      const paper = getLayerDataById(mapState.layers[slot].id)?.properties
        .backgroundColor;
      if (slot === "base" && paper) fillPaper(event, paper);
      if (focusArea && tint && slot === "base" && !showsModernMap(slot)) {
        fillSurround(event, [
          ["source-over", BLANK_MAP_COLOR, 1],
          ["multiply", tint, opacity],
        ]);
      }
    },
    postrender: (event) => {
      if (focusArea && tint && showsModernMap(slot)) {
        fillSurround(event, [
          ["saturation", "#808080", colorRemoval(tint, opacity)],
          ["multiply", tint, opacity],
        ]);
      }
    },
  };
}
