<script>
  export let game

  import { getContext, onMount } from 'svelte'
  import { IconButton } from '$c/core'
  import { Connect } from '$icons'
  import { canLink, live } from '$lib/live'
  import LinkModal from './LinkModal.svelte'

  const { open } = getContext('simple-modal')
  let show = false
  onMount(() => (show = canLink(game)))
</script>

{#if show}
  <span class="mr-4 hidden shrink-0 md:block"><IconButton
    rounded
    src={Connect}
    title={$live.status ? 'Game connection' : 'Connect your emulator (optional)'}
    color={$live.status?.state === 'live' ? 'green' : 'gray'}
    className="m-1 md:m-2 {$live.status?.state === 'live' ? 'text-green-400' : ''}"
    on:click={() => open(LinkModal, { game })}
  /></span>
{/if}
