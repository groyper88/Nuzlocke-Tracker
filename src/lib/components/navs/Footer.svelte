<script>
  import { base } from '$app/paths'
  import { Icon } from '$c/core'
  import { GitHub } from '$icons'
</script>

<footer class={$$restProps.class || ''}>
  <p>
    <a href="https://github.com/groyper88/Nuzlocke-Tracker/issues/new"
       rel=noreferrer target=_blank>
      <button aria-label='Report bugs' title='Report bugs'>
        <Icon inline={true} class='fill-current' icon={GitHub} />
      </button>
    </a>
  </p>


  <span class='mb-2 inline-block'>Based on <a class=underline href='https://github.com/Bassel-T/nuzlocke.app' rel=noreferrer target=_blank>nuzlocke.app</a>, made by <strong>Domtronn</strong> and maintained by <strong>Bassel</strong></span>
  <br />
  Free software: <a class=underline href='https://github.com/groyper88/Nuzlocke-Tracker' rel=noreferrer target=_blank>source code</a>, <a class=underline href='{base}/license.txt' rel=external target=_blank>GPL 3 license</a>.
  <a href='{base}/privacy-policy'>Privacy Policy</a>. <a href='{base}/credit'>Credits</a>.
  <br class='hidden md:block' />
  Pokémon images & names © 1995-2024 Nintendo/Creatures Inc./GAME FREAK inc. TM
</footer>

<!-- svelte-ignore css-unused-selector -->
<style>
  footer { @apply text-center w-full absolute bottom-4 md:bottom-2 sm:my-6 px-4 text-tiny md:text-xs text-gray-500 dark:text-gray-400 leading-3 z-20 h-max; }
  footer > p { @apply flex justify-center text-2xl gap-x-2; }
  footer a,
  footer button { @apply transition-colors; }
  footer button:hover, footer a:hover { @apply text-black }
  :global(.dark) footer button:hover, :global(.dark) footer a:hover { @apply text-white }
  footer button { @apply p-3 }
</style>
