<script>
  // The photographs of one map point, shown one at a time in its popup. Each
  // opens its own page at the library that holds it.
  import { onMount } from "svelte";
  import { trackEvent } from "../helpers/trackEvent.js";

  let { photos } = $props();

  let index = $state(0);
  let failedUrls = $state([]);
  let photo = $derived(photos[index]);
  let showsImage = $derived(photo.image && !failedUrls.includes(photo.image));

  const step = (by) => {
    index = (index + by + photos.length) % photos.length;
  };

  const trackLink = () =>
    trackEvent("feature_used", { feature_name: "photo_link" });

  onMount(() => trackEvent("feature_used", { feature_name: "photo_view" }));
</script>

<div class="mt-2 -mr-3.5 w-60">
  <a
    href={photo.url}
    target="_blank"
    rel="noopener noreferrer"
    onclick={trackLink}
    class="group block"
  >
    <span
      class="flex h-44 items-center justify-center rounded bg-gray-100 overflow-hidden"
    >
      {#if showsImage}
        {#key photo.image}
          <img
            src={photo.image}
            alt={photo.title || `Photograph at ${photo.source}`}
            class="max-h-full max-w-full"
            onerror={() => failedUrls.push(photo.image)}
          />
        {/key}
      {:else}
        <span class="px-4 text-center text-gray-600"
          >See this photograph at {photo.source}</span
        >
      {/if}
    </span>
    {#if photo.title}
      <span
        class="mt-2 line-clamp-3 font-semibold text-blue-700 group-hover:underline"
        title={photo.title}>{photo.title}</span
      >
    {/if}
  </a>

  {#if photo.creator || photo.date}
    <p class="mt-1 text-xs text-gray-700">
      {[photo.creator, photo.date].filter(Boolean).join(", ")}
    </p>
  {/if}
  <p class="mt-1 text-xs text-gray-600">
    {#if photo.holder && photo.holderUrl}
      <a
        href={photo.holderUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="underline">{photo.holder}</a
      >{photo.source ? `, via ${photo.source}` : ""}
    {:else}
      {[photo.holder, photo.source].filter(Boolean).join(", via ")}
    {/if}
    {#if photo.license}
      · <a
        href={photo.licenseUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="underline">{photo.license}</a
      >
    {/if}
  </p>

  {#if photos.length > 1}
    <div class="mt-2 flex items-center justify-between text-gray-800">
      <button
        class="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 cursor-pointer"
        aria-label="Previous photograph"
        onclick={() => step(-1)}>‹</button
      >
      <span class="text-xs" aria-live="polite">{index + 1} of {photos.length}</span>
      <button
        class="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 cursor-pointer"
        aria-label="Next photograph"
        onclick={() => step(1)}>›</button
      >
    </div>
  {/if}
</div>
