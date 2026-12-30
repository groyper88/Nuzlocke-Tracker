// Builds the app into desktop/dist. Run after `BASE_PATH=/Nuzlocke-Tracker npm run build` in the main folder.
// Usage: node package.mjs [win32 | linux | darwin]. The Mac app is one for Intel and Apple Macs, and can only be made on a Mac.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { packager } from '@electron/packager'
const here = import.meta.dirname, platform = process.argv[2] || 'win32', NAME = 'Nuzlocke Tracker'
fs.rmSync(path.join(here, 'site'), { recursive: true, force: true })
fs.cpSync(path.join(here, '..', 'build'), path.join(here, 'site'), { recursive: true })
const [out] = await packager({
  dir: here, out: path.join(here, 'dist'), overwrite: true, platform, arch: platform === 'darwin' ? 'universal' : 'x64',
  name: NAME, executableName: platform === 'linux' ? 'nuzlocke-tracker-app' : NAME, icon: path.join(here, platform === 'darwin' ? 'icon.icns' : 'icon.ico'),
  asar: { unpack: '**/lua51.dll' }, prune: true, electronLanguages: ['en-US', 'en'],
  appBundleId: 'io.github.groyper88.nuzlocke-tracker', appCategoryType: 'public.app-category.games',
  extendInfo: { NSLocalNetworkUsageDescription: 'Only for soul-link runs: connects to your partner\'s tracker when you both agree.' },
  ignore: [/^\/(test|dist|readme)($|\/)/, /^\/(package|latest)\.mjs$/, /^\/package-lock\.json$/, /^\/nuzlocke-tracker\.sh$/, /^\/icon\.icns$/, /^\/\.gitignore$/]
})
// Next to the program: how to start it, and the tracker's own licenses (LICENSE there is Electron's)
const text = fs.readFileSync(path.join(here, 'readme', { win32: 'windows', linux: 'linux', darwin: 'mac' }[platform] + '.txt'), 'utf8')
fs.writeFileSync(path.join(out, 'READ ME FIRST.txt'), platform === 'win32' ? text.replace(/\r?\n/g, '\r\n') : text)
fs.copyFileSync(path.join(here, 'site', 'license.txt'), path.join(out, `LICENSE ${NAME}.txt`))
if (platform === 'linux') {
  fs.copyFileSync(path.join(here, 'icon.png'), path.join(out, 'icon.png'))
  fs.copyFileSync(path.join(here, 'nuzlocke-tracker.sh'), path.join(out, 'nuzlocke-tracker'))
  fs.chmodSync(path.join(out, 'nuzlocke-tracker'), 0o755)
}
if (platform === 'darwin') {
  // Not a developer's signature, but without any the app does not start on Apple chips
  const bundle = path.join(out, NAME + '.app')
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', bundle], { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--deep', '--strict', bundle], { stdio: 'inherit' })
  fs.symlinkSync('/Applications', path.join(out, 'Applications'))
}
// No space on Linux: Chromium cannot start its sandbox helper from a path with one
const final = path.join(here, 'dist', platform === 'linux' ? 'nuzlocke-tracker' : NAME)
fs.rmSync(final, { recursive: true, force: true })
fs.renameSync(out, final)
console.log(final)
