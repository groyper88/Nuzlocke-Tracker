import preprocess from 'svelte-preprocess'
import adapter from '@sveltejs/adapter-static'

export default {
  kit: {
    // A plain folder of files: any static host works, and nothing the player enters leaves their browser.
    adapter: adapter({ fallback: '404.html' }),
    // Empty at the root of a domain; GitHub Pages serves the site from /<repository>
    paths: { base: process.env.BASE_PATH || '', relative: false },
    prerender: { handleHttpError: 'warn', handleMissingId: 'ignore' }
  },
  preprocess: [preprocess({ postcss: true })]
}
