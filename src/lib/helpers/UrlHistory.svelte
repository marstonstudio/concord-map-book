<script>
  import { untrack } from "svelte";

  import { toursEnabled } from "../../config/features.js";
  import { mapState, appState } from "../state.svelte.js";
  import { hasCustomLayer } from "../map/layerSwitching.js";
  import { applyMapState } from "../map/mapActions.js";
  import { readUrlParams, validView } from "./initializingFunctions.js";
  import { shareViewHash } from "./shareURLs.js";

  const landingURL = window.location.pathname + window.location.search;

  // The view last written to the address bar, and the share link hash for it.
  // A custom Allmaps layer can't be linked to, so the hash stays as it was.
  let last = null;
  let hash = "";

  // The info page isn't in the address, so after a reload only our state has it
  if (window.history.state?.biblio && !appState.modals.splash) {
    appState.modals.biblio = true;
  }

  const currentView = () => ({
    splash: appState.modals.splash,
    biblio: appState.modals.biblio,
    viewMode: mapState.viewMode,
    base: mapState.layers.base.id,
    overlay: mapState.layers.overlay.id,
  });

  // The parts of the view that differ from the last one written. Behind the
  // splash screen the map can change without it being a step of its own.
  function changesSince(previous, view) {
    if (view.splash && previous.splash) return [];
    return Object.keys(view).filter((key) => view[key] !== previous[key]);
  }

  function write(method, view) {
    const url = landingURL + (view.splash ? "" : hash);
    try {
      window.history[method](
        { urlHistory: true, biblio: view.biblio },
        "",
        url,
      );
    } catch {
      // Browsers refuse when the address changes too often; the next change
      // writes it again
    }
  }

  // Keeps the address bar at the current view. A new layer, view mode or
  // screen is a step for the back button; moving the map only updates the
  // address, and so does a layer the app swapped in by itself.
  $effect(() => {
    if (appState.tour.active) return;
    const view = currentView();
    if (!view.splash && !hasCustomLayer()) hash = shareViewHash();

    untrack(() => {
      const changes = last ? changesSince(last, view) : [];
      const automatic = changes.every(
        (key) => mapState.automaticLayers[key] === view[key],
      );
      const closedBiblio =
        changes.length === 1 && changes[0] === "biblio" && !view.biblio;
      if (changes.length) mapState.automaticLayers = { base: null, overlay: null };
      last = view;

      if (closedBiblio && window.history.state?.biblio) {
        window.history.back();
      } else {
        write(automatic ? "replaceState" : "pushState", view);
      }
    });
  });

  // Back and forward keep the map where it is. An address without our state
  // was typed, pasted or followed, so its position counts too.
  function onpopstate({ state }) {
    const urlParams = readUrlParams();
    if (urlParams.view === "tour" && toursEnabled) {
      window.location.reload();
      return;
    }

    appState.tour.active = false;
    for (const modal of Object.keys(appState.modals)) {
      appState.modals[modal] = false;
    }
    appState.modals.splash = urlParams.view !== "share";
    appState.modals.biblio = state?.biblio ?? false;

    if (urlParams.view === "share") {
      const { center, zoom, ...layers } = validView(urlParams);
      applyMapState(state?.urlHistory ? layers : { center, zoom, ...layers });
    }
    last = currentView();
  }
</script>

<svelte:window {onpopstate} />
