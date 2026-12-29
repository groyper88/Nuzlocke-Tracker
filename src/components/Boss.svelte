<script lang="ts">
  import { norm } from '../lib/progress'
  import Sprite from './Sprite.svelte'
  import Type from './Type.svelte'
  let { boss, game, cap, beaten, starter, ontoggle }: any = $props()
  let open = $state(false)
  const fits = $derived(boss.variants.filter((v: any) => !v.when || !starter || norm(v.when) === starter))
  const shown = $derived(fits.length ? fits : boss.variants)
</script>
<section class="boss card" class:beaten data-boss={boss.id}>
  <div class="row">
    <button aria-expanded={open} aria-label="Show team of {boss.name}" onclick={() => (open = !open)}>{open ? '▾' : '▸'}</button>
    <div class="grow"><h2>{boss.name} {#if boss.specialty}<Type t={boss.specialty} />{/if}</h2><span class="dim">{boss.title}{boss.double ? ', double battle' : ''}{boss.optional ? ', optional' : ''}</span></div>
    <div class="row team">{#each shown[0]?.team ?? [] as m}{@const s = game.dex.species[norm(m.species)]}<Sprite num={s?.num ?? 0} name={s?.name ?? m.species} />{/each}</div>
    {#if cap && boss.endsSplit}<div class="cap"><span class="dim">Level cap</span><b>{cap}</b></div>{/if}
    <button aria-pressed={beaten} onclick={ontoggle}>{beaten ? 'Defeated' : 'Mark defeated'}</button>
  </div>
  {#if boss.confidence === 'unverified'}<p class="warn">This team is not verified yet.</p>{/if}
  {#if open}
    {#each shown as v}
      {#if shown.length > 1 && v.when}<h3>If you chose {v.when}</h3>{/if}
      <div class="scroll"><table><thead><tr><th>Pokémon</th><th>Lv</th><th>Ability</th><th>Item</th><th>Moves</th></tr></thead><tbody>
        {#each v.team as m}{@const s = game.dex.species[norm(m.species)]}
          <tr><td>{s?.name ?? m.species}<br />{#each s?.types ?? [] as t}<Type {t} /> {/each}</td><td>{m.level}</td><td>{m.abilities.join(', ')}</td><td>{m.item ?? ''}</td>
          <td>{#each m.moves as mv}{@const d = game.dex.moves[norm(mv)]}<div><Type t={d?.type ?? '?'} /> {d?.name ?? mv} <span class="dim">{d?.power || ''}{d?.changed ? ' changed' : ''}</span></div>{/each}</td></tr>{/each}
      </tbody></table></div>
    {/each}
  {/if}
</section>
<style>.boss{margin:12px 0}.beaten{opacity:.65}.cap{text-align:center;display:grid;line-height:1.2;font-size:12px}.cap b{font-size:20px}.team{gap:0}</style>
