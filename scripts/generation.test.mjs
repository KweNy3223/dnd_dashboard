import test from 'node:test';
import assert from 'node:assert/strict';
import {parseScene,emptyWorkspace} from '../src/renderer/workspace/scene.mjs';
import {attachBundle,bundle,changeResult,recalc,saveBundle,transplant} from '../src/renderer/workspace/generation.mjs';
import {categories,rollTable} from '../src/renderer/workspace/events.mjs';
const npc={id:1,fullName:'A',fullName_ru:'А',secret:'mine'};
const quest={id:2,title:'Q'};
test('locked names, field reroll, favorites and persisted history',()=>{
  let w=emptyWorkspace();
  w.tools={locks:{npcs:['fullName']},favorites:{npcs:[npc]}};
  w=changeResult(w,'npcs',npc);
  w=changeResult(w,'npcs',{...npc,id:3,fullName:'B',fullName_ru:'Б',secret:'other'});
  assert.equal(w.activeMaterials.npcs.fullName_ru,'А');
  assert.equal(w.activeMaterials.npcs.secret,'other');
  const rerolled=transplant(w.activeMaterials.npcs,npc,['secret']);
  assert.deepEqual(rerolled,{...npc,id:3});
  const restored=parseScene(JSON.stringify(w));
  assert.deepEqual(restored.tools.history.npcs,[npc]);
  assert.deepEqual(restored.tools.favorites.npcs,[npc]);
});
test('linked set saves together and remains attached when library is cleared',()=>{
  let w=emptyWorkspace();
  w.campaigns=[{id:1,name:'C',scenes:[{id:2,name:'S',modules:[],attachments:[]}],journal:[]}];
  w.activeScene={campaignId:1,sceneId:2};
  const item={...npc,related:[{kind:'quests',material:quest}]};
  w=saveBundle(w,'npcs',item);
  w=attachBundle(w,bundle('npcs',item));
  assert.equal(w.materials.quests[0].id,2);
  w.materials=emptyWorkspace().materials;
  const [a,b]=parseScene(JSON.stringify(w)).campaigns[0].scenes[0].attachments;
  assert.equal(a.links[0],b.id);
  assert.equal(b.material.title,'Q');
});
test('event categories and custom tables survive restore',()=>{
  assert.equal(categories.length,7);
  for(const [ru,en,rows] of categories){
    assert.ok(ru && en && rows.length>=4 && rows.every(pair=>pair[0]&&pair[1]));
    assert.equal(rollTable(rows,()=>0).number,1);
    assert.equal(rollTable(rows,()=>.9999).number,rows.length);
  }
  const w={...emptyWorkspace(),tools:{tables:[{id:'one',name:'Custom',rows:['A','B']}]}};
  assert.deepEqual(parseScene(JSON.stringify(w)),w);
  w.tools.tables[0].rows=[];
  assert.throws(()=>parseScene(JSON.stringify(w)));
});
test('manual coin edits recalculate totals',()=>{
  assert.equal(recalc({coins:{gp:5,pp:1},gemsAndArt:[{value:5,count:2}]}).totalValueGp,25);
});
