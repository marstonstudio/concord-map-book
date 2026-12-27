import instanceVariables from "../../config/instance.json";

// Optional area the instance is about. With `map.focusArea.boundaryFile` set to
// a GeoJSON file, layer coverage is the share of that area in view that a layer
// covers, instead of the share of the whole viewport.
/** @type {{ boundaryFile: string } | null} */
const settings =
  /** @type {any} */ (instanceVariables.map).focusArea ?? null;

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
