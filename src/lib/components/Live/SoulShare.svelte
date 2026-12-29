<script>
  /** Lets two players connect their trackers, so that each sees the other's abilities, IVs, EVs and moves. */
  import { Button } from '$c/core'
  import { activeGame } from '$lib/store'
  import { makeCode, sharing, stopSharing, useCode } from '$lib/soul'

  let entry = '', wrong = false, copied = false
  const make = () => { copied = false; return makeCode($activeGame) }
  const join = async () => { wrong = !(await useCode($activeGame, entry)); if (!wrong) entry = '' }
  const copy = () => navigator.clipboard.writeText($sharing.code).then(() => (copied = true), () => {})
  const PROBLEMS = {
    expired: 'That code is no longer valid. Make a new one.',
    stopped: 'Your partner stopped sharing.',
    network: 'No home network or virtual network was found on this computer.',
    port: 'Another program is using the port. Trying again.',
    unreachable: "Your partner's tracker isn't answering yet. Check that it is open on this run, that you are on the same network, and that Windows was allowed to let it through."
  }
</script>

<div class="box">
  <h2>Share details with your partner</h2>
  {#if $sharing.state === 'connected'}
    <p><span class="dot bg-green-400" />Connected. You both see each other's abilities, IVs, EVs and moves in the Box.</p>
    <div><Button rounded on:click={() => stopSharing($activeGame)}>Stop sharing</Button></div>
  {:else if $sharing.code}
    <p>Send this code to your partner. It works once, for ten minutes.</p>
    <p class="flex flex-wrap items-center gap-2"><code>{$sharing.code}</code> <Button rounded on:click={copy}>{copied ? 'Copied' : 'Copy'}</Button></p>
    <p class="note">If Windows asks, allow the tracker on private networks.</p>
    <div><Button rounded on:click={() => stopSharing($activeGame)}>Cancel</Button></div>
  {:else if $sharing.state === 'waiting'}
    <p><span class="dot bg-orange-400" />{$sharing.paired ? 'Waiting for your partner to open their tracker.' : "Connecting to your partner's tracker."}</p>
    {#if $sharing.problem}<p class="note">{PROBLEMS[$sharing.problem]}</p>{/if}
    <div><Button rounded on:click={() => stopSharing($activeGame)}>{$sharing.paired ? 'Stop sharing' : 'Cancel'}</Button></div>
  {:else}
    <p>
      Optional. If you both agree, your trackers connect directly and show each other the Pokémon of this run with their abilities, IVs, EVs and moves.
      You need the same Wi-Fi or virtual network, as in Tetherwalk. Your partner needs this app too.
    </p>
    {#if $sharing.problem}<p class="note">{PROBLEMS[$sharing.problem]}</p>{/if}
    <div class="flex flex-wrap items-center gap-2">
      <Button rounded on:click={make}>Make a code</Button>
      <span>or</span>
      <input name="share-code" placeholder="Paste your partner's code" bind:value={entry} on:input={() => (wrong = false)} />
      <Button rounded disabled={!entry.trim()} on:click={join}>Connect</Button>
    </div>
    {#if wrong}<p class="text-red-500">That isn't a code from the tracker. Copy the whole code, starting with NUZ-.</p>{/if}
  {/if}
</div>

<style lang="postcss">
  .box { @apply flex flex-col gap-y-2 rounded-lg border-2 border-gray-200 px-4 py-3 dark:border-gray-600; }
  h2 { @apply text-lg font-bold; }
  .dot { @apply mr-2 inline-block h-2 w-2 rounded-full; }
  .note { @apply text-xs text-gray-500 dark:text-gray-400; }
  code { @apply break-all rounded bg-gray-200 px-2 py-1 dark:bg-gray-700; }
  input { @apply h-10 w-64 max-w-full rounded-lg border-2 border-gray-200 px-2 dark:border-gray-600; background-color: var(--input-bg); }
</style>
