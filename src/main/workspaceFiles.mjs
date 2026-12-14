import { app, dialog, ipcMain } from 'electron';
import { join } from 'node:path';
import { existsSync, writeFileSync, rmSync } from 'node:fs';
import { backups, getBackup, MAX_NOTE_BYTES, MAX_WORKSPACE_BYTES, readTextFile, readWorkspaceFile, writeTextFile, writeWorkspaceFile } from './workspaceStore.mjs';

const FILE_TYPES = {
  scene: { name: 'JSON', extension: 'json', defaultPath: 'dnd_scene.json', limit: MAX_WORKSPACE_BYTES },
  note: { name: 'Text', extension: 'txt', defaultPath: 'dnd_note.txt', limit: MAX_NOTE_BYTES },
};

function getOptions(kind) {
  if (!Object.hasOwn(FILE_TYPES, kind)) throw new Error('Unsupported file type');
  const { name, extension, defaultPath } = FILE_TYPES[kind];
  return { defaultPath, filters: [{ name, extensions: [extension] }] };
}

export function registerWorkspaceFiles(win, rendererUrl) {
  const matchesRenderer = url => url.split('#')[0] === rendererUrl.split('#')[0];
  const trusted = event => event.sender === win.webContents &&
    event.senderFrame === win.webContents.mainFrame && matchesRenderer(event.senderFrame.url);
  const workspacePath = join(app.getPath('userData'), 'workspace.json');
  const marker = join(app.getPath('userData'), 'workspace-open.lock');
  const interrupted = existsSync(marker);
  try { writeFileSync(marker, 'open'); } catch {}
  ipcMain.handle('workspace:backups', async event => trusted(event) ? backups(workspacePath) : []);
  ipcMain.handle('workspace:backup', async (event,name) => trusted(event) ? getBackup(workspacePath,name) : null);
  let write = Promise.resolve();
  let closeRequested = false;
  let rendererReady = false;
  let closing = false;

  ipcMain.handle('workspace:read', async event => {
    if (!trusted(event)) return { error: 'readFailed' };
    await write;
    return { file: await readWorkspaceFile(workspacePath), interrupted };
  });
  ipcMain.handle('workspace:write', (event, workspace, force) => {
    if (!trusted(event) || workspace?.format !== 'dnd-dashboard-workspace') return { error: 'writeFailed' };
    write = write.then(() => writeWorkspaceFile(workspacePath, workspace, force === true));
    return write;
  });

  function ready(event) {
    if (trusted(event)) rendererReady = true;
  }

  function closeResponse(event, allow) {
    if (!trusted(event) || !closeRequested) return;
    closeRequested = false;
    if (allow !== true) return;
    try { rmSync(marker,{force:true}); } catch {}
    closing = true;
    win.close();
  }

  function theme(event, dark, classic) {
    if (!trusted(event) || process.platform !== 'win32' || typeof dark !== 'boolean') return;
    try {
      // Let the actual header (including dimmed modal backdrops) show through.
      win.setTitleBarOverlay({
        color: classic ? (dark ? '#11121400' : '#e3e5e800') : (dark ? '#14191e00' : '#ffffff00'),
        symbolColor: classic ? (dark ? '#dbdee1' : '#313338') : (dark ? '#f4eee3' : '#243932'),
        height: 60,
      });
    } catch { /* Standard framed windows do not have an overlay. */ }
  }
  ipcMain.on('workspace:theme',theme);
  ipcMain.on('workspace:ready', ready);
  ipcMain.on('workspace:close-response', closeResponse);
  // HashRouter changes the fragment without unloading the renderer or re-registering its close listener.
  win.webContents.on('did-start-navigation', ({isMainFrame,isSameDocument}) => {
    if (isMainFrame && !isSameDocument) {
      rendererReady = false;
      closeRequested = false;
    }
  });
  win.webContents.on('render-process-gone', () => {
    rendererReady = false;
    closeRequested = false;
  });
  win.on('close', event => {
    if (closing || !rendererReady) return;
    event.preventDefault();
    if (closeRequested) return;
    closeRequested = true;
    win.webContents.send('workspace:close-request');
  });

  ipcMain.handle('workspace:open', async (event, kind) => {
    if (!trusted(event)) return { error: 'fileReadFailed' };
    try {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        ...getOptions(kind), properties: ['openFile'],
      });
      if (canceled) return null;
      return await readTextFile(filePaths[0], FILE_TYPES[kind].limit);
    } catch {
      return { error: 'fileReadFailed' };
    }
  });

  ipcMain.handle('workspace:save', async (event, kind, text) => {
    if (!trusted(event) || typeof text !== 'string') return { error: 'fileWriteFailed' };
    try {
      const options = getOptions(kind);
      if (Buffer.byteLength(text) > FILE_TYPES[kind].limit) return { error: 'fileTooLarge' };
      const { canceled, filePath } = await dialog.showSaveDialog(win, options);
      if (canceled) return null;
      await writeTextFile(filePath, text);
      return { saved: true };
    } catch {
      return { error: 'fileWriteFailed' };
    }
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!matchesRenderer(url)) event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('closed', () => {
    ipcMain.removeHandler('workspace:open');
    ipcMain.removeHandler('workspace:save');
    ipcMain.removeHandler('workspace:read');
    ipcMain.removeHandler('workspace:backups');
    ipcMain.removeHandler('workspace:backup');
    ipcMain.removeHandler('workspace:write');
    ipcMain.off('workspace:theme',theme);
    ipcMain.off('workspace:ready', ready);
    ipcMain.off('workspace:close-response', closeResponse);
  });
}
