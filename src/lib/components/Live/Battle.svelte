<script>
  export let game,
    battle,
    gameMoves = null

  import { loadCalc } from '$utils/damage'
  import DamageList from './DamageList.svelte'
  import TurnOrder from './TurnOrder.svelte'

  let calc
  loadCalc(game).then((c) => (calc = c))

  // Some games keep these where the script cannot find them, so the player sets them for the fight
  let weather = '', sides = { player: {}, foe: {} }
  const SCREENS = [['reflect', 'Reflect'], ['lightScreen', 'Light Screen']]
  $: manual = battle.manualField
  // Without the full Pokemon the link sends placeholders for these three
  const known = (m) => (m.personality === 0 ? { ...m, ivs: null, evs: null, nature: '' } : m)
  $: field = (side) => ({
    doubles: battle.foe.length > 1,
    weather: manual ? weather : battle.weather,
    gravity: battle.gravity,
    defenderSide: manual ? { ...battle.sides?.[side], ...sides[side] } : battle.sides?.[side]
  })
</script>

{#if calc}
  {#if manual}
    <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
      <label>
        Weather
        <select name="live-weather" bind:value={weather}>
          <option value="">None</option>
          {#each ['Sun', 'Rain', 'Sand', 'Hail'] as w}<option value={w}>{w}</option>{/each}
        </select>
      </label>
      {#each [['player', 'Your side'], ['foe', 'Their side']] as [side, label]}
        <span class="inline-flex items-center gap-x-3">
          {label}
          {#each SCREENS as [id, name]}
            <label class="inline-flex items-center gap-x-1"><input type="checkbox" name="{side}-{id}" bind:checked={sides[side][id]} /> {name}</label>
          {/each}
        </span>
      {/each}
      <small class="w-full text-gray-500 dark:text-gray-400">The link can't read weather and screens in this game, so set them here.</small>
    </div>
  {/if}
  <div class="mt-4 grid gap-6 md:grid-cols-2">
    {#each battle.player as me}
      {#each battle.foe as foe}
        <div class="md:col-span-2">
          <TurnOrder {calc} mine={me} foe={known(foe)} myMoves={me.moves} foeMoves={foe.moves} field={{ weather: manual ? weather : battle.weather, sides: [battle.sides?.player, battle.sides?.foe] }} {gameMoves} />
        </div>
        <DamageList {calc} attacker={me} defender={known(foe)} moves={me.moves} options={{ field: field('foe'), gameMoves }} />
        <DamageList {calc} attacker={known(foe)} defender={me} moves={foe.moves} options={{ field: field('player'), gameMoves }} />
      {/each}
    {/each}
  </div>
{/if}

<style lang="postcss">
  select {
    @apply ml-1 h-10 rounded-lg border-2 border-gray-200 px-2 text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
</style>
