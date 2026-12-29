import instanceVariables from "../config/instance.json";

export const appState = $state({
    layersLoaded: false,
    modals: {
        splash: true,
        search: false,
        biblio: false,
        geolocation: false,
        tourList: false,
        about: false,
        allmaps: false
    },
    allmapsTargetSlot: null,
    tour: {
        active: false,
        id: null
    }
});

export const mapState = $state({
    mounted: false,
    layers: {
      base: {
        id: null,
        type: "tile",
        annotationUrl: null
      },
      overlay: {
        id: null,
        type: "tile",
        annotationUrl: null
      },
    },
    viewMode: "glass",
    annotationRead: false,
    annotationEntry: false,
    annotationSave: false,
    annotationsListShowing: false,
    layerChangePopup: false,
    // The layer the app last swapped into each slot by itself, as opposed to one
    // the user picked. Such a change is not a step for the back button.
    automaticLayers: { base: null, overlay: null },
    center: null,
    zoom: null,
    extent: null,
    rotation: null,
    lockLayers: instanceVariables.map.lockLayersByDefault ?? false,
    // Name of the dataConnector currently loading or loaded onto the scratch
    // layer (null when none). Drives the persistent on-map badge.
    activeDataConnectorName: null,
    // Id of the layer whose own points are on the scratch layer (null when the
    // points come from a dataConnector the user picked).
    scratchLayerId: null,
    // Whether the data differs by area, so it can be loaded again for a new one
    scratchReloadable: true,
    // True while a dataConnector query is in flight; the badge shows a spinner
    // and disables its buttons until the request returns.
    scratchLoading: false,
    // Number of points currently displayed on the scratch layer.
    scratchPointCount: 0,
    // False immediately after a (re)load; set true on the first map move since,
    // which enables the badge's "reload data for this area" button.
    scratchReloadAvailable: false
})

// Layer metadata is a large array of TopoJSON features (geometries included),
// so it's deliberately $state.raw: treated as immutable after load, replaced
// wholesale, and never deep-proxied. Per-layer viewport coverage lives in the
// small flat `visibility` record instead, keyed by properties.identifier and
// rewritten once per (debounced) map move.
class LayerStore {
    layers = $state.raw([]);
    visibility = $state({});
}

export const allLayers = new LayerStore();