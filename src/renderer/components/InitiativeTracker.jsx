import React, { useId, useState } from 'react';
import BoardModule from './BoardModule.jsx';
import { healthShortcut } from './HealthDialog.jsx';
import { HeartPulse, Shield, Swords, Plus, ArrowDown10, Trash2, ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { hpMeter, changeParticipant, COMBAT_LIMITS, initiativeOrder, orderedCombatants } from '../workspace/combat.mjs';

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
  onHealth,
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
  const list = React.useRef(null);
  const newParticipant = React.useRef(null);
  const [conditionsFor, setConditionsFor] = useState(null);
  const conditionsId = useId();
  const roster = orderedCombatants(participants);
  const active = roster.find(participant => participant.id === combat?.activeId);
  React.useLayoutEffect(() => {
    if (newParticipant.current !== participants.at(-1)?.id) return;
    newParticipant.current = null;
    const input = list.current.querySelector('.combat-participant:last-child .ds-person input');
    input?.focus({preventScroll:true});
    input?.scrollIntoView({block:'nearest'});
  }, [participants]);

  React.useLayoutEffect(() => {
    list.current.querySelector('.combat-participant.active')?.scrollIntoView({block:'nearest'});
  }, [active?.id, isMinimized]);

  const canGoBack = active && (combat.round > 1 || roster[0] !== active);

  // --- Функции управления списком ---
  const handleAddParticipant = () => {
    const newId = crypto.randomUUID();
    newParticipant.current = newId;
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
    <BoardModule className="ds-initiative" {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      {/* 1. ШАПКА */}
      <ModuleHeader icon={Swords} title={t('modules.initiative.title')}
        summary={active && [t('combat.roundNumber', {round:combat.round}),active.name || t('combat.unnamed')].join(' · ')}
        {...{isPinned, isMinimized, setIsPinned, setIsMinimized, onClose}}>
        <button type="button" className="health-trigger" aria-label={t('health.title')} title={t('health.title')}
          disabled={!participants.length} onClick={() => onHealth(active?.id ?? participants[0]?.id)}>
          <HeartPulse size={17}/>
        </button>
      </ModuleHeader>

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
            disabled={!roster.length} onClick={() => onStep(1)}><span>{t('combat.next')}</span><ChevronRight size={16} /></button>
        </div>
        
        <div ref={list} style={{
          flex: 1, 
          overflowY: 'auto', 
          overflowX: 'hidden', /* Жестко запрещаем горизонтальный ползунок */
          paddingRight: '4px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '8px', 
          marginBottom: '10px' 
        }}>
          <div className="ds-columns" style={participantLabelsStyle} aria-hidden="true">
            <span style={{ textAlign: 'left', paddingLeft: '8px' }}>{t('modules.initiative.name')}</span>
            <span>{t('modules.initiative.init')}</span>
            <span>{t('modules.initiative.ac')}</span>
            <span>{t('modules.initiative.hp')}</span>
          </div>
          {participants.map((p,index) => (
            <div key={p.id} tabIndex={-1} data-board-row={p.id} style={participantRowStyle} className={active === p ? 'combat-participant active' : 'combat-participant'}>
              
              <div className="ds-person">
              <span className="ds-avatar" data-hue={index%5} aria-hidden="true">{p.name?.trim()?.[0]?.toUpperCase()||<Shield size={15}/>}</span>
              <input
                type="text"
                placeholder={t('modules.initiative.name')}
                aria-label={t('modules.initiative.name')}
                title={p.name || undefined}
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
              
              </div>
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
              
              <div className="hp-cell">
              <input
                type="number"
                min={COMBAT_LIMITS.hp[0]} max={p.maxHp === '' ? COMBAT_LIMITS.hp[1] : p.maxHp ?? COMBAT_LIMITS.hp[1]}
                placeholder={t('modules.initiative.hp')}
                aria-label={t('modules.initiative.hpTitle')}
                title={t('modules.initiative.hpTitle') + ' · ' + t('health.hint')}
                onKeyDown={event => healthShortcut(event, mode => onHealth(p.id,mode))}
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
              {Number(p.maxHp)>0 && <small>/ {p.maxHp}</small>}
              <HealthBar hp={p.hp} max={p.maxHp} />
              </div>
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

function HealthBar({hp,max}) {
  const meter=hpMeter(hp,max);
  return meter && <div role="meter" aria-label="HP" aria-valuenow={Number(hp)} aria-valuemin={0} aria-valuemax={Number(max)}
    title={hp+' / '+max} style={{height:5,borderRadius:4,overflow:'hidden',background:'var(--border-color)'}}>
    <div style={{height:'100%',background:meter.color,width:meter.percent+'%'}} />
  </div>;
}
