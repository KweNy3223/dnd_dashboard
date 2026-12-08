import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyLayout, captureLayout, switchScene } from '../src/renderer/workspace/campaigns.mjs';
import { emptyWorkspace, parseScene } from '../src/renderer/workspace/scene.mjs';
import { matchTerms, shortcutFromEvent, validShortcut } from '../src/renderer/workspace/shortcuts.mjs';
import { adjustTimer, DEFAULT_TIMER, timeRemaining, toggleTimer } from '../src/renderer/workspace/timer.mjs';
import { dragCardPosition, visibleLayout } from '../src/renderer/workspace/boardLayout.mjs';

const notes = { id: 1, type: 'notes', data: { text: 'Personal notes', layout: { x: 50, y: 80 } } };
const sceneNotes = { id: 2, type: 'notes', data: { text: 'Scene notes', layout: { x: 0, y: 20 } } };

test('switching scenes saves the outgoing board and restores the personal board', () => {
  const workspace = emptyWorkspace();
  workspace.modules = [notes];
  workspace.campaigns = [{
    id: 'campaign', name: 'The North', journal: [],
    scenes: [{ id: 'first', name: 'Crossroads', modules: [], attachments: [] }],
  }];
  const active = switchScene(workspace, { campaignId: 'campaign', sceneId: 'first' });
  assert.deepEqual(active.modules, []);
  const standalone = switchScene({ ...active, modules: [sceneNotes] }, null);
  assert.deepEqual(standalone.modules, [notes]);
  assert.deepEqual(standalone.campaigns[0].scenes[0].modules, [sceneNotes]);
  assert.deepEqual(parseScene(JSON.stringify(standalone)), standalone);
  const broken = { ...active, activeScene: { ...active.activeScene, sceneId: 'unknown' } };
  assert.throws(() => parseScene(JSON.stringify(broken)), { code: 'invalidScene' });
});

test('layout presets change placement and preserve board content and extra modules', () => {
  const dice = { id: 3, type: 'dice', data: {} };
  const slots = captureLayout([sceneNotes, dice]);
  const create = type => ({ id: 4, type, data: {} });
  const extras = [{ id: 5, type: 'timer', data: {} }];
  const [applied, added, ...remaining] = applyLayout([notes, ...extras], slots, create);
  assert.equal(applied.data.text, 'Personal notes');
  assert.deepEqual(applied.data.layout, { x: 0, y: 20, width: 350, height: 350 });
  assert.equal(added.type, 'dice');
  assert.deepEqual(remaining, extras);
});

test('timer uses elapsed time across navigation and does not drift while paused', () => {
  const running = toggleTimer(DEFAULT_TIMER, 1000);
  assert.equal(timeRemaining(running, 6000), 295000);
  const paused = toggleTimer(running, 6000);
  assert.equal(timeRemaining(paused, 300000), 295000);
  const adjusted = adjustTimer(paused, -300000, 9000);
  assert.equal(timeRemaining(adjusted, 9000), 0);
  assert.equal(toggleTimer(adjusted, 9000), adjusted);
});

test('shortcuts use physical keys and search handles case, spaces and ё', () => {
  assert.equal(shortcutFromEvent({ code: 'KeyK', ctrlKey: true }), 'Ctrl+KeyK');
  assert.equal(shortcutFromEvent({ code: 'KeyK', altKey: true, ctrlKey: true, getModifierState: () => true }), null);
  assert.equal(validShortcut('Alt+Ctrl+KeyK'), false);
  assert.equal(validShortcut(null), true);
  assert.equal(matchTerms('  еж  сЕвер ', 'Ёж', 'Северный'), true);
  assert.equal(matchTerms('castle', 'Dungeon'), false);
  const duplicate = emptyWorkspace();
  duplicate.shortcuts.timer = duplicate.shortcuts.roll;
  assert.throws(() => parseScene(JSON.stringify(duplicate)), { code: 'invalidScene' });
});

test('a saved module fits the current viewport without changing its saved dimensions', () => {
  const saved = { x: 1100, y: 710, width: '420px', height: '500px' };
  const fit = visibleLayout('notes', saved, { width: 820, height: 480 }, false);
  assert.deepEqual(fit, { x: 400, y: 0, width: 420, height: 480, minWidth: 250, minHeight: 150 });
  assert.equal(saved.y, 710);
});

test('dragging clamps to the board and optionally snaps movement to the grid', () => {
  const start = { x: 40, y: 40 };
  assert.deepEqual(dragCardPosition(start, 90, 45, { x: 500, y: 300 }, 1), { x: 130, y: 85 });
  assert.deepEqual(dragCardPosition(start, 122, 72, { x: 500, y: 300 }, 50), { x: 140, y: 90 });
  assert.deepEqual(dragCardPosition(start, -60, 350, { x: 500, y: 300 }, 1), { x: 0, y: 300 });
});

test('version 1 backups migrate to the current campaign and shortcut schema', () => {
  const { campaigns, activeScene, standaloneModules, layouts, shortcuts, ...previous } = emptyWorkspace();
  const decoded = parseScene(JSON.stringify({ ...previous, version: 1, modules: [notes] }));
  assert.deepEqual(decoded.modules, [notes]);
  assert.equal(decoded.version, emptyWorkspace().version);
  assert.deepEqual(decoded.shortcuts, shortcuts);
  assert.deepEqual(decoded.campaigns, []);
});
