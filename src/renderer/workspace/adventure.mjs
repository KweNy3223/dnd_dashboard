import {activeSceneIn,switchScene,updateScene} from './campaigns.mjs';

export function deleteItem(w,cid,sid) {
  const close=w.activeScene?.campaignId===cid && (sid==null || w.activeScene.sceneId===sid);
  const base=close?switchScene(w,null):w;
  return {...base,campaigns:sid==null?base.campaigns.filter(c=>c.id!==cid):
    base.campaigns.map(c=>c.id!==cid?c:{...c,scenes:c.scenes.filter(s=>s.id!==sid)})};
}

export function copyItem(w,cid,sid,suffix) {
  const source=w.campaigns.find(c=>c.id===cid);
  const active=activeSceneIn(w);
  const copyScene=s=>({...structuredClone(s),id:crypto.randomUUID(),
    modules:structuredClone(s===active?.scene?w.modules:s.modules)});
  if(sid==null) {
    const copy={...structuredClone(source),id:crypto.randomUUID(),name:source.name+suffix,scenes:source.scenes.map(copyScene)};
    return {...w,campaigns:[...w.campaigns,copy]};
  }
  const copy=copyScene(source.scenes.find(s=>s.id===sid));
  copy.name+=suffix;
  return {...w,campaigns:w.campaigns.map(c=>c===source?{...c,scenes:[...c.scenes,copy]}:c)};
}

export function reorder(scenes,from,to) {
  const result=scenes.slice();
  if(from<0 || to<0 || from>=result.length || to>=result.length) return scenes;
  result.splice(to,0,...result.splice(from,1));
  return result;
}

export function toggleLink(items,a,b) {
  return items.map(item=>{
    if(item.id!==a && item.id!==b) return item;
    const id=item.id===a?b:a;
    const links=item.links||[];
    return {...item,links:links.includes(id)?links.filter(x=>x!==id):[...links,id]};
  });
}

export function connected(items,id) {
  const found=new Set([id]);
  for(const key of found) {
    const entry=items.find(i=>i.id===key);
    for(const link of entry?.links||[]) found.add(link);
    for(const i of items) if(i.links?.includes(key)) found.add(i.id);
  }
  return items.filter(i=>found.has(i.id));
}

export function moveGroup(w,c,s,item,target,dest) {
  const group=connected(s.attachments,item.id);
  const ids=new Map(group.map(i=>[i.id,crypto.randomUUID()]));
  const moved=group.map(i=>({...i,id:ids.get(i.id),links:(i.links||[]).filter(k=>ids.has(k)).map(k=>ids.get(k))}));
  const next=updateScene(w.campaigns,c.id,s.id,old=>({...old,attachments:old.attachments.filter(i=>!ids.has(i.id))}));
  if(!w.campaigns.some(x=>x.id===target.id && x.id!==c.id && x.scenes.some(y=>y.id===dest.id))) return w;
  return {...w,campaigns:updateScene(next,target.id,dest.id,old=>({...old,attachments:[...old.attachments,...moved]}))};
}

function sceneModules(workspace, scene) {
  if (!scene) return [];
  return activeSceneIn(workspace)?.scene === scene ? workspace.modules : scene.modules || [];
}

export function completedTasks(workspace, scene, events) {
  const known = new Set(events.split('\n').map(line => line.trim()));
  const additions = [];
  for (const {type,data} of sceneModules(workspace, scene)) {
    if (type !== 'tasks') continue;
    for (const task of data.tasks || []) {
      if (!task.done) continue;
      const line = '✓ ' + [data.title,task.text].filter(Boolean).join(' — ');
      if (!known.has(line)) additions.push(line);
      known.add(line);
    }
  }
  return additions;
}

export function sessionDraft(w,c,s) {
  const modules=sceneModules(w,s);
  const notes=[...(s?.attachments||[]).filter(a=>a.kind==='notes').map(a=>[a.title,a.text].filter(Boolean).join(' — ')),
    ...modules.filter(m=>m.type==='notes').map(m=>m.data.text)];
  const events=(c.timeline||[]).filter(e=>e.day===(c.day||1)).map(e=>e.text);
  const now=new Date();
  return {date:new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10),
    summary:[c.name,s?.name,...notes].filter(Boolean).join('\n'),events:events.join('\n')};
}
