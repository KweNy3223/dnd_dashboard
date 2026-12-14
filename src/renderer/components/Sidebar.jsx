import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, 
  Swords, 
  Store, 
  Calculator, 
  BookOpen, 
  Settings, 
  X,
  Sparkles,
  Shield,
  Moon,
  Sun,
  Search
} from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import logoSvg from '../assets/logo.svg';

export default function Sidebar({ isOpen, onClose, isDarkTheme, onToggleTheme, onSearch }) {
  const location = useLocation();
  const closeButton = React.useRef(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    closeButton.current?.focus({preventScroll:true});
    const escape = event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeButton.current?.click();
      }
    };
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('keydown', escape, true);
      if (document.activeElement === document.body || document.activeElement?.closest('.app-sidebar')) {
        previous?.focus({preventScroll:true});
      }
    };
  }, [isOpen]);
  const { t } = useTranslation();

  return (
    <>
      {/* Затемнение фона при открытом меню */}
      <div 
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} 
        onClick={onClose}
      />

      {/* Выдвижная панель меню слева */}
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`} inert={!isOpen || undefined}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <img src={logoSvg} alt="logo" style={{ width: '22px', height: '22px' }} />
            <div>
              <h3 className="sidebar-title">{t('app.brand')}</h3>
              <span className="sidebar-subtitle">{t('app.subtitle')}</span>
            </div>
          </div>
          <button 
            type="button" 
            className="sidebar-close-btn"
            ref={closeButton}
            aria-label={t('sidebar.closeMenu')}
            onClick={onClose} 
            title={t('sidebar.closeMenu')}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">{t('sidebar.main')}</div>

          <button type="button" className="sidebar-link sidebar-search" onClick={onSearch}>
            <Search size={19} className="sidebar-icon" />
            <span>{t('shortcuts.actions.search')}</span>
          </button>

          <NavLink 
            to="/" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <LayoutDashboard size={19} className="sidebar-icon" />
            <span>{t('sidebar.table')}</span>
          </NavLink>

          <NavLink 
            to="/trials" 
            className={`sidebar-link ${location.pathname.startsWith('/trials') ? 'active' : ''}`}
            onClick={onClose}
          >
            <Swords size={19} className="sidebar-icon" />
            <span>{t('sidebar.trials')}</span>
          </NavLink>

          <NavLink 
            to="/generators" 
            className={`sidebar-link ${location.pathname.startsWith('/generators') ? 'active' : ''}`}
            onClick={onClose}
          >
            <Sparkles size={19} className="sidebar-icon" />
            <span>{t('sidebar.generators')}</span>
          </NavLink>

          <div className="sidebar-section-label">{t('sidebar.reference')}</div>

          <NavLink 
            to="/prices" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <Store size={19} className="sidebar-icon" />
            <span>{t('sidebar.prices')}</span>
          </NavLink>

          <NavLink 
            to="/calculator" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <Calculator size={19} className="sidebar-icon" />
            <span>{t('sidebar.calculator')}</span>
          </NavLink>

          <NavLink 
            to="/rules" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <BookOpen size={19} className="sidebar-icon" />
            <span>{t('sidebar.rules')}</span>
          </NavLink>

          <div className="sidebar-section-label">{t('sidebar.system')}</div>

          <NavLink 
            to="/settings" 
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <Settings size={19} className="sidebar-icon" />
            <span>{t('sidebar.settings')}</span>
          </NavLink>
          <NavLink to="/campaigns" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onClose}>
            <BookOpen size={19} className="sidebar-icon" />
            <span>{t('nav.campaigns')}</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-row">
            <span className="status-dot"></span>
            <span className="session-status">{t('sidebar.sessionActive')}</span>
          </div>

          {onToggleTheme && (
            <button 
              type="button" 
              className="sidebar-theme-toggle" 
              onClick={onToggleTheme}
              title={t('sidebar.toggleTheme')}
            >
              {isDarkTheme ? <Sun size={17} /> : <Moon size={17} />}
              <span>{isDarkTheme ? t('sidebar.lightTheme') : t('sidebar.darkTheme')}</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
