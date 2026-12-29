<script>
  import { base } from '$app/paths'
  import DesktopApp from '$lib/components/desktop-app.svelte'
  export let game

  import { getContext } from 'svelte'
  import { Button, Icon, IconButton } from '$c/core'
  import { Connect, X } from '$icons'
  import { activeGame } from '$lib/store'
  import { isSoulGame } from '$lib/soul'
  import { LINKABLE, connect, disconnect, inDesktopApp, live } from '$lib/live'

  const { close } = getContext('simple-modal')
  const { emulator, tested } = LINKABLE[game]

  const desktop = inDesktopApp()
  let error = ''
  const start = (again) => async () => {
    error = ''
    try {
      if (await connect($activeGame, game, again)) close()
      else if (again) error = 'There is no earlier connection to reopen. Choose the file instead.'
    } catch (e) {
      error = 'The file could not be opened: ' + e.message
    }
  }
</script>

<section>
  <IconButton rounded borderless color="orange" containerClassName="absolute top-4 right-4" src={X} on:click={close} title="Close" />

  <h1><Icon inline icon={Connect} class="mr-2 fill-current" /> Connect your game</h1>
  <p>
    Optional. While your game runs in {emulator}, the tracker fills in each
    Pokémon's name, ability, nature, level, IVs, EVs and moves. It only reads the game.
  </p>

  {#if desktop}
    <p>
      Set up {emulator} once, and it connects by itself every time you open a game.
      <button class="font-bold underline" on:click={() => window.nuzlockeDesktop.setup()}>Set up your emulator</button>
    </p>
  {:else}
  <DesktopApp />
  <p>Or connect this page yourself:</p>
  <ol>
    {#if emulator === 'Azahar'}
      <li>In Azahar, open Emulation, Configure, Debug, and turn on "Enable RPC server".</li>
      <li>
        Save the <a href="{base}/3ds/nuzlocke-link-3ds.mjs" download>3DS helper</a> to a folder on this computer. It
        needs <a href="https://nodejs.org" target="_blank" rel="noreferrer">Node.js</a>.
      </li>
      <li>Open a terminal in that folder and run <code>node nuzlocke-link-3ds.mjs</code>, then open your game.</li>
    {:else}
    <li>
      Save the <a href="{base}/lua/nuzlocke-link.lua" download>link script</a> to a folder on this computer.
    </li>
    <li>
      Open your game in {emulator}, then load the script:
      {#if emulator === 'DeSmuME'}Tools, Lua Scripting, New Lua Script Window.{:else}Tools, Scripting, then File, Load script.{/if}
    </li>
    {/if}
    <li>
      Press Connect and choose <code>nuzlocke-link.json</code>, which appears next to the {emulator === 'Azahar' ? 'helper' : 'script'}.
    </li>
  </ol>
  {/if}

  {#if isSoulGame(game)}
    <p class="note">
      Playing a soul link in Tetherwalk? {desktop ? 'Open the "Soul link" tab of this run' : "The tracker's Windows app has a \"Soul link\" tab"}
      with both players' Pokémon.
    </p>
  {/if}
  {#if !tested}
    <p class="note">This game has not been tried with the link yet. If its data looks wrong, the link shows an error and changes nothing.</p>
  {/if}
  {#if error}<p class="text-red-500">{error}</p>{/if}

  <div class="flex gap-x-2">
    {#if $live.status}
      <Button rounded on:click={() => { disconnect(); close() }}>Disconnect</Button>
    {:else}
      <Button rounded solid on:click={start(false)}>Connect</Button>
      {#if !desktop}<Button rounded on:click={start(true)}>Reconnect last file</Button>{/if}
    {/if}
  </div>
</section>

<style lang="postcss">
  section {
    @apply relative mx-auto flex max-w-lg flex-col gap-y-4 rounded-xl bg-gray-50 py-8 px-8 text-sm leading-5 text-gray-800;
  }
  :global(.dark) section {
    @apply bg-gray-800 text-white;
  }
  h1 {
    @apply inline-flex items-center text-2xl font-bold;
  }
  ol {
    @apply ml-4 list-outside list-decimal space-y-2;
  }
  a {
    @apply font-bold underline;
  }
  .note {
    @apply text-xs opacity-70;
  }
</style>
