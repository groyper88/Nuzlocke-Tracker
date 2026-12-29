<script>
  /** On the run's page and in the Box of a Tetherwalk game: reads the feed, asks which run it belongs to, and says who was marked dead. */
  export let game
  export let data = {}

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
  const change = (f) => getGameStore($activeGame).update(patch(f(data)))
</script>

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
