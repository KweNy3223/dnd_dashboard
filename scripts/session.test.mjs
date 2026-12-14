import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyLayout, captureLayout, switchScene } from '../src/renderer/workspace/campaigns.mjs';
import { emptyWorkspace, parseScene } from '../src/renderer/workspace/scene.mjs';
import { matchTerms, shortcutFromEvent, validShortcut } from '../src/renderer/workspace/shortcuts.mjs';
import { formatDuration, parseDuration, adjustTimer, DEFAULT_TIMER, timeRemaining, toggleTimer } from '../src/renderer/workspace/timer.mjs';
import { initialLayout, dragCardPosition, visibleLayout } from '../src/renderer/workspace/boardLayout.mjs';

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

test('adding a floating module preserves existing windows and avoids overlap when space permits', () => {
  const first = {type:'initiative',data:{layout:{x:100,y:100,width:360,height:450}}};
  const existing = structuredClone(first);
  const dice = initialLayout('dice',[first],{width:1280,height:800});
  assert.deepEqual(first,existing);
  assert.ok(dice.x>=460 && dice.x+dice.width<=1280 && dice.y+dice.height<=800);
  const small = initialLayout('notes',[first],{width:300,height:270});
  assert.deepEqual(small,{x:0,y:0,width:300,height:270});
  const slots = JSON.parse(JSON.stringify(captureLayout([{type:'notes',data:{}}])));
  assert.equal(applyLayout([notes],slots)[0].data.layout,undefined);
});

test('classic and fantasy layouts persist independently of the colour mode', () => {
  const workspace = emptyWorkspace();
  for (const interfaceStyle of ['classic', 'fantasy']) {
    for (const isDarkTheme of [true, false]) {
      Object.assign(workspace.preferences, {interfaceStyle,isDarkTheme});
      assert.deepEqual(parseScene(JSON.stringify(workspace)).preferences,workspace.preferences);
    }
  }
  workspace.preferences.interfaceStyle = 'unknown';
  assert.throws(() => parseScene(JSON.stringify(workspace)), {code:'invalidScene'});
});

test('note titles survive export and import without changing older untitled notes', () => {
  const workspace = emptyWorkspace();
  workspace.modules = [notes, { id: 2, type: 'notes', data: {title: 'Тайны перевала', text: 'Ключ от башни'} }];
  assert.deepEqual(parseScene(JSON.stringify(workspace)).modules, workspace.modules);
  workspace.modules[1].data.title = 42;
  assert.throws(() => parseScene(JSON.stringify(workspace)), {code:'invalidScene'});
});

test('resource counters round-trip and reject invalid amounts and duplicate IDs', () => {
  const workspace = emptyWorkspace();
  const counter = {id: 1, name: 'Spell slots', max: 4, value: 0};
  const data = {counters:[counter]};
  workspace.modules = [{id:1,type:'counters',data}];
  assert.deepEqual(parseScene(JSON.stringify(workspace)).modules,workspace.modules);
  for (const patch of [{value:-1},{max:0},{value:5},{value:0.1},{max:10000},{name:123}]) {
    data.counters = [{...counter,...patch}];
    assert.throws(() => parseScene(JSON.stringify(workspace)), {code:'invalidScene'});
  }
  data.counters = [counter,counter];
  assert.throws(() => parseScene(JSON.stringify(workspace)), {code:'invalidScene'});
});

test('timer durations accept minutes or MM:SS up to one day and survive saving', () => {
  for (const [value,ms] of [['1:35',95000],['0:01',1000],['5',300000],['1440:00',86400000]]) {
    assert.equal(parseDuration(value),ms);
    assert.equal(parseDuration(formatDuration(ms)),ms);
  }
  for(const text of ['0','00:00','1:67','-1','1440:01','42x']) assert.equal(parseDuration(text),null);
  const w = emptyWorkspace();
  w.modules = [{id:1,type:'timer',data:{title:'Turn',durationMs:95000,timer:{remainingMs:0,deadline:null}}}];
  const saved = parseScene(JSON.stringify(w)).modules[0].data;
  assert.equal(saved.title,'Turn');
  assert.equal(toggleTimer(saved.timer,5000,saved.durationMs).deadline,100000);
  w.modules[0].data.durationMs = 86400001;
  assert.throws(() => parseScene(JSON.stringify(w)),{code:'invalidScene'});
});
