import React from 'react';
import { ChevronDown, ChevronUp, Pin, PinOff, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';

export default function ModuleHeaderActions({ isPinned, isMinimized, setIsPinned, setIsMinimized, onClose }) {
  const { t } = useTranslation();
  const pinLabel = t('modules.actions.pin');
  const sizeLabel = t(isMinimized ? 'modules.actions.expand' : 'modules.actions.collapse');
  const closeLabel = t('common.close');

  return (
    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexShrink: 0 }}>
      <button type="button" onClick={() => setIsPinned(!isPinned)} aria-pressed={Boolean(isPinned)}
        aria-label={pinLabel} title={isPinned ? t('modules.actions.unpin') : pinLabel}>
        {isPinned ? <Pin size={18} aria-hidden="true" /> : <PinOff size={18} aria-hidden="true" />}
      </button>
      <button type="button" onClick={() => setIsMinimized(!isMinimized)}
        aria-expanded={!isMinimized} aria-label={sizeLabel} title={sizeLabel}>
        {isMinimized ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
      </button>
      <button type="button" className="delete-btn" onClick={onClose} style={{ padding: '0 4px' }}
        aria-label={closeLabel} title={closeLabel}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
