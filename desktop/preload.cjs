const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('valleyDesktop', {
  systemLanguages: () => ipcRenderer.sendSync('focus:languages'),
  setLanguage: value => ipcRenderer.send('focus:language', value),
  schedule: value => ipcRenderer.send('focus:state', value),
  onEvent: handle => ipcRenderer.on('focus:event', (_event, type, at) => handle(type, at)),
});
