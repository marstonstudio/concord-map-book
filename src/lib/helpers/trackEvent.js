import { usageEventsEnabled } from "../../config/features.js";

// Sends a custom Google Analytics event. Never pass search text, coordinates,
// or URLs: any of them can identify a person or their home.
export function trackEvent(name, params = {}) {
  if (!usageEventsEnabled) return;
  window.gtag?.("event", name, params);
}
