// What the tracker's pages can reach: the link file's text (for Insurgence also the save file's), the button that opens the setup window, Tetherwalk's feed
// and save files on this computer, and the connection to a soul-link partner (share.cjs). Nothing else.
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('nuzlockeDesktop', {
  version: 2, // 2: read() knows Pokemon Insurgence
  update: true, // this app updates itself (main.cjs)
  read: (game) => ipcRenderer.invoke('link:read', game),
  setup: () => ipcRenderer.send('link:setup'),
  tetherwalk: (port) => ipcRenderer.invoke('tetherwalk:read', port),
  tetherwalkSaves: (have) => ipcRenderer.invoke('tetherwalk:saves', have),
  share: {
    create: (run) => ipcRenderer.invoke('share:create', run),
    join: (run, code) => ipcRenderer.invoke('share:join', run, code),
    open: (run) => ipcRenderer.invoke('share:open', run),
    send: (run, text) => ipcRenderer.invoke('share:send', run, text),
    state: (run, after) => ipcRenderer.invoke('share:state', run, after),
    stop: (run) => ipcRenderer.invoke('share:stop', run)
  }
})
