import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyWorkspace, parseScene } from '../src/renderer/workspace/scene.mjs';
import { readWorkspace, STORAGE_KEY, writeWorkspace } from '../src/renderer/workspace/storage.mjs';

const legacyScene = [
  { id: 1, name: 'Заметки', data: { text: 'Первая сессия', layout: { x: 0, y: 0 } } },
  { id: 2, name: 'Инициатива', data: { participants: [{ id: 1, name: 'Goblin', init: '', hp: '7' }] } },
];

test('legacy exports migrate to stable keys without dropping module data', () => {
  const { modules } = parseScene(JSON.stringify(legacyScene));
  assert.deepEqual(modules.map(module => module.type), ['notes', 'initiative']);
  assert.deepEqual(modules.map(module => module.data), legacyScene.map(module => module.data));
});

test('versioned backup preserves materials and table preferences', () => {
  const workspace = emptyWorkspace();
  workspace.modules = parseScene(JSON.stringify(legacyScene)).modules;
  workspace.materials.npcs.push({ id: 'hero', fullName: 'Hero' });
  workspace.materials.shops.push({ id: 'shop', name: 'Armory', type: {}, atmosphere_en: 'A roaring hearth' });
  workspace.preferences = { isDarkTheme: false, snapToGrid: true };
  assert.deepEqual(parseScene(JSON.stringify(workspace)), workspace);
});

test('malformed, unsupported, duplicate and invalid entries are rejected', () => {
  assert.throws(() => parseScene('{'), { code: 'invalidJson' });
  assert.throws(() => parseScene(JSON.stringify({ ...emptyWorkspace(), version: 99 })), { code: 'unsupportedVersion' });
  for (const invalid of [
    { modules: [{ id: 1, type: 'initiative', data: { participants: [null] } }] },
    { modules: [{ id: 1, type: 'unknown', data: {} }] },
    { modules: [{ id: 1, type: 'notes', data: {} }, { id: '1', type: 'notes', data: {} }] },
    { materials: { shops: [null] } },
    { materials: { npcs: [{ id: 'hero', fullName: 'Hero', fullName_en: {} }] } },
    { preferences: { snapToGrid: 'false' } },
  ]) {
    assert.throws(() => parseScene(JSON.stringify({ ...emptyWorkspace(), ...invalid })), { code: 'invalidScene' });
  }
});

test('storage recovers valid legacy data and preserves unreadable data for recovery', () => {
  const data = new Map([
    [STORAGE_KEY, 'broken'],
    ['dnd_table_modules', JSON.stringify(legacyScene)],
    ['dnd_saved_npcs', JSON.stringify([{ id: 'hero', fullName: 'Hero' }])],
  ]);
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const { workspace, failed } = readWorkspace(storage);
  assert.equal(failed, true);
  assert.equal(workspace.modules[0].data.text, 'Первая сессия');
  assert.equal(workspace.materials.npcs[0].fullName, 'Hero');
  assert.equal(data.get(STORAGE_KEY), 'broken');
  writeWorkspace(storage, workspace);
  assert.deepEqual(readWorkspace(storage), { workspace, failed: false });
  assert.equal(data.get('dnd_table_modules'), JSON.stringify(legacyScene));
});
