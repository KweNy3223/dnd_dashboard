import {Panorama} from './BoardArt.jsx';
import {AttachmentTools,Chronicle,ItemTools} from './AdventureTools.jsx';
import {completedTasks,sessionDraft} from '../workspace/adventure.mjs';
import {validDate} from '../workspace/scene.mjs';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FolderOpen, Layers, Link2, Plus, Scroll } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { useWorkspace } from '../workspace/WorkspaceContext.jsx';
import { applyLayout, captureLayout, materialTitle, MATERIAL_ROUTES, switchScene, updateCampaign, updateScene } from '../workspace/campaigns.mjs';
import { createModule } from '../workspace/useMasterBoard.js';

function NameForm({ label, action, onSubmit }) {
  const [name, setName] = useState('');
  return (
    <form className="workspace-form-row ds-create" onSubmit={event => {
      event.preventDefault();
      if (!name.trim()) return;
      onSubmit(name.trim());
      setName('');
    }}>
      <input className="workspace-input" aria-label={label} placeholder={label} value={name}
        maxLength={120} required onChange={event => setName(event.target.value)} />
      <button type="submit" className="sort-btn" disabled={!name.trim()}><Plus size={16} /> {action}</button>
    </form>
  );
}

function CampaignJournal({ campaign, save, scene, edit }) {
  const {workspace}=useWorkspace();
  const { t, language } = useTranslation();
  const [draft, setDraft] = useState({ date: '', summary: '', events: '' });
  const input = (field, value) => setDraft(previous => ({ ...previous, [field]: value }));
  const finished = completedTasks(workspace, scene, draft.events);
  const entries = [...campaign.journal].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section className="workspace-panel">
      <h3><Scroll size={18} /> {t('campaigns.journal')}</h3>
      <button className="sort-btn" onClick={()=>{
        if ((!draft.summary && !draft.events) || confirm(language==='en'?'Replace draft?':'Заменить черновик?')) setDraft(sessionDraft(workspace,campaign,scene));
      }}>{language==='en'?'Draft from notes and events':'Черновик из заметок и событий'}</button>
      {finished.length > 0 && <button className="ds-control journal-tasks" type="button"
        onClick={() => input('events', [draft.events,...finished].filter(Boolean).join('\n'))}>
        {t('checklist.journal')} · {finished.length}
      </button>}
      <form className="workspace-form" onSubmit={event => {
        event.preventDefault();
        if (!validDate(draft.date) || !draft.summary.trim()) return;
        const entry = { ...draft, id: draft.id || crypto.randomUUID(), summary: draft.summary.trim(), events: draft.events.trim() };
        save(entry);
        setDraft({ date: '', summary: '', events: '' });
      }}>
        <label>{t('campaigns.date')}
          <input type="date" className="workspace-input" value={draft.date} onChange={event => input('date', event.target.value)} required />
        </label>
        <label>{t('campaigns.summary')}
          <textarea className="workspace-input" value={draft.summary} onChange={event => input('summary', event.target.value)} rows={2} required />
        </label>
        <label>{t('campaigns.events')}
          <textarea className="workspace-input" value={draft.events} onChange={event => input('events', event.target.value)} rows={2} />
        </label>
        <div className="workspace-form-row">
          <button type="submit" className="sort-btn" disabled={!validDate(draft.date) || !draft.summary.trim()}>{t('campaigns.saveEntry')}</button>
          {draft.id && <button type="button" className="sort-btn" onClick={() => setDraft({ date: '', summary: '', events: '' })}>{t('common.cancel')}</button>}
        </div>
      </form>
      <ol className="workspace-list">
        {entries.map(entry => (
          <li key={entry.id} className="workspace-journal-entry">
            <div className="workspace-list-item">
              <time dateTime={entry.date}>{new Date(entry.date + 'T12:00:00').toLocaleDateString(language)}</time>
              <button type="button" className="sort-btn" onClick={() => setDraft(entry)}>{t('campaigns.editEntry')}</button>
              <button className="sort-btn" onClick={()=>{
                if(confirm(language==='en'?'Delete journal entry?':'Удалить запись?')) {
                  edit(old=>({...old,journal:old.journal.filter(a=>a.id!==entry.id)}));
                  if(draft.id===entry.id) setDraft({date:'',events:'',summary:''});
                }
              }}>{language==='en'?'Delete':'Удалить'}</button>
            </div>
            <p>{entry.summary}</p>
            {entry.events && <p className="workspace-muted">{entry.events}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function SceneAttachments({ campaign, scene, materials, attach, remove, openMaterial }) {
  const { t, language } = useTranslation();
  const [query,setQuery]=useState('');
  const [kind, setKind] = useState('npcs');
  const [selected, setSelected] = useState('');
  const [note, setNote] = useState('');
  const available = materials[kind] || [];
  const material = available.find(item => String(item.id) === selected);
  return (
    <>
      <h4>{t('campaigns.attachments')}</h4>
      <form className="workspace-form" onSubmit={event => {
        event.preventDefault();
        if (kind === 'notes' && note.trim()) attach({ id: crypto.randomUUID(), kind, text: note.trim() });
        if (material) attach({ id: crypto.randomUUID(), kind, material });
        setNote('');
        setSelected('');
      }}>
        <div className="workspace-form-row">
          <select className="workspace-input" value={kind} aria-label={t('campaigns.type')} onChange={event => {
            setKind(event.target.value);
            setSelected('');
          }}>
            {['npcs', 'encounters', 'rooms', 'loots', 'quests','taverns','shops','notes'].map(key => <option key={key} value={key}>{t('materials.' + key)}</option>)}
          </select>
          {kind === 'notes'
            ? <textarea className="workspace-input" aria-label={t('materials.notes')} rows={2} value={note} onChange={event => setNote(event.target.value)} />
            : <select className="workspace-input" aria-label={t('campaigns.material')} value={selected} onChange={event => setSelected(event.target.value)}>
              <option value="">{t(available.length ? 'campaigns.chooseMaterial' : 'campaigns.noMaterials')}</option>
              {available.map(item => <option key={item.id} value={String(item.id)}>{materialTitle(kind, item, language)}</option>)}
            </select>}
          <button className="sort-btn" type="submit" disabled={kind === 'notes' ? !note.trim() : !material}>
            <Link2 size={16} /> {t('campaigns.attach')}
          </button>
        </div>
      </form>
      <ul className="workspace-list">
        {scene.attachments.length>0 && <li><input className="workspace-input" placeholder={language==='en'?'Search attachments':'Поиск по вложениям'} value={query} onChange={e=>setQuery(e.target.value)}/></li>}
        {scene.attachments.filter(item=>!query || (item.kind==='notes'?[item.title,item.text].join(' '):materialTitle(item.kind,item.material,language)).toLowerCase().includes(query.toLowerCase())).map(item => (
          <li key={item.id} id={"attachment-"+item.id} className="workspace-attachment">
            <div className="workspace-list-item">
              <span>{item.kind === 'notes' ? t('materials.notes') : materialTitle(item.kind, item.material, language)}</span>
              <div className="workspace-form-row">
                {item.kind !== 'notes' && <button type="button" className="sort-btn" onClick={() => openMaterial(item)}>{t('campaigns.open')}</button>}
                <button type="button" className="sort-btn" onClick={() => remove(item.id)}>{t('campaigns.detach')}</button>
              </div>
            </div>
            <AttachmentTools campaign={campaign} scene={scene} item={item} open={openMaterial}/>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function CampaignsTab() {
  const { t,language } = useTranslation();
  const en=language==='en';
  const navigate = useNavigate();
  const { workspace, updateWorkspace } = useWorkspace();
  const { campaigns, layouts, activeScene } = workspace;
  const [campaignId, setCampaignId] = useState(activeScene?.campaignId || '');
  const [sceneId, setSceneId] = useState(activeScene?.sceneId || '');
  const campaign = campaigns.find(item => String(item.id) === String(campaignId)) || campaigns[0];
  const scene = campaign?.scenes.find(item => String(item.id) === String(sceneId)) || campaign?.scenes[0];
  const isActive = scene && activeScene?.campaignId === campaign.id && activeScene?.sceneId === scene.id;

  function editCampaign(update) {
    updateWorkspace(previous => ({ ...previous, campaigns: updateCampaign(previous.campaigns, campaign.id, update) }));
  }

  function editAttachments(update) {
    updateWorkspace(previous => ({
      ...previous,
      campaigns: updateScene(previous.campaigns, campaign.id, scene.id, item => ({ ...item, attachments: update(item.attachments) })),
    }));
  }

  function openTable(target) {
    updateWorkspace(previous => switchScene(previous, target), { resetBoard: true });
    navigate('/');
  }

  return (
    <div className="workspace-page ds-campaigns">
      <Panorama variant={1}>
        <div><BookOpen size={16}/>{t('campaigns.title')}</div>
        <h1 title={campaign?.name}>{campaign?.name || (en?'Adventure library':'Библиотека приключений')}</h1>
        {campaign&&<div><span>{t('campaigns.scenes')} · {campaign.scenes.length}　 {t('campaigns.journal')} · {campaign.journal.length}</span></div>}
      </Panorama>
      {campaigns.length>1&&<nav className="ds-tabs" aria-label={t('campaigns.title')}>
        {campaigns.map(c=><button key={c.id} className={campaign.id===c.id?'selected':''}
          onClick={()=>{setCampaignId(c.id);setSceneId('')}}>{c.name}</button>)}
      </nav>}
      <div className="workspace-columns">
        <div className="workspace-stack">
          <section className="workspace-panel">
            <h3><FolderOpen size={18} /> {t('campaigns.scenes')}</h3>
            <NameForm label={t('campaigns.campaignName')} action={t('campaigns.addCampaign')} onSubmit={name => {
              const added = { id: crypto.randomUUID(), name, scenes: [], journal: [] };
              updateWorkspace(previous => ({ ...previous, campaigns: [...previous.campaigns, added] }));
              setCampaignId(added.id);
              setSceneId('');
            }} />
            {campaign && (
              <>
                <select className="workspace-input" aria-label={t('campaigns.selectCampaign')} value={String(campaign.id)} onChange={event => {
                  setCampaignId(event.target.value);
                  setSceneId('');
                }}>
                  {campaigns.map(item => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                </select>
                <ItemTools key={campaign.id} campaign={campaign} edit={editCampaign}/>
                <NameForm label={t('campaigns.sceneName')} action={t('campaigns.addScene')} onSubmit={name => {
                  const added = { id: crypto.randomUUID(), name, modules: [], attachments: [] };
                  editCampaign(item => ({ ...item, scenes: [...item.scenes, added] }));
                  setSceneId(added.id);
                }} />
              </>
            )}
            {scene && (
              <>
                <div className="workspace-form-row">
                  <select className="workspace-input" aria-label={t('campaigns.selectScene')} value={String(scene.id)}
                    onChange={event => setSceneId(event.target.value)}>
                    {campaign.scenes.map(item => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                  </select>
                  <button type="button" className="ds-primary" onClick={() => openTable({ campaignId: campaign.id, sceneId: scene.id })}>
                    {t(isActive ? 'campaigns.returnToScene' : 'campaigns.openScene')}
                  </button>
                </div>
                <ItemTools key={'scene-'+scene.id} campaign={campaign} scene={scene} edit={editCampaign} select={setSceneId}/>
                <SceneAttachments campaign={campaign} key={scene.id} scene={scene} materials={workspace.materials}
                  attach={item => editAttachments(items => [...items, item])}
                  remove={id => editAttachments(items => items.filter(item => item.id !== id).map(a=>({...a,links:a.links?.filter(k=>k!==id)})))}
                  openMaterial={item => {
                    updateWorkspace(previous => ({
                      ...previous, activeMaterials: { ...previous.activeMaterials, [item.kind]: item.material },
                    }));
                    navigate(MATERIAL_ROUTES[item.kind]);
                  }} />
              </>
            )}
            {activeScene && <button type="button" className="sort-btn" onClick={() => openTable(null)}>{t('campaigns.personalTable')}</button>}
          </section>
          <section className="workspace-panel">
            <h3><Layers size={18} /> {t('campaigns.layouts')}</h3>
            {workspace.modules.length > 0 && (
              <NameForm label={t('campaigns.layoutName')} action={t('campaigns.saveLayout')} onSubmit={name => {
                const id = crypto.randomUUID();
                updateWorkspace(previous => ({
                  ...previous,
                  layouts: [...previous.layouts, { id, name, slots: captureLayout(previous.modules), snapToGrid: previous.preferences.snapToGrid }],
                }));
              }} />
            )}
            <ul className="workspace-list">
              {layouts.map(layout => (
                <li className="workspace-list-item" key={layout.id}>
                  <span>{layout.name}</span>
                  <div className="workspace-form-row">
                    <button type="button" className="sort-btn" onClick={() => {
                      updateWorkspace(previous => ({
                        ...previous,
                        modules: applyLayout(previous.modules, layout.slots, createModule),
                        preferences: { ...previous.preferences, snapToGrid: layout.snapToGrid },
                      }), { resetBoard: true });
                      navigate('/');
                    }}>{t('campaigns.applyLayout')}</button>
                    <button type="button" className="sort-btn" onClick={() => updateWorkspace(previous => ({
                      ...previous, layouts: previous.layouts.filter(item => item.id !== layout.id),
                    }))}>{t('campaigns.detach')}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
        {campaign && <div className="workspace-stack"><Chronicle key={'chronicle'+campaign.id} campaign={campaign} edit={editCampaign}/>
        <CampaignJournal scene={scene} edit={editCampaign} key={campaign.id} campaign={campaign} save={entry => editCampaign(item => ({
          ...item,
          journal: item.journal.some(existing => existing.id === entry.id)
            ? item.journal.map(existing => existing.id === entry.id ? entry : existing)
            : [...item.journal, entry],
        }))} /></div>}
      </div>
    </div>
  );
}
