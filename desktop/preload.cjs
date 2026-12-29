// What the tracker's pages can reach: the link file's text, and the button that opens the setup window. Nothing else.
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('nuzlockeDesktop', {
  version: 1,
  read: () => ipcRenderer.invoke('link:read'),
  setup: () => ipcRenderer.send('link:setup')
})
