<script>
  export let calc,
    attacker,
    defender,
    moves = [],
    options = {},
    heading = ''

  import TypeBadge from '$lib/components/type-badge.svelte'
  import { Icon, Tooltip } from '$c/core'
  import { Info } from '$icons'

  const name = (m) => m.nickname || calc.game.dex.species[m.species.replace(/[^a-z0-9]/g, '')]?.name || m.species
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const pct = (n) => Math.round(n * 1000) / 10
  const chance = (ko) => {
    const i = ko.findIndex((c) => c > 0)
    if (i < 0) return 'five hits or more'
    const c = ko[i]
    const label = i === 0 ? 'OHKO' : `${i + 1}HKO`
    return c >= 1 ? label : `${Math.max(pct(c), 0.1)}% ${label}`
  }

  const signed = (n) => (n > 0 ? `+${n}` : `−${-n}`)
  const order = (v) => (v > 0 ? 'Goes before moves of lower priority, however fast the other Pokémon is' : v < 0 ? 'Goes after moves of higher priority, however fast this Pokémon is' : 'The faster Pokémon goes first')
  const withPriority = (r) => (r.type ? { ...r, prio: calc.priorityOf(calc.game, attacker, defender, r.id, options.gameMoves) } : r)
  $: rows = moves.filter((m) => m).map((id) => withPriority(row(id, attacker, defender, options)))
  const row = (id, attacker, defender, options) => {
    const listed = calc.game.dex.moves[norm(id)]
    if (!listed) return { id, name: id }
    if (listed.category === 'Status') return { id, name: listed.name, type: listed.type, category: 'Status' }
    try {
      return { id, name: listed.name, ...calc.damage(calc.game, attacker, defender, id, options) }
    } catch (e) {
      return { id, name: listed.name, type: listed.type, category: listed.category, error: e.message }
    }
  }
  $: notes = [...new Set(rows.flatMap((r) => r.notes || []))]
</script>

<div class="min-w-0">
  <h5 class="mb-2 flex items-center gap-x-2 border-b border-gray-200 pb-1 font-medium dark:border-gray-700">
    {heading || `${name(attacker)} attacking ${name(defender)}`}
    {#if notes.length}
      <span class="relative cursor-help text-gray-400">
        <Icon inline icon={Info} class="fill-current" />
        <Tooltip>{notes.join('. ')}</Tooltip>
      </span>
    {/if}
  </h5>

  <ul class="flex flex-col gap-y-2 text-sm">
    {#each rows as r (r.id)}
      <li class="flex flex-wrap items-center gap-x-2">
        <span class="w-28 font-medium">{r.name}</span>
        {#if r.type}<TypeBadge type={r.type.toLowerCase()} />{/if}
        {#if r.category}<TypeBadge type={r.category.toLowerCase()} />{/if}
        {#if r.prio}
          <span
            class="prio"
            class:early={r.prio.value > 0}
            class:late={r.prio.value < 0}
          >
            {r.prio.value ? `Priority ${signed(r.prio.value)}` : 'No priority'}
            {#key r}<Tooltip>{[order(r.prio.value), ...r.prio.notes].join('. ')}</Tooltip>{/key}
          </span>
        {/if}
        {#if r.max !== undefined}
          <span
            class="w-full"
            class:text-orange-400={r.maxPercent >= 50 && r.maxPercent < 100}
            class:text-red-500={r.maxPercent >= 100}
          >
            {#if r.varies}
              {r.varies}
            {:else if r.max === 0}
              No damage
            {:else}
              <b>{r.min === r.max ? r.max : `${r.min} to ${r.max}`}</b> ({r.min === r.max ? r.maxPercent : `${r.minPercent} to ${r.maxPercent}`}%), {chance(r.ko)}
            {/if}
          </span>
        {:else if r.error}
          <small>{r.error}</small>
        {/if}
      </li>
    {:else}
      <li class="text-gray-500">No moves chosen</li>
    {/each}
  </ul>
</div>

<style lang="postcss">
  .prio {
    @apply relative cursor-help whitespace-nowrap rounded px-1.5 py-0.5 text-xs text-gray-500 dark:text-gray-400;
  }
  .prio.early {
    @apply bg-yellow-300 font-medium text-gray-900;
  }
  .prio.late {
    @apply bg-gray-500 font-medium text-white;
  }
</style>
