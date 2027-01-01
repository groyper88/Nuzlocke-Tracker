<script>
  /** The "Soul link" tab: both parties, and the pairs by area. */
  export let data = {}
  export let search = ''

  import { PIcon } from '$c/core'
  import { canShare, canSoul, needsUpdate, readPort, savePort, soul } from '$lib/soul'
  import { activeGame, getGameStore, patch } from '$lib/store'
  import { pairState, undoDeath } from '$utils/soul'
  import SoulShare from './SoulShare.svelte'
  import { capitalise, regionise } from '$utils/string'
  export let game

  const desktop = canSoul(game), old = needsUpdate()
  let port = desktop ? readPort() : 0
  const setPort = () => { if (port >= 1024 && port <= 65535) savePort(port) }

  $: info = data.__soul
  $: term = (search || '').toLowerCase()
  $: pairs = (info?.pairs || []).filter((p) => !term || [p.area, p.me?.name, p.partner?.name, data[p.key]?.nickname].some((s) => s?.toLowerCase().includes(term)))
  const LABEL = { alive: 'Alive', lost: 'Lost', down: 'Fainted', waiting: 'Not paired yet' }
  const pretty = (alias, name) => name || (alias ? regionise(capitalise(alias)) : '')
  const undo = (key) => getGameStore($activeGame).update(patch(undoDeath(data, key)))
  const hp = (m) => (m.max ? Math.round((100 * m.hp) / m.max) : 0)
</script>

<section>
  {#if desktop}
    <p class="state">
      <span class="dot {$soul.state === 'live' ? 'bg-green-400' : 'bg-orange-400'}" />
      {#if old}This version of the desktop app can't read Tetherwalk yet. Download the newest one.
      {:else if $soul.state === 'live'}Connected to Tetherwalk{$soul.partner ? '' : ". Your partner isn't connected, so their side shows what was last seen"}
      {:else if $soul.state === 'ask'}Tetherwalk has a game open that this run hasn't met. Choose "Use this game for this run" above if it is this one.
      {:else if $soul.state === 'idle'}Tetherwalk is running. Open your game in it.
      {:else if $soul.state === 'empty'}Connected to Tetherwalk, but your party is empty so far.
      {:else}Tetherwalk isn't answering{info ? ', so this shows what was last seen' : ''}.{/if}
    </p>
    {#if !old && $soul.state === 'off'}
      <div class="help">
        <p>In Tetherwalk on this computer, open Settings, OBS view, and turn on "Serve the OBS view on this computer". Then open your game. Your partner doesn't need to change anything.</p>
        <label>Port, if you changed it there <input type="number" name="tetherwalk-port" min="1024" max="65535" bind:value={port} on:change={setPort} /></label>
      </div>
    {/if}
  {:else}
    <p class="state">What the desktop app last read from Tetherwalk. A website can't read it.</p>
  {/if}

  {#if info}
    <div class="grid gap-4 md:grid-cols-2">
      {#each [[info.me, 'You'], [info.partner, 'Partner']] as [s, title]}
        <div class="card" data-side={title}>
          <h2>{s?.label || title}{#if s?.area}<small>{s.area}, {s.badges} {s.badges === 1 ? 'badge' : 'badges'}</small>{/if}</h2>
          {#if !s}<p class="help">Your partner's Pokémon appear here once they join your game.</p>{/if}
          <ul>
            {#each s?.party || [] as m}
              <li class:opacity-50={m.max && !m.hp}>
                {#if m.pokemon}<PIcon name={m.pokemon} />{/if}
                <span class="min-w-0 flex-1">
                  <b>{m.nickname || m.name}</b>{#if m.nickname && m.nickname.toLowerCase() !== m.name.toLowerCase()}&nbsp;{m.name}{/if}
                  <small>Lv. {m.level}{m.nature ? `, ${m.nature}` : ''}{m.item ? `, ${m.item}` : ''}</small>
                  <span class="bar"><i class={hp(m) > 50 ? 'bg-green-400' : hp(m) > 20 ? 'bg-yellow-400' : 'bg-red-500'} style="width: {hp(m)}%" /></span>
                </span>
                <small>{m.hp}/{m.max}</small>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>

    {#if canShare()}<SoulShare />{/if}

    <h2>Linked by area</h2>
    <ul class="pairs">
      {#each pairs as p (p.area)}
        {@const state = pairState(p, data, info.rules)}
        <li class="pair {state}" data-area={p.area}>
          <span class="where">{p.area}<small>{LABEL[state]}{#if p.key && data.__soul.buried?.[p.key] && data[p.key]?.status === 5}, <button class="underline" on:click={() => undo(p.key)}>undo</button>{/if}</small></span>
          {#each [[p.me, data[p.key]], [p.partner, null]] as [m, mine]}
            <span class="half">
              {#if m}
                {#if m.pokemon}<PIcon name={m.pokemon} />{/if}
                <span class="min-w-0">
                  <b>{mine?.nickname || pretty(m.pokemon, m.name)}</b>
                  <small>{#if m.fallen}{info.rules ? 'Fallen' : 'At 0 HP'}{:else}Met at Lv. {m.level}{/if}{mine?.ability ? `, ${mine.ability}` : ''}</small>
                </span>
              {:else}<small>No Pokémon yet</small>{/if}
            </span>
          {/each}
        </li>
      {:else}
        <li class="help">{term ? 'Nothing matches your search.' : 'No encounters yet.'}</li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  section { @apply flex flex-col gap-y-4 text-sm; }
  h2 { @apply flex items-baseline gap-x-2 text-lg font-bold; }
  small { @apply text-xs font-normal text-gray-500 dark:text-gray-400; }
  .state { @apply flex items-center gap-x-2; }
  .dot { @apply h-2 w-2 shrink-0 rounded-full; }
  .help { @apply text-gray-500 dark:text-gray-400; }
  input { @apply ml-2 h-8 w-24 rounded-lg border-2 border-gray-200 px-2 dark:border-gray-600; background-color: var(--input-bg); }
  .card, .pair { @apply rounded-lg border-2 border-gray-200 px-4 py-3 dark:border-gray-600; }
  .card li { @apply flex items-center gap-x-2 py-1; }
  .bar { @apply mt-1 block h-1 overflow-hidden rounded bg-gray-200 dark:bg-gray-600; }
  .bar i { @apply block h-full; }
  .pairs { @apply flex flex-col gap-y-2; }
  .pair { @apply grid grid-cols-2 items-center gap-x-4 gap-y-1 md:grid-cols-3; }
  .where { @apply col-span-2 flex items-baseline justify-between gap-x-2 md:col-span-1 md:flex-col md:justify-start; }
  .half { @apply flex min-w-0 items-center gap-x-2; }
  .half small { @apply block; }
  .pair.lost { @apply border-red-300 opacity-60 dark:border-red-800; }
  .pair.down { @apply border-orange-300 dark:border-orange-700; }
</style>
