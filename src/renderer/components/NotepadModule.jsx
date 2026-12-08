import React, { useState } from 'react';
import BoardModule from './BoardModule.jsx';
import { StickyNote, Save, FolderOpen, Trash2 } from 'lucide-react';
import ModuleHeaderActions from './ModuleHeaderActions.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
export default function NotepadModule({ onClose, text, setText, isPinned, setIsPinned, isMinimized, setIsMinimized, snapToGrid, front, onActivate, layout, setLayout }) {

  const { t } = useTranslation();
  const [fileError, setFileError] = useState(null);
  const [filesBusy, setFilesBusy] = useState(false);

  async function transferNote(load) {
    setFileError(null);
    setFilesBusy(true);
    try {
      const result = load ? await window.dashboardFiles.openNote() : await window.dashboardFiles.saveNote(text);
      if (result?.error) setFileError(result.error);
      if (load && result?.text !== undefined) setText(result.text);
    } catch {
      setFileError(load ? 'fileReadFailed' : 'fileWriteFailed');
    } finally {
      setFilesBusy(false);
    }
  }

  return (
    <BoardModule {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
        <div className="tracker-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <StickyNote size={20} /> {t('modules.notes.title')}
            </h3>
            <ModuleHeaderActions isPinned={isPinned} isMinimized={isMinimized}
              setIsPinned={setIsPinned} setIsMinimized={setIsMinimized} onClose={onClose} />
        </div>

      <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 40px)' }}>
        <div className="tracker-body-inner" style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, height: '100%' }}>
          
          <textarea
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
            <button className="sort-btn" onClick={() => setText('')} style={{ flex: 1, margin: 0, padding: '8px 0', backgroundColor: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Trash2 size={16} /> {t('modules.notes.clear')}
            </button>
          </div>
        </div>
        {fileError && <p role="alert">{t('workspace.' + fileError)}</p>}
      </div>
    </BoardModule>
  );
}