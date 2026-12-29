<script lang="ts">
  import { currentSplit, slots, splitIndex } from './lib/progress'
  import { isRun, load, newRun, save, uid, type Mon, type Run } from './lib/store'
  import Boss from './components/Boss.svelte'
  import Dex from './components/Dex.svelte'
  import Guide from './components/Guide.svelte'
  import Slot from './components/Slot.svelte'
  import Team from './components/Team.svelte'
  let runs = $state<Run[]>(load())
  let games = $state<any[]>([]), game = $state.raw<any>(null), runId = $state(''), tab = $state('tracker'), error = $state('')
  let name = $state(''), pick = $state(''), hidePast = $state(false), areaName = $state('')
  const run = $derived(runs.find((r) => r.id === runId))
  $effect(() => save($state.snapshot(runs) as Run[]))
  fetch('./games/index.json').then((r) => r.json()).then((g) => { games = g; pick = g[0]?.id ?? '' }).catch(() => (error = 'The game list could not be loaded.'))
  async function open(r: Run) {
    error = ''
    try { const x = await fetch(`./games/${r.gameId}.json`); if (!x.ok) throw 0; game = await x.json(); runId = r.id; tab = 'tracker' } catch { error = 'The data for that game could not be loaded.' }
  }
  function create() { const r = newRun(pick, name.trim() || games.find((g) => g.id === pick)?.title); runs.push(r); name = ''; open(runs[runs.length - 1]) }
  const now = $derived(game && run ? currentSplit(game, run.defeated) : 0)
  const rows = $derived(game && run ? [...slots(game, run.separateGifts), ...run.custom.map((c) => ({ id: c.id, name: c.name, split: splitIndex(game, c.split), pools: [] }))] : [])
  const starter = $derived.by(() => { const s = rows.find((r) => r.pools.some((p) => p.pool.method === 'starter')); return s && run?.mons[s.id]?.species })
  const all = $derived(run ? Object.values(run.mons) : [])
  function setMon(id: string, m: Mon | null) { if (!run) return; if (m) run.mons[id] = m; else delete run.mons[id] }
  function toggle(id: string) { if (!run) return; run.defeated = run.defeated.includes(id) ? run.defeated.filter((x) => x !== id) : [...run.defeated, id] }
  function exportRun() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' })); a.download = `${run!.name}.json`; a.click(); URL.revokeObjectURL(a.href) }
  async function importRun(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0]; if (!f) return
    try { const r = JSON.parse(await f.text()); if (!isRun(r)) throw 0; runs.push({ custom: [], separateGifts: true, ...r, id: uid() } as Run); error = '' } catch { error = 'That file is not a saved run.' }
  }
  function addArea() { if (run && areaName.trim()) { run.custom.push({ id: `custom-${uid()}`, name: areaName.trim(), split: game.splits[Math.min(now, game.splits.length - 1)].id }); areaName = '' } }
</script>
<main>
  {#if error}<p class="bad" role="alert">{error}</p>{/if}
  {#if !run || !game}
    <h1>Nuzlocke Tracker</h1>
    <form class="card row form" onsubmit={(e) => { e.preventDefault(); create() }}>
      <select aria-label="Game" bind:value={pick}>{#each games as g}<option value={g.id}>{g.title}</option>{/each}</select>
      <input class="grow" placeholder="Run name" aria-label="Run name" bind:value={name} /><button disabled={!pick}>Start run</button>
    </form>
    <h3>Your runs</h3>
    {#each runs as r (r.id)}<div class="card row run"><b class="grow">{r.name}</b><span class="dim">{games.find((g) => g.id === r.gameId)?.title ?? r.gameId}</span><button onclick={() => open(r)}>Open</button><button onclick={() => { if (confirm(`Delete "${r.name}"? This cannot be undone.`)) runs = runs.filter((x) => x.id !== r.id) }}>Delete</button></div>{:else}<p class="dim">No runs yet.</p>{/each}
    <label class="dim">Import a saved run <input type="file" accept="application/json" onchange={importRun} /></label>
  {:else}
    <header class="row"><button onclick={() => (runId = '')}>‹ Runs</button><h1 class="grow">{run.name} <span class="dim title">{game.title}</span></h1><span>{all.filter((m) => m.status === 'dead').length} dead</span></header>
    <nav class="row" role="tablist">{#each [['tracker', 'Tracker'], ['guide', 'Before each gym'], ['team', 'Team'], ['dex', 'Pokédex and moves'], ['options', 'Options']] as [k, l]}<button role="tab" aria-selected={tab === k} onclick={() => (tab = k)}>{l}</button>{/each}</nav>
    {#if tab === 'tracker'}
      <label class="dim"><input type="checkbox" bind:checked={hidePast} /> Hide finished splits</label>
      {#each game.splits as s, i (s.id)}
        {#if !(hidePast && i < now)}
          <h3 class:accent={i === now}>{s.name}{i === now ? ' (you are here)' : ''}</h3>
          {#each rows.filter((r) => r.split === i) as slot (slot.id)}<Slot {slot} {game} {now} mon={run.mons[slot.id]} onchange={(m) => setMon(slot.id, m)} />{/each}
          {#each game.bosses.filter((b: any) => b.split === s.id).sort((a: any, b: any) => +a.endsSplit - +b.endsSplit) as boss (boss.id)}<Boss {boss} {game} {starter} cap={s.levelCap} beaten={run.defeated.includes(boss.id)} ontoggle={() => toggle(boss.id)} />{/each}
        {/if}
      {/each}
      <form class="row form" onsubmit={(e) => { e.preventDefault(); addArea() }}><input placeholder="Add an area to the current split" aria-label="New area" bind:value={areaName} class="grow" /><button>Add area</button></form>
    {:else if tab === 'guide'}<Guide {game} start={now} />
    {:else if tab === 'team'}<Team {game} mons={all} />
    {:else if tab === 'dex'}<Dex {game} />
    {:else}
      <p><label><input type="checkbox" bind:checked={run.separateGifts} /> Count gifts, fossils and statics as their own catch</label></p>
      <p><button onclick={exportRun}>Export this run</button></p>
      <h3>Where the data comes from</h3><p class="dim">Data for version {game.gameVersion}.</p>
      <ul>{#each game.sources as s}<li><a href={s.url} rel="noreferrer">{s.label}</a> {s.note ?? ''}</li>{/each}</ul>
    {/if}
  {/if}
</main>
<style>.form,.run{margin:12px 0}nav{margin:14px 0}.title{font-size:14px;font-weight:400}.accent{color:var(--accent)}a{color:var(--accent)}</style>
