<script>
  import { untrack } from "svelte";
  import Fa from "svelte-fa";
  import { faArrowRight } from "@fortawesome/free-solid-svg-icons";

  import { mapState, allLayers } from "../state.svelte.js";
  import { layerLabel } from "../helpers/layerLabel.js";
  import { trackEvent } from "../helpers/trackEvent.js";
  import { getLayerDataById, isLayerListed } from "./layerSwitching.js";
  import { applyMapState } from "./mapActions.js";
  import { edgePosition, findOffMap, slotArea } from "./offMap.js";

  const { getMap, dragXY, dragAdjuster } = $props();

  const MARGIN = 14;
  const LOGO_BOTTOM = 90;
  const GAP = 8;

  let pointers = $state.raw([]);
  let sizes = $state.raw({});

  // Screen area the labels may use: below the logo and the points badge, above
  // the control tabs
  function labelBox(width, bottom) {
    const badge = document
      .getElementById("data-layer-badge")
      ?.getBoundingClientRect();
    return {
      left: MARGIN,
      right: width - MARGIN,
      top: Math.max(LOGO_BOTTOM, badge ? badge.bottom + GAP : 0),
      bottom: bottom - GAP,
    };
  }

  function update() {
    const map = getMap();
    const size = map?.getSize();
    const view = map?.getView();
    if (!size || !view.getCenter()) return;

    const tabs = document.querySelector(".control-tab");
    const bottom = tabs ? tabs.getBoundingClientRect().top : size[1];
    const handle = dragXY.map((v) => v + dragAdjuster);
    const box = labelBox(size[0], bottom);
    const viewState = {
      center: view.getCenter(),
      resolution: view.getResolution(),
      rotation: view.getRotation(),
      size,
    };

    const found = [];
    for (const slot of ["overlay", "base"]) {
      const { id } = mapState.layers[slot];
      const layer = getLayerDataById(id);
      if (!layer?.geometry || found.some((p) => p.id === id)) continue;
      const area = slotArea(slot, mapState.viewMode, handle, size, bottom);
      const offMap = area && findOffMap(layer, area, viewState);
      if (!offMap) continue;

      const labelSize = sizes[id] ?? [240, 40];
      const position = edgePosition(
        area.center,
        offMap.screenAngle,
        box,
        labelSize,
      );
      // Keep the base map's label clear of the overlay's
      const other = found[0];
      if (
        other &&
        Math.abs(other.position[1] - position[1]) < labelSize[1] + GAP &&
        Math.abs(other.position[0] - position[0]) <
          (labelSize[0] + other.labelSize[0]) / 2 + GAP
      ) {
        const below = other.position[1] + labelSize[1] + GAP;
        position[1] =
          below + labelSize[1] / 2 <= box.bottom
            ? below
            : other.position[1] - labelSize[1] - GAP;
      }
      found.push({
        id,
        title:
          layer.properties.fallbackTitle ??
          layerLabel(layer.properties, allLayers.layers.filter(isLayerListed)),
        position,
        labelSize,
        ...offMap,
      });
    }
    if (found.length || pointers.length) pointers = found;
  }

  // The map draws again on every move, layer change and drag of the handle
  $effect(() => {
    const map = getMap();
    map.on("postrender", update);
    return () => map.un("postrender", update);
  });

  $effect(() => {
    mapState.layers.base.id;
    mapState.layers.overlay.id;
    mapState.viewMode;
    mapState.scratchPointCount;
    allLayers.layers;
    sizes;
    untrack(update);
  });

  // Measured again when the text changes, so a longer label still fits
  function measure(node, { id }) {
    const record = () => {
      const size = [node.offsetWidth, node.offsetHeight];
      if (sizes[id]?.[0] === size[0] && sizes[id]?.[1] === size[1]) return;
      sizes = { ...sizes, [id]: size };
    };
    record();
    return { update: record };
  }

  const label = ({ title, distance, compass }) =>
    `${title} map: ${distance} ${compass}`;

  function goTo(pointer) {
    trackEvent("feature_used", { feature_name: "go_to_map" });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    applyMapState({ center: pointer.viewCenter, animate: still ? 0 : 900 });
  }
</script>

{#each pointers as pointer (pointer.id)}
  <button
    type="button"
    use:measure={pointer}
    class="absolute flex items-center gap-2 max-w-[calc(100%-28px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 whitespace-nowrap shadow-lg ring-1 ring-black/20 cursor-pointer hover:bg-gray-50 hover:ring-2 hover:ring-pink-800"
    style="left: {pointer.position[0]}px; top: {pointer.position[1]}px"
    onclick={() => goTo(pointer)}
  >
    <span
      class="text-pink-800"
      style="transform: rotate({pointer.screenAngle}rad)"
    >
      <Fa icon={faArrowRight} />
    </span>
    {label(pointer)}
  </button>
{/each}
