<script>
  // For a layer drawn as a view in one direction (`viewBearing` in its
  // definition, in compass degrees): a button that turns the map so the
  // direction the artist looked is up, and one that puts north back.
  import Fa from "svelte-fa";
  import { faArrowUp } from "@fortawesome/free-solid-svg-icons";

  import { mapState, allLayers } from "../state.svelte.js";
  import { trackEvent } from "../helpers/trackEvent.js";
  import { getLayerDataById } from "./layerSwitching.js";

  let { getMap } = $props();

  const FULL = 2 * Math.PI;
  const isNorthUp = (r) => Math.abs(r - Math.round(r / FULL) * FULL) < 0.01;

  let rotation = $state(0);
  let turnedHere = $state(false);

  const view = $derived(
    [mapState.layers.overlay.id, mapState.layers.base.id]
      .filter((id) => allLayers.visibility[id] > 0)
      .map((id) => getLayerDataById(id)?.properties)
      .find((p) => Number.isFinite(p?.viewBearing)),
  );
  const turned = $derived(!isNorthUp(rotation));

  $effect(() => {
    const olView = getMap().getView();
    const update = () => {
      rotation = olView.getRotation();
      if (isNorthUp(rotation) && !olView.getAnimating()) turnedHere = false;
    };
    update();
    olView.on("change:rotation", update);
    return () => olView.un("change:rotation", update);
  });

  // Turns the short way round
  function turnTo(bearing) {
    const olView = getMap().getView();
    const goal = (-bearing * Math.PI) / 180;
    const now = olView.getRotation();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    olView.animate({
      rotation: goal + Math.round((now - goal) / FULL) * FULL,
      duration: still ? 0 : 1200,
    });
  }

  function turnToView() {
    trackEvent("feature_used", { feature_name: "turn_to_view" });
    turnedHere = true;
    turnTo(view.viewBearing);
  }
</script>

{#if view || (turned && turnedHere)}
  <div
    class="turn-to-view absolute left-1/2 -translate-x-1/2 flex items-center gap-2 {mapState.activeDataConnectorName
      ? 'top-40'
      : 'top-24 md:top-4'}"
  >
    {#if turned}
      <div
        role="img"
        aria-label="North arrow"
        class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-pink-800 shadow-lg ring-1 ring-black/20"
      >
        <div
          class="flex flex-col items-center leading-none"
          style="transform: rotate({rotation}rad)"
        >
          <span class="text-lg font-bold leading-none">N</span>
          <span class="text-2xl leading-none"><Fa icon={faArrowUp} /></span>
        </div>
      </div>
    {/if}
    <button
      type="button"
      onclick={() => (turned ? turnTo(0) : turnToView())}
      class="rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 whitespace-nowrap shadow-lg ring-1 ring-black/20 cursor-pointer hover:bg-gray-50 hover:ring-2 hover:ring-pink-800"
    >
      {turned ? "Put north back at the top" : (view.viewLabel ?? "See it as it was drawn")}
    </button>
  </div>
{/if}
