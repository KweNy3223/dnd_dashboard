import { dialog, ipcMain } from 'electron';
import { open, rename, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

const MAX_FILE_BYTES = 16 * 1024 * 1024;
const FILE_TYPES = {
  scene: { name: 'JSON', extension: 'json', defaultPath: 'dnd_scene.json' },
  note: { name: 'Text', extension: 'txt', defaultPath: 'dnd_note.txt' },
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

  ipcMain.handle('workspace:open', async (event, kind) => {
    if (!trusted(event)) return { error: 'fileReadFailed' };
    try {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        ...getOptions(kind), properties: ['openFile'],
      });
      if (canceled) return null;
      const file = await open(filePaths[0], 'r');
      try {
        const stats = await file.stat();
        if (!stats.isFile() || stats.size > MAX_FILE_BYTES) return { error: 'fileTooLarge' };
        const buffer = Buffer.alloc(stats.size + 1);
        const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
        if (bytesRead !== stats.size) return { error: 'fileReadFailed' };
        return { text: new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytesRead)) };
      } finally {
        await file.close();
      }
    } catch {
      return { error: 'fileReadFailed' };
    }
  });

  ipcMain.handle('workspace:save', async (event, kind, text) => {
    if (!trusted(event) || typeof text !== 'string') return { error: 'fileWriteFailed' };
    if (Buffer.byteLength(text) > MAX_FILE_BYTES) return { error: 'fileTooLarge' };
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(win, getOptions(kind));
      if (canceled) return null;
      const temporaryPath = join(dirname(filePath), `.dnd-${randomUUID()}.tmp`);
      try {
        await writeFile(temporaryPath, text, { encoding: 'utf8', flag: 'wx', flush: true });
        await rename(temporaryPath, filePath);
      } finally {
        await rm(temporaryPath, { force: true });
      }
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
  });
}
