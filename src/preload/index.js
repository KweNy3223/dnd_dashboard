const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dashboardFiles', {
  theme: (dark,classic) => ipcRenderer.send('workspace:theme', dark,classic),
  openScene: () => ipcRenderer.invoke('workspace:open', 'scene'),
  saveScene: text => ipcRenderer.invoke('workspace:save', 'scene', text),
  openNote: () => ipcRenderer.invoke('workspace:open', 'note'),
  saveNote: text => ipcRenderer.invoke('workspace:save', 'note', text),
  readWorkspace: () => ipcRenderer.invoke('workspace:read'),
  backups: () => ipcRenderer.invoke('workspace:backups'),
  backup: name => ipcRenderer.invoke('workspace:backup', name),
  writeWorkspace: (workspace, force) => ipcRenderer.invoke('workspace:write', workspace, force),
  onCloseRequest: callback => {
    const listener = () => callback();
    ipcRenderer.on('workspace:close-request', listener);
    ipcRenderer.send('workspace:ready');
    return () => ipcRenderer.removeListener('workspace:close-request', listener);
  },
  closeResponse: allow => ipcRenderer.send('workspace:close-response', allow),
});
