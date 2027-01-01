<script>
  /** On the run's page and in the Box of a Tetherwalk game: reads the feed, asks which run it belongs to, and says who was marked dead. */
  export let game
  export let data = {}
  /** Also say so when all is well */
  export let live = false

  import { onDestroy, onMount } from 'svelte'
  import { Button, PIcon } from '$c/core'
  import { activeGame, getGameStore, patch } from '$lib/store'
  import { soul, startSoul, stopSoul } from '$lib/soul'
  import { deaths, noteDeaths, undoDeath } from '$utils/soul'
  import { capitalise, regionise } from '$utils/string'

  onMount(() => startSoul($activeGame, game))
  onDestroy(stopSoul)

  $: news = deaths(data).filter((d) => !d.seen)
  const nameOf = (d) => data[d.key].nickname || regionise(capitalise(data[d.key].pokemon))
  const time = (at) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const change = (f) => getGameStore($activeGame).update(patch(f(data)))
</script>

{#if ['idle', 'empty'].includes($soul.state) || (data?.__soul && ($soul.tried || (live && $soul.state === 'live')))}
  <p class="flex items-baseline gap-x-2 rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600">
    <span class="h-2 w-2 shrink-0 rounded-full {$soul.state === 'live' ? 'bg-green-400' : 'bg-orange-400'}" />
    <span>
      {#if $soul.state === 'live'}Live from Tetherwalk.{#if $soul.details}&nbsp;Abilities, moves, IVs and EVs are from {time($soul.details)}.{/if}
      {:else if $soul.state === 'idle'}Tetherwalk is running. Open your game in it for live updates.
      {:else if $soul.state === 'empty'}Connected to Tetherwalk, but your party is empty so far. Your Pokémon appear here as soon as you have your first one.
      {:else}Nothing updates, because Tetherwalk isn't answering. Open it on this computer and turn on Settings, OBS view, "Serve the OBS view on this computer".{/if}
    </span>
  </p>
{/if}
{#if $soul.state === 'ask' || news.length}
  <aside class="rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600">
    {#if $soul.state === 'ask'}
      <div class="flex flex-wrap items-center gap-2">
        <span>Tetherwalk has a game open. Its party: <b>{$soul.team.join(', ')}</b></span>
        <Button rounded on:click={$soul.accept}>Use this game for this run</Button>
      </div>
    {/if}
    {#each news as d (d.key)}
      <div class="my-1 flex flex-wrap items-center gap-2">
        <PIcon name={data[d.key].pokemon} />
        <span>
          {#if d.fell === 'partner'}Your partner's <b>{d.pair?.partner?.name || 'Pokémon'}</b> fell, so your <b>{nameOf(d)}</b> was marked dead.
          {:else}<b>{nameOf(d)}</b> fell and was marked dead.{#if d.pair?.partner} It takes your partner's <b>{d.pair.partner.name}</b> with it.{/if}{/if}
        </span>
        <Button rounded on:click={() => change((s) => undoDeath(s, d.key))}>Undo</Button>
      </div>
    {/each}
    {#if news.length}<Button rounded on:click={() => change(noteDeaths)}>OK</Button>{/if}
  </aside>
{/if}
