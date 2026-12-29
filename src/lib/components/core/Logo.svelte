<script>
  import { base } from '$app/paths'
  export let logo, alt = '', aspect = '4x4', pixelated = false, role = '', pictureClass = ''
  import { fade } from 'svelte/transition'
  import { Expanded as Games } from '$lib/data/games.js'

  const [width, height] = aspect.split('x')
  // Callers pass either a logo or a game id
  $: file = Games[logo]?.logo || logo
</script>

<picture in:fade class={pictureClass || ''}>
  <source media="(min-width: 640)"
          srcset='{base}/assets/img/logos/{file}-small.webp 2x'
          type='image/webp' />
  <source media="(min-width: 640)"
          srcset='{base}/assets/img/logos/{file}-small.png 2x'
          type='image/png' />
  <source srcset='{base}/assets/img/logos/{file}-small.webp'
          type='image/webp' />


  <img class={$$restProps.class || ''}
       decoding=aysnc

       class:pixelated={pixelated}
       src='{base}/assets/img/logos/{file}-small.png'
       loading="lazy"
       {width}
       {height}
       {alt}
       {role}
       type="image/png"
     />
</picture>

<style lang="postcss">
  img.pixelated {
    image-rendering: pixelated;
  }
</style>
