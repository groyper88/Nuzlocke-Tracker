<script>
  /** How to use one Pokémon in this run: when to bring it, held items, moves and TMs, fight by fight */
  export let game, pokemon, saved, data = {}

  import { getContext, onMount } from 'svelte'
  import { IconButton, Loader, PIcon } from '$c/core'
  import { X } from '$icons'
  import TypeBadge from '$lib/components/type-badge.svelte'
  import { Expanded as Games } from '$lib/data/games.js'
  import { readStarter } from '$lib/store'
  import { SHOWN, tipsFor } from '$lib/tips/engine.js'
  import { VERDICT, cap, fightText, howText, moveWhy, noteFor, roleText, sourceOf, whenText } from '$lib/tips/words.js'
  import { exactFor, loadCalc } from '$utils/damage'
  import { fetchRoute, fetchTips } from '$utils/fetchers'
  import { currentSplit } from '$utils/progress'

  const { close } = getContext('simple-modal')
  let t, tips, failed = false

  onMount(async () => {
    try {
      const [calc, extra, route] = await Promise.all([loadCalc(game), fetchTips(game), fetchRoute(game)])
      tips = extra
      t = tipsFor(calc.game, saved, {
        split: currentSplit(route, data),
        beaten: (data.__teams || []).map((b) => b.id),
        starter: readStarter(data),
        tips,
        exact: exactFor(calc)
      })
    } catch (e) {
      console.error(e)
    }
    failed = !t
  })

  $: dex = t?.ctx.game.dex
  $: splits = t?.ctx.game.splits || []
  $: note = t && noteFor(t, tips)
  $: isMain = (f) => t.ctx.main.has(f.boss.id)
  $: held = t ? t.held.filter((h) => h.score >= SHOWN).slice(0, 3) : []
  $: none = t?.ctx.game.baseGen < 2
  const move = (m) => dex.moves[m.id]
  // Some games call a split "Before Roark", others just "Roark"
  const bossOf = (i) => splits[i].name.replace(/^Before /, '')
  const when = (i) => (splits[i]?.boss ? `before ${bossOf(i)}` : 'after the last fight')
</script>

<section data-tips>
  <IconButton rounded borderless color="orange" containerClassName="absolute top-4 right-4" src={X} on:click={close} title="Close" />

  <h1><PIcon name={pokemon.sprite} /> {saved.nickname || pokemon.label || pokemon.name}</h1>

  {#if failed}
    <p class="note">There are no tips for this Pokémon in {Games[game].title} yet.</p>
  {:else if !t}
    <Loader />
  {:else}
    <p class="note -mt-3">
      How to use {t.sp.name} in {Games[game].title}, from {splits[t.split]?.boss ? `the ${bossOf(t.split)} split` : 'here'} on
    </p>

    <div class="summary" data-part="summary">
      <p>{whenText(t)} {roleText(t)}</p>
      {#if note.pick}<p>{note.pick}</p>{/if}
      {#if note.text.length}<p>{note.text.join(' ')}</p>{/if}
      {#if t.abilities}
        {@const { name, as, then, why } = t.abilities.best}
        <p>
          The ability to hope for is {name}{as ? `, which becomes ${then} on ${as}` : ''}{t.abilities.have && t.abilities.have.toLowerCase() === name.toLowerCase() ? ', and yours has it' : ''}.
          {why ? `${why}.` : ''}
        </p>
      {/if}
    </div>

    <div class="flex flex-wrap gap-2 text-xs">
      {#if t.rating}<span class="chip"><b>{t.rating[0]}</b> Our estimate: better than {t.rating[1]}% of what you can catch here</span>{/if}
      {#if t.tiers?.length}
        <a class="chip" href={tips.source.url} target="_blank" rel="noreferrer">
          <b>{t.tiers.map(([tier, how]) => tier + (how ? ` (${how.toLowerCase()})` : '')).join(', ')}</b> {tips.source.label}
        </a>
      {/if}
    </div>

    {#if !none}
      <h2>Held items</h2>
      <ul data-part="held">
        {#each held as h, i (h.item)}
          <li>
            <PIcon type="item" name={h.item} />
            <span><b>{h.name}</b>{i === 0 ? ' (best now)' : ''}: {h.why}. <i>{h.area}</i></span>
          </li>
        {:else}
          <li>Nothing you can have yet is worth giving to it.</li>
        {/each}
        {#each t.laterItems.filter((h) => h.score >= SHOWN).slice(0, 4) as h (h.item)}
          <li class="later">
            <PIcon type="item" name={h.item} />
            <span><b>{h.name}</b>, {when(h.split)}{h.as !== t.sp.name ? `, as ${h.as}` : ''}: {h.why}. <i>{h.area}</i></span>
          </li>
        {/each}
      </ul>
    {/if}

    <h2>Moves to use now</h2>
    <ul data-part="moves">
      {#each t.moves as m (m.id)}
        <li>
          <TypeBadge type={move(m).type.toLowerCase()} />
          <span><b>{move(m).name}</b>: {moveWhy(t, m)}. <i>{sourceOf(m)}</i></span>
        </li>
      {:else}
        <li>It has no useful move yet. Keep it out of fights and let it share the experience.</li>
      {/each}
    </ul>

    {#if t.laterTms.length}
      <h2>TMs and tutors to save for it</h2>
      <ul data-part="tms">
        {#each t.laterTms.slice(0, 6) as m (m.id)}
          <li>
            <TypeBadge type={move(m).type.toLowerCase()} />
            <span><b>{move(m).name}</b>, {when(m.split)}{m.as !== t.sp.name ? `, as ${m.as}` : ''}. <i>{sourceOf(m)}</i></span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if t.evos.length}
      <h2>Evolution</h2>
      <p>
        {#each t.evos as e, i}{i ? ' ' : ''}{e.name}: {howText(e)}{Number.isFinite(e.at) ? (e.at <= t.split ? ', possible now' : `, possible ${when(e.at)}`) : ''}.{/each}
      </p>
    {/if}

    {#if t.fights.length}
      <h2>Fight by fight</h2>
      <ul data-part="fights">
        {#each t.fights.filter(isMain) as f (f.boss.id)}
          <li class="fight"><span class="verdict {f.verdict}">{VERDICT[f.verdict]}</span> <span><b>{f.boss.name}</b>: {fightText(t, f)}</span></li>
        {/each}
      </ul>
      {#if t.fights.some((f) => !isMain(f))}
        <details>
          <summary>{t.fights.filter((f) => !isMain(f)).length} other fights</summary>
          <ul class="mt-2">
            {#each t.fights.filter((f) => !isMain(f)) as f (f.boss.id)}
              <li class="fight"><span class="verdict {f.verdict}">{VERDICT[f.verdict]}</span> <span><b>{f.boss.name}</b>{f.boss.title ? `, ${f.boss.title}` : ''}: {fightText(t, f)}</span></li>
            {/each}
          </ul>
        </details>
      {/if}
    {/if}

    {#if tips?.strategy}
      <h2>{tips.strategy.general ? 'Nuzlocke basics' : `Playing ${Games[game].title}`}</h2>
      <ul class="list-disc pl-4">
        {#each tips.strategy.rules as r}<li class="!list-item">{r}</li>{/each}
      </ul>
      {#if tips.strategy.general}<p class="note">We found no Nuzlocke guide for this game, so these are general tips.</p>{/if}
    {/if}

    <p class="note">
      Written by AI from this game's own teams, moves, TMs and items{tips?.strategy?.sources?.length ? ', and from ' : ''}{#each tips?.strategy?.sources || [] as s, i}{i ? ' and ' : ''}<a class="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a>{/each}.
      The fights assume it is at the level cap. Check the damage calculator before you risk a Pokémon.
    </p>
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
  .summary {
    @apply flex flex-col gap-y-2;
  }
  .chip {
    @apply rounded-lg border border-gray-300 px-2 py-1 dark:border-gray-600;
  }
  ul {
    @apply flex flex-col gap-y-2 text-xs leading-5;
  }
  li {
    @apply flex items-start gap-x-2;
  }
  li > span:last-child {
    @apply min-w-0 flex-1;
  }
  li i {
    @apply opacity-70;
  }
  .later {
    @apply opacity-80;
  }
  .verdict {
    @apply w-24 shrink-0 rounded px-1 text-center font-medium;
  }
  .great {
    @apply bg-green-600 text-white;
  }
  .good {
    @apply bg-green-200 text-green-900;
  }
  .some {
    @apply bg-gray-200 text-gray-800;
  }
  .avoid {
    @apply bg-red-200 text-red-900;
  }
  summary {
    @apply cursor-pointer text-xs;
  }
</style>
