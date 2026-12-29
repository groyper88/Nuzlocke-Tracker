<script lang="ts">
  import { norm } from '../lib/progress'
  import Sprite from './Sprite.svelte'
  import Type from './Type.svelte'
  let { game }: any = $props()
  let kind = $state('species'), q = $state(''), changed = $state(false), sel = $state('')
  const rows = $derived(Object.entries(game.dex[kind] as Record<string, any>).filter(([k, v]) => (!q || k.includes(norm(q)) || v.type?.toLowerCase() === q.toLowerCase()) && (!changed || v.changed)).slice(0, 80))
</script>
<div class="row"><select aria-label="List" bind:value={kind}><option value="species">Pokémon</option><option value="moves">Moves</option></select>
  <input placeholder="Search by name or move type" bind:value={q} /><label><input type="checkbox" bind:checked={changed} /> Only what this hack changed</label></div>
<div class="scroll"><table><tbody>
  {#each rows as [k, v] (kind + k)}
    {#if kind === 'moves'}<tr><td>{v.name} {#if v.changed}<span class="warn">changed</span>{/if}</td><td><Type t={v.type} /></td><td>{v.category}</td><td>{v.power || ''}</td><td>{v.accuracy ?? ''}</td><td class="dim">{v.desc}</td></tr>
    {:else}<tr><td><button onclick={() => (sel = sel === k ? '' : k)}>{v.name}</button> {#if v.changed}<span class="warn">changed</span>{/if}</td><td><Sprite num={v.num} name="" /></td><td>{#each v.types as t}<Type {t} /> {/each}</td><td>{v.slots.map((s: string[]) => s.join(' or ')).join(' + ')}</td><td class="dim">{Object.values(v.stats).join(' / ')}</td></tr>
      {#if sel === k}<tr><td colspan="5">{#each v.learnset as [l, m]}<span>Lv {l} {game.dex.moves[m]?.name ?? m} <Type t={game.dex.moves[m]?.type ?? '?'} /></span>&ensp;{/each}</td></tr>{/if}{/if}
  {:else}<tr><td class="dim">Nothing matches.</td></tr>{/each}
</tbody></table></div>
