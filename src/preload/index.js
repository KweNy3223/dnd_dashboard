const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dashboardFiles', {
  openScene: () => ipcRenderer.invoke('workspace:open', 'scene'),
  saveScene: text => ipcRenderer.invoke('workspace:save', 'scene', text),
  openNote: () => ipcRenderer.invoke('workspace:open', 'note'),
  saveNote: text => ipcRenderer.invoke('workspace:save', 'note', text),
});
