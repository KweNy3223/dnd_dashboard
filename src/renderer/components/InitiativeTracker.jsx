import React, { useId, useState } from 'react';
import BoardModule from './BoardModule.jsx';
import { Swords, Plus, ArrowDown10, Trash2, ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import ModuleHeaderActions from './ModuleHeaderActions.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { changeParticipant, COMBAT_LIMITS, initiativeOrder, orderedCombatants } from '../workspace/combat.mjs';

const participantRowStyle = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 44px 40px 44px 24px 24px',
  alignItems: 'center',
  gap: '4px',
};

const participantLabelsStyle = {
  ...participantRowStyle,
  position: 'sticky',
  top: 0,
  zIndex: 1,
  background: 'var(--bg-module)',
  color: 'var(--text-muted)',
  fontSize: '12px',
  fontWeight: 600,
  textAlign: 'center',
};

export default function InitiativeTracker({ 
  onClose, 
  participants, 
  setParticipants, 
  combat,
  onStep,
  isPinned, 
  setIsPinned, 
  isMinimized, 
  setIsMinimized, 
  snapToGrid,
  front,
  onActivate,
  layout, 
  setLayout 
}) {

  const { t } = useTranslation();
  const [conditionsFor, setConditionsFor] = useState(null);
  const conditionsId = useId();
  const roster = orderedCombatants(participants);
  const active = roster.find(participant => participant.id === combat?.activeId);
  const canGoBack = active && (combat.round > 1 || roster[0] !== active);

  // --- Функции управления списком ---
  const handleAddParticipant = () => {
    const newId = crypto.randomUUID();
    setParticipants([...participants, { id: newId, name: '', init: '', ac: '', hp: '', conditions: '' }]);
  };

  const handleRemoveParticipant = (id) => {
    setParticipants(participants.filter(p => p.id !== id));
  };

  const handleUpdateParticipant = (id, field, value) => {
    setParticipants(participants.map(p => p.id === id ? changeParticipant(p, field, value) : p));
  };

  const handleSort = () => {
    setParticipants(initiativeOrder(participants));
  };

  return (
    <BoardModule {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      {/* 1. ШАПКА */}
      <div className="tracker-header">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
          <Swords size={20} /> {t('modules.initiative.title')}
        </h3>
        <ModuleHeaderActions isPinned={isPinned} isMinimized={isMinimized}
          setIsPinned={setIsPinned} setIsMinimized={setIsMinimized} onClose={onClose} />
      </div>

      {/* 2. ТЕЛО */}
      <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 40px)' }}>
        <div className="combat-turn">
          <button type="button" className="workspace-icon-button" aria-label={t('combat.previous')} title={t('combat.previous')}
            disabled={!canGoBack} onClick={() => onStep(-1)}><ChevronLeft size={16} /></button>
          <span className="combat-turn-caption" aria-live="polite">
            {active ? <>
              <span>{t('combat.roundNumber', { round: combat.round })}</span>
              <strong title={active.name}>{active.name || t('combat.unnamed')}</strong>
            </> : t('combat.ready')}
          </span>
          <button type="button" className="workspace-icon-button" aria-label={t('combat.next')} title={t('combat.next')}
            disabled={!roster.length} onClick={() => onStep(1)}><ChevronRight size={16} /></button>
        </div>
        
        <div style={{ 
          flex: 1, 
          overflowY: 'auto', 
          overflowX: 'hidden', /* Жестко запрещаем горизонтальный ползунок */
          paddingRight: '4px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '8px', 
          marginBottom: '10px' 
        }}>
          <div style={participantLabelsStyle} aria-hidden="true">
            <span style={{ textAlign: 'left', paddingLeft: '8px' }}>{t('modules.initiative.name')}</span>
            <span>{t('modules.initiative.init')}</span>
            <span>{t('modules.initiative.ac')}</span>
            <span>{t('modules.initiative.hp')}</span>
          </div>
          {participants.map((p) => (
            <div key={p.id} style={participantRowStyle} className={active === p ? 'combat-participant active' : 'combat-participant'}>
              
              <input
                type="text"
                placeholder={t('modules.initiative.name')}
                aria-label={t('modules.initiative.name')}
                value={p.name}
                onChange={(e) => handleUpdateParticipant(p.id, 'name', e.target.value)}
                style={{ 
                  width: '100%',
                  minWidth: 0,
                  padding: '8px', 
                  borderRadius: '4px', 
                  border: '1px solid var(--border-color)', 
                  background: 'var(--bg-input)', 
                  color: 'var(--text-primary)',
                  boxSizing: 'border-box' 
                }}
              />
              
              <input
                type="number"
                min={COMBAT_LIMITS.init[0]} max={COMBAT_LIMITS.init[1]}
                placeholder={t('modules.initiative.init')}
                aria-label={t('modules.initiative.initTitle')}
                title={t('modules.initiative.initTitle')}
                value={p.init ?? ''}
                onChange={(e) => handleUpdateParticipant(p.id, 'init', e.target.value)}
                style={{ 
                  width: '100%',
                  minWidth: 0,
                  padding: '8px 2px', 
                  borderRadius: '4px', 
                  border: '1px solid var(--border-color)', 
                  background: 'var(--bg-input)', 
                  color: 'var(--text-primary)',
                  boxSizing: 'border-box', 
                  textAlign: 'center' 
                }}
              />

              <input
                type="number"
                min={COMBAT_LIMITS.ac[0]} max={COMBAT_LIMITS.ac[1]}
                placeholder={t('modules.initiative.ac')}
                aria-label={t('modules.initiative.acTitle')}
                title={t('modules.initiative.acTitle')}
                value={p.ac ?? ''}
                onChange={(e) => handleUpdateParticipant(p.id, 'ac', e.target.value)}
                style={{ 
                  width: '100%',
                  minWidth: 0,
                  padding: '8px 2px', 
                  borderRadius: '4px', 
                  border: '1px solid var(--border-color)', 
                  background: 'var(--bg-input)', 
                  color: 'var(--initiative-ac-text)',
                  fontWeight: '600',
                  boxSizing: 'border-box', 
                  textAlign: 'center' 
                }}
              />
              
              <input
                type="number"
                min={COMBAT_LIMITS.hp[0]} max={p.maxHp === '' ? COMBAT_LIMITS.hp[1] : p.maxHp ?? COMBAT_LIMITS.hp[1]}
                placeholder={t('modules.initiative.hp')}
                aria-label={t('modules.initiative.hpTitle')}
                title={t('modules.initiative.hpTitle')}
                value={p.hp ?? ''}
                onChange={(e) => handleUpdateParticipant(p.id, 'hp', e.target.value)}
                style={{ 
                  width: '100%',
                  minWidth: 0,
                  padding: '8px 2px', 
                  borderRadius: '4px', 
                  border: '1px solid var(--border-color)', 
                  background: 'var(--bg-input)', 
                  color: 'var(--initiative-hp-text)',
                  fontWeight: '600',
                  boxSizing: 'border-box', 
                  textAlign: 'center' 
                }}
              />
              
              <button type="button" className={p.conditions?.trim() ? 'workspace-icon-button has-condition' : 'workspace-icon-button'}
                aria-label={t('combat.conditions')} title={p.conditions?.trim() || t('combat.conditions')}
                aria-expanded={conditionsFor === p.id}
                aria-controls={conditionsFor === p.id ? conditionsId : undefined}
                onClick={() => setConditionsFor(current => current === p.id ? null : p.id)}>
                <Tag size={14} />
              </button>
              <button type="button" className="workspace-icon-button delete-btn" onClick={() => handleRemoveParticipant(p.id)}
                aria-label={t('combat.removeParticipant')} title={t('combat.removeParticipant')}>
                <Trash2 size={14} />
              </button>
              {conditionsFor === p.id && (
                <input id={conditionsId} className="combat-conditions" value={p.conditions ?? ''}
                  aria-label={t('combat.conditions')} placeholder={t('combat.conditions')}
                  onChange={event => handleUpdateParticipant(p.id, 'conditions', event.target.value)} />
              )}
              
            </div>
          ))}
        </div>

        {/* Кнопки управления в самом низу */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="sort-btn" onClick={handleAddParticipant} style={{ flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Plus size={16} /> {t('modules.initiative.add')}
          </button>
          <button className="sort-btn" onClick={handleSort} style={{ flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <ArrowDown10 size={16} /> {t('modules.initiative.sort')}
          </button>
        </div>

      </div>
    </BoardModule>
  );
}
