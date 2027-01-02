<script>
  /** What was not picked up before each gym. Ticks itself while the game is connected, where the game's flags are known. */
  export let game, store, search = ''
  export let splits = []
  export let data = {}

  import { Accordion, PIcon, Tabs } from '$c/core'
  import { patch } from '$lib/store'
  import { LINKABLE, live } from '$lib/live'
  import { soul } from '$lib/soul'
  import { Expanded as Games } from '$lib/data/games.js'
  import { fetchItemFlags } from '$utils/fetchers'
  import { tick } from '$utils/items'

  const automatic = !!Games[game]?.itemFlags
  let table = {}
  fetchItemFlags(game).then((t) => (table = t?.items ?? {}))

  let show = 'left'
  const shows = [{ label: 'Not picked up', val: 'left' }, { label: 'Everything', val: 'all' }]

  const sum = (list, f) => list.reduce((n, s) => n + f(s), 0)
  const need = (flags) => 'Needs ' + flags.map((f) => f.replace(/^(hm|item)-/, '').replace(/-/g, ' ')).join(', ')
  const has = (s, ...vals) => vals.some((v) => (v || '').toLowerCase().includes(s))
  const byArea = (items) => {
    const areas = new Map()
    for (const i of items) areas.set(i.area, (areas.get(i.area) || []).concat(i))
    return [...areas]
  }
  const toggle = (item) => store.update(patch(tick(data, item.key)))
  const before = (s) => (s.boss && !/^before /i.test(s.name) ? `Before ${s.name}` : s.name)

  $: term = (search || '').toLowerCase().trim()
  $: past = splits.filter((s) => s.state === 'past')
  $: now = splits.find((s) => s.state === 'now')
  $: open = splits.filter((s) => s.state !== 'later')
  $: missed = sum(past, (s) => s.left.length)
  $: rows = (show === 'all' ? splits : open).map((s) => ({
    ...s, shown: (show === 'all' ? s.items : s.left).filter((i) => !term || has(term, i.item, i.area, i.move?.name, i.how))
  }))
  // The gym that is next comes first, then what was missed, the latest gym on top
  $: ordered = show === 'all' ? rows : [...rows.filter((s) => s.state === 'now'), ...rows.filter((s) => s.state === 'past').reverse()]
  $: connected = $soul.state === 'live' || ($live.status?.state === 'live' && !$live.ask)
  $: reads = connected && !!data?.__items?.live
</script>

<section class="flex flex-col gap-y-6" data-testid="items">
  <p class="flex items-baseline gap-x-2 rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600">
    <span class="h-2 w-2 shrink-0 rounded-full {reads ? 'bg-green-400' : 'bg-orange-400'}" />
    <span>
      {#if automatic && reads}
        {$soul.state === 'live' ? 'Live from Tetherwalk. Items tick themselves within about five minutes, or when you save in the game.' : 'Live. Items tick themselves a few seconds after you pick them up.'}
        Tap the ones marked "by hand" yourself.
      {:else if automatic}
        Items tick themselves while your game is connected. Until then, tap an item when you have it.
      {:else if LINKABLE[game]}
        Picked-up items can't be read from this game yet, so tap an item when you have it.
      {:else}
        This game can't be connected, so tap an item when you have it.
      {/if}
    </span>
  </p>

  <dl class="grid grid-cols-3 gap-x-4 text-center">
    <div><dt>Missed so far</dt><dd class:text-orange-500={missed > 0}>{missed}</dd></div>
    <div><dt>{now?.boss ? `Left ${before(now).replace('Before', 'before')}` : 'Left now'}</dt><dd>{now?.left.length ?? 0}</dd></div>
    <div><dt>Picked up</dt><dd>{sum(splits, (s) => s.items.length - s.left.length)}</dd></div>
  </dl>

  <Tabs name="items" tabs={shows} bind:selected={show} />

  {#each ordered as s (show + s.id)}
    {#if s.shown.length || !term}
      <div id="items-{s.id}">
        {#key term !== ''}
          <Accordion open={!!term || s.state === 'now' || (show === 'left' && s.shown.length > 0)}>
            <span slot="heading" class="flex flex-1 flex-col text-left">
              <h4 class="text-xl font-medium">{before(s)}</h4>
              <span class="text-sm text-gray-500 dark:text-gray-400">
                {#if !s.items.length}Nothing to pick up
                {:else if !s.left.length}You have all {s.items.length}
                {:else if s.state === 'past'}<b class="text-orange-500">{s.left.length} missed</b> of {s.items.length}
                {:else}{s.left.length} left of {s.items.length}{/if}
              </span>
            </span>
            <div slot="item" class="grid grid-cols-1 gap-x-8 gap-y-5 pb-6 pt-6 text-sm md:grid-cols-2 md:pl-6">
              {#each byArea(s.shown) as [area, items] (area)}
                <div>
                  <h5>{area}</h5>
                  <ul>
                    {#each items as i (i.key)}
                      <li>
                        <button type="button" role="checkbox" aria-checked={i.got} aria-label="{i.item}, {area}" class:got={i.got} on:click={() => toggle(i)}>
                          <span class="box" aria-hidden="true">{i.got ? '✓' : ''}</span>
                          <PIcon type="item" name={i.sprite} />
                          <span class="flex flex-col">
                            <strong>{i.item}{i.move ? ` ${i.move.name}` : ''}{i.qty > 1 ? ` x${i.qty}` : ''}</strong>
                            <small>{i.how}{i.requires ? `. ${need(i.requires)}` : ''}{automatic && !table[i.key] ? ' (by hand)' : ''}</small>
                          </span>
                        </button>
                      </li>
                    {/each}
                  </ul>
                </div>
              {/each}
            </div>
          </Accordion>
        {/key}
      </div>
    {/if}
  {/each}
</section>

<style lang="postcss">
  h5 {
    @apply mb-1 border-b border-gray-200 pb-1 text-base font-medium dark:border-gray-700;
  }
  dt {
    @apply text-xs text-gray-500 dark:text-gray-400;
  }
  dd {
    @apply text-3xl font-medium;
  }
  small {
    @apply text-xs leading-4 text-gray-500 dark:text-gray-400;
  }
  button {
    @apply flex w-full items-center gap-x-2 rounded-lg px-1 py-1.5 text-left hover:bg-gray-100 dark:hover:bg-gray-800;
  }
  .box {
    @apply inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-gray-300 text-xs font-bold dark:border-gray-500;
  }
  .got .box {
    @apply border-green-500 bg-green-500 text-white;
  }
  .got strong {
    @apply font-normal text-gray-500 line-through dark:text-gray-400;
  }
</style>
