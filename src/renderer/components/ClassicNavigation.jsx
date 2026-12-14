import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Store, Calculator, BookOpen, Settings, Menu, Sparkles, User, Beer, Scroll, Swords, Compass, Gem, Search } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { SaveStatus } from './Recovery.jsx';
import logoSvg from '../assets/logo.svg';

const generatorTabs = [
  ['/generators/npc', User, null],
  ['/generators/tavern', Beer, 'taverns'],
  ['/generators/shops', Store, 'shops'],
  ['/generators/quests', Scroll, 'quests'],
  ['/generators/encounters', Swords, 'encounters'],
  ['/generators/dungeon', Compass, 'dungeon'],
  ['/generators/loot', Gem, 'loot'],
];

const mainTabs = [
  ['/', LayoutDashboard, 'table'],
  ['/prices', Store, 'prices'],
  ['/calculator', Calculator, 'calculator'],
  ['/rules', BookOpen, 'rules'],
  ['/settings', Settings, 'settings'],
];

export default function ClassicNavigation({ onOpenSidebar, onSearch }) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  if (pathname.startsWith('/trials')) return null;
  const isGeneratorsRoute = pathname.startsWith('/generators');
  const tabs = isGeneratorsRoute ? generatorTabs : mainTabs;

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button type="button" className="sidebar-toggle-btn" onClick={onOpenSidebar}
          aria-label={t('sidebar.openMenu')} title={t('sidebar.openMenu')}>
          <Menu size={20} />
        </button>
        <h2 className="app-title">
          {isGeneratorsRoute
            ? <><Sparkles size={20} /> <span>{t('nav.generators')}</span></>
            : <><img src={logoSvg} alt="" width="22" height="22" /> <span>DnD Dashboard</span></>}
        </h2>
      </div>
      <nav className="navbar-center">
        {tabs.map(([path, Icon, label]) => (
          <NavLink key={path} to={path} end={path === '/'}
            title={label ? t('nav.' + label) : 'NPC'}
            className={({ isActive }) => 'nav-tab' + (isActive || (path === '/generators/npc' && pathname === '/generators') ? ' active' : '')}>
            <Icon size={18} aria-hidden="true" />
            <span>{label ? t('nav.' + label) : 'NPC'}</span>
          </NavLink>
        ))}
      </nav>
      <div className="navbar-right">
        <button type="button" className="sidebar-toggle-btn" onClick={onSearch}
          aria-label={t('shortcuts.actions.search')} title={t('shortcuts.actions.search')}>
          <Search size={20} />
        </button>
      </div>
      <SaveStatus />
    </header>
  );
}
