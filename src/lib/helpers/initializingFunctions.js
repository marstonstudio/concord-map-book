import * as topojson from "topojson-client";
import bbox from "@turf/bbox";
import instanceVariables from "../../config/instance.json";
import { getLayerDataById } from "../map/layerSwitching.js";

export function parseUrlParams(initialUrl) {
    let urlParams = {};
    const delim = "$";
    let normalizedUrl = initialUrl.replaceAll("%24", delim);
    normalizedUrl
      .split(delim)
      .forEach((kv) => {
        const i = kv.indexOf(":");
        const k = kv.slice(0, i);
        const v = kv.slice(i + 1);
        urlParams[k] = v;
      });
    return urlParams;
}

export const readUrlParams = () =>
    parseUrlParams(window.location.hash.substring(2).split("?")[0]);

const viewModes = ["glass", "swipe-x", "swipe-y", "opacity"];

// The view a link asks for, with the start location's value for anything that
// is missing or that this instance can't show
export function validView(urlParams) {
    const start = instanceVariables.defaultStartLocation;
    const [lon, lat, ...rest] = (urlParams.center ?? "").split(",").map(Number);
    const zoom = Number(urlParams.zoom);
    const onEarth = Math.abs(lon) <= 180 && Math.abs(lat) <= 85 && !rest.length;
    return {
        viewMode: viewModes.includes(urlParams.mode) ? urlParams.mode : "glass",
        center: onEarth ? [lon, lat] : start.center,
        zoom: zoom > 0 && Number.isFinite(zoom) ? zoom : start.zoom,
        base: getLayerDataById(urlParams.base) ? urlParams.base : start.baseLayerId,
        overlay: getLayerDataById(urlParams.overlay) ? urlParams.overlay : start.overlayLayerId,
    };
}


export async function fetchLayerData() {
    let d = await fetch(instanceVariables.volumeExtentsFile)
      .then((r) => r.json())
      .then((d) => {
        // The extents file contains a single TopoJSON object whose name is
        // an artifact of how it was generated, so take the first key rather
        // than hardcoding an instance-specific name
        let al = topojson.feature(d, Object.keys(d.objects)[0]).features;
        al.sort((a, b) => {
          return +a.properties.year - b.properties.year;
        });
        // Precompute each footprint's bounding box once, so per-move
        // visibility checks can skip the full polygon intersection for
        // layers nowhere near the viewport
        al.forEach((f) => {
          if (f.geometry) {
            f.bbox = bbox(f.geometry);
          }
        });
        return al;
      })
      .catch(() => {
        window.alert(
          "Unable to load map data. Check your internet connection and try reloading the page."
        );
      });
    return d;
  }