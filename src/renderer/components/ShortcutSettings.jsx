import React, { useState } from 'react';
import { Keyboard } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { useWorkspaceField } from '../workspace/WorkspaceContext.jsx';
import { DEFAULT_SHORTCUTS, shortcutFromEvent, shortcutLabel } from '../workspace/shortcuts.mjs';

export default function ShortcutSettings() {
  const { t } = useTranslation();
  const [shortcuts, setShortcuts] = useWorkspaceField('shortcuts');
  const [capture, setCapture] = useState(null);
  const [conflict, setConflict] = useState(null);
  return (
    <section className="workspace-panel">
      <h3><Keyboard size={18} /> {t('shortcuts.title')}</h3>
      <p className="workspace-muted shortcut-help">{t('shortcuts.description')}</p>
      <ul className="workspace-list">
        {Object.entries(shortcuts).map(([action, key]) => (
          <li key={action} className="workspace-list-item">
            <span>{t('shortcuts.actions.' + action)}</span>
            <div className="workspace-form-row">
              <button type="button" className="sort-btn shortcut-binding" aria-pressed={capture === action}
                aria-label={t('shortcuts.change', { action: t('shortcuts.actions.' + action) })}
                data-capture-shortcut={capture === action ? 'true' : undefined}
                onClick={() => { setCapture(previous => previous === action ? null : action); setConflict(null); }}
                onBlur={() => { setCapture(null); setConflict(null); }}
                onKeyDown={event => {
                  if (capture !== action || event.key === 'Tab') return;
                  event.preventDefault();
                  event.stopPropagation();
                  if (event.key === 'Escape') {
                    setCapture(null);
                    setConflict(null);
                    return;
                  }
                  const shortcut = shortcutFromEvent(event);
                  if (!shortcut) return;
                  const occupied = Object.keys(shortcuts).find(item => item !== action && shortcuts[item] === shortcut);
                  if (occupied) {
                    setConflict(occupied);
                    return;
                  }
                  setShortcuts(previous => ({ ...previous, [action]: shortcut }));
                  setCapture(null);
                  setConflict(null);
                }}>
                {capture === action ? t('shortcuts.press') : shortcutLabel(key) || t('shortcuts.unassigned')}
              </button>
              <button type="button" className="sort-btn" disabled={!key}
                aria-label={t('shortcuts.clear', { action: t('shortcuts.actions.' + action) })}
                onClick={() => setShortcuts(previous => ({ ...previous, [action]: null }))}>
                {t('shortcuts.remove')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {conflict && <p role="status">{t('shortcuts.conflict', { action: t('shortcuts.actions.' + conflict) })}</p>}
      <button type="button" className="sort-btn" onClick={() => setShortcuts({ ...DEFAULT_SHORTCUTS })}>{t('shortcuts.reset')}</button>
    </section>
  );
}
