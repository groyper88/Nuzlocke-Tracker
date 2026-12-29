<script>
  export let route,
    encounters = [],
    methods = [],
    open = false

  import { createEventDispatcher, getContext } from 'svelte'
  import { PIcon, Tooltip } from '$c/core'
  import { methodName } from '$utils/progress.js'

  const dispatch = createEventDispatcher()
  const { getPkmns } = getContext('game')

  let mons = []
  getPkmns(encounters).then((r) => (mons = encounters.map((e) => r[e]).filter((i) => i)))
</script>

<div
  class="grid w-full grid-cols-2 items-center gap-x-2 text-sm text-gray-500 dark:text-gray-400 md:grid-cols-4 lg:grid-cols-row"
>
  <span class="col-span-2 lg:col-span-1 lg:text-right">
    <button class="underline-offset-4 hover:underline" on:click={() => dispatch('goto')}>
      {route}
    </button>
  </span>
  <div
    class="col-span-2 flex min-h-[2.5rem] flex-wrap items-center rounded-lg border-2 border-dashed border-gray-200 px-3 dark:border-gray-600 lg:col-span-6"
    class:opacity-60={!open}
  >
    <span class="mr-3 text-xs">New here: {methods.map(methodName).join(', ')}</span>
    {#each mons as p (p.alias)}
      <span class="relative -my-2 -mx-1">
        <Tooltip>{p.label || p.name}</Tooltip>
        <PIcon name={p.sprite} />
      </span>
    {/each}
  </div>
</div>
