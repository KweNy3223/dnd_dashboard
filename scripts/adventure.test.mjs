import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyWorkspace,parseScene} from '../src/renderer/workspace/scene.mjs';
import {copyItem,deleteItem,moveGroup,reorder,sessionDraft,toggleLink} from '../src/renderer/workspace/adventure.mjs';
function sample(){
  const s={id:'a',name:'scene',folder:'I',chapter:'II',modules:[],attachments:toggleLink([
    {id:1,kind:'notes',title:'N',text:'Note'},{id:2,kind:'quests',material:{id:5,title:'Q'},status:'active'}],1,2)};
  const c={id:1,name:'campaign',heroes:[{id:2,name:'hero',details:'elf'}],day:3,timeline:[{id:4,day:3,text:'event'}],scenes:[s],journal:[]};
  const w={...emptyWorkspace(),activeScene:{campaignId:1,sceneId:'a'},modules:[{type:'notes',id:1,data:{text:'Live'}}],
    campaigns:[c,{id:2,name:'B',journal:[],scenes:[{...s,id:'b',attachments:[]}]}]};
  return {w,c,s};
}
test('duplicate live campaign, delete original, reload and draft',()=>{
  const {w,c,s}=sample();
  const draft=sessionDraft(w,c,s);
  assert.match(draft.summary,/Live/);
  assert.equal(draft.events,'event');
  const copy=copyItem(w,1,null,' copy');
  s.attachments[0].text='changed';
  const after=parseScene(JSON.stringify(deleteItem(copy,1)));
  assert.equal(after.activeScene,null);
  assert.equal(after.campaigns[1].scenes[0].modules[0].data.text,'Live');
  assert.equal(after.campaigns[1].scenes[0].attachments[0].text,'Note');
});
test('move links, duplicate and reorder scenes',()=>{
  const {w,c,s}=sample();
  const target=w.campaigns[1];
  const next=moveGroup(w,c,s,s.attachments[0],target,target.scenes[0]);
  const [a,b]=parseScene(JSON.stringify(next)).campaigns;
  assert.equal(a.scenes[0].attachments.length,0);
  const items=b.scenes[0].attachments;
  assert.equal(items[0].links[0],items[1].id);
  const scenes=copyItem(w,c.id,s.id,' copy').campaigns[0].scenes;
  assert.equal(reorder(scenes,1,0)[0].modules[0].data.text,'Live');
  assert.equal(deleteItem(w,1,'a').activeScene,null);
});
