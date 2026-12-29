<script>
  export let game,
    route,
    data,
    search = ''

  import { getContext } from 'svelte'
  import { Accordion, Loader, Picture, PIcon, Tooltip } from '$c/core'
  import Label from '$lib/components/label.svelte'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { fetchGuide } from '$utils/fetchers'
  import { bossToImage } from '$utils/rewrites'
  import { currentSplit, guideFromRoute, methodName } from '$utils/progress'

  const { getLeague, getPkmns } = getContext('game')

  let leaders = {},
    mons = {}

  const load = async () => {
    const guide = (await fetchGuide(game)) || guideFromRoute(route)
    const ids = guide.splits.flatMap((s) => s.areas.flatMap((a) => a.pools.flatMap((p) => p.mons.map((m) => m.id))))
    ;[leaders, mons] = await Promise.all([
      getLeague(game, data?.__starter || 'fire').catch(() => ({})),
      getPkmns([...new Set(ids)])
    ])
    return setAside(guide)
  }

  // A gym only lists what is confirmed to be obtainable before it. Everything else goes in one list at the end.
  const setAside = (guide) => {
    const sure = (x) => x.confidence !== 'unverified'
    const doubt = { id: 'unconfirmed', name: 'Not confirmed', unsure: true, items: [], areas: [] }
    const splits = guide.splits.map((s) => {
      const guess = s.boss ? `Probably ${s.name[0].toLowerCase()}${s.name.slice(1)}` : 'Probably after the Champion'
      doubt.items.push(...(s.items || []).filter((i) => !sure(i)).map((i) => ({ ...i, guess })))
      for (const a of s.areas) {
        const pools = a.pools.filter((p) => !sure(p)).map((p) => ({ ...p, guess }))
        const seen = doubt.areas.find((x) => x.name === a.name)
        if (seen) seen.pools.push(...pools)
        else if (pools.length) doubt.areas.push({ ...a, pools })
      }
      return {
        ...s,
        items: (s.items || []).filter(sure),
        areas: s.areas.map((a) => ({ ...a, pools: a.pools.filter(sure) })).filter((a) => a.pools.length)
      }
    })
    return { ...guide, splits: doubt.items.length || doubt.areas.length ? [...splits, doubt] : splits }
  }

  const beaten = (id) => (data?.__teams || []).some((t) => t.id === id)
  const has = (s, ...vals) => vals.some((v) => (v || '').toLowerCase().includes(s))
  const isMove = (i) => ['tm', 'hm', 'tutor'].includes(i.kind)
  const levels = ({ min, max }) => (min == null ? '' : min === max ? `Lv ${min}` : `Lv ${min} to ${max}`)
  const need = (flags) => 'Needs ' + flags.map((f) => f.replace(/^hm-/, '').replace(/^item-/, '').replace(/-/g, ' ')).join(', ')

  const narrow = (split, s) =>
    !s
      ? split
      : {
          ...split,
          items: split.items.filter((i) => has(s, i.item, i.area, i.move?.name, i.move?.type)),
          areas: split.areas
            .map((a) =>
              has(s, a.name)
                ? a
                : {
                    ...a,
                    pools: a.pools
                      .map((p) => ({ ...p, mons: p.mons.filter((m) => has(s, m.name, mons[m.id]?.label, m.id)) }))
                      .filter((p) => p.mons.length)
                  }
            )
            .filter((a) => a.pools.length)
        }

  $: term = (search || '').toLowerCase().trim()
</script>

{#await load()}
  <Loader />
{:then guide}
  {@const now = guide.partial
    ? guide.splits.findIndex((s) => !beaten(s.boss))
    : currentSplit(route, data)}

  {#if guide.partial}
    <p class="text-sm text-gray-500 dark:text-gray-400">
      TMs and items have not been added for this game yet, so this lists its encounters only.
    </p>
  {/if}

  {#each guide.splits as split, i (split.id)}
    {@const view = narrow(split, term)}
    {@const leader = leaders[split.boss]}
    {@const img = leader?.img ? bossToImage({ ...leader }) : null}
    {@const moves = view.items.filter(isMove)}
    {@const items = view.items.filter((x) => !isMove(x))}

    {#if (!term && split.boss) || view.items.length || view.areas.length}
      <section id="guide-{split.id}" class="relative my-2">
        {#key term !== ''}
          <Accordion open={!!term || i === now}>
            <span
              slot="heading"
              class="inline-flex h-14 flex-1 items-center gap-x-2 text-left"
              class:md:-ml-2={!!img}
            >
              {#if img?.src}
                <span class="relative -mx-5" class:grayscale={beaten(split.boss)}>
                  <Picture src={img.src} alt={leader.name} pixelated className="w-18 md:w-36" aspect="72x52" />
                </span>
              {/if}
              <span class="flex flex-1 flex-col">
                <span class="inline-flex items-center gap-x-2">
                  <h4 class="text-xl font-medium">{split.name}</h4>
                  {#if leader?.speciality}<TypeBadge type={leader.speciality} />{/if}
                </span>
                <span class="text-sm text-gray-500 dark:text-gray-400">
                  {#if !guide.partial}{moves.length} TMs and moves, {items.length} items,{/if}
                  {view.areas.length} {view.areas.length === 1 ? 'place' : 'places'} with encounters
                </span>
              </span>
              {#if split.levelCap}<Label heading="Lvl cap" body={split.levelCap} />{/if}
            </span>

            <div slot="item" class="flex flex-col gap-y-6 pb-8 pt-8 text-sm md:pl-6">
              {#if split.unsure}
                <p>No source settles when you can get these, so they are not listed under a gym.</p>
              {/if}
              {#if moves.length}
                <div>
                  <h5>TMs, HMs and tutors</h5>
                  <ul class="moves">
                    {#each moves as m}
                      <li>
                        <span class="flex flex-wrap items-center gap-x-2">
                          <strong>
                            {m.item} {m.move.name}
                            {#if m.move.effect}<Tooltip>{m.move.effect}</Tooltip>{/if}
                          </strong>
                          <TypeBadge type={m.move.type} />
                          <TypeBadge type={m.move.damage_class} />
                          {#if m.move.power}<span class="font-bold">{m.move.power}</span>{/if}
                        </span>
                        <small>
                          {m.area}{m.how ? `: ${m.how}` : ''}{m.requires ? `. ${need(m.requires)}` : ''}
                          {#if m.guess}<i>{m.guess}</i>{/if}
                        </small>
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}

              {#if view.areas.length}
                <div>
                  <h5>Encounters</h5>
                  <ul class="areas">
                    {#each view.areas as area}
                      <li>
                        <strong>{area.name}</strong>
                        {#each area.pools as pool}
                          <div class="mt-1 flex flex-wrap items-center">
                            {#if pool.method}
                              <small class="w-24 shrink-0">
                                {methodName(pool.method)}
                                {#if pool.requires}<br />{need(pool.requires)}{/if}
                              </small>
                            {/if}
                            {#each pool.mons as m}
                              <span class="mon">
                                <Tooltip>
                                  {mons[m.id]?.label || m.name || m.id}
                                  {levels(m)}
                                  {m.time ? `(${m.time.join(', ')})` : ''}
                                </Tooltip>
                                <PIcon name={mons[m.id]?.sprite || m.id} />
                                {#if m.rate != null}<small>{m.rate}%</small>{/if}
                              </span>
                            {/each}
                          </div>
                          {#if pool.guess || pool.note}
                            <small><i>{[pool.guess, pool.note].filter(Boolean).join('. ')}</i></small>
                          {/if}
                        {/each}
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}

              {#if items.length}
                <div>
                  <h5>Items</h5>
                  <ul class="items">
                    {#each items as it}
                      <li>
                        <strong>{it.item}{it.qty > 1 ? ` x${it.qty}` : ''}</strong>
                        <small>
                          {it.area}{it.how ? `: ${it.how}` : ''}{it.requires ? `. ${need(it.requires)}` : ''}
                          {#if it.guess}<i>{it.guess}</i>{/if}
                        </small>
                      </li>
                    {/each}
                  </ul>
                </div>
              {/if}
            </div>
          </Accordion>
        {/key}
      </section>
    {/if}
  {/each}
{/await}

<style lang="postcss">
  h5 {
    @apply mb-2 border-b border-gray-200 pb-1 text-base font-medium dark:border-gray-700;
  }
  small {
    @apply text-xs leading-4 text-gray-500 dark:text-gray-400;
  }
  ul.moves,
  ul.items {
    @apply grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2 lg:grid-cols-3;
  }
  ul.areas {
    @apply grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-2;
  }
  ul.moves li,
  ul.items li {
    @apply flex flex-col;
  }
  .mon {
    @apply relative -mt-2 inline-flex w-10 cursor-help flex-col items-center;
  }
  .mon small {
    @apply -mt-1;
  }
</style>
