<script>
  import Fa from "svelte-fa";
  import { faBookBookmark } from "@fortawesome/free-solid-svg-icons";

  import SvelteMarkdown from "@humanspeak/svelte-markdown";
  import TileUrls from "../helpers/TileUrls.svelte";
  import ExternalLinkRenderer from "../helpers/ExternalLinkRenderer.svelte";

  import { mapState, allLayers } from "../state.svelte.js";
  import instanceVariables from "../../config/instance.json";

  const accent = instanceVariables.splashTheme?.accent ?? "#374151";
  const renderers = { link: ExternalLinkRenderer };

  const getLayerDataById = (id) => {
    return allLayers.layers.find((l) => l.properties.identifier === id);
  }

  const buildBlock = (title, slot) => {
    if (mapState.layers[slot].type === "allmaps") {
      return { title, name: "Custom map", custom: true, url: mapState.layers[slot].annotationUrl };
    }
    const p = getLayerDataById(mapState.layers[slot].id).properties;
    return { title, name: `${p.year} · ${p.publisherShort ?? p.fallbackSubtitle}`, p };
  };

  const blocks = $derived.by(() => [
    buildBlock("Overlay layer", "overlay"),
    buildBlock("Base layer", "base")
  ]);

  let selected = $state(0);
  const block = $derived(blocks[selected]);
</script>

<section id="bibliographic-info-modal" style:--accent={accent}>
  <div class="modal-outer">
    <div class="modal-inner relative w-full">
      <h1 class="text-xl font-bold mb-4">
        <Fa icon={faBookBookmark} class="inline mr-2" />Bibliographic
        information
      </h1>

      <div class="tabs flex gap-1" role="tablist">
        {#each blocks as { title, name }, i}
          <button
            role="tab"
            id="bibliographic-tab-{i}"
            aria-selected={selected === i}
            aria-controls="bibliographic-panel"
            class="flex-1 text-left px-4 py-2 rounded-t"
            onclick={() => (selected = i)}
          >
            <span class="block text-sm">{title}</span>
            <span class="block text-lg font-semibold leading-snug">{name}</span>
          </button>
        {/each}
      </div>

      <div id="bibliographic-panel" role="tabpanel" aria-labelledby="bibliographic-tab-{selected}">
        {#key block}
          {#if block.custom}
            <p class="mt-4">This is a custom map, loaded from an Allmaps annotation.</p>
            {#if block.url}
              <TileUrls source={{ type: "allmaps", url: block.url }} />
            {/if}
          {:else}
            {#if block.p.history}
              <h2>{block.p.globalExtent ? "About this map" : "The story of this map"}</h2>
              <div class="bibliographic-entry">
                <SvelteMarkdown source={block.p.history} {renderers} />
              </div>
            {/if}

            <h2>Sources</h2>
            <div class="bibliographic-entry">
              <SvelteMarkdown source={block.p.bibliographicEntry} {renderers} />
            </div>

            {#if block.p.sponsors && block.p.sponsors.length > 0}
              <p class="my-3">
                <span class="font-semibold">Sponsors</span>
                {#each block.p.sponsors as sponsor}
                  <a class="bg-indigo-50 px-2 py-1 rounded text-xs" href={sponsor.url} target='blank'>{sponsor.name}</a>
                {/each}
              </p>
            {/if}

            {#if block.p.heldBy && !block.p.copyright}
              <p class="my-3">
                <span class="font-semibold">Held by</span>
                {#each block.p.heldBy as holder}
                  <span class="bg-indigo-50 px-2 py-1 rounded text-xs">{holder}</span>
                {/each}
              </p>
            {/if}
            {#if block.p.catalogPermalink && !block.p.copyright}
              <p class="my-3">
                <a
                  href={block.p.catalogPermalink}
                  rel="noreferrer"
                  target="_blank"
                  class="a-button bg-blue-200 hover:bg-blue-900 text-gray-800 text-sm px-3 py-2 rounded transition-all hover:text-white"
                  >Catalog Record</a
                >
              </p>
            {/if}

            {#if block.p.copyright}
              <h2>Copyright</h2>
              <div class="bibliographic-entry">
                <SvelteMarkdown source={block.p.copyright} {renderers} />
              </div>
            {/if}

            {#if block.p.source && !block.p.source.hidden}
              <TileUrls source={block.p.source} />
            {/if}
          {/if}
        {/key}
      </div>
    </div>
  </div>
</section>

<style>
  section {
    background-color: rgba(16, 16, 16, 0.853);
    width: 100%;
    height: 100%;
    overflow-y: auto;
    position: absolute;
  }

  .modal-outer {
    padding: 30px;
  }

  .modal-inner {
    background-color: white;
    border-radius: 5px;
    padding: 20px;
    min-height: 200px;
  }

  .tabs {
    border-bottom: 2px solid var(--accent);
  }

  .tabs button {
    background-color: color-mix(in srgb, var(--accent) 10%, white);
    cursor: pointer;
  }

  .tabs button[aria-selected="true"] {
    background-color: var(--accent);
    color: white;
  }

  h2 {
    font-weight: 700;
    margin-top: 1rem;
    margin-bottom: 0.25rem;
  }

  .bibliographic-entry :global(a) {
    color: var(--color-red-900);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .bibliographic-entry :global(p + p) {
    margin-top: 0.5rem;
  }

  .bibliographic-entry :global(img) {
    max-height: 80vh;
  }

</style>
