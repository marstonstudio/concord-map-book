import { fromLonLat } from "ol/proj";
import { apply } from "ol/transform";
import { mapState } from "../state.svelte.js";
import { getLayerDataById } from "./layerSwitching.js";

// Footprint rings per layer in map coordinates, projected once.
const footprintRings = new WeakMap();

function getFootprintRings(layer) {
  if (!footprintRings.has(layer)) {
    const { type, coordinates } = layer.geometry;
    const rings = type === "Polygon" ? coordinates : coordinates.flat();
    footprintRings.set(
      layer,
      rings.map((ring) => ring.map((lonLat) => fromLonLat(lonLat))),
    );
  }
  return footprintRings.get(layer);
}

// Strokes the layer's footprint in screen coordinates. Drawn before the layer's
// tiles, which cover the inner half of the line.
function strokeFootprint(ctx, layer, coordinateToPixel) {
  ctx.beginPath();
  for (const ring of getFootprintRings(layer)) {
    ring.forEach((coordinate, i) => {
      const [x, y] = apply(coordinateToPixel, [...coordinate]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = layer.properties.outlineColor;
  ctx.stroke();
}

// Builds the prerender/postrender handlers that clip the overlay layer's
// canvas for the spyglass, swipe, and opacity view modes. The getters are
// closures over the component's reactive state so this module stays
// non-reactive.
export function createViewModeHandlers({
  overlayLayer,
  getDragXY,
  getOpacity,
  dragAdjuster,
}) {
  const prerender = (event) => {
    if (mapState.viewMode === "opacity") {
      overlayLayer.setOpacity(getOpacity() / 100);
    } else {
      overlayLayer.setOpacity(1);
      const ctx = event.context;
      const dragXY = getDragXY();

      // The map applies pan/zoom/rotation to the layer canvas via a CSS
      // transform, so the 2D context itself draws in an unrotated, device-pixel
      // space. We describe the clip in *screen* coordinates and set the context
      // transform to the inverse of the canvas's CSS transform, so the clip
      // stays screen-axis-aligned under map rotation (an axis-aligned rect would
      // otherwise tilt with the canvas) and correctly scaled at any device pixel
      // ratio — no separate pixelRatio factor needed.
      const cssTransform = ctx.canvas.style.transform;
      const screenToCanvas = (
        cssTransform ? new DOMMatrix(cssTransform) : new DOMMatrix()
      ).inverse();

      ctx.save();
      const baseTransform = ctx.getTransform();
      ctx.setTransform(screenToCanvas);
      ctx.beginPath();

      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.5)";

      // Large enough to blanket the viewport for the half-plane (swipe) clips;
      // the rasterizer bounds it to the canvas, so the exact value is unimportant.
      const BIG = 100000;

      if (mapState.viewMode === "swipe-y") {
        const y = dragXY[1] + dragAdjuster;
        ctx.rect(-BIG, -BIG, 2 * BIG, y + BIG); // everything above the handle
      } else if (mapState.viewMode === "swipe-x") {
        const x = dragXY[0] + dragAdjuster;
        ctx.rect(-BIG, -BIG, x + BIG, 2 * BIG); // everything left of the handle
      } else if (mapState.viewMode === "glass") {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const radius = Math.hypot(
          dragXY[0] + dragAdjuster - cx,
          dragXY[1] + dragAdjuster - cy,
        );
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      } else ctx.fillStyle = "rgba(10,10,10,0.85)";

      // Fill behind the overlay, seen where its map doesn't reach
      const layer = getLayerDataById(mapState.layers.overlay.id);
      const { backgroundColor, backgroundOpacity, outlineColor } =
        layer?.properties ?? {};
      if (backgroundColor) ctx.fillStyle = backgroundColor;
      ctx.globalAlpha = backgroundOpacity ?? 1;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.stroke();
      ctx.clip();

      if (outlineColor && layer.geometry) {
        strokeFootprint(ctx, layer, event.frameState.coordinateToPixelTransform);
      }

      // The clip is baked into canvas (device) space by clip(), so restore the
      // context transform for OpenLayers' own drawing of the layer.
      ctx.setTransform(baseTransform);
    }
  };

  // after rendering the layer, restore the canvas context
  const postrender = (event) => {
    event.context.restore();
  };

  return { prerender, postrender };
}
