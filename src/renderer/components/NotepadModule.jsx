import React, { useState } from 'react';
import BoardModule from './BoardModule.jsx';
import { StickyNote, Save, FolderOpen, Trash2 } from 'lucide-react';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
export default function NotepadModule({ onClose, title, setTitle, text, setText, replaceText, isPinned, setIsPinned, isMinimized, setIsMinimized, snapToGrid, front, onActivate, layout, setLayout }) {

  const { t } = useTranslation();
  const [fileError, setFileError] = useState(null);
  const [filesBusy, setFilesBusy] = useState(false);

  async function transferNote(load) {
    setFileError(null);
    setFilesBusy(true);
    try {
      const result = load ? await window.dashboardFiles.openNote() : await window.dashboardFiles.saveNote(text);
      if (result?.error) setFileError(result.error);
      if (load && result?.text !== undefined && result.text !== text) {
        if (text) replaceText(result.text, 'replaced');
        else setText(result.text);
      }
    } catch {
      setFileError(load ? 'fileReadFailed' : 'fileWriteFailed');
    } finally {
      setFilesBusy(false);
    }
  }

  return (
    <BoardModule className="ds-notes" {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      <ModuleHeader icon={StickyNote} title={title || t('modules.notes.title')}
        summary={title || text.trim().split('\n', 1)[0]}
        rename={{label:t('search.rename'),value:title,save:setTitle}}
        {...{isPinned, isMinimized, setIsPinned, setIsMinimized, onClose}}/>

      <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 40px)' }}>
        <div className="tracker-body-inner" style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, height: '100%' }}>
          
          <textarea
            aria-label={title || t('modules.notes.title')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('modules.notes.placeholder')}
            style={{
              flex: 1,
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              padding: '12px',
              fontFamily: 'inherit',
              fontSize: '14px',
              resize: 'none',
              outline: 'none',
              width: '100%',
              boxSizing: 'border-box'
            }}
          />

          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="sort-btn" onClick={() => transferNote(false)} disabled={filesBusy} style={{ flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Save size={16} /> .txt
            </button>
            <button className="sort-btn" onClick={() => transferNote(true)} disabled={filesBusy} style={{ flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <FolderOpen size={16} /> {t('modules.notes.load')}
            </button>
            <button className="sort-btn" disabled={!text || filesBusy} onClick={() => replaceText('', 'erased')} style={{ flex: 1, margin: 0, padding: '8px 0', backgroundColor: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Trash2 size={16} /> {t('modules.notes.clear')}
            </button>
          </div>
        </div>
        {fileError && <p role="alert">{t('workspace.' + fileError)}</p>}
      </div>
    </BoardModule>
  );
}