<script>
  export let game
  /** A run played in Tetherwalk: only speak up once an emulator answers */
  export let quiet = false

  import { onMount } from 'svelte'
  import { slide } from 'svelte/transition'
  import { Button, PIcon } from '$c/core'
  import { activeGame, getGameStore, patch, read } from '$lib/store'
  import { LINKABLE, autoConnect, canLink, inDesktopApp, live, place, skip } from '$lib/live'
  import { isSoulGame } from '$lib/soul'
  import { loadCalc } from '$utils/damage'
  import { regionise, capitalise } from '$utils/string'
  import { Wrapper as SettingWrapper } from '$lib/components/Settings'
  import Battle from './Battle.svelte'

  let data = {}
  $: if ($activeGame) getGameStore($activeGame).subscribe(read((d) => (data = d)))

  // The desktop app needs no button: opening a run is enough
  onMount(() => (inDesktopApp() && canLink(game) ? autoConnect($activeGame, game) : undefined))

  const insurgence = LINKABLE[game]?.emulator === 'Insurgence'
  const PROBLEMS = {
    'no-game': insurgence ? 'Insurgence is open. Load your save in the game.' : LINKABLE[game]?.emulator === 'mGBA'
      ? 'Reading the game, which takes a few seconds. If this stays, load your save in the game.'
      : 'The script is running, but no save is loaded in the game yet.',
    'unsupported-game': 'The script does not know this game.',
    unreadable: "This game's data is laid out differently, so nothing was read."
  }
  const text = (s, ask) =>
    ask && insurgence ? 'Your Insurgence game shares no Pokémon with this run'
    : ask ? 'Your emulator has a game open that shares no Pokémon with this run'
    : s.state === 'live' ? 'Connected to your game'
    : s.state === 'saved' ? `Read from your save file of ${new Date(s.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}. It updates each time you save in the game.`
    : s.state === 'waiting' && insurgence ? 'Waiting for Insurgence. Start the game, or save in it once.'
    : s.state === 'waiting' ? `Waiting for the game. Check that it is running${inDesktopApp() ? ' and connected in the Tracker menu' : ` and the ${LINKABLE[game]?.emulator === 'Azahar' ? 'helper is started' : 'script is loaded'}`}.${inDesktopApp() && isSoulGame(game) ? ' Playing in Tetherwalk instead? Turn on "Serve the OBS view on this computer" there, in Settings, OBS view.' : ''}`
    : s.state === 'lost' ? `The connection was lost: ${s.reason}`
    : PROBLEMS[s.problem]

  let choice = {}
  const markDead = (key) => getGameStore($activeGame).update(patch({ [key]: { ...data[key], status: 5 }, __team: (data.__team || []).filter((i) => i !== key) }))

  // Where the running game disagrees with our data, so mistakes surface instead of hiding
  let wrong = []
  $: if ($live.data?.gameMoves && !wrong.length)
    loadCalc(game).then((c) => c && (wrong = c.compareWithGame(c.game, $live.data.gameMoves)))

  $: fainted = ($live.fainted || []).filter((k) => data[k]?.pokemon && data[k].status !== 5)
</script>

{#if $live.status && !(quiet && $live.status.state === 'waiting')}
  <aside transition:slide|local class="rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600">
    <p class="flex items-center gap-x-2">
      <span class="h-2 w-2 rounded-full {['live', 'saved'].includes($live.status.state) && !$live.ask ? 'bg-green-400' : 'bg-orange-400'}" />
      {text($live.status, $live.ask)}
    </p>

    {#if $live.ask}
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span>Its party: <b>{$live.ask.team.map((m) => m.nickname || m.species).join(', ')}</b></span>
        <Button rounded on:click={$live.ask.accept}>Use this game for this run</Button>
      </div>
    {/if}

    {#each $live.unplaced || [] as u (u.mon.personality)}
      <div class="mt-3 flex flex-wrap items-center gap-2">
        {#if u.pokemon}<PIcon name={u.pokemon.sprite} />{/if}
        <span>Where did <b>{u.mon.nickname || u.mon.species}</b> come from?</span>
        <select bind:value={choice[u.mon.personality]}>
          <option value={undefined}>{u.suggest || 'Choose a location'}</option>
          {#each $live.free || [] as f}<option value={f}>{f}</option>{/each}
        </select>
        <Button
          rounded
          disabled={!u.pokemon || !(choice[u.mon.personality] || u.suggest)}
          on:click={() => place($activeGame, game, u, choice[u.mon.personality] || u.suggest)}>Add</Button
        >
        <Button rounded on:click={() => skip($activeGame, u)}>Not part of this run</Button>
      </div>
    {/each}

    {#each fainted as key (key)}
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <PIcon name={data[key].pokemon} />
        <span><b>{data[key].nickname || regionise(capitalise(data[key].pokemon))}</b> fainted.</span>
        <Button rounded on:click={() => markDead(key)}>Mark as dead</Button>
      </div>
    {/each}

    {#if $live.data?.battle}
      <SettingWrapper id="live-calc" on="1">
        <Battle {game} battle={$live.data.battle} gameMoves={$live.data.gameMoves} />
      </SettingWrapper>
    {/if}

    {#if wrong.length}
      <details class="mt-3 text-xs">
        <summary>The game disagrees with our data on {wrong.length} {wrong.length === 1 ? 'value' : 'values'}</summary>
        <ul class="mt-1">
          {#each wrong as w}<li>{w.move}, {w.field}: the game says {w.game}, we have {w.file ?? 'nothing'}</li>{/each}
        </ul>
      </details>
    {/if}
  </aside>
{/if}

<style lang="postcss">
  select {
    @apply h-10 rounded-lg border-2 border-gray-200 px-2 text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
</style>
