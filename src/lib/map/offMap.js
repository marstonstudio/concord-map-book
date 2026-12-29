import { fromLonLat, toLonLat } from "ol/proj";
import { getDistance } from "ol/sphere";
import Polygon from "ol/geom/Polygon";

const COMPASS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
];
const METERS_PER_MILE = 1609.344;
const FEET_PER_METER = 3.28084;

// A map has to reach this far into the area it is drawn in to count as seen
const MIN_SHOWN_PX = 12;

// The footprint's pieces in map coordinates, projected once.
const piecesByFeature = new WeakMap();

function getPieces(feature) {
  if (!piecesByFeature.has(feature)) {
    const { type, coordinates } = feature.geometry;
    const polygons = type === "Polygon" ? [coordinates] : coordinates;
    piecesByFeature.set(
      feature,
      polygons.map(
        (rings) =>
          new Polygon(rings.map((ring) => ring.map((c) => fromLonLat(c)))),
      ),
    );
  }
  return piecesByFeature.get(feature);
}

// The part of the window a slot's map is drawn in: a circle for the spyglass,
// otherwise a rectangle, in screen pixels. The base counts as seen anywhere in
// the window, the spyglass included. Null when there is hardly any room.
export function slotArea(slot, viewMode, handle, [width, height], bottom) {
  let area = { left: 0, top: 0, right: width, bottom };
  if (viewMode === "glass" && slot === "overlay") {
    const center = [width / 2, height / 2];
    const radius = Math.hypot(handle[0] - center[0], handle[1] - center[1]);
    return radius > 2 * MIN_SHOWN_PX ? { center, radius } : null;
  }
  if (viewMode === "swipe-x") {
    area = { ...area, [slot === "overlay" ? "right" : "left"]: handle[0] };
  } else if (viewMode === "swipe-y") {
    area = {
      ...area,
      [slot === "overlay" ? "bottom" : "top"]: Math.min(handle[1], bottom),
    };
  }
  if (
    area.right - area.left < 4 * MIN_SHOWN_PX ||
    area.bottom - area.top < 4 * MIN_SHOWN_PX
  ) {
    return null;
  }
  return {
    ...area,
    center: [(area.left + area.right) / 2, (area.top + area.bottom) / 2],
  };
}

function formatDistance(meters) {
  const feet = Math.max(100, Math.round((meters * FEET_PER_METER) / 100) * 100);
  if (feet < 1000) return `${feet} feet`;
  const miles = Math.round((meters / METERS_PER_MILE) * 10) / 10;
  return `${miles} ${miles === 1 ? "mile" : "miles"}`;
}

// Where the layer's map lies when none of it shows in `area`, else null.
// `view` is { center, resolution, rotation, size }.
export function findOffMap(feature, area, view) {
  const { center, resolution, rotation, size } = view;
  // Screen pixels to map coordinates as they would be without rotation
  const unrotated = ([x, y]) => [
    center[0] + (x - size[0] / 2) * resolution,
    center[1] - (y - size[1] / 2) * resolution,
  ];
  const turn = (point, angle) => {
    const [dx, dy] = [point[0] - center[0], point[1] - center[1]];
    return [
      center[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
      center[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
    ];
  };

  const from = turn(unrotated(area.center), rotation);
  const margin = MIN_SHOWN_PX;
  let extent = null;
  if (!area.radius) {
    const [minX, maxY] = unrotated([area.left + margin, area.top + margin]);
    const [maxX, minY] = unrotated([area.right - margin, area.bottom - margin]);
    extent = [minX, minY, maxX, maxY];
  }

  let nearest = null;
  for (const piece of getPieces(feature)) {
    if (piece.intersectsCoordinate(from)) return null;
    const point = piece.getClosestPoint(from);
    const distance = Math.hypot(point[0] - from[0], point[1] - from[1]);
    if (extent) {
      let upright = piece;
      if (rotation) {
        upright = piece.clone();
        upright.rotate(-rotation, center);
      }
      if (upright.intersectsExtent(extent)) return null;
    } else if (distance < (area.radius - margin) * resolution) {
      return null;
    }
    if (!nearest || distance < nearest.distance) {
      nearest = { piece, point, distance };
    }
  }
  if (!nearest) return null;

  const [dx, dy] = [nearest.point[0] - from[0], nearest.point[1] - from[1]];
  const bearing = Math.atan2(dx, dy);
  const upright = turn([center[0] + dx, center[1] + dy], -rotation);

  // Just inside the nearest edge of a large map, the middle of a small one
  const middle = nearest.piece.getInteriorPoint().getCoordinates().slice(0, 2);
  const depth = Math.hypot(
    middle[0] - nearest.point[0],
    middle[1] - nearest.point[1],
  );
  const step = Math.min(1, (0.3 * Math.min(...size) * resolution) / depth);
  let target = nearest.point.map((c, i) => c + (middle[i] - c) * step);
  if (!nearest.piece.intersectsCoordinate(target)) target = middle;

  return {
    distance: formatDistance(
      getDistance(toLonLat(from), toLonLat(nearest.point)),
    ),
    compass: COMPASS[(Math.round(bearing / (Math.PI / 4)) + 8) % 8],
    // Clockwise from pointing right, as seen on the screen
    screenAngle: Math.atan2(-(upright[1] - center[1]), upright[0] - center[0]),
    // View center that puts the target in the middle of the area
    viewCenter: toLonLat([
      target[0] - (from[0] - center[0]),
      target[1] - (from[1] - center[1]),
    ]),
  };
}

// The point where a line from `start` at `angle` meets the edge of `box`,
// moved inward so a label of `size` fits.
export function edgePosition(start, angle, box, [width, height]) {
  const left = box.left + width / 2;
  const right = Math.max(left, box.right - width / 2);
  const top = box.top + height / 2;
  const bottom = Math.max(top, box.bottom - height / 2);
  const x0 = Math.min(right, Math.max(left, start[0]));
  const y0 = Math.min(bottom, Math.max(top, start[1]));
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const tx = dx > 0 ? (right - x0) / dx : dx < 0 ? (left - x0) / dx : Infinity;
  const ty = dy > 0 ? (bottom - y0) / dy : dy < 0 ? (top - y0) / dy : Infinity;
  const t = Math.min(tx, ty);
  return [x0 + dx * t, y0 + dy * t];
}
