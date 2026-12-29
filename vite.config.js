import path from 'node:path'
import { sveltekit } from '@sveltejs/kit/vite'
import { plugin as markdown } from 'vite-plugin-markdown'

export default {
  plugins: [markdown({ mode: ['html'] }), sveltekit()],
  resolve: {
    alias: {
      $docs: path.resolve('./src/docs'),
      $c: path.resolve('./src/lib/components'),
      $utils: path.resolve('./src/lib/utils'),
      $data: path.resolve('./src/lib/data'),
      $store: path.resolve('./src/lib/store.js'),
      $icons: path.resolve('./src/lib/components/icons/IconSet.ts')
    }
  },
  build: { target: ['es2020'] }
}
