import React,{useState} from 'react';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import {materialTitle,updateScene} from '../workspace/campaigns.mjs';
import {connected,copyItem,deleteItem,moveGroup,reorder,toggleLink} from '../workspace/adventure.mjs';

const uid=()=>crypto.randomUUID();
function useLabels(){
  const {language}=useTranslation();
  return (ru,en)=>language==='en'?en:ru;
}
export function ItemTools({campaign:c,scene:s,edit,select}) {
  const l=useLabels();
  const {updateWorkspace}=useWorkspace();
  const item=s||c;
  const [name,setName]=useState(null);
  const patch=fields=>edit(old=>s?{...old,scenes:old.scenes.map(a=>a.id===s.id?{...a,...fields}:a)}:{...old,...fields});
  function remove(){
    const detail=s?l('Вложения','Attachments')+' · '+s.attachments.length:
      l('Сцены / журнал / герои','Scenes / journal / heroes')+' · '+[c.scenes.length,c.journal.length,c.heroes?.length||0].join(' / ');
    if(confirm(l('Удалить','Delete')+' «'+item.name+'»?\n'+detail+'\n'+l('Включая связанные данные и заметки.','Includes related data and notes.')))
      updateWorkspace(w=>deleteItem(w,c.id,s?.id),{resetBoard:true});
  }
  return <div className="adventure">
    <div className="workspace-form-row">
      {name!==null?<><input autoFocus className="workspace-input" value={name} onChange={e=>setName(e.target.value)}/>
        <button disabled={!name.trim()} onClick={()=>{patch({name:name.trim()});setName(null)}}>{l('Сохранить','Save')}</button>
        <button onClick={()=>setName(null)}>{l('Отмена','Cancel')}</button></>:
        <button onClick={()=>setName(item.name)}>{l('Переименовать','Rename')}</button>}
      <button onClick={()=>updateWorkspace(w=>copyItem(w,c.id,s?.id,l(' (копия)',' (copy)')))}>{l('Дублировать','Duplicate')}</button>
      <button onClick={remove}>{l('Удалить','Delete')}</button>
    </div>
    {s && <details>
      <summary>{l('Порядок и главы','Order and chapters')} · {c.scenes.length}</summary>
      <div className="workspace-form-row">{['folder','chapter'].map((key,i)=><input key={key} className="workspace-input" value={s[key]||''}
        placeholder={i?l('Глава','Chapter'):l('Папка','Folder')} list={key+'-labels'} onChange={e=>patch({[key]:e.target.value})}/>)}</div>
      {['folder','chapter'].map(key=><datalist key={key} id={key+'-labels'}>{[...new Set(c.scenes.map(a=>a[key]).filter(Boolean))].map(n=><option key={n}>{n}</option>)}</datalist>)}
      {[...new Set(c.scenes.map(a=>JSON.stringify([a.folder||'',a.chapter||''])))].map(group=><div key={group}>
        <strong>{JSON.parse(group).filter(Boolean).join(' / ')||l('Без главы','Unfiled')}</strong>
        {c.scenes.map((a,i)=>JSON.stringify([a.folder||'',a.chapter||''])===group && <button className="scene-drag" key={a.id}
          aria-pressed={a.id===s.id} draggable onClick={()=>select(a.id)}
          onDragStart={e=>e.dataTransfer.setData('application/x-scene',String(i))}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{
            e.preventDefault();
            const from=e.dataTransfer.getData('application/x-scene');
            if(from!=='') edit(old=>({...old,scenes:reorder(old.scenes,+from,i)}));
          }}>⠿ {a.name}</button>)}
      </div>)}
    </details>}
  </div>;
}

export function Chronicle({campaign:c,edit}) {
  const l=useLabels();
  const [event,setEvent]=useState('');
  const [hero,setHero]=useState(null);
  const heroes=c.heroes||[],timeline=c.timeline||[],day=c.day||1;
  const patch=data=>edit(old=>({...old,...data}));
  const months=(c.calendarName||'').split(',').map(s=>s.trim()).filter(Boolean);
  const stamp=d=>months.length?[(d-1)%30+1,months[Math.floor((d-1)/30)%months.length],1+Math.floor((d-1)/(30*months.length))].join(' '):l('День ','Day ')+d;
  return <section className="workspace-panel adventure">
    <details><summary>{l('Персонажи игроков','Player characters')} · {heroes.length}</summary>
      <div className="workspace-form-row">{heroes.map(h=><button key={h.id} onClick={()=>setHero(h)}>{h.name}</button>)}
        <button onClick={()=>setHero({id:uid(),name:'',details:''})}>{l('+ Персонаж','+ Character')}</button></div>
      {hero && <div className="workspace-form">
        <input className="workspace-input" placeholder={l('Имя','Name')} value={hero.name} onChange={e=>setHero({...hero,name:e.target.value})}/>
        <textarea className="workspace-input" rows={5} placeholder={l('Игрок, класс, уровень, история, цели','Player, class, level, history, goals')} value={hero.details} onChange={e=>setHero({...hero,details:e.target.value})}/>
        <div className="workspace-form-row">
          <button disabled={!hero.name.trim()} onClick={()=>{patch({heroes:[...heroes.filter(h=>h.id!==hero.id),hero]});setHero(null)}}>{l('Сохранить','Save')}</button>
          <button onClick={()=>setHero(null)}>{l('Отмена','Cancel')}</button>
          {heroes.some(h=>h.id===hero.id)&&<button onClick={()=>{if(confirm(l('Удалить карточку?','Delete character?'))){patch({heroes:heroes.filter(h=>h.id!==hero.id)});setHero(null)}}}>{l('Удалить','Delete')}</button>}
        </div>
      </div>}
    </details>
    <details><summary>{l('Календарь и хронология','Calendar and timeline')} · {stamp(day)}</summary>
      <input className="workspace-input" value={c.calendarName||''} placeholder={l('Месяцы через запятую, по 30 дней','Comma-separated months, 30 days each')} onChange={e=>patch({calendarName:e.target.value})}/>
      <div className="workspace-form-row"><button disabled={day<=1} onClick={()=>patch({day:day-1})}>−</button>
        {l('День','Day')} <input className="workspace-input" type="number" min="1" value={day} onChange={e=>patch({day:Math.max(1,Math.min(9999999,Math.floor(+e.target.value)))})}/>
        <button onClick={()=>patch({day:day+1})}>+</button></div>
      <div className="workspace-form-row"><input className="workspace-input" value={event} placeholder={l('Событие','Event')} onChange={e=>setEvent(e.target.value)}/>
        <button disabled={!event.trim()} onClick={()=>{patch({timeline:[...timeline,{id:uid(),day,text:event}]});setEvent('')}}>{l('Записать','Record')}</button></div>
      {[...timeline].sort((a,b)=>a.day-b.day).map(e=><div key={e.id} className="workspace-list-item"><button onClick={()=>patch({day:e.day})}>{stamp(e.day)}</button>
        <span>{e.text}</span><button aria-label={l('Удалить','Delete')} onClick={()=>patch({timeline:timeline.filter(x=>x.id!==e.id)})}>×</button></div>)}
    </details>
  </section>;
}

export function AttachmentTools({campaign:c,scene:s,item,open}) {
  const {workspace,updateWorkspace}=useWorkspace();
  const {language}=useTranslation();
  const l=useLabels();
  const title=a=>a.kind==='notes'?a.title||a.text.slice(0,40):materialTitle(a.kind,a.material,language);
  const edit=fn=>updateWorkspace(w=>({...w,campaigns:updateScene(w.campaigns,c.id,s.id,old=>({...old,attachments:fn(old.attachments)}))}));
  const patch=data=>edit(items=>items.map(a=>a.id===item.id?{...a,...data}:a));
  const others=s.attachments.filter(a=>a!==item);
  const targets=workspace.campaigns.filter(a=>a.id!==c.id).flatMap(a=>a.scenes.map(b=>[a,b]));
  return <div className="adventure">
    {item.kind==='notes' && <>
      <input className="workspace-input" value={item.title||''} placeholder={l('Заголовок','Title')} onChange={e=>patch({title:e.target.value})}/>
      <textarea className="workspace-input" rows={3} value={item.text} onChange={e=>patch({text:e.target.value})}/>
    </>}
    {item.kind==='quests' && <select className="workspace-input" value={item.status||'new'} aria-label={l('Статус','Status')} onChange={e=>patch({status:e.target.value})}>
      {['new','active','done','failed'].map((key,i)=><option key={key} value={key}>{l(['Новый','В работе','Завершён','Провален'][i],['New','Active','Completed','Failed'][i])}</option>)}
    </select>}
    <div className="workspace-form-row">{others.filter(a=>item.links?.includes(a.id)).map(a=><button key={a.id} onClick={()=>{
      if(a.kind==='notes') document.getElementById('attachment-'+a.id)?.scrollIntoView({block:'center'});
      else open(a);
    }}>↗ {title(a)}</button>)}</div>
    <details><summary>{l('Связи и перенос','Links and transfer')}</summary>
      {others.map(a=><label key={a.id}><input type="checkbox" checked={!!item.links?.includes(a.id)}
        onChange={()=>edit(items=>toggleLink(items,item.id,a.id))}/>{title(a)}</label>)}
      <select value="" className="workspace-input" onChange={e=>{
        if(!e.target.value) return;
        const [target,dest]=targets[+e.target.value];
        const names=connected(s.attachments,item.id).map(title).join(', ');
        if(confirm(names+' → '+target.name+' / '+dest.name+'?')) updateWorkspace(w=>moveGroup(w,c,s,item,target,dest));
      }}><option value="">{targets.length?l('Переместить со связями…','Move with links…'):l('Нет сцен в других кампаниях','No scenes in other campaigns')}</option>
        {targets.map(([a,b],i)=><option key={i} value={i}>{a.name} / {b.name}</option>)}
      </select>
    </details>
  </div>;
}
