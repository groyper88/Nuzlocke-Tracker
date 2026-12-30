// Builds the Windows program into desktop/dist. Run after `BASE_PATH=/Nuzlocke-Tracker npm run build` in the main folder.
import fs from 'node:fs'
import path from 'node:path'
import { packager } from '@electron/packager'
const here = import.meta.dirname
fs.rmSync(path.join(here, 'site'), { recursive: true, force: true })
fs.cpSync(path.join(here, '..', 'build'), path.join(here, 'site'), { recursive: true })
const [out] = await packager({
  dir: here, out: path.join(here, 'dist'), overwrite: true, platform: 'win32', arch: 'x64',
  name: 'Nuzlocke Tracker', executableName: 'Nuzlocke Tracker', icon: path.join(here, 'icon.ico'),
  asar: { unpack: '**/lua51.dll' }, prune: true, electronLanguages: ['en-US'],
  ignore: [/^\/(test|dist)($|\/)/, /^\/package\.mjs$/, /^\/package-lock\.json$/, /^\/README-windows\.txt$/, /^\/\.gitignore$/]
})
// Next to the program: how to start it, and the tracker's own licenses (LICENSE there is Electron's)
fs.writeFileSync(path.join(out, 'READ ME FIRST.txt'), fs.readFileSync(path.join(here, 'README-windows.txt'), 'utf8').replace(/\r?\n/g, '\r\n'))
fs.copyFileSync(path.join(here, 'site', 'license.txt'), path.join(out, 'LICENSE Nuzlocke Tracker.txt'))
console.log(out)
