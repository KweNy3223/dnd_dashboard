import {useWorkspaceEntry} from '../workspace/WorkspaceContext.jsx';
import DieOptions from './DieOptions.jsx';
import SceneArt from './SceneArt.jsx';
import {Recovery} from './Recovery.jsx';
import React from 'react';
import { Settings, Moon, Sun, Save, FolderOpen, Globe } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import ShortcutSettings from './ShortcutSettings.jsx';

export default function SettingsTab({ 
  snapToGrid, 
  setSnapToGrid, 
  isDarkTheme, 
  setIsDarkTheme, 
  onSave,
  onLoad,
  filesBusy
}) {
  const { t, language, languageMode, setLanguageMode } = useTranslation();

  const [style,setStyle]=useWorkspaceEntry('preferences','interfaceStyle');
  const en=language==='en';
  return (
    <div className="workspace-page settings-page">
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <Settings size={24} /> {t('settings.title')}
      </h2>
      
      <div className="ds-preferences">
        <h4 id="style-title">{en?'Interface style':'Стиль интерфейса'}</h4>
        <div className="ds-swatches" role="group" aria-labelledby="style-title">
          <button type="button" aria-pressed={style!=='fantasy'} onClick={()=>setStyle('classic')}>
            <div className="classic-preview" aria-hidden="true"><i/><i/><i/><i/></div>
            <span>{en?'Classic':'Классика'}</span>
            <small>{en?'Top navigation':'Верхние вкладки'}</small>
          </button>
          <button type="button" aria-pressed={style==='fantasy'} onClick={()=>setStyle('fantasy')}>
            <SceneArt mode={isDarkTheme?0:2}/>
            <span>{isDarkTheme?'Dark Fantasy':en?'Light atlas':'Светлый атлас'}</span>
            <small>{en?'Side navigation':'Боковая панель'}</small>
          </button>
        </div>
        
        {/* --- НАСТРОЙКА 0: ЯЗЫК --- */}
        <div style={{ 
          backgroundColor: 'var(--bg-module)', 
          padding: '20px', 
          borderRadius: '8px', 
          border: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div>
            <h4 style={{ margin: '0 0 5px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={18} /> {t('language.label')}
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {t('language.description')}
            </p>
          </div>
          <select
            value={languageMode}
            onChange={(e) => setLanguageMode(e.target.value)}
            className="curtain-select filter-select"
            style={{ minWidth: '170px' }}
            aria-label={t('language.label')}
          >
            <option value="ru">{t('language.ru')}</option>
            <option value="en">{t('language.en')}</option>
            <option value="auto">{t('language.auto')}</option>
          </select>
        </div>

        {/* --- НАСТРОЙКА 1: ТЕМА --- */}
        <div style={{ 
          backgroundColor: 'var(--bg-module)', 
          padding: '20px', 
          borderRadius: '8px', 
          border: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h4 style={{ margin: '0 0 5px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isDarkTheme ? <Moon size={18} /> : <Sun size={18} />} {t('settings.appearance')}
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {t('settings.appearanceDesc')}
            </p>
          </div>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              aria-label={t('settings.appearance')} checked={isDarkTheme}
              onChange={(e) => setIsDarkTheme(e.target.checked)} 
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* --- НАСТРОЙКА 2: СЕТКА --- */}
        <div style={{ 
          backgroundColor: 'var(--bg-module)', 
          padding: '20px', 
          borderRadius: '8px', 
          border: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h4 style={{ margin: '0 0 5px 0' }}>{t('settings.snapGrid')}</h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {t('settings.snapGridDesc')}
            </p>
          </div>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              aria-label={t('settings.snapGrid')} checked={snapToGrid}
              onChange={(e) => setSnapToGrid(e.target.checked)} 
            />
            <span className="slider"></span>
          </label>
        </div>

        <section className="dice-preferences">
          <h4>{en?'Dice':'Кубики'}</h4>
          <DieOptions/>
        </section>

        {/* --- НАСТРОЙКА 3: УПРАВЛЕНИЕ ФАЙЛАМИ --- */}
        <div style={{ 
          backgroundColor: 'var(--bg-module)', 
          padding: '20px', 
          borderRadius: '8px', 
          border: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h4 style={{ margin: '0 0 5px 0' }}>{t('settings.data')}</h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {t('workspace.backupDescription')}
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              onClick={onLoad}
              disabled={filesBusy}
              className="sort-btn" 
              style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
            >
              <FolderOpen size={16} /> {t('common.load')}
            </button>
            
            <button 
              onClick={onSave} 
              disabled={filesBusy}
              className="sort-btn" 
              style={{ 
                margin: 0, 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px', 
                padding: '8px 16px',
                backgroundColor: 'var(--accent-primary)', /* Выделяем главную кнопку */
                color: 'var(--on-accent)'
              }}
            >
              <Save size={16} /> {t('common.save')}
            </button>
          </div>
        </div>

        <Recovery />
        <ShortcutSettings />
      </div>
    </div>
  );
}
