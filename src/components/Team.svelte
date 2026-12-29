<script lang="ts">
  import { effectiveness } from '../lib/progress'
  import type { Mon } from '../lib/store'
  import Type from './Type.svelte'
  let { game, mons }: { game: any; mons: Mon[] } = $props()
  const party = $derived(mons.filter((m) => m.party && m.species && m.status !== 'dead'))
</script>
{#if !party.length}<p class="dim">Tick "In party" on a Pokémon in the tracker to see its weaknesses here.</p>{:else}
<p class="dim">Damage taken from each type, using this game's type chart. Abilities are not counted.</p>
<div class="scroll"><table><thead><tr><th>Attack</th>{#each party as m}<th>{m.nickname || game.dex.species[m.species].name}</th>{/each}</tr></thead><tbody>
  {#each game.dex.types as t}<tr><td><Type {t} /></td>{#each party as m}{@const x = effectiveness(game.dex.chart, t, game.dex.species[m.species].types)}<td class:bad={x > 1} class:dim={x === 1}>{x}×</td>{/each}</tr>{/each}
</tbody></table></div>{/if}
