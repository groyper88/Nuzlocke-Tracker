<script>
  import { base } from '$app/paths'
  import { onMount, afterUpdate } from 'svelte'
  import { browser } from '$app/environment'
  import { fade, slide } from 'svelte/transition'

  import { Loader, Tabs } from '$lib/components/core'

  import { GameRoute, GymGuide, ItemTracker, RunGuide, Search } from '$lib/components/Game'
  import { LinkButton, LinkPanel, SoulLink, SoulPanel } from '$lib/components/Live'
  import { Settings, Wrapper as SettingWrapper } from '$lib/components/Settings'
  import { canSoul, soul } from '$lib/soul'

  import Icon from '@iconify/svelte/dist/OfflineIcon.svelte'
  import { Arrow, Hide } from '$icons'

  import { currentSplit, laterRoutes } from '$utils/progress'
  import { trackItems } from '$utils/items'
  import { fetchGuide } from '$utils/fetchers'
  import deferStyles from '$lib/utils/defer-styles'
  import debounce from '$lib/utils/debounce'

  import { Expanded as Games } from '$lib/data/games.js'
  import {
    getGameStore,
    read,
    readdata,
    savedGames,
    activeGame,
    updateGame,
    parse
  } from '$lib/store'

  let gameStore, gameKey, gameData
  let routeEl

  let search = ''

  let filter = 'nuzlocke'
  $: generated = Games[gameKey]?.generated
  $: filters = [
    { label: 'Nuzlocke', val: 'nuzlocke' },
    { label: 'Routes', val: 'route' },
    { label: 'Bosses', val: 'bosses' },
    { label: 'Upcoming', val: 'upcoming' },
    // Emerald Rogue draws its items anew every run, so there is no list to miss something of
    ...(Games[gameKey]?.splitData && !generated ? [{ label: missed ? `Missed items (${missed})` : 'Missed items', val: 'items' }] : []),
    { label: generated ? 'This run' : 'Before each split', val: 'guide' },
    // Only for runs played in Tetherwalk
    ...(canSoul(gameKey) || gameData?.__soul ? [{ label: 'Soul link', val: 'soul' }] : [])
  ]

  let guide
  $: if (gameKey && !generated) fetchGuide(gameKey).then((g) => (guide = g))
  $: itemSplits = guide && route && gameData ? trackItems(guide, gameData, currentSplit(route, gameData)) : []
  $: missed = itemSplits.filter((s) => s.state === 'past').reduce((n, s) => n + s.left.length, 0)

  let routeFilter = 'all'
  let routeFilters = [
    { label: 'All', val: 'all' },
    { label: 'Upcoming', val: 'upcoming' },
    { label: 'Planned', val: 'planned' },
    { label: 'Missed', val: 'missed' }
  ]

  // Setting: the Missed list leaves out what opens after the next gym
  let onlyOpen = 0

  let bossFilter = 'all'
  const bossFilters = [
    { label: 'All', val: 'all' },
    { label: 'Gym leaders', val: 'gym-leader' },
    { label: 'Elite Four', val: 'elite-four' },
    { label: 'Rival fights', val: 'rival' },
    { label: 'Evil team', val: 'evil-team' }
  ]

  let route
  const fetchRoute = async (gen) => {
    if (route) return route
    const res = await fetch(`${base}/api/route/${gen}.json`)
    route = await res.json()
    return route
  }

  onMount(() => {
    parse((saves) => {
      if (!browser) return
      let game = saves[$activeGame]
      if (!game.id) return
      savedGames.update(
        updateGame({
          ...game,
          updated: +new Date()
        })
      )
    })($savedGames)
  })

  afterUpdate(() => {
    deferStyles(`${base}/assets/css/items.css`)
  })

  const setup = () =>
    new Promise((resolve) => {
      console.time('setup')
      const [, key, id] = readdata()
      if (browser && !id) return (window.location = `${base}/`)

      gameStore = getGameStore(id)
      gameKey = key

      fetchRoute(Games[key].pid).then((r) => {
        console.timeEnd('setup')
        resolve(r)
      })

      gameStore.subscribe(
        read((game) => {
          console.timeLog('setup')
          gameData = game
        })
      )
    })

  const _onsearch = (e) => (search = e.detail.search)
  const onsearch = debounce(_onsearch, 350)

  const latestnav = (routes, game) => {
    const custom = (game?.__custom || []).reduce(
      (acc, c) => ({ ...acc, [c.id]: true }),
      {}
    )
    const locations = new Set(
      Object.entries(game)
        .filter(([id, loc]) => loc.pokemon && !!loc.status && !custom[id])
        .map(([, i]) => i.location)
    )

    let i = 0
    while (
      i < routes.length &&
      (locations.size || routes[i].type !== 'route')
    ) {
      locations.delete(routes[i]?.name)
      i++
    }

    const r = routes[Math.min(i, routes.length - 1)]
    return { ...r, id: i }
  }
</script>

{#await setup()}
  <Loader />
{:then route}
  {@const later = onlyOpen ? laterRoutes(route, gameData) : null}
  <SettingWrapper id="missed-reachable" bind:setting={onlyOpen} />
  <div
    id="game_el"
    out:fade|local={{ duration: 250 }}
    in:fade|local={{ duration: 250, delay: 300 }}
    class="container mx-auto overflow-hidden pb-24"
  >
    <div class="flex snap-start flex-row flex-wrap justify-center pb-16">
      <main
        id="main"
        class="p-container relative flex flex-col gap-y-4 md:py-6"
      >
        <div
          class="flex snap-y snap-start snap-always flex-col items-start justify-between gap-y-4 pt-14 md:mb-6 md:flex-row md:pt-14 lg:gap-y-0"
        >
          <div class="flex w-full flex-col gap-y-2">
            {#if filter === 'nuzlocke'}
              <button
                transition:slide={{ duration: 250 }}
                class="inline-flex items-center text-sm"
                on:click={routeEl.setroute(latestnav(route, gameData))}
              >
                Continue at {latestnav(route, gameData).name}
                <Icon inline={true} class="ml-1 fill-current" icon={Arrow} />
              </button>
            {/if}

            <Tabs name="filter" tabs={filters} bind:selected={filter} />

            {#if filter === 'bosses'}
              <span transition:slide={{ duration: 250 }}>
                <Tabs
                  name="bosses"
                  tabs={bossFilters}
                  bind:selected={bossFilter}
                />
              </span>
            {/if}

            {#if filter === 'route'}
              <span transition:slide={{ duration: 250 }}>
                <Tabs
                  name="route"
                  tabs={routeFilters}
                  bind:selected={routeFilter}
                />
              </span>
            {/if}

            {#if filter === 'route' && routeFilter === 'missed' && later?.names.size}
              <span
                transition:slide={{ duration: 250 }}
                class="-mb-4 inline-block text-sm leading-5 tracking-tight dark:text-gray-400"
              >
                <Icon
                  inline={true}
                  height="1.2em"
                  icon={Hide}
                  class="-mt-1 mr-1 inline-block fill-current"
                />Later routes are hidden until {later.boss ? `${later.boss} is marked as beaten` : 'you get there'}
              </span>
            {/if}

            {#if filter === 'upcoming'}
              <span
                transition:slide={{ duration: 250 }}
                class="-mb-4 inline-block text-sm leading-5 tracking-tight dark:text-gray-400"
              >
                <Icon
                  inline={true}
                  height="1.2em"
                  icon={Hide}
                  class="-mt-1 mr-1 inline-block fill-current"
                /><b>{latestnav(route, gameData).id}</b> items hidden
              </span>
            {/if}
          </div>

          <div class="inline-flex gap-x-2">
            <LinkButton game={gameKey} />
            <Settings />

            <div class="fixed bottom-6 max-md:z-[8888] md:relative md:bottom-0">
              <Search on:search={onsearch} />
            </div>
          </div>
        </div>

        {#if canSoul(gameKey)}<SoulPanel game={gameKey} data={gameData} />{/if}
        <!-- A game that runs in Tetherwalk is not in mGBA, so there is nothing to wait for -->
        {#if $soul.state !== 'live'}<LinkPanel game={gameKey} quiet={(canSoul(gameKey) && !!gameData?.__soul) || $soul.state !== 'off'} />{/if}

        {#if filter === 'guide' && generated}
          <RunGuide {search} game={gameKey} data={gameData} store={gameStore} />
        {:else if filter === 'guide'}
          <GymGuide {route} {search} game={gameKey} data={gameData} />
        {:else if filter === 'items'}
          <ItemTracker {search} splits={itemSplits} game={gameKey} data={gameData} store={gameStore} />
        {:else if filter === 'soul'}
          <SoulLink {search} game={gameKey} data={gameData} />
        {/if}

        <GameRoute
          {route}
          {search}
          filters={{ main: filter, boss: bossFilter, route: routeFilter, later: later?.names }}
          bind:this={routeEl}
          className="-mt-8 sm:mt-0 {['guide', 'items', 'soul'].includes(filter) ? '!hidden' : ''}"
          game={{ data: gameData, store: gameStore, key: gameKey }}
          progress={latestnav(route, gameData).id}
        />
      </main>
    </div>
  </div>
{/await}

<style lang="postcss">
  :global(html, body) {
    @apply max-md:overflow-hidden;
  }

  @media (max-width: theme('screens.md')) {
    .container ~ :global(footer) {
      display: none;
    }

    .container {
      height: 100vh;
      overflow-y: scroll;
    }
  }

  .container {
    min-height: 100%;
    @apply snap-y snap-always;
  }
</style>
