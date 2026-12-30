<script>
  /** Level, IVs, EVs, current moves and learnset of one Pokémon in the box. The emulator link fills these in; anyone else can type them. */
  export let game, store, pokemon, key

  import { getContext, onMount } from 'svelte'
  import { get } from 'svelte/store'
  import { IconButton, Loader, PIcon } from '$c/core'
  import { X } from '$icons'
  import AutoComplete from '$c/core/AutoCompleteV2.svelte'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { Expanded as Games } from '$lib/data/games.js'
  import natures from '$lib/data/natures'
  import { patch } from '$lib/store'
  import { fetchLearnsets } from '$utils/fetchers'

  const { close } = getContext('simple-modal')
  const STATS = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }
  const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  // Before gen 3 these were DVs up to 15, and stat experience
  const old = Games[game]?.typing?.gen < 3
  const first = Games[game]?.typing?.gen < 2 // no friendship yet
  const [IV, EV, IVMAX, EVMAX] = old ? ['DV', 'Stat Exp.', 15, 65535] : ['IV', 'EV', 31, 252]

  const read = () => JSON.parse(get(store) || '{}')[key] || {}
  let saved = read()
  $: linked = saved.personality !== undefined
  let level = saved.level ?? null,
    friendship = saved.friendship ?? null,
    ivs = { ...saved.ivs },
    evs = { ...saved.evs },
    moves = [0, 1, 2, 3].map((i) => (saved.moves?.[i] ? norm(saved.moves[i]) : null))

  let dex
  onMount(async () => (dex = await fetchLearnsets(game)))

  // While the emulator link is connected, an open sheet follows the game
  const { getPkmn } = getContext('game')
  const follow = () => {
    const now = read()
    if (now.personality === undefined || JSON.stringify(now) === JSON.stringify(saved)) return
    if (now.pokemon !== saved.pokemon) getPkmn(now.pokemon).then((p) => p && (pokemon = p))
    saved = now
    level = now.level ?? null
    friendship = now.friendship ?? null
    ivs = { ...now.ivs }
    evs = { ...now.evs }
    moves = [0, 1, 2, 3].map((i) => (now.moves?.[i] ? norm(now.moves[i]) : null))
    was = moves.join()
  }
  onMount(() => store.subscribe(follow))

  $: id = norm(pokemon.alias)
  $: sp = dex?.species[id]
  $: learnset = (sp?.learnset || []).filter(([, m]) => dex.moves[m])
  $: tms = (sp?.tms || []).map(norm).filter((m) => dex.moves[m]).sort((a, b) => dex.moves[a].name.localeCompare(dex.moves[b].name))
  $: learnable = [...new Set(learnset.map(([, m]) => m).concat(tms))]
  $: allMoves = dex ? [...new Set(learnable.concat(Object.keys(dex.moves)))] : []

  const num = (v, max) => (v === null || v === undefined || v === '' || Number.isNaN(+v) ? null : Math.max(0, Math.min(max, Math.floor(+v))))
  const clean = (o, max) => {
    const e = Object.keys(STATS).map((s) => [s, num(o[s], max)]).filter(([, v]) => v !== null)
    return e.length ? Object.fromEntries(e) : undefined
  }
  const save = () => {
    const { level: _l, friendship: _f, ivs: _i, evs: _e, moves: _m, stats: _s, ...rest } = read()
    if (!rest.pokemon) return
    const known = moves.filter((m) => m)
    const next = { level: num(level, 100) || undefined, friendship: num(friendship, 255) ?? undefined, ivs: clean(ivs, IVMAX), evs: clean(evs, EVMAX), moves: known.length ? known : undefined }
    store.update(patch({ [key]: { ...rest, ...JSON.parse(JSON.stringify(next)) } }))
  }
  let was = moves.join()
  $: if (moves.join() !== was) {
    was = moves.join()
    save()
  }

  $: [up, down] = natures[saved.nature] || []
  $: total = Object.values(clean(evs, EVMAX) || {}).reduce((a, b) => a + b, 0)
  // An empty IV counts as the highest and an empty EV as 0, as in the calculator
  $: real = (s) => {
    const l = num(level, 100), b = pokemon.baseStats[s]
    if (saved.stats) return saved.stats[s] // the game's own number
    if (!l || old) return null
    if (b === 1) return 1
    const core = Math.floor(((2 * b + (num(ivs[s], 31) ?? 31) + Math.floor((num(evs[s], 252) ?? 0) / 4)) * l) / 100)
    if (s === 'hp') return core + l + 10
    return Math.floor(((core + 5) * (s === up ? 110 : s === down ? 90 : 100)) / 100)
  }
</script>

<section>
  <IconButton rounded borderless color="orange" containerClassName="absolute top-4 right-4" src={X} on:click={close} title="Close" />

  <h1><PIcon name={pokemon.sprite} /> {saved.nickname || pokemon.label || pokemon.name}</h1>

  <p class="note">
    {#if linked}
      Your game keeps these up to date while the emulator link is connected.
    {:else}
      Fill in what you know. The calculator uses these too. An empty {IV} counts as {IVMAX}, an empty {EV} as 0.
    {/if}
  </p>

  <div class="level">
    <label>Level <input name="level" type="number" min="1" max="100" bind:value={level} on:change={save} /></label>
    {#if !first}<label>Friendship <input name="friendship" type="number" min="0" max="255" placeholder="?" bind:value={friendship} on:change={save} /> of 255</label>{/if}
  </div>

  <div class="stats">
    <span />
    {#each Object.entries(STATS) as [s, name]}
      <b class:text-orange-400={s === up} class:text-blue-400={s === down}>{name}</b>
    {/each}
    <span>{IV}s</span>
    {#each Object.keys(STATS) as s}
      <input aria-label="{STATS[s]} {IV}" type="number" min="0" max={IVMAX} placeholder="?" bind:value={ivs[s]} on:change={save} />
    {/each}
    <span>{EV}{old ? '' : 's'}</span>
    {#each Object.keys(STATS) as s}
      <input aria-label="{STATS[s]} {EV}" type="number" min="0" max={EVMAX} placeholder="?" bind:value={evs[s]} on:change={save} />
    {/each}
    {#if real('hp')}
      <span>Stats</span>
      {#each Object.keys(STATS) as s}<b data-stat={s}>{real(s)}</b>{/each}
    {/if}
  </div>
  {#if !old && total > 510}<p class="text-orange-500">That is {total} EVs. A Pokémon can have 510.</p>{/if}

  {#if !dex}
    <Loader />
  {:else}
    <h2>Current moves</h2>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each [0, 1, 2, 3] as i}
        {@const m = dex.moves[moves[i]]}
        <div>
          <AutoComplete
            ordered
            id="sheet Move {i}"
            name="Move {i + 1}"
            placeholder="Move {i + 1}"
            itemF={() => allMoves}
            labelF={(x) => dex.moves[x]?.name || x || ''}
            max={12}
            bind:selected={moves[i]}
          />
          {#if m}
            <span class="mt-1 flex items-center gap-x-2 text-xs">
              <TypeBadge type={m.type.toLowerCase()} />
              {m.category}{m.power > 1 ? `, ${m.power} power` : ''}
              <button class="underline" on:click={() => (moves[i] = null)}>Clear</button>
            </span>
          {/if}
        </div>
      {/each}
    </div>

    <h2>Learnset</h2>
    {#if learnset.length || tms.length}
      {#if !dex.own(id)}
        <p class="note">We don't have this list for {Games[game].title}. This is the one from the official games, so yours can differ.</p>
      {/if}
      <ul class="learnset">
        {#each learnset as [l, m], i (i)}
          {@const move = dex.moves[m]}
          <li class:opacity-50={num(level, 100) && l > level}>
            <span class="w-8 text-right">{l > 1 ? l : l === 0 ? 'Evo' : 1}</span>
            <span class="flex-1" class:font-bold={moves.includes(m)}>{move.name}</span>
            <TypeBadge type={move.type.toLowerCase()} />
            <span class="w-8 text-right">{move.power > 1 ? move.power : ''}</span>
          </li>
        {/each}
      </ul>
      {#if tms.length}
        <details>
          <summary>{tms.length} moves from TMs and HMs</summary>
          <ul class="learnset">
            {#each tms as m (m)}
              <li>
                <span class="flex-1" class:font-bold={moves.includes(m)}>{dex.moves[m].name}</span>
                <TypeBadge type={dex.moves[m].type.toLowerCase()} />
                <span class="w-8 text-right">{dex.moves[m].power > 1 ? dex.moves[m].power : ''}</span>
              </li>
            {/each}
          </ul>
        </details>
      {/if}
    {:else}
      <p class="note">We don't have a learnset for this Pokémon in {Games[game].title} yet.</p>
    {/if}
  {/if}
</section>

<style lang="postcss">
  section {
    @apply relative mx-auto flex max-w-2xl flex-col gap-y-3 rounded-xl bg-gray-50 px-5 py-6 text-sm leading-5 text-gray-800 sm:px-8;
  }
  :global(.dark) section {
    @apply bg-gray-800 text-white;
  }
  h1 {
    @apply inline-flex items-center pr-10 text-2xl font-bold;
  }
  h2 {
    @apply mt-3 border-b border-gray-200 pb-1 text-base font-medium dark:border-gray-600;
  }
  .note {
    @apply text-xs opacity-70;
  }
  .stats {
    @apply grid grid-cols-7 items-center gap-1 text-center text-xs;
  }
  .stats span {
    @apply text-left;
  }
  input {
    @apply h-9 w-full rounded-lg border-2 border-gray-200 px-1 text-center text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
  .level {
    @apply flex flex-wrap gap-x-6 gap-y-2;
  }
  .level input {
    @apply ml-2 w-16;
  }
  .learnset {
    @apply mt-2 grid grid-cols-1 gap-x-8 gap-y-1 text-xs sm:grid-cols-2;
  }
  .learnset li {
    @apply flex items-center gap-x-2;
  }
  summary {
    @apply cursor-pointer;
  }
</style>
