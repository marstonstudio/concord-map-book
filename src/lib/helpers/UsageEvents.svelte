<script>
  import instanceVariables from "../../config/instance.json";
  import { mapState, appState } from "../state.svelte.js";
  import { getLayerDataById } from "../map/layerSwitching.js";
  import { trackEvent } from "./trackEvent.js";

  // How long a map has to stay on before it counts as opened
  const SETTLE_MS = 2000;

  const MODAL_FEATURES = {
    search: "search",
    geolocation: "my_location",
    biblio: "map_information",
    tourList: "tours",
    allmaps: "allmaps_layer",
  };

  // After a reload the address is the visitor's own view, not a link
  const openedByLink =
    window.location.hash.includes("view:") && !window.history.state?.urlHistory;
  let anyMapOpened = false;

  function watchSlot(slot) {
    const id = $derived(mapState.layers[slot].id);
    let previousId = null;

    $effect(() => {
      if (appState.modals.splash) return;
      const layer = getLayerDataById(id);
      if (!layer || id === previousId) return;

      const timer = setTimeout(() => {
        // Layers without a footprint are the modern reference maps
        if (layer.geometry !== null) {
          let source = "change";
          if (!anyMapOpened && openedByLink) source = "link";
          else if (
            !anyMapOpened &&
            id === instanceVariables.defaultStartLocation.overlayLayerId
          )
            source = "start";
          anyMapOpened = true;
          trackEvent("map_open", { map_id: id, map_source: source });
        } else if (previousId) {
          trackEvent("base_map", { map_id: id });
        }
        previousId = id;
      }, SETTLE_MS);
      return () => clearTimeout(timer);
    });
  }
  watchSlot("base");
  watchSlot("overlay");

  let previousMode = null;
  $effect(() => {
    const mode = mapState.viewMode;
    if (!mapState.mounted) return;
    if (previousMode && mode !== previousMode) {
      trackEvent("view_mode", { view_mode: mode });
    }
    previousMode = mode;
  });

  const pointsName = $derived(mapState.activeDataConnectorName);
  $effect(() => {
    if (pointsName) trackEvent("points_open", { points_name: pointsName });
  });

  for (const [modal, feature] of Object.entries(MODAL_FEATURES)) {
    const open = $derived(appState.modals[modal]);
    $effect(() => {
      if (open) trackEvent("feature_used", { feature_name: feature });
    });
  }
</script>
