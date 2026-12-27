import intersect from "@turf/intersect";
import bboxPolygon from "@turf/bbox-polygon";
import area from "@turf/area";
import { featureCollection, multiPolygon, point } from "@turf/helpers";
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';

// The part of the viewport that coverage is measured against: all of it, or
// what it shows of the focus area (null when that is out of view)
export const coverageArea = (extent, focusArea) => {
    const extentPolygon = bboxPolygon(extent);
    return focusArea ? intersect(featureCollection([focusArea, extentPolygon])) : extentPolygon;
}

export const intersector = (footprint, measuredArea) => {
    const intersection = intersect(featureCollection([multiPolygon(footprint.coordinates), measuredArea]));
    if(intersection == null) {
        return 0;
    } else {
        return area(intersection)/area(measuredArea);
    }
}

// Cheap [minX, minY, maxX, maxY] overlap test, used to skip the full
// polygon intersection for layers nowhere near the viewport
export const bboxesOverlap = (a, b) => {
    return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

export const insideChecker = (ll, poly) => {
    const pt = point(ll);
    const polygon = multiPolygon(poly.coordinates);
    return booleanPointInPolygon(pt, polygon);
  };