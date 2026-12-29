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

  $: rows = moves.filter((m) => m).map((id) => {
    const listed = calc.game.dex.moves[norm(id)]
    if (!listed) return { id, name: id }
    if (listed.category === 'Status') return { id, name: listed.name, type: listed.type, category: 'Status' }
    try {
      return { id, name: listed.name, ...calc.damage(calc.game, attacker, defender, id, options) }
    } catch (e) {
      return { id, name: listed.name, type: listed.type, category: listed.category, error: e.message }
    }
  })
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
        {#if r.max !== undefined}
          <span
            class:text-orange-400={r.maxPercent >= 50 && r.maxPercent < 100}
            class:text-red-500={r.maxPercent >= 100}
          >
            {#if r.effectiveness === 0 || r.max === 0}
              No damage
            {:else}
              <b>{r.min} to {r.max}</b> ({r.minPercent} to {r.maxPercent}%), {chance(r.ko)}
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
