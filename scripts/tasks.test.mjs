import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTasks, shownTasks } from '../src/renderer/workspace/tasks.mjs';
import { completedTasks } from '../src/renderer/workspace/adventure.mjs';
import { emptyWorkspace, parseScene } from '../src/renderer/workspace/scene.mjs';
import { windowMatches } from '../src/renderer/workspace/windowSearch.mjs';
import { initialLayout } from '../src/renderer/workspace/boardLayout.mjs';
import { switchScene, captureLayout } from '../src/renderer/workspace/campaigns.mjs';

const rows = () => parseTasks(' - [ ] Find map\r\n* [X] Open chest\n  \n3. Guard gate\n• Win').map((item,id) => ({...item,id}));

test('pasting tasks respects plain lines, Markdown and blank items', () => {
  const list = rows();
  assert.deepEqual(list.map(t => t.text), ['Find map','Open chest','Guard gate','Win']);
  assert.deepEqual(list.map(t => t.done), [false,true,false,false]);
  assert.equal(parseTasks('  [ ]  \n\n').length,0);
  assert.equal(parseTasks('1.5 miles')[0].text,'1.5 miles');
});

test('open priorities appear first, retaining original data order', () => {
  const list = rows();
  list[1].important = list[2].important = true;
  const order = filter => shownTasks(list,filter).map(task => task.id);
  assert.deepEqual(order('all'), [2,0,3,1]);
  assert.deepEqual(order('priority'), [2]);
  assert.deepEqual(order('done'), [1]);
  assert.deepEqual(order('open'), [2,0,3]);
  assert.deepEqual(list.map(t => t.id),[0,1,2,3]);
});

test('completed tasks come from the selected scene, avoid duplicates and survive a scene change', () => {
  const w = emptyWorkspace();
  const scene = {id:2,name:'Bridge',attachments:[],modules:[]};
  const target = {campaignId:1,sceneId:2};
  w.campaigns = [{id:1,name:'River',scenes:[scene],journal:[]}];
  const active = switchScene(w,target);
  active.modules = [{id:4,type:'tasks',data:{tasks:rows(),title:'Side quests'}}];
  const lines = completedTasks(active,scene,'');
  assert.deepEqual(lines,['✓ Side quests — Open chest']);
  assert.deepEqual(completedTasks(active,scene,lines.join('\n')),[]);
  assert.deepEqual(completedTasks(active,undefined,''),[]);
  active.layouts = [{id:5,name:'prep',snapToGrid:false,slots:captureLayout(active.modules)}];
  assert.ok(!JSON.stringify(active.layouts).includes('chest'));
  const saved = parseScene(JSON.stringify(switchScene(active,null)));
  assert.deepEqual(completedTasks(saved,saved.campaigns[0].scenes[0],''),lines);
  assert.deepEqual(switchScene(saved,target).modules,active.modules);
});

test('task validation rejects empty text, duplicate IDs and invalid state', () => {
  const w = emptyWorkspace();
  const [task] = rows();
  for (const tasks of [[task,task],[{...task,text:' '}],[{...task,done:'yes'}],[{...task,important:1}]]) {
    w.modules = [{type:'tasks',id:1,data:{tasks}}];
    assert.throws(() => parseScene(JSON.stringify(w)),{code:'invalidScene'});
  }
});

test('a custom Alt+M binding from a previous version wins over the new menu default', () => {
  const w = emptyWorkspace();
  assert.equal(w.shortcuts.addModule, 'Alt+KeyM');
  delete w.shortcuts.addModule;
  w.shortcuts.timer = 'Alt+KeyM';
  const restored = parseScene(JSON.stringify(w));
  assert.equal(restored.shortcuts.timer, 'Alt+KeyM');
  assert.equal(restored.shortcuts.addModule, null);
});

test('row search points at exact tasks, conditions and counters, respecting duplicate names', () => {
  const list = {type:'tasks',data:{title:'Север',tasks:rows()}};
  assert.equal(windowMatches('север map',list,'Задачи')[0].rowId,0);
  assert.deepEqual(windowMatches('map chest',list,'Задачи'),[]);
  const combat = {type:'initiative',data:{participants:[{id:'foo',name:'Орк'},{id:'bar',name:'Орк',conditions:'Ослеплён'}]}};
  assert.deepEqual(windowMatches('орк',combat,'Инициатива').map(m=>m.rowId),['foo','bar']);
  assert.equal(windowMatches('ослеплен',combat,'Инициатива')[0].rowId,'bar');
  const counters = {type:'counters',data:{counters:[{id:7,name:'inspiration',value:1,max:1}]}};
  assert.equal(windowMatches('insp',counters,'Counters')[0].rowId,7);
  assert.equal(windowMatches('',list,'Tasks').length,1);
});

test('crowded board keeps the older header available and stays in bounds', () => {
  const window = {type:'notes',data:{layout:{x:0,y:0,width:400,height:450}}};
  const next = initialLayout('notes',[window],{width:410,height:470});
  assert.ok(next.y >= 52 && next.y + next.height <= 470);
  assert.ok(next.x >= 0 && next.x + next.width <= 410);
  assert.equal(window.data.layout.y,0);
});
