<script>
  /** `card`: the box on the home page. Otherwise a short paragraph, for the connect window. */
  export let card = false

  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import { inDesktopApp } from '$lib/live'

  // The publish workflow puts the newest version there
  const href = `${base}/download/Nuzlocke-Tracker-Windows.zip`
  let show = false,
    windows = true
  onMount(() => {
    show = !inDesktopApp()
    windows = /Windows NT/.test(navigator.userAgent)
  })
</script>

{#if show}
  <aside class:card data-testid="desktop-app">
    <p>
      <strong>Track your Pokémon automatically.</strong>
      The free Windows app connects to DeSmuME and mGBA by itself and fills in your Pokémon's moves, stats, IVs and EVs while you play.
    </p>
    {#if windows}
      <a {href} download rel="external">Download for Windows</a>
      <small>
        64-bit, about 200 MB. Unpack the zip and open "Nuzlocke Tracker.exe". The app is not signed, so Windows may show a warning first: choose More info, then Run anyway.
      </small>
    {:else}
      <small>It needs a Windows PC. Open this site there to download it.</small>
    {/if}
  </aside>
{/if}

<style lang="postcss">
  aside {
    @apply flex flex-col items-start gap-y-2 text-sm leading-5;
  }
  .card {
    @apply mx-4 mt-6 max-w-md sm:mx-auto  items-center rounded-lg border border-gray-300 px-6 py-4 text-center text-gray-800;
  }
  :global(.dark) .card {
    @apply border-gray-700 text-gray-200;
  }
  a {
    @apply rounded-lg bg-yellow-400 px-4 py-2 font-bold text-gray-900 transition hover:bg-yellow-300;
  }
  small {
    @apply text-xs leading-4 opacity-70;
  }
</style>
