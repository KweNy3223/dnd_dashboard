import React from 'react';
import {NavLink,useLocation} from 'react-router-dom';
import ClassicNavigation from './ClassicNavigation.jsx';
import {Layers, Store, Calculator, BookOpen, Settings, Sparkles, User, Beer, Scroll, Swords, Compass, Gem, Search,
  PanelLeft, Sun, Moon, Castle, ChevronRight, Dices, Library} from 'lucide-react';
import {useTranslation} from '../i18n/LanguageContext.jsx';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import {activeSceneIn} from '../workspace/campaigns.mjs';
import {shortcutLabel,SECTION_ROUTES} from '../workspace/shortcuts.mjs';
import {Emblem} from './BoardArt.jsx';
import {SaveStatus} from './Recovery.jsx';

const sections=[
  ['table',Layers],['campaigns',BookOpen],['trials',Swords],
  ['generators',Sparkles],['prices',Store],['calculator',Calculator],['rules',Library],['settings',Settings]
];
const generatorTabs=[
  ['npc',User,'npcs'],['tavern',Beer,'taverns'],['shops',Store,'shops'],['quests',Scroll,'quests'],
  ['encounters',Swords,'encounters'],['dungeon',Compass,'rooms'],['loot',Gem,'loots']
];

export function GeneratorNav(){
  const {t}=useTranslation();
  const {pathname}=useLocation();
  const {workspace}=useWorkspace();
  if(workspace.preferences.interfaceStyle !== 'fantasy') return null;
  return <nav className="ds-tabs" aria-label={t('shortcuts.actions.generators')}>
    {generatorTabs.map(([slug,Icon,key])=><NavLink key={slug} to={'/generators/'+slug}
      className={({isActive})=>isActive || (slug==='npc'&&pathname==='/generators')?'selected':''}>
      <Icon size={17}/>{t('materials.'+key)}</NavLink>)}
  </nav>;
}

export default function AppNavigation({classic,onMenu,compact,toggle,onSearch,onTheme}){
  const {t,language}=useTranslation();
  const {workspace}=useWorkspace();
  const {pathname}=useLocation();
  const current=sections.find(([key])=>SECTION_ROUTES[key]==='/'+pathname.split('/')[1])?.[0]||'table';
  const active=activeSceneIn(workspace);
  const en=language==='en';
  const Theme=workspace.preferences.isDarkTheme?Sun:Moon;
  const themeLabel=workspace.preferences.isDarkTheme?(en?'Light theme':'Светлая тема'):(en?'Dark theme':'Тёмная тема');
  const menuLabel=compact?(en?'Expand menu':'Развернуть меню'):(en?'Collapse menu':'Свернуть меню');
  const search=t('shortcuts.actions.search');
  if(classic) return <ClassicNavigation onOpenSidebar={onMenu} onSearch={onSearch}/>;
  return <>
    <aside className="ds-rail">
      <div className="ds-brand"><Emblem/><span>DnD <b>Dashboard</b></span></div>
      <NavLink className="ds-active-campaign" to="/campaigns" title={active?.campaign.name||t('campaigns.personalTable')}>
        <Castle size={22}/><span><small>{en?'Campaign':'Кампания'}</small>{active?.campaign.name||t('campaigns.personalTable')}</span><ChevronRight size={14}/>
      </NavLink>
      <nav aria-label={t('sidebar.main')}>
        {sections.map(([key,Icon],index)=>{
          const label=t('shortcuts.actions.'+key);
          const hint=shortcutLabel(workspace.shortcuts[key]);
          return <React.Fragment key={key}>
            {index===3 && <small>{en?'Tools':'Инструменты'}</small>}
            <NavLink end={key==='table'} to={SECTION_ROUTES[key]} title={label+(hint?' · '+hint:'')} aria-label={label}
              className={({isActive})=>'ds-link '+(isActive?'selected ':'')+(key==='settings'?'ds-settings':'')}>
              <Icon size={19}/><span>{label}</span>
            </NavLink>
          </React.Fragment>;
        })}
      </nav>
      <button className="ds-link ds-quick" title={t('quickDice.title')} popoverTarget="quick-dice-panel">
        <Dices size={20}/><span>{t('quickDice.title')}</span></button>
    </aside>
    <header className="ds-titlebar">
      <button title={menuLabel} aria-label={menuLabel} onClick={toggle}><PanelLeft size={19}/></button>
      <strong>{t('shortcuts.actions.'+current)}</strong>
      {active&&<div className="ds-crumb"><ChevronRight size={15}/><span>{active.scene.name}</span></div>}
      <SaveStatus/>
      <button className="ds-search" aria-label={search} title={search} onClick={onSearch}><Search size={16}/><span>{en?'Search':'Поиск'}</span><kbd>{shortcutLabel(workspace.shortcuts.search)}</kbd></button>
      <button title={themeLabel} aria-label={themeLabel} onClick={onTheme}><Theme size={19}/></button>
    </header>
  </>;
}
