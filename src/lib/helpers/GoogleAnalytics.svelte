<script>
  import { onMount } from 'svelte';
  import { usageEventsEnabled } from '../../config/features.js';

  let { gaPropertyId } = $props();

  onMount(() => {
    if (!gaPropertyId) {
      console.warn('Google Analytics property ID not provided');
      return;
    }

    // Local copies of the site never count as visits
    if (import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(window.location.hostname)) return;

    // Load the Google Analytics script
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gaPropertyId}`;
    document.head.appendChild(script);

    // Initialize the dataLayer and gtag function
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;

    // Configure GA4
    gtag('js', new Date());
    // Share links hold the map position after the #, so it's left out of the
    // address sent along with every event
    gtag('config', gaPropertyId, usageEventsEnabled
      ? { page_location: window.location.href.split('#')[0] }
      : {});

    // console.log('Google Analytics 4 initialized with ID:', gaPropertyId);
  });
</script>
