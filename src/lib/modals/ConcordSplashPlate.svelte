<script>
  import { onMount } from "svelte";
  import Fa from "svelte-fa";
  import { faArrowRight } from "@fortawesome/free-solid-svg-icons";

  import { appState } from "../state.svelte.js";
  import { applyMapState } from "../map/mapActions.js";
  import { trackEvent } from "../helpers/trackEvent.js";

  const CENTER = [-71.3497, 42.4602];
  const START = "concord-walker-1906";

  // Every picture is cut to exactly the same frame, so only the map changes
  const plates = [
    { layer: "concord-wood-1794", year: "1794", name: "Plan of Concord" },
    { layer: "concord-hales-1830", year: "1830", name: "Hales" },
    { layer: "concord-walling-1852", year: "1852", name: "Walling" },
    { layer: "concord-centennial-1875", year: "1875", name: "Blaisdell" },
    { layer: "concord-walker-1889", year: "1889", name: "Walker" },
    { layer: "concord-walker-1906", year: "1906", name: "Walker" },
    { layer: "concord-sanborn-1918", year: "1918", name: "Sanborn" },
    { layer: "concord-usgs-1950", year: "1950", name: "USGS" },
    { layer: "concord-usgs-1987", year: "1987", name: "USGS" },
  ];

  let plate = $state.raw(plates.find((p) => p.layer === START));
  let position = $state(56);

  // Once, after the pictures have loaded, the slider glides aside and back to
  // show that it moves; any press, key or year tab ends it
  const HINT = { delay: 1000, duration: 2200, distance: 5 };
  let plateElement;
  let frame;

  function stopHint() {
    cancelAnimationFrame(frame);
    frame = null;
  }

  onMount(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = position;
    const pictures = [...plateElement.querySelectorAll("img")];
    frame = requestAnimationFrame(function wait(start) {
      if (!pictures.every((img) => img.complete)) {
        frame = requestAnimationFrame(wait);
        return;
      }
      frame = requestAnimationFrame(function glide(now) {
        const t = Math.min(Math.max((now - start - HINT.delay) / HINT.duration, 0), 1);
        position = from - (HINT.distance * (1 - Math.cos(2 * Math.PI * t))) / 2;
        frame = t < 1 ? requestAnimationFrame(glide) : null;
      });
    });
    return stopHint;
  });

  function turnTo(p) {
    stopHint();
    if (p === plate) return;
    plate = p;
    trackEvent("plate_view", { map_id: p.layer });
  }

  function open() {
    trackEvent("landing_enter", {
      feature_name: "explore_map",
      map_id: plate.layer,
    });
    appState.modals.splash = false;
    applyMapState({
      overlay: plate.layer,
      center: CENTER,
      zoom: 16.3,
    });
  }
</script>

<div class="page">
  <div class="plate" bind:this={plateElement} style:--position={position / 100}>
    <img class="today" src="/landing/today.webp" alt="The same place today" />
    <img class="old" src="/landing/{plate.year}.webp" alt="{plate.year} {plate.name}" />
    <span class="line"></span>
    <span class="label left-3">{plate.year}</span>
    <span class="label right-3">Today</span>
    <input
      type="range"
      min="0"
      max="100"
      step="0.1"
      bind:value={position}
      onpointerdown={stopHint}
      onkeydown={stopHint}
      aria-label="Compare {plate.year} with today"
    />
    <button
      type="button"
      class="open"
      onclick={open}
      disabled={!appState.layersLoaded}
      >Explore the full {plate.year} map
      <Fa icon={faArrowRight} class="inline ml-1" /></button
    >
  </div>
  <div class="tabs">
    {#each plates as p}
      <button
        type="button"
        aria-pressed={p === plate}
        onclick={() => turnTo(p)}>{p.year}</button
      >
    {/each}
  </div>
</div>

<style>
  .page {
    --handle: 44px;
    font-variant-numeric: tabular-nums;
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 26px 26px 26px 42px;
    border: 9px solid var(--atlas-cover);
    border-left: 0;
    border-radius: 0 12px 12px 0;
    background: linear-gradient(270deg, var(--atlas-page) 86%, var(--atlas-fold));
  }

  .plate {
    position: relative;
    flex: 1;
    min-height: 0;
    max-height: calc(100vh - 105px);
    overflow: hidden;
    border: 1px solid var(--splash-accent);
    outline: 3px double var(--splash-accent);
    outline-offset: 4px;
  }

  .plate img {
    position: absolute;
    width: 100%;
    height: 100%;
    max-width: none;
    object-fit: cover;
  }

  /* The handle's center travels from half a handle inside one edge to half a
     handle inside the other, so the cut follows the same path */
  .plate {
    --cut: calc(
      var(--handle) / 2 + (100% - var(--handle)) * var(--position)
    );
  }

  /* A dark winter photo, lifted to sit better beside the pale old maps */
  .today {
    filter: brightness(1.3);
  }

  .old {
    clip-path: inset(0 calc(100% - var(--cut)) 0 0);
  }

  .line {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--cut);
    width: 4px;
    margin-left: -2px;
    background: white;
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
  }

  .label {
    position: absolute;
    top: 0.75rem;
    padding: 0.15rem 0.6rem;
    border-radius: 5px;
    background: var(--atlas-page);
    font-weight: 700;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  }

  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: ew-resize;
    touch-action: pan-y;
  }

  input:focus {
    outline: none;
  }

  input::-webkit-slider-thumb {
    appearance: none;
    width: var(--handle);
    height: var(--handle);
    border: 2px solid white;
    border-radius: 50%;
    background: #831843
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4'/%3E%3C/svg%3E")
      center / 60% no-repeat;
    cursor: grab;
  }

  input::-moz-range-thumb {
    box-sizing: border-box;
    width: var(--handle);
    height: var(--handle);
    border: 2px solid white;
    border-radius: 50%;
    background: #831843;
    cursor: grab;
  }

  input:active::-webkit-slider-thumb {
    cursor: grabbing;
  }

  input:focus-visible::-webkit-slider-thumb {
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.7);
  }

  input:focus-visible::-moz-range-thumb {
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.7);
  }

  .open {
    position: absolute;
    bottom: 1.1rem;
    left: 50%;
    translate: -50%;
    padding: 0.7rem 1.2rem;
    border: 2px solid white;
    border-radius: 8px;
    color: white;
    background: var(--splash-link);
    font-size: 1.1rem;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.5);
  }

  .open:hover,
  .open:focus-visible {
    background: var(--splash-accent);
  }

  .tabs {
    position: absolute;
    left: calc(100% + 9px);
    top: 28px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .tabs button {
    padding: 0.55rem 0.6rem;
    border-radius: 0 8px 8px 0;
    background: var(--atlas-fold);
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.35);
  }

  .tabs button:hover,
  .tabs button[aria-pressed="true"] {
    color: var(--splash-link);
    background: var(--atlas-page);
  }

  .tabs button[aria-pressed="true"] {
    padding-left: 1rem;
  }

  @media (max-width: 899px) {
    .page {
      flex-shrink: 0;
      width: 100%;
      padding: 20px 4px 0;
      border: 0;
      background: none;
    }

    .plate {
      flex: none;
      height: min(75vw, 26rem);
    }

    .open {
      padding: 0.65rem 1rem;
      font-size: 1rem;
    }

    .tabs {
      position: static;
      flex-flow: row wrap;
      justify-content: center;
      gap: 5px;
      margin-top: 20px;
    }

    .tabs button,
    .tabs button[aria-pressed="true"] {
      flex: 1 0 17%;
      max-width: 4.5rem;
      padding: 0.7rem 0;
      border-radius: 6px;
      font-size: 0.85rem;
      box-shadow: none;
    }

    .tabs button[aria-pressed="true"] {
      color: white;
      background: var(--splash-accent);
    }
  }
</style>
