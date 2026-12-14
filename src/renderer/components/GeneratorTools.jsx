import React,{useEffect,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {ArrowRight,Bookmark,Star,Lock,LockOpen,RotateCcw} from 'lucide-react';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import {activeSceneIn,materialTitle,MATERIAL_ROUTES} from '../workspace/campaigns.mjs';
import {attachBundle,bundle,changeResult,fieldNames,recalc,saveBundle,transplant} from '../workspace/generation.mjs';
import {generateRandomNPC} from '../data/npcData.js';
import {generateRandomTavern} from '../data/tavernData.js';
import {generateRandomShop} from '../data/shopData.js';
import {generateRandomDungeonRoom} from '../data/dungeonData.js';
import {generateRandomQuest} from '../data/questData.js';
import {generateRandomEncounter} from '../data/encounterData.js';
import {generateRandomLoot} from '../data/lootData.js';
import EventTables from './EventTables.jsx';

function fresh(kind,language,item) {
  const options={language};
  switch(kind){
    case 'npcs':return generateRandomNPC(options);
    case 'taverns':return generateRandomTavern(options);
    case 'shops':return generateRandomShop({language,wealthId:'medium'});
    case 'rooms':return generateRandomDungeonRoom('any',options);
    case 'quests':return generateRandomQuest('any',options);
    case 'encounters':return generateRandomEncounter(item.type,item.biome||'any',item.partySize||4,item.partyLevel||3,options);
    case 'loots':return generateRandomLoot(item.tier||'tier1',item.type||'hoard',options);
  }
}

function nameFor(key,language){
  if(language==='ru') return fieldNames[key];
  return key[0].toUpperCase()+key.slice(1).replace(/[A-Z]/g,c=>' '+c.toLowerCase());
}

function ownerFields(npc,original) {
  const owner=lang=>({...original,name:npc['fullName_'+lang],race:npc['raceName_'+lang],
    gender:npc['gender_'+lang],occupation:npc['occupation_'+lang],quirk:npc['personality_'+lang]});
  return {ru:owner('ru'),en:owner('en')};
}

export default function GeneratorTools({kind}){
  const {workspace:w,updateWorkspace}=useWorkspace();
  const {language,t}=useTranslation();
  const navigate=useNavigate();
  const l=(ru,en)=>language==='en'?en:ru;
  const [tab,setTab]=useState('');
  const [notice,setNotice]=useState('');
  const item=w.activeMaterials[kind];
  const {pathname}=useLocation();
  useEffect(()=>{setTab('');setNotice('')},[pathname]);
  if(!item || (pathname!==MATERIAL_ROUTES[kind] && !(kind==='npcs' && pathname==='/generators')))return null;
  const tools=w.tools||{};
  const locks=tools.locks?.[kind]||[];
  const favorites=tools.favorites?.[kind]||[];
  const history=tools.history?.[kind]||[];
  const starred=favorites.some(a=>a.id===item.id);
  const related=item.related||[];
  const current=activeSceneIn(w);
  const title=(k,a)=>materialTitle(k,a,language);
  const update=(next,mode='edit')=>{
    setNotice('');
    updateWorkspace(old=>changeResult(old,kind,next,mode));
  };
  const setGroup=(key,values)=>updateWorkspace(old=>({...old,tools:{...old.tools,[key]:{...old.tools?.[key],[kind]:values}}}));
  const reroll=key=>update(transplant(item,fresh(kind,language,item),[key]),'reroll');
  const lock=key=>setGroup('locks',locks.includes(key)?locks.filter(k=>k!==key):[...locks,key]);
  const available=Object.entries(w.materials).flatMap(([k,list])=>list.map(a=>({kind:k,material:a})))
    .filter(x=>x.material.id!==item.id && !related.some(a=>a.material.id===x.material.id));
  function link(k,material,base=item,role){
    const {related:ignored,...snapshot}=material;
    const rest=role?related.filter(a=>a.role!==role):related;
    update({...base,related:[...rest,{kind:k,material:snapshot,role}]},'reroll');
  }
  function owner(){
    const npc=generateRandomNPC({language});
    const key=kind==='shops'?'merchant':'keeper';
    npc.occupation_ru=kind==='shops'?'Лавочник':'Трактирщик';
    npc.occupation_en=kind==='shops'?'Shopkeeper':'Innkeeper';
    npc.occupation=npc['occupation_'+language];
    const ru=ownerFields(npc,item[key+'_ru']).ru;
    const en=ownerFields(npc,item[key+'_en']).en;
    link('npcs',npc,{...item,[key]:l(ru,en),[key+'_ru']:ru,[key+'_en']:en},key);
  }
  function quest(){
    const q=generateRandomQuest('any',{language});
    for(const lang of ['ru','en']) {
      q['location_'+lang]=materialTitle(kind,item,lang);
      if(item['keeper_'+lang]?.name) q['client_'+lang]=item['keeper_'+lang].name;
    }
    q.location=q['location_'+language];q.client=q['client_'+language];
    link('quests',q);
  }
  const tabs={fields:l('Поля','Fields'),links:l('Связи','Links')+' · '+related.length,
    history:l('История','History')+' · '+history.length,favorites:l('Избранное','Favorites'),events:l('События и таблицы','Events and tables')};
  const shown=tab==='favorites'?favorites:history;
  return <section className="adventure generation-tools">
    <div className="workspace-form-row">
      {Object.entries(tabs).map(([id,label])=><button key={id} data-tool={id} aria-pressed={tab===id}
        onClick={()=>{setNotice('');setTab(tab===id?'':id)}}>{label}</button>)}
      <button aria-pressed={starred} aria-label={tabs.favorites} onClick={()=>setGroup('favorites',starred?favorites.filter(a=>a.id!==item.id):[item,...favorites])}>
        <Star size={15} fill={starred?'#efba41':'none'}/></button>
      <button data-save-group onClick={()=>{updateWorkspace(old=>saveBundle(old,kind,item));setNotice(l('Сохранено в библиотеке','Saved to library'))}}>
        <Bookmark size={14}/>{related.length?l('Сохранить комплект','Save set'):l('Сохранить результат','Save result')}</button>
      <button data-to-scene disabled={!current} title={current?.scene.name||l('Сначала откройте сцену','Open a scene first')}
        onClick={()=>{updateWorkspace(old=>attachBundle(old,bundle(kind,item)));setNotice(l('Добавлено в сцену','Added to scene')+' · '+current.scene.name)}}>
        {l('В сцену','To scene')} <ArrowRight size={14}/></button>
    </div>
    {notice && <small role="status">{notice}</small>}
    {tab==='fields' && <div className="gen-fields">
      {Object.keys(fieldNames).filter(key=>item[key]!=null && (key!=='typeLabel'||kind==='loots')).map(key=>{
        const value=item[key+'_'+language]??item[key];
        const locked=locks.includes(key);
        const label=nameFor(key,language);
        return <div key={key} className="gen-field">
          <div className="workspace-form-row">
            <strong>{label}</strong>
            <button aria-pressed={locked} aria-label={l('Закрепить ','Lock ')+label} onClick={()=>lock(key)}>{locked?<Lock size={14}/>:<LockOpen size={14}/>}</button>
            <button disabled={locked} aria-label={l('Перебросить ','Reroll ')+label} onClick={()=>reroll(key)}><RotateCcw size={14}/></button>
          </div>
          {typeof value==='string'?<textarea className="workspace-input" aria-label={label} rows={2} value={value}
            onChange={e=>update({...item,[key]:e.target.value,[key+'_'+language]:e.target.value})}/>:
            key==='coins'?<div className="workspace-form-row">{Object.entries(value).map(([unit,amount])=><label key={unit}>{unit}
              <input className="workspace-input" style={{width:78}} type="number" min="0" value={amount}
                onChange={e=>update(recalc({...item,coins:{...value,[unit]:Math.max(0,Math.floor(+e.target.value))}}))}/></label>)}</div>:
            <small>{Array.isArray(value)?value.length:value.name||l('Составное поле','Grouped field')}</small>}
        </div>;
      })}
    </div>}
    {tab==='links' && <>
      <div className="workspace-form-row">
        {['taverns','shops'].includes(kind)&&<button data-owner disabled={locks.includes(kind==='shops'?'merchant':'keeper')} onClick={owner}>{l('+ Владелец','+ Owner')}</button>}
        {kind==='taverns' && <>
          <button onClick={()=>link('npcs',generateRandomNPC({language}))}>{l('+ Посетитель','+ Visitor')}</button>
          <button disabled={locks.includes('rumor')} onClick={()=>reroll('rumor')}>{l('Новый слух','New rumor')}</button>
          <button data-quest onClick={quest}>{l('+ Квест','+ Quest')}</button>
        </>}
        {['taverns','shops','rooms'].includes(kind)&&<button onClick={()=>link('encounters',
          generateRandomEncounter('any',kind==='rooms'?'dungeon':'urban',4,3,{language}))}>{l('+ Встреча','+ Encounter')}</button>}
        {kind==='encounters' && <button onClick={()=>link('loots',generateRandomLoot(
          item.partyLevel>=17?'tier4':item.partyLevel>=11?'tier3':item.partyLevel>=5?'tier2':'tier1','hoard',{language}))}>{l('+ Награда и добыча','+ Rewards and loot')}</button>}
        <select className="workspace-input" value="" onChange={e=>{const a=available[+e.target.value];if(a)link(a.kind,a.material)}}>
          <option value="">{l('Связать с сохранённым…','Link saved material…')}</option>
          {available.map((a,i)=><option key={i} value={i}>{t('materials.'+a.kind)} · {title(a.kind,a.material)}</option>)}
        </select>
      </div>
      {kind==='taverns' && <small>{item['rumor_'+language]||item.rumor}</small>}
      {related.map((a,i)=><div className="workspace-form-row" key={i}>
        <button onClick={()=>{
          updateWorkspace(old=>changeResult(old,a.kind,a.material,'open'));navigate(MATERIAL_ROUTES[a.kind]);
        }}>↗ {t('materials.'+a.kind)} · {title(a.kind,a.material)}</button>
        <button aria-label={l('Убрать связь','Unlink')} onClick={()=>update({...item,related:related.filter(x=>x!==a)})}>×</button>
      </div>)}
    </>}
    {['history','favorites'].includes(tab)&&<div className="workspace-form-row">
      {!shown.length && <small>{l('Пока пусто','Nothing here yet')}</small>}
      {shown.map((a,i)=><button key={i} onClick={()=>{update(a,'open');setTab('')}}>{i+1} · {title(kind,a)}</button>)}
    </div>}
    {tab==='events' && <EventTables l={l}/>}
  </section>;
}
