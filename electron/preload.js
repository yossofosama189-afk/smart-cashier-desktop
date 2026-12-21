const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('smartCashierDB', {
  isDesktop: true,
  loadSync: () => ipcRenderer.sendSync('db:load'),
  save: (jsonString) => ipcRenderer.send('db:save', jsonString),
  createBackup: (tag) => ipcRenderer.invoke('db:backup', tag || 'manual'),
  getDataPath: () => ipcRenderer.sendSync('db:path'),
  openDataFolder: () => ipcRenderer.invoke('db:openFolder')
});
