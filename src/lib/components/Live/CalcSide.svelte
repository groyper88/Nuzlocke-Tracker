<script>
  export let calc,
    mon,
    moves = []

  import AutoComplete from '$c/core/AutoCompleteV2.svelte'
  import { Natures, NaturesMap } from '$lib/data/natures'
  import { capitalise } from '$utils/string'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { PIcon } from '$c/core'

  const id = Math.random().toString(36).slice(2)
  const STATS = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }
  const { dex } = calc.game
  const allMoves = Object.keys(dex.moves)

  $: sp = dex.species[mon.species]
  $: abilities = sp?.slots?.[0] || []
  // The sheet writes into copies, so a boss's own data is never changed
  $: if (!mon.ivs) mon.ivs = {}
  $: if (!mon.evs) mon.evs = {}

  // The page remounts this for each Pokémon, so these start from the one shown
  let nature = mon.nature ? NaturesMap[mon.nature.toLowerCase()] : null
  let ability = mon.abilities?.[0] || null
  $: mon.nature = nature ? capitalise(nature.id) : undefined
  $: mon.abilities = ability ? [ability, ...(mon.abilities || []).slice(1)] : undefined
</script>

<div class="flex flex-col gap-y-3 text-sm">
  <div class="flex items-center gap-x-2">
    <PIcon name={mon.sprite || mon.species} />
    <strong class="text-lg">{sp?.name}</strong>
    {#each sp?.types || [] as t (t)}<TypeBadge type={t.toLowerCase()} />{/each}
  </div>

  <div class="grid grid-cols-3 gap-2">
    <label>Level<input type="number" min="1" max="100" bind:value={mon.level} /></label>
    <div>
      <small>Nature</small>
      <AutoComplete id="{id} Nature" name="Nature" placeholder="Nature" itemF={() => Natures} max={Natures.length} bind:selected={nature} />
    </div>
    <div>
      <small>Ability</small>
      <AutoComplete id="{id} Ability" name="Ability" placeholder="Ability" itemF={() => abilities} bind:selected={ability} />
    </div>
  </div>

  <div class="grid grid-cols-7 gap-1 text-xs">
    <span />
    {#each Object.values(STATS) as s}<span class="text-center">{s}</span>{/each}
    <span class="self-center">IVs</span>
    {#each Object.keys(STATS) as s}<input aria-label="{STATS[s]} IV" type="number" min="0" max="31" placeholder="31" bind:value={mon.ivs[s]} />{/each}
    <span class="self-center">EVs</span>
    {#each Object.keys(STATS) as s}<input aria-label="{STATS[s]} EV" type="number" min="0" max="252" placeholder="0" bind:value={mon.evs[s]} />{/each}
  </div>

  <div class="grid grid-cols-2 gap-2">
    {#each [0, 1, 2, 3] as i}
      <AutoComplete
        id="{id} Move {i}"
        name="Move {i + 1}"
        placeholder="Move {i + 1}"
        itemF={() => allMoves}
        labelF={(m) => dex.moves[(m || '').replace(/[^a-z0-9]/g, '')]?.name || m || ''}
        max={12}
        bind:selected={moves[i]}
      />
    {/each}
  </div>
  {#if mon.item}<small>Holding {mon.item}</small>{/if}
</div>

<style lang="postcss">
  input {
    @apply h-10 w-full rounded-lg border-2 border-gray-200 px-2 text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
  .grid-cols-7 input {
    @apply h-8 px-1 text-center;
  }
  label,
  small {
    @apply text-xs text-gray-500 dark:text-gray-400;
  }
  label input {
    @apply text-gray-800 dark:text-gray-100;
  }
</style>
