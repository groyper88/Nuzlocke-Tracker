<script>
  /** The guide for games that draw their map per run: the player says where they are, the guide narrows down what can appear. */
  export let game,
    data,
    store,
    search = ''

  import { getContext } from 'svelte'
  import { Accordion, Loader, Picture, PIcon, Tooltip } from '$c/core'
  import Label from '$lib/components/label.svelte'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { addlocation, patch, removelocation } from '$lib/store'
  import { Expanded as Games } from '$lib/data/games.js'
  import { fetchGuide } from '$utils/fetchers'
  import { capitalise } from '$utils/string'
  import { bossToImage } from '$lib/utils/rewrites.js'
  import { shortuuid } from '$utils/uuid'

  const { getPkmns } = getContext('game')
  const chart = Games[game].typing.table
  const weakTo = (type) => Object.keys(chart).filter((t) => chart[t][type] > 1)

  let mons = {}
  const load = async () => {
    const guide = await fetchGuide(game)
    const ids = guide.splits.flatMap((s) => Object.values(s.wild).flat()).concat(guide.legendary)
    mons = await getPkmns([...new Set(ids)])
    return guide
  }

  const beaten = (id, d) => (d?.__teams || []).some((t) => t.id === id)
  const placesIn = (boss, d) => (d?.__custom || []).filter((c) => c.stage === boss)
  const chosen = (guide, split, d) => guide[split.who].find((p) => p.name === d?.__run?.[split.boss])
  const describe = (m) => `${m.types.map(capitalise).join(', ')} (${m.name})`

  const add = (guide, split) => (e) => {
    const id = e.target.value
    e.target.value = ''
    const map = guide.maps.find((m) => m.id === id)
    const encounters = map ? [...new Set(map.types.flatMap((t) => split.wild[t] || []))].sort() : id === 'legendary' ? guide.legendary : []
    const name = map ? map.name : id === 'legendary' ? 'Legendary' : 'Other catch'
    const same = placesIn(split.boss, data).filter((c) => c.name.replace(/ \d+$/, '') === name).length
    store.update(addlocation({ type: 'custom', id: shortuuid(), index: 0, stage: split.boss, name: same ? `${name} ${same + 1}` : name, map: id, encounters }))
  }

  const remove = (c) => () => {
    if (data?.[c.id]?.pokemon && !window.confirm(`Remove ${c.name} and the Pokémon caught there?`)) return
    store.update(patch({ [c.id]: {}, __team: (data.__team || []).filter((i) => i !== c.id) }))
    store.update(removelocation(c.id))
  }

  const meet = (split) => (e) => store.update(patch({ __run: { ...data.__run, [split.boss]: e.target.value } }))

  const beat = (guide, split) => () => {
    const who = chosen(guide, split, data)
    const others = (data.__teams || []).filter((t) => t.id !== split.boss)
    const group = split.who === 'leaders' ? 'gym-leader' : 'elite-four'
    store.update(
      patch({
        __teams: beaten(split.boss, data)
          ? others
          : others.concat({ id: split.boss, name: who?.name || split.name, group, type: who?.type || '', team: (data.__team || []).map((id) => ({ id, sprite: data[id]?.pokemon })) })
      })
    )
  }

  $: term = (search || '').toLowerCase().trim()
  $: match = (id) => !term || id.includes(term) || (mons[id]?.label || '').toLowerCase().includes(term)
  const label = { leaders: 'Gym leader', elite: 'Elite Four member', champions: 'Champion' }
</script>

{#await load()}
  <Loader />
{:then guide}
  {@const now = Math.max(0, guide.splits.findIndex((s) => !beaten(s.boss, data)))}

  <p class="text-sm text-gray-500 dark:text-gray-400">
    Every run is different, so add each route as you enter it and pick each leader as you meet them. Routes also appear on
    the Nuzlocke tab, with only the Pokémon that can live there. Search for a Pokémon to see which route types can have it.
  </p>

  {#each guide.splits as split, i (split.id)}
    {@const places = placesIn(split.boss, data)}
    {@const boss = chosen(guide, split, data)}
    {@const done = beaten(split.boss, data)}
    {@const found = term ? Object.entries(split.wild).filter(([, l]) => l.some(match)) : []}

    <section id="guide-{split.id}" class="relative my-2">
      {#key `${term !== ''}${i === now}`}
        <Accordion open={i === now}>
          <span slot="heading" class="inline-flex h-14 flex-1 items-center gap-x-2 text-left" class:opacity-50={done}>
            {#if boss?.img}
              <span class="relative -mx-5" class:grayscale={done}>
                <Picture src={bossToImage({ ...boss }).src} alt={boss.name} pixelated className="w-18 md:w-36" aspect="72x52" />
              </span>
            {/if}
            <span class="flex flex-1 flex-col">
              <span class="inline-flex items-center gap-x-2">
                <h4 class="text-xl font-medium">{split.name}{boss ? `: ${boss.name}` : ''}</h4>
                {#if boss?.type}<TypeBadge type={boss.type} />{/if}
              </span>
              <span class="text-sm text-gray-500 dark:text-gray-400">
                {places.length} {places.length === 1 ? 'place' : 'places'} added{done ? ', beaten' : ''}
              </span>
            </span>
            <Label heading="Lvl cap" body={split.levelCap} />
          </span>

          <div slot="item" class="flex flex-col gap-y-6 pb-8 pt-6 text-sm">
            {#if term}
              <div>
                <h5>Where "{search}" can appear</h5>
                {#each found as [type, list]}
                  <div class="flex flex-wrap items-center gap-x-2">
                    <span class="w-20"><TypeBadge {type} /></span>
                    {#each list.filter(match) as id}
                      <span class="mon"><Tooltip>{mons[id]?.label || id}</Tooltip><PIcon name={mons[id]?.sprite || id} /></span>
                    {/each}
                  </div>
                {:else}
                  <p>Not in the wild at this stage.</p>
                {/each}
              </div>
            {/if}

            <div>
              <h5>Routes and encounters</h5>
              <select name="place" aria-label="Add a place" on:change={add(guide, split)}>
                <option value="">Add the place you entered…</option>
                {#each guide.maps as m (m.id)}<option value={m.id}>{describe(m)}</option>{/each}
                <option value="legendary">Legendary encounter</option>
                <option value="other">Something else (any Pokémon)</option>
              </select>
              <small class="ml-2">
                Wild Pokémon here are level {split.wildLevel[0] === split.wildLevel[1] ? split.wildLevel[0] : split.wildLevel.join(' to ')}
              </small>

              <ul class="mt-4 flex flex-col gap-y-4">
                {#each places as c (c.id)}
                  {@const map = guide.maps.find((m) => m.id === c.map)}
                  <li>
                    <div class="flex flex-wrap items-center gap-x-2">
                      <strong>{c.name}</strong>
                      {#each map?.types || [] as t}<TypeBadge type={t} />{/each}
                      {#if data?.[c.id]?.pokemon}
                        <PIcon name={mons[data[c.id].pokemon]?.sprite || data[c.id].pokemon} className="-my-3" />
                      {/if}
                      <button class="text-xs underline" on:click={remove(c)}>Remove</button>
                    </div>
                    {#if map?.drops}<small>Better items than usual lie here.</small>{/if}
                    <div class="mt-1 flex flex-wrap items-center">
                      {#each (c.encounters || []).filter(match) as id}
                        <span class="mon"><Tooltip>{mons[id]?.label || id}</Tooltip><PIcon name={mons[id]?.sprite || id} /></span>
                      {/each}
                    </div>
                  </li>
                {/each}
              </ul>
              {#if places.length}<small>The run picks a few of these. Early in a stage some are one evolution lower.</small>{/if}
            </div>

            <div>
              <h5>{label[split.who]}</h5>
              <div class="flex flex-wrap items-center gap-2">
                <select name="boss" aria-label={label[split.who]} value={boss?.name || ''} on:change={meet(split)}>
                  <option value="">Who did you meet?</option>
                  {#each guide[split.who] as p (p.name + p.region)}<option value={p.name}>{p.name}{p.type ? `, ${p.type}` : ''}</option>{/each}
                </select>
                {#if boss?.type}
                  <span>Weak to</span>
                  {#each weakTo(boss.type) as t (t)}<TypeBadge type={t} />{/each}
                {/if}
                <button class="rounded-lg border-2 border-gray-200 px-3 py-2 dark:border-gray-600" on:click={beat(guide, split)}>
                  {done ? 'Undo beaten' : 'Mark as beaten'}
                </button>
              </div>
              {#if boss?.type}<small>Teams are drawn per run, so single Pokémon can have a second type.</small>{/if}
            </div>

            {#if split.tms.length || split.held.length}
              <div>
                <h5>Can lie on the ground</h5>
                <ul class="tms">
                  {#each split.tms as m}
                    <li>{m.item} {m.move.name} <TypeBadge type={m.move.type} /></li>
                  {/each}
                </ul>
                {#if split.held.length}
                  <details class="mt-2">
                    <summary>{split.held.length} held items</summary>
                    <p>{split.held.join(', ')}</p>
                  </details>
                {/if}
              </div>
            {/if}
          </div>
        </Accordion>
      {/key}
    </section>
  {/each}

  <section id="guide-shops" class="my-2 text-sm">
    <h5>Shops, at any stage</h5>
    <details>
      <summary>{guide.tms.length} TMs. Each has a 10% chance to be stocked, plus 5% for every badge.</summary>
      <ul class="tms mt-2">
        {#each guide.tms as m}<li>{m.item} {m.move.name} <TypeBadge type={m.move.type} /></li>{/each}
      </ul>
    </details>
    <details class="mt-2">
      <summary>{guide.shop.length} held items can be stocked</summary>
      <p>{guide.shop.join(', ')}</p>
    </details>
  </section>
{/await}

<style lang="postcss">
  h5 {
    @apply mb-2 border-b border-gray-200 pb-1 text-base font-medium dark:border-gray-700;
  }
  small,
  p {
    @apply text-xs leading-4 text-gray-500 dark:text-gray-400;
  }
  summary {
    @apply cursor-pointer;
  }
  select {
    @apply h-10 max-w-full rounded-lg border-2 border-gray-200 px-2 text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
  ul.tms {
    @apply grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2 lg:grid-cols-3;
  }
  .mon {
    @apply relative -mt-2 inline-flex w-10 cursor-help flex-col items-center;
  }
</style>
