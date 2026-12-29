<script>
  import Fa from "svelte-fa";
  import { faCheck, faCopy } from "@fortawesome/free-solid-svg-icons";

  const { source } = $props();

  const LABELS = { allmaps: "Allmaps", tilejson: "TileJSON", xyz: "Tiles" };

  let copied = $state(null);

  async function getTileUrl(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return (await response.json()).tiles?.[0];
  }

  async function copy(url) {
    await navigator.clipboard.writeText(url);
    copied = url;
  }
</script>

{#snippet row(label, url)}
  <div class="flex items-center gap-3 mt-2 text-sm">
    <span class="w-16 shrink-0 font-semibold">{label}</span>
    <code class="flex-1 min-w-0 px-2 py-1 bg-gray-100 rounded">{url}</code>
    <button
      class="shrink-0 px-2 py-1 border border-gray-300 rounded cursor-pointer hover:bg-gray-100"
      aria-label="Copy the {label} address"
      title={copied === url ? "Copied" : "Copy"}
      onclick={() => copy(url)}><Fa icon={copied === url ? faCheck : faCopy} /></button
    >
  </div>
{/snippet}

<details open class="mt-5 px-4 py-3 border border-gray-300 rounded">
  <summary class="font-semibold cursor-pointer">Use {source.type === "allmaps" ? "this map" : "these tiles"} in other map software</summary>
  {#if source.type === "tilejson"}
    {#await getTileUrl(source.url) then url}
      {#if url}{@render row("Tiles", url)}{/if}
    {:catch}
      <p class="mt-2 text-sm">The tile address could not be loaded.</p>
    {/await}
  {/if}
  {@render row(LABELS[source.type] ?? source.type, source.url)}
</details>

<style>
  code {
    overflow-wrap: anywhere;
  }
</style>
