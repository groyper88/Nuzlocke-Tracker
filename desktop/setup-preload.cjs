const { contextBridge, ipcRenderer } = require('electron')
const call = (name) => (exe) => ipcRenderer.invoke('setup:' + name, exe)
contextBridge.exposeInMainWorld('setup', { list: call('list'), connect: call('connect'), disconnect: call('disconnect'), start: call('start'), choose: call('choose') })
