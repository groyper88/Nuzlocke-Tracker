<script>
  /** `card`: the box on the home page. Otherwise a short paragraph, for the connect window. */
  export let card = false

  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import { inDesktopApp } from '$lib/live'

  // The publish workflow puts the newest versions there
  const files = [
    { os: 'Windows', name: 'Windows', file: 'Nuzlocke-Tracker-Windows.zip' },
    { os: 'Mac', name: 'Mac', file: 'Nuzlocke-Tracker-Mac.dmg' },
    { os: 'Linux', name: 'Linux', file: 'Nuzlocke-Tracker-Linux.tar.xz' }
  ]
  const first = {
    Windows: 'Unpack the zip and open "Nuzlocke Tracker.exe". The app is not signed, so Windows may show a warning first: choose More info, then Run anyway.',
    Mac: 'For macOS 13 or newer, on Apple and Intel Macs. Open the file, drag "Nuzlocke Tracker" into Applications and open it there. The app is not signed, so macOS stops it the first time: press Done, then choose Open Anyway in System Settings, Privacy & Security. mGBA 0.11 connects; DeSmuME for Mac cannot.',
    Linux: 'Unpack it into a folder whose path has no spaces, then run ./nuzlocke-tracker/nuzlocke-tracker in a terminal once. After that it is in your applications menu. mGBA 0.11 connects as it is; DeSmuME needs its Windows version, run in Wine.'
  }
  let show = false,
    old = false, // an app from before 0.5.0, which cannot update itself
    here = ''
  onMount(() => {
    old = card && inDesktopApp() && !window.nuzlockeDesktop.update
    show = old || !inDesktopApp()
    const ua = navigator.userAgent
    // An iPad calls itself a Mac, but has a touch screen
    if (/Windows NT/.test(ua)) here = 'Windows'
    else if (/Macintosh/.test(ua) && !navigator.maxTouchPoints) here = 'Mac'
    else if (/Linux/.test(ua) && !/Android/.test(ua)) here = 'Linux'
  })
</script>

{#if show}
  <aside class:card data-testid="desktop-app">
    <p>
      {#if old}
        <strong>A new version of this app is out.</strong>
        Download it once, close this app, and use the new one instead of this one. After that, the app updates itself. Your runs stay.
      {:else}
        <strong>Track your Pokémon automatically.</strong>
        The free app connects to mGBA, DeSmuME and Pokémon Insurgence by itself and fills in your Pokémon's moves, stats, IVs and EVs while you play.
      {/if}
    </p>
    <div>
      {#each files as f}
        <a href="{base}/download/{f.file}" class:other={here && f.os !== here} download rel="external">Download for {f.name}</a>
      {/each}
    </div>
    <small>
      {#if first[here]}{first[here]}{:else}It runs on a computer, not on a phone or tablet, so open this site there to download it.{/if}
      64-bit, 120 to 220 MB.
    </small>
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
  div {
    @apply flex flex-wrap gap-2;
  }
  .card div {
    @apply justify-center;
  }
  a {
    @apply rounded-lg bg-yellow-400 px-4 py-2 font-bold text-gray-900 transition hover:bg-yellow-300;
  }
  .other {
    @apply bg-transparent font-normal text-inherit ring-1 ring-inset ring-gray-400 hover:bg-yellow-400 hover:text-gray-900;
  }
  small {
    @apply text-xs leading-4 opacity-70;
  }
</style>
