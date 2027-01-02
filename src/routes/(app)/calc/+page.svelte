<script>
  import { base } from '$app/paths'
  import { onMount, getContext } from 'svelte'
  import { Loader, PIcon, Tooltip } from '$c/core'
  import AutoComplete from '$c/core/AutoCompleteV2.svelte'
  import CalcSide from '$lib/components/Live/CalcSide.svelte'
  import DamageList from '$lib/components/Live/DamageList.svelte'
  import TurnOrder from '$lib/components/Live/TurnOrder.svelte'
  import { getGameStore, read, readdata, readBox, readStarter } from '$lib/store'
  import { dexId, fromBoss, fromSave, levelMoves, loadCalc } from '$utils/damage'
  import { openVariants, variantIndex } from '../../../calc/variants.js'
  import { locid } from '$utils/pokemon'
  import { capitalise, regionise } from '$utils/string'

  const { getAllPkmn } = getContext('game')

  let calc, box = [], sprites = {}, loading = true
  let bossId, weather = '', crit = false
  let mine, foe
  let myMoves = [], foeMoves = []
  let myKey, foeIndex = 0
  let starter, variant = 0

  onMount(async () => {
    const [data, key, id] = readdata()
    if (!id) return (window.location = `${base}/`)
    calc = await loadCalc(key)
    if (!calc) return (loading = false)
    starter = readStarter(data)
    sprites = Object.fromEntries((all = await getAllPkmn()).map((p) => [p.alias.replace(/[^a-z0-9]/g, ''), p.sprite]))

    // Start at the next fight that ends a split
    const beaten = (data.__teams || []).map((t) => t.id)
    bossId = (calc.game.bosses.find((b) => b.endsSplit && !beaten.includes(b.id)) || calc.game.bosses[0]).id
    getGameStore(id).subscribe(read((d) => (box = readBox(d))))
    pickBoss()
    if (box.length) pickMine(box[0])
    loading = false
  })

  // Games that draw teams per run have none here: the player picks what they are up against
  const teamOf = (id, v) => calc.game.bosses.find((b) => b.id === id).variants[v]?.team || []
  const capOf = (id, v) => {
    const levels = teamOf(id, v).map((m) => m.level)
    return levels.length ? Math.max(...levels) : calc.game.splits.find((s) => s.boss === id)?.levelCap || 50
  }
  let foePick, all = []
  const pickAny = (p) => {
    if (!p) return
    const species = dexId(p.alias), level = capOf(bossId, variant)
    foe = { species, level, ivs: {}, evs: {}, key: bossId + species, sprite: p.sprite, abilities: [calc.game.dex.species[species]?.slots?.[0]?.[0]].filter(Boolean) }
    foeMoves = levelMoves(calc.game, p.alias, level)
  }
  const pickBoss = () => {
    variant = variantIndex(calc.game, calc.game.bosses.find((b) => b.id === bossId), starter)
    pickFoe(0)
  }
  $: team = calc && bossId ? teamOf(bossId, variant) : []
  $: fight = calc?.game.bosses.find((b) => b.id === bossId)
  $: teams = fight ? openVariants(calc.game, fight) : []
  const pickFoe = (i) => {
    foeIndex = i
    const m = teamOf(bossId, variant)[i]
    if (!m) return pickAny(foePick)
    const f = fromBoss(m)
    foe = { ...f, ivs: { ...f.ivs }, evs: { ...f.evs }, key: bossId + variant + i, sprite: sprites[f.species] }
    foeMoves = [...m.moves]
  }
  const pickMine = (p) => {
    myKey = locid(p)
    const m = fromSave(p, capOf(bossId, variant))
    mine = { ...m, ivs: { ...m.ivs }, evs: { ...m.evs }, key: myKey, sprite: p.pokemon }
    myMoves = p.moves?.length ? [...p.moves] : levelMoves(calc.game, p.pokemon, m.level)
  }

  // Empty boxes in the sheet mean "not known", which the calculator reports as an assumption
  const clean = (m) => {
    const some = (o) => (Object.values(o || {}).some((v) => v !== null && v !== undefined && v !== '') ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '')) : null)
    return { ...m, level: Math.min(100, Math.max(1, +m.level || 1)), ivs: some(m.ivs), evs: some(m.evs) }
  }
  $: foePick && !team.length && pickAny(foePick)
  $: options = { crit, field: { weather, doubles: fight?.double } }
</script>

<svelte:head><title>Nuzlocke Tracker | Damage calculator</title></svelte:head>

{#if loading}
  <Loader />
{:else if !calc}
  <p class="p-container pt-24 text-center">The damage calculator needs this game's full data, which has not been added yet.</p>
{:else}
  <main class="p-container mx-auto flex flex-col gap-y-8 pt-20 pb-32">
    <div class="flex flex-wrap items-center gap-4 text-sm">
      <label>
        Fight
        <select bind:value={bossId} on:change={pickBoss}>
          {#each calc.game.bosses as b}<option value={b.id}>{b.name}, {b.title}</option>{/each}
        </select>
      </label>
      {#if teams.length > 1}
        <label>
          Team
          <select name="team" bind:value={variant} on:change={() => pickFoe(0)}>
            {#each teams as t}<option value={t.i}>{t.name}</option>{/each}
          </select>
        </label>
      {/if}
      <label>
        Weather
        <select bind:value={weather}>
          <option value="">None</option>
          {#each ['Sun', 'Rain', 'Sand', 'Hail'] as w}<option value={w}>{w}</option>{/each}
        </select>
      </label>
      <label class="inline-flex items-center gap-x-1"><input type="checkbox" bind:checked={crit} /> Critical hits</label>
    </div>

    <div class="grid gap-10 md:grid-cols-2">
      <section>
        <h4>Your box</h4>
        <div class="picker">
          {#each box as p (locid(p))}
            <button class:active={myKey === locid(p)} on:click={() => pickMine(p)}>
              <Tooltip>{p.nickname || regionise(capitalise(p.pokemon))}</Tooltip>
              <PIcon name={p.pokemon} />
            </button>
          {:else}
            <p class="text-sm text-gray-500">Capture a Pokémon on the Game page and it appears here.</p>
          {/each}
        </div>
        {#if mine}{#key mine.key}<CalcSide {calc} bind:mon={mine} bind:moves={myMoves} />{/key}{/if}
      </section>

      <section>
        {#if team.length}
          <h4>{fight.name}'s team</h4>
        {:else}
          <h4>Opponent</h4>
          <div class="mb-4">
            <AutoComplete id="foe" name="Opponent" placeholder="Pokémon you are facing" itemF={() => all.filter((p) => calc.game.dex.species[dexId(p.alias)])} bind:selected={foePick} />
          </div>
        {/if}
        <div class="picker">
          {#each team as m, i (bossId + i)}
            <button class:active={foeIndex === i} on:click={() => pickFoe(i)}>
              <Tooltip>{calc.game.dex.species[m.species.replace(/[^a-z0-9]/g, '')]?.name}, level {m.level}</Tooltip>
              <PIcon name={sprites[m.species.replace(/[^a-z0-9]/g, '')] || m.species} />
            </button>
          {/each}
        </div>
        {#if foe}{#key foe.key}<CalcSide {calc} bind:mon={foe} bind:moves={foeMoves} />{/key}{/if}
      </section>
    </div>

    {#if mine && foe}
      <TurnOrder {calc} mine={clean(mine)} foe={clean(foe)} {myMoves} {foeMoves} field={{ weather }} />
      <div class="grid gap-10 md:grid-cols-2">
        <DamageList {calc} attacker={clean(mine)} defender={clean(foe)} moves={myMoves} {options} />
        <DamageList {calc} attacker={clean(foe)} defender={clean(mine)} moves={foeMoves} {options} />
      </div>
    {/if}
  </main>
{/if}

<style lang="postcss">
  h4 {
    @apply mb-2 text-xl font-medium;
  }
  section {
    @apply min-w-0;
  }
  select {
    @apply ml-1 h-10 max-w-[16rem] rounded-lg border-2 border-gray-200 px-2 text-xs dark:border-gray-600;
    background-color: var(--input-bg);
  }
  .picker {
    @apply mb-4 flex min-h-[3rem] flex-wrap;
  }
  .picker button {
    @apply relative rounded-lg border-2 border-transparent opacity-50 transition hover:opacity-100;
  }
  .picker button.active {
    @apply border-gray-200 opacity-100 dark:border-gray-600;
  }
</style>
