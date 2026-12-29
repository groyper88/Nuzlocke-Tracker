<script lang="ts">
  import { guide, methodName, norm } from '../lib/progress'
  import Type from './Type.svelte'
  let { game, start }: any = $props()
  // svelte-ignore state_referenced_locally
  let i = $state(Math.min(start, game.splits.length - 1))
  let cumulative = $state(false)
  const parts = $derived((cumulative ? game.splits.slice(0, i + 1).map((_: any, k: number) => k) : [i]).map((k: number) => guide(game, k)))
  const pools = $derived(parts.flatMap((p: any) => p.pools))
  const items = $derived(parts.flatMap((p: any) => p.items))
  const tms = $derived(items.filter((x: any) => ['tm', 'hm', 'tutor'].includes(x.kind)))
  const rest = $derived(items.filter((x: any) => !['tm', 'hm', 'tutor'].includes(x.kind)))
  const cap = (id: string) => game.splits.find((s: any) => s.id === id)?.levelCap
  const area = (id: string) => game.areas.find((a: any) => a.id === id)?.name ?? id
</script>
<div class="row"><label>Split <select aria-label="Split" bind:value={i}>{#each game.splits as s, k}<option value={k}>{s.name}</option>{/each}</select></label>
  <label><input type="checkbox" bind:checked={cumulative} /> Include earlier splits</label>
  {#if game.splits[i].levelCap}<span>Level cap <b>{game.splits[i].levelCap}</b></span>{/if}</div>
<h3>TMs, HMs and tutors</h3>
{#if tms.length}<div class="scroll"><table><thead><tr><th>TM</th><th>Move</th><th>Power</th><th>Where</th></tr></thead><tbody>
  {#each tms as t}{@const m = game.dex.moves[norm(t.move)]}<tr><td>{t.item}</td><td>{m?.name ?? t.move} <Type t={m?.type ?? '?'} /> <span class="dim">{m?.category}{m?.changed ? ', changed in this hack' : ''}</span></td><td>{m?.power || ''}</td><td>{area(t.area)}: {t.how}{#if t.confidence === 'unverified'} <span class="warn">unverified</span>{/if}</td></tr>{/each}
</tbody></table></div>{:else}<p class="dim">None recorded for this split.</p>{/if}
<h3>Encounters</h3>
{#if pools.length}<div class="scroll"><table><thead><tr><th>Area</th><th>How</th><th>Pokémon</th></tr></thead><tbody>
  {#each pools as p}<tr><td>{p.area.name}</td><td>{methodName(p.pool.method)}{#if p.pool.confidence === 'unverified'}<br /><span class="warn">unverified</span>{/if}</td><td>{#each p.pool.mons as m, k}{k ? ', ' : ''}{game.dex.species[norm(m.species)]?.name ?? m.species}{m.rate != null ? ` ${m.rate}%` : ''}{m.max ? ` (Lv ${m.min === m.max ? m.min : `${m.min}-${m.max}`}${m.time ? `, ${m.time.join(' or ')}` : ''})` : ''}{#if m.min && cap(p.pool.from) && m.min > cap(p.pool.from)} <span class="warn">above cap</span>{/if}{/each}{#if p.pool.note}<br /><span class="dim">{p.pool.note}</span>{/if}</td></tr>{/each}
</tbody></table></div>{:else}<p class="dim">None recorded for this split.</p>{/if}
<h3>Items</h3>
{#if rest.length}<div class="scroll"><table><thead><tr><th>Item</th><th>Where</th></tr></thead><tbody>
  {#each rest as t}<tr><td>{t.item}{t.qty > 1 ? ` ×${t.qty}` : ''}</td><td>{area(t.area)}: {t.how}{#if t.confidence === 'unverified'} <span class="warn">unverified</span>{/if}</td></tr>{/each}
</tbody></table></div>{:else}<p class="dim">None recorded for this split.</p>{/if}
