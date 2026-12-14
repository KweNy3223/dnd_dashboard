import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import ModuleHeaderActions from './ModuleHeaderActions.jsx';

export default function ModuleHeader({ icon: Icon, title, summary, children, rename, ...actions }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const { isMinimized, setIsMinimized } = actions;
  const label = isMinimized && summary ? summary : title;
  const action = t(isMinimized ? 'modules.actions.expand' : 'modules.actions.collapse');
  return (
    <div className="tracker-header" tabIndex={-1} onDoubleClick={event => {
      if (!event.target.closest('button, input')) setIsMinimized(!isMinimized);
    }}>
      {editing && rename && !isMinimized ? (
        <input className="window-title-input" autoFocus maxLength={80}
          placeholder={rename.label} aria-label={rename.label} defaultValue={rename.value}
          onFocus={event => event.target.select()}
          onBlur={event => {
            const value = event.target.value.trim();
            if (value !== rename.value) rename.save(value);
            setEditing(false);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') event.currentTarget.value = rename.value;
            if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
          }}/>
      ) : <h3 title={[title, label !== title && label, action].filter(Boolean).join(' · ')}>
        <Icon size={20} aria-hidden="true"/>
        <span>{label}</span>
      </h3>}
      {rename && !editing && !isMinimized && (
        <button type="button" className="rename-window" title={rename.label} aria-label={rename.label}
          onClick={() => setEditing(true)}><Pencil size={15}/></button>
      )}
      {!isMinimized && children}
      <ModuleHeaderActions {...actions}/>
    </div>
  );
}
