// Nuzlocke Tracker for the desktop: the website in its own window, plus the one thing a website cannot do,
// which is to set up the emulators and read the link file without asking for it.
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const E = require('./emulators.cjs')
const I = require('./insurgence.cjs')
const { readTetherwalk } = require('./tetherwalk.cjs')
const { readSaves } = require('./tether-saves.cjs')
const { createShare } = require('./share.cjs')
const U = require('./update.cjs')

const SITE = 'https://groyper88.github.io/Nuzlocke-Tracker'
const LOCAL = path.join(__dirname, 'site')
const DLL = path.join(__dirname, 'lua', 'lua51.dll').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep)

if (!app.requestSingleInstanceLock()) app.quit()
let win, setup, offline = process.argv.includes('--offline')

// Settings: which emulators the player connected -----------------------------
const settingsFile = () => path.join(app.getPath('userData'), 'emulators.json')
const load = () => { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) } catch { return { asked: false, emulators: [] } } }
const store = (s) => fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2))
const home = () => E.linkHome(app.getPath('userData'), process.env.ProgramData || app.getPath('userData'))
const appData = () => app.getPath('appData')
const ours = (url) => url === SITE || url?.startsWith(SITE + '/')

// The tracker: the published site, or the copy inside this app when there is no internet.
// Both answer at the same address, so the player's runs are the same either way.
function serveLocal() {
  offline = true
  if (protocol.isProtocolHandled('https')) return
  protocol.handle('https', async (req) => {
    if (!ours(req.url.split(/[?#]/)[0])) return net.fetch(req, { bypassCustomProtocolHandlers: true })
    const rel = decodeURIComponent(new URL(req.url).pathname).slice(new URL(SITE).pathname.length)
    const base = path.join(LOCAL, rel)
    if (base !== LOCAL && !base.startsWith(LOCAL + path.sep)) return new Response('', { status: 404 })
    for (const f of [base, base + '.html', path.join(base, 'index.html')])
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { headers: { 'content-type': type(f) } })
    return new Response(fs.readFileSync(path.join(LOCAL, '404.html')), { status: 404, headers: { 'content-type': 'text/html' } })
  })
}
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', webmanifest: 'application/manifest+json', mp3: 'audio/mpeg', ogg: 'audio/ogg' }
const type = (f) => TYPES[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'
const online = async () => {
  try { return (await net.fetch(SITE + '/', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000) })).ok } catch { return false }
}

/** The script comes from the same place as the page, so the two always understand each other. */
async function siteScript(file, start) {
  if (!offline) {
    try {
      const r = await net.fetch(SITE + '/' + file, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
      const t = await r.text()
      if (r.ok && t.startsWith(start)) return t
    } catch {}
  }
  return fs.readFileSync(path.join(LOCAL, ...file.split('/')), 'utf8')
}
let insurgenceScript = null
async function updateScript() {
  const [lua, rb] = await Promise.all([siteScript('lua/nuzlocke-link.lua', '-- Nuzlocke Tracker live link'), siteScript('rgss/nuzlocke-link.rb', '# Nuzlocke Tracker live link')])
  insurgenceScript = rb
  E.installScript(home(), lua)
}

// Emulators ------------------------------------------------------------------
// A Mac asks the player before an app may look into Downloads, Desktop or Documents, so there only the places for programs are searched
const ICON = path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png')
const HOME = app.getPath('home')
const PLACES = {
  darwin: ['/Applications', path.join(HOME, 'Applications')],
  linux: ['/usr/bin', '/usr/local/bin', '/usr/games', '/var/lib/flatpak/exports/bin', path.join(HOME, '.local', 'share', 'flatpak', 'exports', 'bin'), path.join(HOME, '.local', 'bin'), path.join(HOME, 'Applications'), path.join(HOME, 'Games')]
}
const searchIn = () => (process.platform === 'darwin' ? [] : ['downloads', 'desktop', 'documents']).map((d) => { try { return app.getPath(d) } catch { return null } })
  .concat(PLACES[process.platform] || [], process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'))
const linked = (exe) => {
  const check = { desmume: E.isDesmumeLinked, mgba: E.isMgbaLinked, azahar: E.isAzaharLinked }[E.kindOf(path.basename(exe))]
  try { return check(exe, appData()) } catch { return false }
}
let extra = []
const INSURGENCE = 'insurgence' // no emulator and no program to find, so its name stands in for the path
const remember = (exe) => { const s = load(); s.emulators = [...new Set([...s.emulators, exe])]; store(s) }
function list() {
  const known = load().emulators.concat(extra).filter((f) => fs.existsSync(f))
  const all = [...new Map([...known, ...E.find(searchIn())].map((f) => [f.toLowerCase(), f])).values()]
  const emulators = all.map((exe) => {
    const kind = E.kindOf(path.basename(exe))
    return { exe, kind, linked: linked(exe), old: kind === 'mgba' && !E.canAutorun(exe) }
  })
  const linkedInsurgence = load().emulators.includes(INSURGENCE)
  return I.present() || linkedInsurgence ? [...emulators, { exe: INSURGENCE, kind: INSURGENCE, linked: linkedInsurgence, old: false }] : emulators
}
function connect(exe) {
  if (exe === INSURGENCE) { const r = I.link(insurgenceScript); remember(exe); return r }
  const kind = E.kindOf(path.basename(exe)), script = E.scriptFor(home(), kind)
  const r = kind === 'desmume' ? E.linkDesmume(exe, script, DLL) : kind === 'mgba' ? E.linkMgba(exe, script, appData()) : E.setAzahar(exe, appData(), true)
  if (!r.old && !r.running) remember(exe)
  return r
}
function disconnect(exe) {
  const kind = E.kindOf(path.basename(exe))
  if (exe === INSURGENCE) I.unlink()
  else if (kind === 'azahar') { const r = E.setAzahar(exe, appData(), false); if (r.running) return r }
  else if (kind === 'desmume') E.unlinkDesmume(exe)
  else E.unlinkMgba(exe, appData())
  const s = load(); s.emulators = s.emulators.filter((e) => e !== exe); store(s)
}
/** 3DS games: the helper waits for Azahar and reads it. It runs inside the app, so it always comes from the app itself, never from the site. */
async function startHelper() {
  const dir = path.dirname(E.scriptFor(home(), 'azahar'))
  fs.mkdirSync(dir, { recursive: true })
  const { start } = await import(pathToFileURL(path.join(LOCAL, '3ds', 'nuzlocke-link-3ds.mjs')).href)
  start({ dir, say: () => {} })
}
let told = false
function tellRepaired() {
  if (told || !win) return
  told = true
  dialog.showMessageBox(win, {
    type: 'info', title: 'mGBA is connected again', message: 'mGBA had lost its connection to the tracker. It is repaired now.',
    detail: 'If mGBA is open, save in your game, then close mGBA and open it again.\n\nThis happens when an older mGBA is opened on this computer, because both versions share their settings. Always use the newer one.'
  }).catch(() => {})
}
/** A game the player opens for the first time gets its starter file within seconds, ready for the next time it opens. */
function refresh() {
  for (const exe of load().emulators) {
    // It gets a folder of its own when the player starts version 2 for the first time
    if (exe === INSURGENCE && insurgenceScript) { try { if (!I.isLinked()) I.link(insurgenceScript) } catch (e) { console.error(e.message) } continue }
    if (E.kindOf(path.basename(exe)) === 'mgba') { try { if (fs.existsSync(exe) && E.repairMgba(exe, E.scriptFor(home(), 'mgba'), appData())) tellRepaired() } catch (e) { console.error(e.message) } continue }
    if (E.kindOf(path.basename(exe)) !== 'desmume' || !fs.existsSync(exe) || !linked(exe)) continue
    try { E.refreshDesmume(exe, E.scriptFor(home(), 'desmume')) } catch (e) { console.error(e.message) }
  }
}

// Windows --------------------------------------------------------------------
const outside = (url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url) }
const web = { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
function openMain() {
  win = new BrowserWindow({
    width: 1360, height: 900, minWidth: 420, title: 'Nuzlocke Tracker', icon: ICON, backgroundColor: '#ffffff',
    webPreferences: { ...web, preload: path.join(__dirname, 'preload.cjs'), backgroundThrottling: false }
  })
  win.webContents.setWindowOpenHandler(({ url }) => { if (ours(url)) win.loadURL(url); else outside(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (e) => { if (!ours(e.url)) { e.preventDefault(); outside(e.url) } })
  // The internet went away while the app was open
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (isMain && code !== -3 && !offline && ours(url)) { serveLocal(); win.loadURL(url) }
  })
  win.on('closed', () => { win = null; setup?.close() })
  win.loadURL(SITE + '/')
}
function openSetup() {
  if (setup) return setup.focus()
  setup = new BrowserWindow({
    parent: win, width: 640, height: 520, title: 'Connect your game', icon: ICON, autoHideMenuBar: true, backgroundColor: '#1f2937',
    webPreferences: { ...web, preload: path.join(__dirname, 'setup-preload.cjs') }
  })
  setup.setMenu(null)
  setup.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' } })
  setup.webContents.on('will-navigate', (e) => e.preventDefault())
  setup.on('closed', () => { setup = null })
  setup.loadFile(path.join(__dirname, 'setup.html'))
}

// Only the tracker's own pages and the setup window may ask for anything
const fromSite = (e) => ours(e.senderFrame?.url.split(/[?#]/)[0])
const fromSetup = (e) => setup && e.sender === setup.webContents
const known = (exe) => { if (!list().some((x) => x.exe === exe)) throw new Error('Unknown emulator'); return exe }
ipcMain.handle('link:read', (e, game) => (fromSite(e) ? (game === INSURGENCE ? I.current() : E.current(home())) : null))
ipcMain.handle('tetherwalk:read', (e, port) => (fromSite(e) ? readTetherwalk(port) : null))
ipcMain.handle('tetherwalk:saves', (e, have) => (fromSite(e) ? readSaves(have) : []))
let sharing
const share = () => (sharing ??= createShare({
  file: path.join(app.getPath('userData'), 'soul-share.json'),
  ...(!app.isPackaged && process.env.TEST_ADDRESS ? { ok: (ip) => ip === process.env.TEST_ADDRESS } : {}) // tests on machines without a home network
}))
for (const call of ['create', 'join', 'open', 'send', 'state', 'stop']) ipcMain.handle('share:' + call, (e, run, arg) => (fromSite(e) ? share()[call](run, arg) : null))
ipcMain.on('link:setup', (e) => { if (fromSite(e)) openSetup() })
ipcMain.handle('setup:list', (e) => (fromSetup(e) ? list() : []))
ipcMain.handle('setup:connect', (e, exe) => fromSetup(e) && connect(known(exe)))
ipcMain.handle('setup:disconnect', (e, exe) => fromSetup(e) && disconnect(known(exe)))
ipcMain.handle('setup:start', (e, exe) => {
  if (!fromSetup(e)) return
  const [program, args] = E.opener(known(exe))
  return new Promise((ok, no) => {
    const p = spawn(program, args, { cwd: path.dirname(exe), detached: true, stdio: 'ignore' })
    p.on('error', () => no(new Error(program === 'wine' ? 'Install Wine first. It runs the Windows DeSmuME.' : 'It could not be started. Open it yourself.')))
    p.on('spawn', () => { p.unref(); ok() })
  })
})
ipcMain.handle('setup:choose', async (e) => {
  if (!fromSetup(e)) return
  const r = await dialog.showOpenDialog(setup, { title: 'Choose DeSmuME, mGBA or Azahar', properties: ['openFile'], ...(process.platform === 'linux' ? {} : { filters: [{ name: 'Programs', extensions: ['exe', 'app'] }] }) })
  const exe = r.filePaths[0]
  if (!exe) return
  if (!E.kindOf(path.basename(exe))) throw new Error('That is not DeSmuME, mGBA or Azahar.')
  extra.push(exe)
})

// Updates --------------------------------------------------------------------
const spot = () => U.places(app.getPath('exe'), app.getPath('userData'))
// Tests bring their own newer version, from this computer only
const updates = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.NUZLOCKE_TEST_UPDATES || '') ? process.env.NUZLOCKE_TEST_UPDATES : SITE
const fetchUpdate = (url, o) => net.fetch(url, { ...o, bypassCustomProtocolHandlers: true })
let updating = false, later = null
/** Asks once per start and version; from the menu always. */
async function checkUpdate(byHand = false) {
  if (updating || !win || (!app.isPackaged && !byHand)) return
  updating = true
  const say = (type, message, detail, buttons = ['OK']) => dialog.showMessageBox(win, { type, message, detail, buttons, defaultId: 0, cancelId: buttons.length - 1, noLink: true })
  const page = () => shell.openExternal(SITE + '/')
  try {
    let latest
    try { latest = await U.newest(updates, app.getVersion(), fetchUpdate) } catch (e) { if (byHand) await say('info', 'The website did not answer.', 'Check your internet connection and try again.'); return }
    if (!latest) { if (byHand) await say('info', 'You have the newest version.', `Version ${app.getVersion()}`); return }
    if (!byHand && later === latest.version) return
    const size = Math.round(latest.size / 1e6)
    if (!U.canReplace(spot())) {
      const hint = process.platform === 'darwin' ? 'Move the app into Applications, and it can update itself from there.' : 'This app is in a folder that it may not change, so it cannot update itself there.'
      if ((await say('question', `Version ${latest.version} is out.`, hint + ' You can also download the new version from the website.', ['Open the website', 'Later'])).response === 0) page(); else later = latest.version
      return
    }
    const { response } = await say('question', `Version ${latest.version} is out. Install it now?`, `You have ${app.getVersion()}. The app downloads ${size} MB, closes, and opens again by itself. Your runs stay as they are.`, ['Install now', 'Later'])
    if (response !== 0) { later = latest.version; return }
    try {
      const title = win.getTitle()
      const show = (part) => { if (win) { win.setProgressBar(part); win.setTitle(part < 1 ? `Downloading version ${latest.version}: ${Math.floor(part * 100)}%` : 'Installing, the app opens again in a moment...') } }
      show(0)
      let fresh
      try { fresh = await U.prepare(updates, latest, spot(), fetchUpdate, show) } finally { if (win) { win.setProgressBar(-1); if (!fresh) win.setTitle(title) } }
      U.handOver(fresh, spot(), process.argv.slice(1).filter((a) => !a.startsWith('--update-failed')))
      session.defaultSession.flushStorageData() // the player's runs
      app.quit()
    } catch (e) {
      console.error(e.message); U.clean(spot())
      if (win && (await say('warning', 'The update did not work. Nothing was changed.', e.message, ['Open the website', 'Close'])).response === 0) page()
    }
  } finally { updating = false }
}
const menu = () => Menu.buildFromTemplate([
  { label: 'Tracker', submenu: [
    { label: 'Connect your game...', click: openSetup },
    { label: 'Your runs', click: () => win?.loadURL(SITE + '/saves') },
    { label: 'Open the website', click: () => shell.openExternal(SITE + '/') },
    { label: 'Check for updates...', click: () => checkUpdate(true) },
    { type: 'separator' }, { role: 'quit' }
  ] },
  { role: 'editMenu' },
  { label: 'View', submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }] }
])

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
app.on('window-all-closed', () => app.quit())
app.whenReady().then(async () => {
  Menu.setApplicationMenu(menu())
  session.defaultSession.setPermissionRequestHandler((wc, what, done) => done(what === 'clipboard-sanitized-write' && wc === win?.webContents))
  if (offline || !(await online())) serveLocal()
  await updateScript().catch((e) => console.error(e.message))
  if (insurgenceScript && load().emulators.includes(INSURGENCE)) try { I.link(insurgenceScript) } catch (e) { console.error(e.message) }
  startHelper().catch((e) => console.error(e.message))
  openMain()
  refresh()
  setInterval(refresh, 5000)
  const s = load()
  const failed = process.argv.find((a) => a.startsWith('--update-failed='))
  if (failed) dialog.showMessageBox(win, { type: 'warning', message: 'The update did not work, so the old version is back.', detail: `Reason: ${failed.slice(16)}. You can download the new version from the website instead.`, buttons: ['OK'] })
  else setTimeout(async () => {
    // What the last update left behind. Its helper may need a moment to close.
    for (let i = 0; app.isPackaged && !updating && !U.clean(spot()) && i < 20; i++) await new Promise((r) => setTimeout(r, 1000))
    checkUpdate()
  }, 5000)
  setInterval(() => checkUpdate(), 6 * 3600e3)
  if (!s.asked) { store({ ...s, asked: true }); win.webContents.once('did-finish-load', openSetup) }
})
