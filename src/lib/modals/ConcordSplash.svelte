<script>
  import {
    faLocationArrow,
    faSearchLocation,
    faLandmark,
    faQuestionCircle,
  } from "@fortawesome/free-solid-svg-icons";

  import { appState } from "../state.svelte.js";
  import { applyMapState } from "../map/mapActions.js";
  import { trackEvent } from "../helpers/trackEvent.js";
  import instanceVariables from "../../config/instance.json";

  import LightIconButton from "../ui/LightIconButton.svelte";
  import CoverageComboBox from "../ui/CoverageComboBox.svelte";
  import LoadingSpinner from "../ui/LoadingSpinner.svelte";
  import SplashPlate from "./ConcordSplashPlate.svelte";

  // landing_view and landing_enter together show how many visitors go on from
  // this page into the map, and which way they take
  let viewCounted = false;
  $effect(() => {
    if (!appState.layersLoaded || viewCounted) return;
    viewCounted = true;
    trackEvent("landing_view");
  });

  let buttons = [
    {
      id: "my_location",
      text: "Find my location",
      icon: faLocationArrow,
      action: function () {
        appState.modals.geolocation = true;
      },
    },
    {
      id: "search",
      text: "Search places",
      icon: faSearchLocation,
      action: function () {
        appState.modals.search = true;
      },
    },
    {
      id: "concord_center",
      text: `Start at ${instanceVariables.defaultStartLocation.name}`,
      icon: faLandmark,
      action: function () {
        applyMapState({
          center: instanceVariables.defaultStartLocation.center,
          zoom: instanceVariables.map.startButtonZoom ?? 18,
        });
      },
    },
  ];

  const coverageData = instanceVariables.coverageDescriptiveList;

  const theme = instanceVariables.splashTheme;
</script>

<section
  id="splash"
  class="ui-top-level-layer"
  style:--splash-text={theme.text}
  style:--splash-accent={theme.accent}
  style:--splash-link={theme.link}
>
  <div id="splash-inner">
    <img class="logo" src={theme.logo} alt={instanceVariables.appName} />
    <h1>
      A collection of historical maps of Concord from 1794 to 1918, laid over the
      town of today.
    </h1>
    <p class="question text-xl font-bold">How do you want to start exploring?</p>
    {#if !appState.layersLoaded}
      <div class="grid place-items-center mt-3">
        <div>
          <LoadingSpinner class="mr-2 w-8 h-8 dark:text-gray-600" />
        </div>
        <div class="text-gray-500">Loading map data</div>
      </div>
    {/if}
    <div class="my-5 start-buttons">
      <div>
        {#each buttons as button}
          <LightIconButton
            label={button.text}
            icon={button.icon}
            onclick={() => {
              trackEvent("landing_enter", { feature_name: button.id });
              appState.modals.splash = false;
              button.action();
            }}
            disabled={!appState.layersLoaded}
          />
        {/each}
      </div>
    </div>
    {#if coverageData}
      <div class="py-3">
        <div class="places relative text-left">
          <CoverageComboBox
            placeholder="Choose a place…"
            onSelect={(item) => {
              trackEvent("landing_enter", { feature_name: "place_list" });
              trackEvent("start_place", { place_name: item.name });
              applyMapState({
                overlay: item.overlay,
                center: item.center,
                zoom: item.zoom ?? instanceVariables.map.placeZoom ?? 17,
              });
              appState.modals.splash = false;
            }}
          />
        </div>
      </div>
    {/if}

    <div>
      <p class="mt-5">
        An independent project by <a href="https://github.com/marstonstudio">Jonathan Marston</a>,
        built with <a href="https://www.atlascope.org">Atlascope</a> from the
        <a href="https://www.leventhalmap.org">Leventhal Map & Education Center</a>
        at the Boston Public Library. Aerial photo: MassGIS.
      </p>
    </div>
    {#if instanceVariables.aboutPage}
      <div class="my-3">
        <LightIconButton
          icon={faQuestionCircle}
          label="About & Credits"
          size="sm"
          onclick={() => {
            window.open(instanceVariables.aboutPage);
          }}
        />
      </div>
    {/if}
  </div>
  <SplashPlate />
</section>

<style>
  #splash {
    --atlas-page: #fbf8f0;
    --atlas-fold: #e2d7c0;
    --atlas-cover: #6e2019;
    --atlas-desk: #4a3828;
    position: absolute;
    width: 100%;
    height: 100%;
    color: var(--splash-text);
  }

  .start-buttons :global(button) {
    background-color: var(--splash-accent);
    border-color: var(--splash-accent);
  }

  .start-buttons :global(button),
  .start-buttons :global(button span) {
    color: white;
  }

  .start-buttons :global(button:hover) {
    background-color: var(--splash-link);
  }

  .start-buttons :global(button:disabled) {
    opacity: 0.5;
  }

  .question {
    margin-top: 1.5rem;
  }

  p > a {
    color: var(--splash-link);
    background-image: none;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  #splash {
    display: grid;
    grid-template-columns: 42fr 58fr;
    grid-template-rows: max-content;
    align-content: safe center;
    padding: 30px calc((100% - min(1160px, 100% - 140px)) / 2);
    overflow-y: auto;
    background: var(--atlas-desk);
  }

  #splash-inner {
    display: flex;
    flex-direction: column;
    min-height: min(740px, 100vh - 60px);
    padding: 30px 36px;
    text-align: left;
    border: 9px solid var(--atlas-cover);
    border-right: 0;
    border-radius: 12px 0 0 12px;
    background: linear-gradient(90deg, var(--atlas-page) 82%, var(--atlas-fold));
  }

  #splash-inner > :global(*) {
    margin-left: 0;
    margin-right: 0;
  }

  #splash-inner > :global(:first-child) {
    margin-top: auto;
  }

  #splash-inner > :global(:last-child) {
    margin-bottom: auto;
  }

  .logo {
    width: min(17rem, 85%);
    margin-bottom: 1.25rem;
  }

  .start-buttons {
    margin-bottom: 0;
  }

  .start-buttons > div,
  .places {
    width: 17.5rem;
    max-width: 100%;
  }

  .start-buttons :global(div:has(> button)) {
    margin-right: 0;
  }

  .start-buttons :global(button) {
    width: 100%;
  }

  /* On a phone: one page, with the map plate right after the introduction */
  @media (max-width: 899px) {
    #splash {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px 20px;
      text-align: center;
      background: var(--atlas-page);
    }

    #splash-inner {
      display: contents;
      text-align: center;
    }

    #splash-inner > :global(*) {
      flex-shrink: 0;
    }

    #splash-inner > :global(:first-child) {
      margin-top: 0;
    }

    .question,
    .question ~ :global(*) {
      order: 1;
    }

    .start-buttons > div,
    .places {
      margin: 0 auto;
    }
  }
</style>
