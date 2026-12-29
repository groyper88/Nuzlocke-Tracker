import preprocess from 'svelte-preprocess'
import adapter from '@sveltejs/adapter-static'

export default {
  kit: {
    // A plain folder of files: any static host works, and nothing the player enters leaves their browser.
    adapter: adapter({ fallback: '404.html' }),
    prerender: { handleHttpError: 'warn', handleMissingId: 'ignore' }
  },
  preprocess: [preprocess({ postcss: true })]
}
