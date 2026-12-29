<script>
  export let game,
    battle,
    gameMoves = null

  import { loadCalc } from '$utils/damage'
  import DamageList from './DamageList.svelte'

  let calc
  loadCalc(game).then((c) => (calc = c))

  const field = (side) => ({
    doubles: battle.foe.length > 1,
    weather: battle.weather,
    gravity: battle.gravity,
    defenderSide: battle.sides?.[side]
  })
</script>

{#if calc}
  <div class="mt-4 grid gap-6 md:grid-cols-2">
    {#each battle.player as me}
      {#each battle.foe as foe}
        <DamageList {calc} attacker={me} defender={foe} moves={me.moves} options={{ field: field('foe'), gameMoves }} />
        <DamageList {calc} attacker={foe} defender={me} moves={foe.moves} options={{ field: field('player'), gameMoves }} />
      {/each}
    {/each}
  </div>
{/if}
