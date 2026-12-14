import React,{useState} from 'react';
import {categories,rollTable} from '../workspace/events.mjs';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import {activeSceneIn} from '../workspace/campaigns.mjs';
import {attachBundle} from '../workspace/generation.mjs';

export default function EventTables({l}){
  const {workspace:w,updateWorkspace}=useWorkspace();
  const tables=w.tools?.tables||[];
  const [selected,select]=useState('all');
  const [draft,setDraft]=useState(null);
  const [result,setResult]=useState(null);
  const custom=tables.find(t=>t.id===selected);
  const rows=draft?.text.split('\n').map(s=>s.trim()).filter(Boolean)||[];
  function save(list) {
    updateWorkspace(old=>({...old,tools:{...old.tools,tables:list}}));
    setDraft(null);
    setResult(null);
  }
  function roll(){
    const category=categories[selected==='all'?Math.floor(Math.random()*categories.length):Number(selected)];
    const list=custom?.rows||category[2].map(pair=>l(...pair));
    setResult({...rollTable(list),title:custom?.name||l(category[0],category[1]),size:list.length});
  }
  return <div className="workspace-form">
    <div className="workspace-form-row">
      <select className="workspace-input" value={selected} onChange={e=>{select(e.target.value);setResult(null);setDraft(null)}}>
        <option value="all">{l('Любое событие','Any event')}</option>
        {categories.map(([ru,en],i)=><option value={i} key={i}>{l(ru,en)}</option>)}
        {tables.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <button onClick={roll}>{l('Бросить','Roll')}</button>
      <button onClick={()=>setDraft({name:'',text:'',id:crypto.randomUUID()})}>{l('+ Таблица','+ Table')}</button>
      {custom && <><button onClick={()=>setDraft({...custom,text:custom.rows.join('\n')})}>{l('Изменить','Edit')}</button>
        <button onClick={()=>{if(confirm(l('Удалить таблицу?','Delete table?'))){save(tables.filter(t=>t!==custom));select('all')}}}>{l('Удалить','Delete')}</button></>}
    </div>
    {draft && <>
      <input className="workspace-input" placeholder={l('Название таблицы','Table name')} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/>
      <textarea className="workspace-input" rows={5} value={draft.text} placeholder={l('Один вариант на строку','One result per line')} onChange={e=>setDraft({...draft,text:e.target.value})}/>
      <div className="workspace-form-row"><button disabled={!draft.name.trim()||!rows.length} onClick={()=>{
        save([...tables.filter(t=>t.id!==draft.id),{id:draft.id,name:draft.name.trim(),rows}]);select(draft.id);
      }}>{l('Сохранить','Save')} · d{rows.length}</button>
      <button onClick={()=>setDraft(null)}>{l('Отмена','Cancel')}</button></div>
    </>}
    {result && <div role="status" className="workspace-list-item"><strong>{result.title} · {result.number}/{result.size}</strong>
      <span>{result.text}</span>
      {activeSceneIn(w) && <button onClick={()=>{
        updateWorkspace(old=>attachBundle(old,[{kind:'notes',title:result.title,text:result.text}]));
        setResult(null);
      }}>{l('В сцену','To scene')}</button>}
    </div>}
  </div>;
}
