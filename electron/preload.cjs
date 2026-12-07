const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('humanChart', {
  load: () => ipcRenderer.invoke('network:load'),
  save: data => ipcRenderer.invoke('network:save', data),
  exportBackup: data => ipcRenderer.invoke('network:export', data),
  importBackup: () => ipcRenderer.invoke('network:import'),
});
