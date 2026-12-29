<script lang="ts">
  import { choices, methodName, norm, type Slot } from '../lib/progress'
  import { NATURES, newMon, type Mon } from '../lib/store'
  import Sprite from './Sprite.svelte'
  import Type from './Type.svelte'
  let { slot, game, mon, now, onchange }: { slot: Slot; game: any; mon: Mon | undefined; now: number; onchange: (m: Mon | null) => void } = $props()
  const sp = $derived(mon?.species ? game.dex.species[mon.species] : null)
  const list = $derived(choices(slot, now))
  let text = $state('')
  let open = $state(false)
  let more = $state(false)
  const found = $derived.by(() => {
    const q = norm(text)
    const local = list.filter((c) => !q || norm(c.mon.species).includes(q)).map((c) => ({ id: norm(c.mon.species), note: `${methodName(c.pool.method)}${c.mon.rate != null ? ` ${c.mon.rate}%` : ''}`, open: c.open, from: c.pool.from }))
    if (q.length < 2) return local
    const have = new Set(local.map((l) => l.id))
    const other = Object.keys(game.dex.species).filter((k) => k.includes(q) && !have.has(k)).slice(0, 8).map((id) => ({ id, note: 'not listed here', open: true, from: '' }))
    return [...local, ...other]
  })
  const splitName = (id: string) => game.splits.find((s: any) => s.id === id)?.name ?? id
  const set = (patch: Partial<Mon>) => onchange({ ...(mon ?? newMon(slot.id)), ...patch, updatedAt: new Date().toISOString() })
  function pick(id: string) {
    const s = game.dex.species[id].slots as string[][]
    // A slot with a single option needs no choice from the player.
    set({ species: id, status: mon?.status || 'captured', abilities: s.map((o) => (o.length === 1 ? o[0] : '')) })
    open = false; text = ''
  }
  function evolve(id: string) {
    const oldS = sp.slots as string[][], s = game.dex.species[id].slots as string[][]
    // The ability keeps its position in the slot when a Pokemon evolves.
    set({ species: id, abilities: s.map((o, i) => o.length === 1 ? o[0] : o[oldS[i]?.indexOf(mon!.abilities[i]) ?? -1] ?? '') })
  }
  const setAbility = (i: number, v: string) => { const a = [...(mon?.abilities ?? [])]; while (a.length <= i) a.push(''); a[i] = v; set({ abilities: a }) }
  const stat = (k: 'ivs' | 'evs', s: string, v: string) => set({ [k]: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...(mon?.[k] ?? {}), [s]: Math.max(0, Math.min(k === 'ivs' ? 31 : 255, +v || 0)) } } as any)
</script>
<div class="slot" class:dead={mon?.status === 'dead'} data-slot={slot.id}>
  <div class="name">{slot.name}{#if slot.pools.some((p) => p.split > slot.split)}<div class="dim small">more opens later</div>{/if}</div>
  <div class="pick">
    <button class="species" aria-expanded={open} aria-label="Encounter for {slot.name}" onclick={() => (open = !open)}>
      {#if sp}<Sprite num={sp.num} name={sp.name} /><span>{sp.name}</span><span class="types">{#each sp.types as t}<Type {t} />{/each}</span>{:else}<span class="dim">Choose encounter</span>{/if}
    </button>
    {#if open}
      <div class="menu card">
        <!-- svelte-ignore a11y_autofocus -->
        <input autofocus placeholder="Search any Pokémon" bind:value={text} onkeydown={(e) => { if (e.key === 'Escape') open = false; if (e.key === 'Enter' && found[0]) pick(found[0].id) }} />
        {#each found as f (f.id)}
          {#if game.dex.species[f.id]}<button class="opt" class:later={!f.open} onclick={() => pick(f.id)}><Sprite num={game.dex.species[f.id].num} name="" /> {game.dex.species[f.id].name} <span class="dim small">{f.note}{f.open ? '' : `, opens in ${splitName(f.from)}`}</span></button>{/if}
        {/each}
        {#if mon}<button onclick={() => { onchange(null); open = false }}>Clear this encounter</button>{/if}
      </div>
    {/if}
  </div>
  <input placeholder="Nickname" aria-label="Nickname" value={mon?.nickname ?? ''} onchange={(e) => set({ nickname: e.currentTarget.value })} />
  <select aria-label="Status" value={mon?.status ?? ''} onchange={(e) => set({ status: e.currentTarget.value as any, party: e.currentTarget.value === 'dead' ? false : (mon?.party ?? false) })}>
    <option value="">Status</option><option value="captured">Captured</option><option value="received">Received</option><option value="boxed">Boxed</option><option value="missed">Missed</option><option value="dead">Dead</option>
  </select>
  <select aria-label="Nature" value={mon?.nature ?? ''} onchange={(e) => set({ nature: e.currentTarget.value })}>
    <option value="">Nature</option>{#each NATURES as [n, up, down]}<option value={n}>{n}{up ? ` (+${up} -${down})` : ''}</option>{/each}
  </select>
  <div class="abilities">
    {#if sp}
      {#each sp.slots as opts, i}
        {#if opts.length > 1}
          <select aria-label={sp.slots.length > 1 ? `Ability ${i + 1}` : 'Ability'} class:unset={!mon?.abilities[i]} value={mon?.abilities[i] ?? ''} onchange={(e) => setAbility(i, e.currentTarget.value)} title={game.dex.abilities[norm(mon?.abilities[i] ?? '')]?.desc}>
            <option value="">Ability?</option>{#each opts as a}<option value={a}>{a}</option>{/each}
          </select>
        {:else}<span class="fixed" title={game.dex.abilities[norm(opts[0])]?.desc}>{opts[0]}</span>{/if}
      {/each}
    {:else}<span class="dim small">Ability</span>{/if}
  </div>
  <button aria-label="More about this Pokémon" aria-expanded={more} disabled={!sp} onclick={() => (more = !more)}>⋯</button>
</div>
{#if more && sp && mon}
  <div class="more card">
    <div class="row">
      <label><input type="checkbox" checked={mon.party} disabled={mon.status === 'dead'} onchange={(e) => set({ party: e.currentTarget.checked })} /> In party</label>
      <label>Level <input class="num" type="number" min="1" max="100" value={mon.level ?? ''} onchange={(e) => set({ level: +e.currentTarget.value || null })} /></label>
      {#each sp.evos as e}<button onclick={() => evolve(e.to)}>Evolve to {game.dex.species[e.to]?.name} <span class="dim small">{e.how}</span></button>{/each}
    </div>
    {#each mon.abilities.filter(Boolean) as a}<p class="small"><b>{a}</b> {game.dex.abilities[norm(a)]?.desc ?? ''}</p>{/each}
    <div class="scroll"><table><thead><tr><th></th>{#each ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'] as h}<th>{h}</th>{/each}</tr></thead><tbody>
      <tr><td>Base</td>{#each ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as s}<td>{sp.stats[s]}</td>{/each}</tr>
      {#each ['ivs', 'evs'] as k}<tr><td>{k === 'ivs' ? 'IVs' : 'EVs'}</td>{#each ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as s}<td><input class="num" type="number" aria-label="{k} {s}" value={(mon as any)[k]?.[s] ?? ''} onchange={(e) => stat(k as any, s, e.currentTarget.value)} /></td>{/each}</tr>{/each}
    </tbody></table></div>
  </div>
{/if}
<style>
  .slot{display:grid;grid-template-columns:130px 1.5fr 1fr 110px 110px 1fr 36px;gap:6px;align-items:center;padding:4px 0}
  .name{text-align:right;padding-right:6px}.small{font-size:12px}.dead{opacity:.6}
  .pick{position:relative}.species{width:100%;display:flex;align-items:center;gap:6px;min-height:42px;text-align:left}.species :global(img){margin:-6px 0}
  .types{margin-left:auto;display:flex;gap:3px;flex-wrap:wrap}
  .menu{position:absolute;z-index:5;top:100%;left:0;width:320px;max-width:90vw;max-height:340px;overflow:auto;display:grid;gap:4px;box-shadow:0 8px 24px #0006}
  .opt{display:flex;align-items:center;gap:6px;text-align:left;padding:0 8px;min-height:42px}.later{opacity:.55}
  .abilities{display:flex;flex-wrap:wrap;gap:4px}.abilities select{width:100%}.fixed{font-size:14px;padding:4px}.unset{border-color:var(--warn)}
  .more{margin:4px 0 10px 136px}.more p{margin:8px 0}.num{width:64px}
  @media(max-width:820px){.slot{grid-template-columns:1fr 1fr;border-bottom:1px solid var(--line);padding:10px 0}.name{text-align:left;grid-column:1/-1;font-weight:600}.pick{grid-column:1/-1}.more{margin-left:0}}
</style>
