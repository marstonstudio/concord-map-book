<script module>
  // Where the last map was picked from; the menus open there next time
  const picked = $state({ from: null });
</script>

<script>
  // Concord's own layer menu: a timeline of every map, and the maps by category.
  // The rest of the site keeps using the layer data as it is.
  import { mapState, allLayers, appState } from "../state.svelte.js";
  import { applyMapState } from "../map/mapActions.js";
  import { isCustomLayer, isLayerListed } from "../map/layerSwitching.js";
  import { layerLabel } from "../helpers/layerLabel.js";
  import { trackEvent } from "../helpers/trackEvent.js";

  const { layerName } = $props();

  const TIMELINE = "Timeline";
  // Each short enough for one line on a phone
  const CATEGORY_LINES = {
    "Town Maps": "Roads, residents and owners",
    "Historic Events": "A battle and a militia camp",
    "Fire Insurance Maps": "Every building and its use",
    "Topographic Maps": "Hills, woods, water and roads",
    "Pictorial Maps": "Landmarks and stories in pictures",
    "Concord Today": "Street map and aerial photos",
  };
  const SLOT_NAMES = {
    glass: { base: "Base", overlay: "Overlay" },
    "swipe-x": { base: "Right", overlay: "Left" },
    "swipe-y": { base: "Bottom", overlay: "Top" },
    opacity: { base: "Base", overlay: "Overlay" },
  };

  let open = $state(false);
  // null is the first list; otherwise the timeline or a category
  let shown = $state(null);
  let root;
  let button;
  let list = $state();
  let place = $state("");

  const listed = $derived(allLayers.layers.filter(isLayerListed));
  const maps = $derived(
    listed
      .map(({ properties: p }) => ({
        id: p.identifier,
        year: p.year,
        label: layerLabel(p, listed),
        title: p.fallbackSubtitle ?? p.publisherShort,
        description: p.description,
        category: p.category,
        pct: allLayers.visibility[p.identifier],
      }))
      .toSorted((a, b) => a.year - b.year || a.title.localeCompare(b.title)),
  );

  const group = (name, description, members) => ({ name, description, maps: members });
  const timeline = $derived(group(TIMELINE, "In order by year", maps));
  // In the order of their oldest map
  const categories = $derived(
    [...new Set(maps.map((m) => m.category).filter(Boolean))].map((name) =>
      group(
        name,
        CATEGORY_LINES[name],
        maps.filter((m) => m.category === name),
      ),
    ),
  );
  const rows = $derived([timeline, ...categories]);
  const shownGroup = $derived(rows.find((r) => r.name === shown));

  const showingCustom = $derived(isCustomLayer(layerName));
  const current = $derived(
    showingCustom ? null : maps.find((m) => m.id === mapState.layers[layerName].id),
  );

  const percent = (map) => Math.round((map.pct ?? 0) * 100);
  const count = (n) => `${n} ${n === 1 ? "map" : "maps"}`;
  const years = ({ maps: m }) =>
    m[0]?.year == m.at(-1)?.year ? m[0]?.year : `${m[0].year}–${m.at(-1).year}`;

  function toggle() {
    open = !open;
    if (!open) return;
    if (picked.from === "timeline") shown = TIMELINE;
    else if (picked.from === "category") shown = current?.category ?? null;
    else shown = null;
  }

  function select(id) {
    picked.from = shown === TIMELINE ? "timeline" : "category";
    trackEvent("feature_used", { feature_name: `map_list_${picked.from}` });
    open = false;
    applyMapState({ [layerName]: id });
  }

  function loadAnnotation() {
    open = false;
    appState.allmapsTargetSlot = layerName;
    appState.modals.allmaps = true;
  }

  // Keep the menu inside the window
  function fit() {
    if (!open || !button) return;
    const box = button.getBoundingClientRect();
    const width = Math.min(432, window.innerWidth - 72);
    const left = Math.min(0, window.innerWidth - 16 - width - box.left);
    const height = Math.max(200, Math.min(576, box.top - 104));
    place = `width: ${width}px; left: ${left}px; max-height: ${height}px`;
  }

  $effect(() => {
    if (!open || !list) return;
    fit();
    // Rows above the current map stay in sight
    const row = shown && list.querySelector("[aria-current]");
    list.scrollTop = row ? row.offsetTop - list.clientHeight / 2 : 0;
  });
</script>

<svelte:window
  onresize={fit}
  onpointerdown={(e) => {
    if (open && !root.contains(e.target)) open = false;
  }}
  onkeydown={(e) => {
    if (open && e.key === "Escape") {
      open = false;
      button.focus();
    }
  }}
/>

<div class="mt-1 relative" bind:this={root}>
  <button
    bind:this={button}
    type="button"
    onclick={toggle}
    class="relative bg-white border border-gray-300 rounded-md shadow-sm pl-3 pr-10 py-2 text-left cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
    aria-expanded={open}
  >
    <span class="flex items-center">
      <span class="text-gray-500 mr-1 md:mr-2 font-light text-sm md:text-lg"
        >{SLOT_NAMES[mapState.viewMode][layerName]}</span
      >
      {#if showingCustom}
        <span class="ml-1 block truncate text-gray-900 text-lg">Allmaps</span>
      {:else if current}
        <span class="ml-1 block truncate text-gray-900 text-lg">{current.label}</span>
        <span
          class="ml-2 text-xs bg-slate-300 text-white rounded font-semibold py-1 px-1 flex items-center"
          >{percent(current)}% <span class="hidden md:block ml-1">coverage</span></span
        >
      {:else}
        <span class="font-bold text-amber-600 text-lg ml-1 mr-2 block">No layer</span>
      {/if}
    </span>
    <span class="ml-3 absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
      <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
          clip-rule="evenodd"
        />
      </svg>
    </span>
  </button>

  {#if open}
    <div
      bind:this={list}
      style={place}
      class="layer-menu absolute bottom-12 z-10 bg-white shadow-lg rounded-md text-base text-gray-800 ring-1 ring-black/25 overflow-y-auto overscroll-contain tabular-nums select-none"
    >
      {#if shownGroup}
        <button
          type="button"
          class="sticky top-0 block w-full bg-white border-b border-gray-200 px-3.5 py-2 text-left cursor-pointer"
          onclick={() => (shown = null)}
        >
          <span class="block text-sm font-semibold text-indigo-700">‹ All categories</span>
          <span class="font-bold text-lg leading-tight">{shownGroup.name}</span>
          <span class="ml-1 text-sm text-gray-500">{count(shownGroup.maps.length)}</span>
        </button>
        <ul>
          {#each shownGroup.maps as map (map.id)}
            <li>
              <button
                type="button"
                class="flex w-full items-baseline gap-3.5 px-3.5 text-left cursor-pointer hover:bg-gray-100 {shown ===
                TIMELINE
                  ? 'py-2 md:py-1.5'
                  : 'py-2.5'}"
                aria-current={map.id === current?.id || undefined}
                onclick={() => select(map.id)}
              >
                <span class="font-bold text-lg leading-tight">{map.year}</span>
                {#if shown === TIMELINE}
                  <span class="text-[15px]">{map.title}</span>
                  {#if map.pct === 0}
                    <span class="ml-auto whitespace-nowrap text-xs italic text-gray-500">Not in view</span>
                  {/if}
                {:else}
                  <span>
                    <span class="block text-[15px] font-semibold leading-snug">{map.title}</span>
                    {#if map.description}
                      <span class="block text-sm text-gray-600">{map.description}</span>
                    {/if}
                    {#if map.pct === 0}
                      <span class="block text-xs italic text-gray-500">Not in view</span>
                    {/if}
                  </span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <ul>
          {#each rows as row (row.name)}
            <li class="border-b border-gray-200 last:border-b-0">
              <button
                type="button"
                class="flex w-full items-center px-3.5 py-2.5 text-left cursor-pointer hover:bg-gray-100"
                onclick={() => (shown = row.name)}
              >
                <span>
                  <span class="block"
                    ><span class="font-bold">{row.name}</span>
                    <span class="ml-1 whitespace-nowrap text-sm text-gray-500">{years(row)}</span></span
                  >
                  <span class="block text-sm text-gray-500"
                    ><span class="font-semibold text-gray-700">{count(row.maps.length)}</span
                    >{#if row.description}&nbsp;· {row.description}{/if}</span
                  >
                </span>
                <span class="ml-auto pl-2 text-xl text-gray-500" aria-hidden="true">›</span>
              </button>
            </li>
          {/each}
          {#if layerName === "base"}
            <li>
              <button
                type="button"
                class="w-full px-3.5 py-2.5 text-left cursor-pointer hover:bg-gray-100"
                onclick={loadAnnotation}
                ><span class="font-bold">Allmaps</span>
                <span class="ml-1 text-sm text-gray-500">Load annotation …</span></button
              >
            </li>
          {/if}
        </ul>
      {/if}
    </div>
  {/if}
</div>

<style>
  .layer-menu [aria-current] {
    background: #eef2ff;
    box-shadow: inset 4px 0 #4338ca;
  }
</style>
