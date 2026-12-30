<script>
  /** The partner's Pokémon in the Box, view only. */
  export let data = {}
  export let moveOf = (m) => ({ name: m })
  export let abilityText = {}
  export let minimal = false

  import { getContext } from 'svelte'
  import PokemonCard from '$lib/components/pokemon-card.svelte'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { norm, partnerBox } from '$utils/soul'
  import { innatesOf } from '$utils/ability'
  import { UNOWN, createImgUrl } from '$utils/rewrites'
  import { capitalise, regionise, unslugify } from '$utils/string'

  const { getPkmns } = getContext('game')
  const STATS = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }
  let Pokemon = {}
  $: soul = data.__soul
  $: mons = partnerBox(soul)
  $: getPkmns(mons.map((m) => m.pokemon)).then((p) => (Pokemon = p))
  $: known = mons.filter((m) => Pokemon[m.pokemon])
  $: groups = [['', known.filter((m) => !m.dead)], ['Fallen', known.filter((m) => m.dead)]]

  const caption = (m) => (m.nickname && m.nature ? `${m.nickname} the ${m.nature.toLowerCase()}` : m.nickname || capitalise(m.nature || ''))
  const linkedTo = (m, pairs) => {
    const p = pairs.find((p) => p.me && (norm(p.area) === norm(m.area) || (m.area === 'Starter' && p.key === 'Starter')))
    return p && (data[p.key]?.nickname || p.me.name || regionise(capitalise(p.me.pokemon || '')))
  }
</script>

{#if !soul?.box?.length}
  <p class="text-sm text-gray-500 dark:text-gray-400">
    This is what Tetherwalk tells. To see abilities, IVs, EVs and moves as well, connect your trackers in the "Soul link" tab of this run.
  </p>
{/if}
{#if !known.length}
  <p class="flex h-96 items-center justify-center text-xl dark:text-gray-600">Your partner has no Pokémon here yet</p>
{/if}
<div id="partner-box">
{#each groups as [title, list]}
  {#if list.length}
    {#if title}<h2 class="mt-6 text-lg font-bold">{title}</h2>{/if}
    <div class="mt-6 grid gap-x-4 gap-y-6 {minimal ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}" class:opacity-60={title}>
      {#each list as m, i (m.area + m.pokemon + m.nickname + i)}
        {@const p = Pokemon[m.pokemon]}
        {@const link = linkedTo(m, soul.pairs || [])}
        <PokemonCard
          {minimal}
          sprite={createImgUrl(p, { shiny: m.shiny, ext: 'png' })}
          fallback={UNOWN}
          maxStat={Math.max(150, ...Object.values(p.baseStats))}
          moves={[]}
          caption={caption(m)}
          ability={m.ability ? { name: [m.ability, ...innatesOf(p.abilities)].join(', '), effect: abilityText[m.ability] } : null}
          name={p.name}
          stats={p.baseStats}
          nature={(m.nature || '').toLowerCase()}
          types={(p.types || []).map((t) => t.toLowerCase())}
        >
          <span class="z-40 p-2 text-center text-xs text-gray-500" slot="footer">
            {#if m.moves.length}
              <ul class="mb-2 grid grid-cols-2 gap-1">
                {#each m.moves as id}
                  {@const move = moveOf(id)}
                  <li class="flex flex-col items-center gap-y-0.5">{move.name}{#if move.type}<TypeBadge type={move.type.toLowerCase()} />{/if}</li>
                {/each}
              </ul>
            {/if}
            {#if m.level}<p class="mb-1">Level <b>{m.level}</b>{m.item ? `, ${capitalise(unslugify(m.item))}` : ''}{m.team ? ', in the party' : ''}</p>{/if}
            {#if m.friendship || m.friendship === 0}<p class="mb-1">Friendship <b>{m.friendship}</b> of 255</p>{/if}
            {#if m.ivs || m.evs}
              <div class="mb-2 grid grid-cols-7 gap-x-1">
                <span />
                {#each Object.values(STATS) as s}<span>{s}</span>{/each}
                {#each [['IV', m.ivs], ['EV', m.evs]] as [label, set]}
                  {#if set}<span>{label}</span>{#each Object.keys(STATS) as s}<b>{set[s] ?? '?'}</b>{/each}{/if}
                {/each}
              </div>
            {/if}
            {#if m.area}<p>{m.area === 'Starter' ? 'First partner' : `Met at ${m.area}`}</p>{/if}
            {#if link}<p>Linked to your <b>{link}</b></p>{/if}
          </span>
        </PokemonCard>
      {/each}
    </div>
  {/if}
{/each}
</div>
