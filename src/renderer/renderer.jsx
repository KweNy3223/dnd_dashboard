import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom'; // Импортируем магию роутера
import './styles.css';
import './workspace/workspace.css';
import { WorkspaceProvider, useWorkspace, useWorkspaceEntry } from './workspace/WorkspaceContext.jsx';
import { useWorkspaceFiles } from './workspace/useWorkspaceFiles.js';
import { useMasterBoard } from './workspace/useMasterBoard.js';
import { useTimerAlarm } from './workspace/useTimerAlarm.js';
import { SECTION_ROUTES, shortcutFromEvent } from './workspace/shortcuts.mjs';

import { AlarmClock, Sparkles, Undo2, X } from 'lucide-react';
import AppNavigation from './components/AppNavigation.jsx';
import MasterBoard from './components/MasterBoard.jsx';
import CampaignsTab from './components/CampaignsTab.jsx';
import QuickSearch from './components/QuickSearch.jsx';
import {activeSceneIn} from './workspace/campaigns.mjs';
import QuickDice from './components/QuickDice.jsx';
import { MATERIAL_ROUTES } from './workspace/campaigns.mjs';
import SettingsTab from './components/SettingsTab.jsx';
import PricesTab from './components/PricesTab.jsx';
import CalculatorTab from './components/CalculatorTab.jsx';
import RulesTab from './components/RulesTab.jsx';
import Sidebar from './components/Sidebar.jsx';
import TrialsTab from './components/TrialsTab.jsx';
import GeneratorsTab from './components/GeneratorsTab.jsx';
import { LanguageProvider, useTranslation } from './i18n/LanguageContext.jsx';
import './dashboard.css';

function AppContent() {
  const navigate = useNavigate();
  const trials = useLocation().pathname.startsWith('/trials');
  const [compact,setCompact]=useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    document.title = t('app.title');
  }, [t]);

  const { workspace, error, boardRevision, updateWorkspace } = useWorkspace();
  const board = useMasterBoard();
  const {expired,dismissAlarm} = useTimerAlarm(board,boardRevision);
  const active = activeSceneIn(workspace);
  const classic = workspace.preferences.interfaceStyle !== 'fantasy';
  React.useLayoutEffect(() => {
    window.dashboardFiles?.theme?.(workspace.preferences.isDarkTheme, classic);
  }, [workspace.preferences.isDarkTheme, classic]);
  const [snapToGrid, setSnapToGrid] = useWorkspaceEntry('preferences', 'snapToGrid');
  const [isDarkTheme, setIsDarkTheme] = useWorkspaceEntry('preferences', 'isDarkTheme');
  const { load, save, busy, fileError, setFileError } = useWorkspaceFiles();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  
  const [isConfirmOpen, setIsConfirmOpen] = useState(false); // Для кастомного окна очистки стола

  // Всплывающее уведомление (Toast)
  const [toast, setToast] = useState(null);
  const [request, setRequest] = useState(null);
  function openWindow(target) {
    setIsSidebarOpen(false);
    setRequest(target);
    navigate('/');
  }

  // Restore the exact previous roster and linked effects only while no later edit could be lost.
  function discard(reason, change) {
    const before = workspace.modules;
    const after = change(before);
    if (!updateWorkspace(current => current.modules === before ? {...current, modules:after} : current)) return;
    setToast({message:t('search.'+reason),actionLabel:t('search.undo'),before,after,revision:boardRevision});
  }
  const stale = toast?.after && (toast.after !== workspace.modules || toast.revision !== boardRevision);
  useEffect(() => { if (stale) setToast(null); }, [stale]);
  function acceptToast() {
    if (toast.after) {
      updateWorkspace(current => current.modules === toast.after ? {...current,modules:toast.before} : current);
    } else navigate(toast.actionPath || '/');
    setToast(null);
  }

  useEffect(() => {
    function handleShortcut(event) {
      if (event.target.closest?.('.health-dialog') || event.defaultPrevented || event.repeat || event.isComposing || event.target.closest?.('[data-capture-shortcut]')) return;
      const binding = shortcutFromEvent(event);
      if (!binding) return;
      const action = Object.keys(workspace.shortcuts).find(key => workspace.shortcuts[key] === binding);
      if (!action) return;
      if (action !== 'search' && (searchOpen || isConfirmOpen ||
        event.target.closest?.('input, textarea, select, [contenteditable="true"]'))) return;
      event.preventDefault();
      if (action === 'search') {
        if (!isConfirmOpen) setSearchOpen(open => !open);
      } else if (action === 'addModule') {
        openWindow({ menu: true });
      } else if (action === 'roll') {
        const panel = document.getElementById('quick-dice-panel');
        panel.showPopover();
        panel.querySelector('[data-die="20"]').click();
      } else if (action === 'timer') {
        board.quickTimer();
        navigate('/');
      } else {
        navigate(SECTION_ROUTES[action]);
      }
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [workspace.shortcuts, board, isConfirmOpen, navigate, searchOpen]);

  // Функция показа уведомлений
  function showToast(message, actionLabel = t('common.sendToTable'), actionPath = '/') {
    setToast({ message, actionLabel, actionPath });
  }

  // Автоматическое скрытие тоста
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, toast.after ? 10000 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  function handleSendToInitiative(roster, encounterTitle) {
    if (!Array.isArray(roster) || roster.length === 0) return;
    const count = board.addEncounter(roster);
    showToast(t('table.sentInitiative', { count, title: encounterTitle || t('nav.encounters') }));
  }

  function handleSendToNotes(noteText, noteTitle) {
    if (!noteText) return;
    board.addNote(noteText);
    showToast(t('table.sentNotes', { title: noteTitle || t('modules.notes') }));
  }

  // === ОЧИСТКА СТОЛА (КАСТОМНОЕ ОКНО) ===
  function handleClearBoardClick() {
    setIsConfirmOpen(true);
  }

  function confirmClear() {
    discard('cleared', () => []);
    setIsConfirmOpen(false);
  }

  async function handleSaveConfig() {
    if (await save()) showToast(t('workspace.exported'));
  }

  async function handleLoadConfig() {
    if (await load()) showToast(t('workspace.imported'));
  }

  // 3. РАЗМЕТКА
  return (
    <div className={'app-container '+(trials?'ds-trials':'ds-shell')+(compact?' ds-compact':'')} data-style={classic?'classic':'fantasy'} data-theme={isDarkTheme ? 'dark' : 'light'}>
      
      {/* Боковая шторка навигации */}
      {(trials || classic) && <Sidebar
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        isDarkTheme={isDarkTheme}
        onToggleTheme={() => setIsDarkTheme(!isDarkTheme)}
        onSearch={() => { setIsSidebarOpen(false); setSearchOpen(true); }}
      />}
      {!trials && <AppNavigation classic={classic} onMenu={()=>setIsSidebarOpen(true)} compact={compact} toggle={()=>setCompact(!compact)}
        onTheme={()=>setIsDarkTheme(!isDarkTheme)} onSearch={()=>setSearchOpen(true)}/>}
      <QuickDice />
      {expired && (
        <aside className="timer-alert">
          <button type="button" className="alarm-open" onClick={() => {
            dismissAlarm();
            openWindow({id:expired.id});
          }}>
            <AlarmClock size={20}/>
            <span role="status">{t('countdown.timeUp')} · {expired.data.title || t('modules.timer.title')}</span>
          </button>
          <button type="button" className="workspace-icon-button" aria-label={t('common.close')}
            onClick={dismissAlarm}><X size={16}/></button>
        </aside>
      )}

      {searchOpen && (
        <QuickSearch onClose={() => setSearchOpen(false)} onSection={navigate}
          onModule={type => openWindow({type})} onWindow={(id,rowId) => openWindow({id,rowId})}
          onMaterial={(kind, material) => {
            updateWorkspace(previous => ({
              ...previous, activeMaterials: { ...previous.activeMaterials, [kind]: material },
            }));
            navigate(MATERIAL_ROUTES[kind]);
          }} />
      )}

        {(fileError || error) && (
          <div className="workspace-error" role="alert">
            <span>{t('workspace.' + ((fileError==='fileTooLarge'?'storageTooLarge':fileError) || error))}</span>
            {fileError && <button className="sort-btn" onClick={() => setFileError(null)}>{t('common.close')}</button>}
          </div>
        )}

        {/* --- ГЛАВНЫЙ ЭКРАН (МЕНЯЕТСЯ РОУТЕРОМ) --- */}
        <main className='main-board'>
          <Routes>
            
            {/* СТРАНИЦА 1: СТОЛ (Путь по умолчанию "/") */}
            <Route path="/" element={
              <>
                {classic && active && <span className="table-scene">{active.campaign.name} · {active.scene.name}</span>}
                <MasterBoard key={boardRevision} board={board} snapToGrid={snapToGrid}
                  request={request} onHandled={() => setRequest(null)} onDiscard={discard}
                  handleClearBoardClick={handleClearBoardClick} />
              </>
            } />

            <Route path="/campaigns" element={<CampaignsTab />} />

            {/* СТРАНИЦА: МАСТЕРСКАЯ ИСПЫТАНИЙ */}
            <Route path="/trials" element={<TrialsTab onOpenSidebar={() => setIsSidebarOpen(true)} />} />

            {/* СТРАНИЦА: ГЕНЕРАТОРЫ */}
            <Route path="/generators" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/npc" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/tavern" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/shops" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/quests" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/encounters" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/dungeon" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />
            <Route path="/generators/loot" element={<GeneratorsTab onSendToInitiative={handleSendToInitiative} onSendToNotes={handleSendToNotes} />} />

            {/* СТРАНИЦА 2: СПРАВОЧНИК ЦЕН */}
            <Route path="/prices" element={<PricesTab />} />

            {/* СТРАНИЦА 3: КАЛЬКУЛЯТОР ЛУТА */}
            <Route path="/calculator" element={<CalculatorTab />} />

            {/* СТРАНИЦА 4: СПРАВОЧНИК */}
            <Route path="/rules" element={<RulesTab />} />

            {/* СТРАНИЦА 5: НАСТРОЙКИ */}
            <Route path="/settings" element={
              <SettingsTab snapToGrid={snapToGrid} setSnapToGrid={setSnapToGrid} isDarkTheme={isDarkTheme} setIsDarkTheme={setIsDarkTheme} onSave={handleSaveConfig} onLoad={handleLoadConfig} filesBusy={busy} />
            } />

          </Routes>
        </main>

        {/* === ВСПЛЫВАЮЩИЙ ТОСТ СВЯЗКИ СО СТОЛОМ === */}
        {toast && !stale && (
          <aside aria-label={t('table.notification')} className="table-toast-banner">
            <div className="table-toast-content">
              {toast.after ? <Undo2 size={18}/> : <Sparkles size={18} color="var(--accent-gold)" />}
              <span role="status" className="table-toast-text">{toast.message}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button 
                type="button" 
                className="table-toast-action-btn"
                onClick={acceptToast}
              >
                {toast.actionLabel}{!toast.after && ' →'}
              </button>
              <button 
                type="button" 
                className="table-toast-close-btn"
                onClick={() => setToast(null)}
                title={t('common.close')}
              >
                ✕
              </button>
            </div>
          </aside>
        )}

        {/* === КАСТОМНОЕ ОКНО ПОДТВЕРЖДЕНИЯ === */}
        {isConfirmOpen && (
          <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
          }}>
            <div style={{
              backgroundColor: 'var(--bg-module)', border: '1px solid var(--border-color)',
              padding: '25px', borderRadius: '12px', maxWidth: '400px', textAlign: 'center',
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: 'var(--text-title)'
            }}>
              <h3 style={{ marginTop: 0 }}>{t('table.clearTitle')}</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '25px', lineHeight: '1.5' }}>
                {t('table.clearText')}
              </p>
              <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
                <button onClick={() => setIsConfirmOpen(false)} style={{ padding: '10px 20px', backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-title)', borderRadius: '6px', cursor: 'pointer', transition: '0.2s' }}>
                  {t('common.cancel')}
                </button>
                <button onClick={confirmClear} style={{ padding: '10px 20px', backgroundColor: '#ef4444', border: 'none', color: 'white', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', transition: '0.2s', boxShadow: '0 4px 6px rgba(239, 68, 68, 0.3)' }}>
                  {t('table.clearConfirm')}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <HashRouter>
        <WorkspaceProvider><AppContent /></WorkspaceProvider>
      </HashRouter>
    </LanguageProvider>
  );
}

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);
