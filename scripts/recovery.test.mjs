import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {emptyWorkspace,parseScene,validDate} from '../src/renderer/workspace/scene.mjs';
import {preview} from '../src/renderer/workspace/restore.mjs';
import {writeWorkspaceFile,readWorkspaceFile,backups,getBackup} from '../src/main/workspaceStore.mjs';

test('calendar and old imports preserve the live scene',()=>{
  assert.equal(validDate('2026-02-29'),false);
  assert.equal(validDate('2024-02-29'),true);
  const w=emptyWorkspace();
  w.campaigns=[{id:1,name:'A',journal:[],scenes:[{id:2,name:'B',attachments:[],modules:[]}]}];
  w.activeScene={campaignId:1,sceneId:2};
  w.modules=[{id:3,type:'notes',data:{text:'live'}}];
  for(const old of [[],{...emptyWorkspace(),version:1}]) {
    const next=preview(JSON.stringify(old),true).merge(w);
    assert.equal(next.campaigns[0].scenes[0].modules[0].data.text,'live');
    assert.equal(next.activeScene,null);
  }
});
test('atomic save, version recovery, rejection of corrupt data',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'dnd-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'workspace.json');
  const w=emptyWorkspace();
  assert.ok((await writeWorkspaceFile(path,w)).saved);
  w.preferences.isDarkTheme=false;
  assert.ok((await writeWorkspaceFile(path,w,true)).saved);
  const [name]=await backups(path);
  assert.equal(parseScene((await getBackup(path,name)).text).preferences.isDarkTheme,true);
  assert.ok((await writeWorkspaceFile(path,{...w,modules:[{}]})).error);
  assert.deepEqual(parseScene((await readWorkspaceFile(path)).text),w);
  assert.ok((await getBackup(path,'../workspace.json')).error);
  assert.ok((await writeWorkspaceFile(join(dir,'missing','file'),w)).error);
});