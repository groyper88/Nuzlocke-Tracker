// What the tracker's pages can reach: the link file's text, the button that opens the setup window, and Tetherwalk's feed on this computer. Nothing else.
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('nuzlockeDesktop', {
  version: 1,
  read: () => ipcRenderer.invoke('link:read'),
  setup: () => ipcRenderer.send('link:setup'),
  tetherwalk: (port) => ipcRenderer.invoke('tetherwalk:read', port)
})
