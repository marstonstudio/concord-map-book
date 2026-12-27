import { fromLonLat } from "ol/proj";
import { apply } from "ol/transform";

// Rings per feature in map coordinates, projected once.
const projectedRings = new WeakMap();

function getRings(feature) {
  if (!projectedRings.has(feature)) {
    const { type, coordinates } = feature.geometry;
    const rings = type === "Polygon" ? coordinates : coordinates.flat();
    projectedRings.set(
      feature,
      rings.map((ring) => ring.map((lonLat) => fromLonLat(lonLat))),
    );
  }
  return projectedRings.get(feature);
}

// Adds the feature's outline to the context's current path, in screen
// coordinates.
export function traceFootprint(ctx, feature, coordinateToPixel) {
  for (const ring of getRings(feature)) {
    ring.forEach((coordinate, i) => {
      const [x, y] = apply(coordinateToPixel, [...coordinate]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }
}
