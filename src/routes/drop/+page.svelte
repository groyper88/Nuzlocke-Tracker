<script>
  import { base } from '$app/paths'
  import { onMount } from 'svelte'
  import { ungzip } from 'pako'
  import { updateGame, savedGames, IDS } from '$lib/store'
  import { Loader } from '$c/core'

  let failed = false
  onMount(() => {
    try {
      // The save sits after the #, so it never reaches a server
      const bytes = Uint8Array.from(atob(decodeURIComponent(window.location.hash.slice(1))), (c) => c.charCodeAt(0))
      const { data, save } = JSON.parse(ungzip(bytes, { to: 'string' }))
      window.localStorage.setItem(IDS.game(save.id), JSON.stringify(data))
      savedGames.update(updateGame(save))
      window.location = `${base}/saves`
    } catch (e) {
      console.error(e)
      failed = true
    }
  })
</script>

<svelte:head>
  <meta name="robots" content="nofollow, noindex" />
</svelte:head>

{#if failed}
  <p class="p-16 text-center dark:text-gray-200">
    This link does not hold a readable save. <a class="underline" href="{base}/saves">Go to your saves</a>
  </p>
{:else}
  <Loader />
{/if}
