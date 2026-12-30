const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }
const said = {}
const NAMES = { desmume: 'DeSmuME', mgba: 'mGBA', azahar: 'Azahar' }

const after = (kind, r) => {
  if (r.old) return ''
  if (r.running) return 'Close Azahar first, then try again.'
  if (kind === 'azahar') return 'Ready. This has not been tried with a real 3DS game yet.'
  const lines = [r.restart ? `If ${NAMES[kind]} is open now, close it and open it again.` : 'Already set up.']
  if (kind === 'desmume') {
    if (!r.lua) lines.push('This DeSmuME has no lua51.dll next to it, and it needs one to run scripts.')
    lines.push(r.games.length ? `Ready for ${r.games.length} ${r.games.length === 1 ? 'game' : 'games'}.` : 'Open your game in it once.')
    lines.push('A game from a new folder connects from the second time you open it.')
    if (r.kept.length) lines.push(`Left alone, because you have your own script for it: ${r.kept.join(', ')}.`)
  }
  return lines.join(' ')
}

async function draw() {
  const found = await setup.list(), list = document.getElementById('list')
  list.replaceChildren(...found.map(({ exe, kind, linked, old }) => {
    const act = (label, run, main) => el('button', { textContent: label, className: main ? 'main' : '', onclick: async () => {
      try { said[exe] = (await run()) || '' } catch (e) { said[exe] = e.message.replace(/^Error invoking.*?Error: /, '') }
      draw()
    } })
    const row = el('div', { className: 'row' }, el('b', { textContent: NAMES[kind] }))
    if (linked) row.append(el('span', { className: 'on', textContent: 'Connected' }), act('Start', () => setup.start(exe)), act('Disconnect', async () => (await setup.disconnect(exe))?.running ? after(kind, { running: true }) : ''))
    else if (!old) row.append(act('Connect', async () => after(kind, await setup.connect(exe)), true))
    const item = el('li', {}, row, el('small', { textContent: exe }))
    if (old) item.append(el('small', { className: 'say' }, 'This version cannot load scripts by itself. ', el('a', { href: 'https://mgba.io/downloads.html', target: '_blank', textContent: 'Get mGBA 0.11 or newer' }), ', then come back here.'))
    if (said[exe]) item.append(el('small', { className: 'say', textContent: said[exe] }))
    return item
  }))
  if (!found.length) list.append(el('li', { textContent: (setup.platform === 'darwin' ? 'No mGBA or Azahar found in Applications.' : setup.platform === 'linux' ? 'No mGBA, Azahar or Windows DeSmuME found among your programs, or in Downloads, Desktop, Documents or Games.' : 'No DeSmuME, mGBA or Azahar found in your Downloads, Desktop, Documents or Program Files.') + ' Choose it below.' }))
}
if (setup.platform !== 'win32') Object.assign(document.getElementById('note'), { hidden: false, textContent:
  `DS games: DeSmuME for ${setup.platform === 'darwin' ? 'Mac' : 'Linux'} cannot load scripts, so it can't connect. The Windows version of DeSmuME (64-bit) inside Wine can.` })
document.getElementById('choose').onclick = async () => { try { await setup.choose() } catch (e) { alert(e.message.replace(/^Error invoking.*?Error: /, '')) } draw() }
draw()
