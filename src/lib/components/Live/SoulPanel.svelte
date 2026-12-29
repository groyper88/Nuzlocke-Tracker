<script>
  /** Always on the game page of a Tetherwalk game: reads the feed, asks which run it belongs to, and offers to mark the fallen. */
  export let game
  export let data = {}

  import { onDestroy, onMount } from 'svelte'
  import { Button, PIcon } from '$c/core'
  import { activeGame, getGameStore, patch } from '$lib/store'
  import { soul, startSoul, stopSoul } from '$lib/soul'
  import { toBury } from '$utils/soul'
  import { capitalise, regionise } from '$utils/string'

  onMount(() => startSoul($activeGame, game))
  onDestroy(stopSoul)

  $: fallen = $soul.state === 'live' ? toBury(data) : []
  const nameOf = (p) => data[p.key].nickname || regionise(capitalise(data[p.key].pokemon))
  const bury = (key) => () =>
    getGameStore($activeGame).update(patch({ [key]: { ...data[key], status: 5 }, __team: (data.__team || []).filter((i) => i !== key) }))
</script>

{#if $soul.state === 'ask' || fallen.length}
  <aside class="rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600">
    {#if $soul.state === 'ask'}
      <div class="flex flex-wrap items-center gap-2">
        <span>Tetherwalk has a game open. Its party: <b>{$soul.team.join(', ')}</b></span>
        <Button rounded on:click={$soul.accept}>Use this game for this run</Button>
      </div>
    {/if}
    {#each fallen as p (p.key)}
      <div class="my-1 flex flex-wrap items-center gap-2">
        <PIcon name={data[p.key].pokemon} />
        <span>
          {#if p.me.fallen}<b>{nameOf(p)}</b> fell{#if p.partner}, and its partner is {p.partner.name}{/if}.
          {:else}Your partner's <b>{p.partner.name}</b> fell. It is linked to your <b>{nameOf(p)}</b>.{/if}
        </span>
        <Button rounded on:click={bury(p.key)}>Mark {nameOf(p)} as dead</Button>
      </div>
    {/each}
  </aside>
{/if}
