import { readdir, copyFile, stat } from 'node:fs/promises';
import { parseScene, WORKSPACE_FORMAT } from '../renderer/workspace/scene.mjs';
import { randomUUID } from 'node:crypto';
import { open, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const MAX_WORKSPACE_BYTES = 64 * 1024 * 1024;
export const MAX_NOTE_BYTES = 16 * 1024 * 1024;

export async function readTextFile(path, limit) {
  const file = await open(path, 'r');
  try {
    const stats = await file.stat();
    if (!stats.isFile() || stats.size > limit) return { error: 'fileTooLarge' };
    const buffer = Buffer.alloc(stats.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await file.read(buffer, offset, buffer.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset !== stats.size) return { error: 'fileReadFailed' };
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset)) };
  } finally {
    await file.close();
  }
}

export async function writeTextFile(path, text) {
  const temporary = join(dirname(path), `.dnd-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, text, { encoding: 'utf8', flag: 'wx', flush: true });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true }).catch(() => {});
  }
}

export async function readWorkspaceFile(path) {
  try {
    const result = await readTextFile(path, MAX_WORKSPACE_BYTES);
    return result.error ? { error: 'readFailed' } : result;
  } catch (error) {
    return error.code === 'ENOENT' ? null : { error: 'readFailed' };
  }
}

const backupPattern = /^backup-[0-9]+-[a-f0-9-]+[.]json$/;

export async function backups(path) {
  return (await readdir(dirname(path))).filter(name => backupPattern.test(name)).sort().reverse();
}

export async function getBackup(path, name) {
  if (!backupPattern.test(name)) return {error:'readFailed'};
  return readWorkspaceFile(join(dirname(path), name));
}

async function snapshot(path, force) {
  const files = await backups(path);
  if (!force && files.length && Date.now() - Number(files[0].split('-')[1]) < 300000) return;
  try { await stat(path); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
  const old = await readWorkspaceFile(path);
  if (!old?.text && !force) throw Error('Cannot back up current file');
  let valid = false;
  try { valid = parseScene(old.text).format === WORKSPACE_FORMAT; } catch {}
  if (!valid && !force) throw Error('Unreadable workspace');
  const name = (valid ? 'backup-' : 'damaged-') + Date.now() + '-' + randomUUID() + '.json';
  await copyFile(path, join(dirname(path), name));
  if (valid) for (const obsolete of files.slice(19)) await rm(join(dirname(path), obsolete)).catch(() => {});
}

export async function writeWorkspaceFile(path, workspace, force = false) {
  try {
    const text = JSON.stringify(workspace);
    if (Buffer.byteLength(text) > MAX_WORKSPACE_BYTES) return { error: 'storageTooLarge' };
    if (parseScene(text).format !== WORKSPACE_FORMAT) return {error:'writeFailed'};
    await snapshot(path, force);
    await writeTextFile(path, text);
    if ((await readWorkspaceFile(path))?.text !== text) return {error:'writeFailed'};
    return { saved: true };
  } catch (error) {
    return { error: ['ENOSPC', 'EDQUOT'].includes(error.code) ? 'storageFull' : 'writeFailed' };
  }
}
