<script>
  /** Who goes first, in words. `mine` is the player's Pokémon. */
  export let calc,
    mine,
    foe,
    myMoves = [],
    foeMoves = [],
    field = {},
    gameMoves = null

  import { Icon, Tooltip } from '$c/core'
  import { Info } from '$icons'

  const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const name = (m) => m.nickname || calc.game.dex.species[norm(m.species)]?.name || m.species
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1] : a[0])
  const signed = (n) => (n > 0 ? `+${n}` : `−${-n}`)

  $: mons = [mine, foe]
  $: same = name(mine) === name(foe)
  $: names = same ? [`Your ${name(mine)}`, `the other ${name(foe)}`] : mons.map(name)
  $: order = (() => {
    try {
      return calc.turnOrder(calc.game, mons, names, field)
    } catch (e) {
      return null
    }
  })()
  $: special = [myMoves, foeMoves].map((moves, i) =>
    [...new Set(moves)].filter((m) => calc.game.dex.moves[norm(m)]).map((id) => {
      const p = calc.priorityOf(calc.game, mons[i], mons[1 - i], id, gameMoves)
      return { name: calc.game.dex.moves[norm(id)].name, value: p.value, blocked: p.notes.some((n) => n.startsWith('blocked')) }
    })
  )
  const upper = (s) => s[0].toUpperCase() + s.slice(1)
  const span = ([lo, hi]) => (lo === hi ? lo : `${lo} to ${hi}`)

  $: headline = !order ? '' : order.first === null
    ? order.sure ? `Same Speed (${order.speeds[0]}): either can go first, 50/50` : 'Too close to call: the same Speed with these values'
    : order.sure ? `${upper(names[order.first])} goes first` : `${upper(names[order.first])} probably goes first`
  $: detail = !order ? '' : `Speed ${names.map((n, i) => `${n} ${order.speeds[i]}`).join(', ')}.`
  $: doubt = !order || order.sure ? ''
    : order.need ? `${upper(names[order.need.who])} goes first with a Speed IV of ${order.need.iv} or more.`
    : `It depends on the Speed IVs: ${names.map((n, i) => `${n} has ${span(order.ranges[i])}`).join(', ')}.`

  // Only the moves that change the order are worth a sentence
  const lines = (order, special) => {
    if (!order) return []
    const out = [], sides = order.sure && order.first !== null ? [1 - order.first] : [0, 1]
    for (const i of sides) {
      const early = special[i].filter((m) => m.value > 0 && !m.blocked)
      if (early.length) out.push(`${upper(names[i])} ${order.sure && order.first !== null ? 'still goes' : 'goes'} first with ${list(early.map((m) => `${m.name} (${signed(m.value)})`))}, unless the other uses a move of ${early.length > 1 ? 'equal or higher' : `priority ${signed(early[0].value)} or higher`}${early.length > 1 ? ' priority' : ''}.`)
    }
    for (const i of order.sure && order.first !== null ? [order.first] : [0, 1]) {
      const late = special[i].filter((m) => m.value < 0)
      if (late.length) out.push(`${upper(names[i])} goes last with ${list(late.map((m) => `${m.name} (${signed(m.value)})`))}.`)
    }
    return out
  }
  $: extra = lines(order, special, names)
</script>

{#if order}
  <div class="rounded-lg border-2 border-gray-200 px-4 py-3 text-sm dark:border-gray-600" data-turn-order>
    <p class="flex items-center gap-x-2">
      <strong class="text-base">{headline}</strong>
      <span class="relative cursor-help text-gray-400">
        <Icon inline icon={Info} class="fill-current" />
        {#key order}<Tooltip>{order.notes.join('. ')}</Tooltip>{/key}
      </span>
    </p>
    <p class="text-gray-500 dark:text-gray-400">{detail} {doubt}</p>
    {#each extra as line}<p class="mt-1">{line}</p>{/each}
  </div>
{/if}
