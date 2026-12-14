import {targetOptions} from '../workspace/combat.mjs';
import React, { useId } from 'react';
import BoardModule from './BoardModule.jsx';
import { Sparkles, Plus, Trash2, Minus, FastForward } from 'lucide-react';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { remainingRounds, setEffectDuration } from '../workspace/combat.mjs';

export default function EffectTracker({ 
  onClose, 
  effects, 
  setEffects, 
  round,
  participants = [],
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
  const options = targetOptions(participants);
  const targetsId = useId();

  // --- ФУНКЦИИ УПРАВЛЕНИЯ СПИСКОМ ---
  const handleAddEffect = () => {
    setEffects([...effects, setEffectDuration({ id: crypto.randomUUID(), name: '', target: '' }, 10, round)]);
  };

  const handleRemoveEffect = (id) => {
    setEffects(effects.filter(e => e.id !== id));
  };

  const handleUpdateEffect = (id, field, value) => {
    setEffects(effects.map(effect => {
      if (effect.id !== id) return effect;
      if (field==='target') return {...effect,target:value,targetId:options.find(o=>o.label===value)?.id};
      return field === 'duration' ? setEffectDuration(effect, value, round) : { ...effect, [field]: value };
    }));
  };

  const changeDuration = (id, delta) => {
    const effect = effects.find(item => item.id === id);
    handleUpdateEffect(id, 'duration', remainingRounds(effect, round) + delta);
  };

  // --- МАГИЧЕСКАЯ КНОПКА "СЛЕДУЮЩИЙ РАУНД" ---
  const handleNextRound = () => {
    setEffects(effects.map(e => ({
      ...e,
      // Уменьшаем у всех на 1, но не даем уйти в минус
      duration: Math.max(0, Number(e.duration || 0) - 1) 
    })));
  };

  return (
    <BoardModule className="ds-effects" {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      {/* 1. ШАПКА */}
      <ModuleHeader icon={Sparkles} title={t('modules.effects.title')}
        summary={effects.map(effect => effect.name?.trim()).filter(Boolean).join(' · ')}
        {...{isPinned, isMinimized, setIsPinned, setIsMinimized, onClose}}/>

      {/* 2. ТЕЛО */}
      <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 40px)' }}>
        <datalist id={targetsId}>
          {options.map(option => (
            <option key={option.id} value={option.label} />
          ))}
        </datalist>
        
        {/* Заголовки столбцов */}
        <div style={{ display: 'flex', gap: '6px', padding: '0 8px 6px 8px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>
          <div style={{ flex: 2 }}>{t('modules.effects.effect')}</div>
          <div style={{ flex: 2 }}>{t('modules.effects.target')}</div>
          <div style={{ width: '85px', textAlign: 'center' }}>{t('modules.effects.rounds')}</div>
          <div style={{ width: '28px' }}></div>
        </div>

        {/* Список эффектов */}
        <div className="tracker-list" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px', paddingRight: '4px' }}>
          {effects.map((e) => {
            const duration = remainingRounds(e, round);
            const isExpired = duration === 0;
            const borderColor = isExpired ? 'var(--accent-red)' : 'var(--border-color)';

            return (
              <div key={e.id} tabIndex={-1} data-board-row={e.id} className="combat-effect">
                <div className="combat-effect-fields">
                
                <input
                  type="text"
                  placeholder={t('modules.effects.namePlaceholder')}
                  aria-label={t('modules.effects.effect')}
                  value={e.name ?? ''}
                  onChange={(evt) => handleUpdateEffect(e.id, 'name', evt.target.value)}
                  style={{ 
                    flex: 2, minWidth: 0, padding: '8px', borderRadius: '4px', 
                    border: `1px solid ${borderColor}`, // Динамическая рамка
                    background: 'var(--bg-input)', color: 'var(--text-primary)', boxSizing: 'border-box',
                    transition: '0.3s'
                  }}
                />
                
                <input
                  type="text"
                  placeholder={t('modules.effects.targetPlaceholder')}
                  aria-label={t('modules.effects.target')}
                  list={targetsId}
                  value={e.target ?? ''}
                  onChange={(evt) => handleUpdateEffect(e.id, 'target', evt.target.value)}
                  style={{ 
                    flex: 2, minWidth: 0, padding: '8px', borderRadius: '4px', 
                    border: `1px solid ${borderColor}`, // Динамическая рамка
                    background: 'var(--bg-input)', color: 'var(--text-primary)', boxSizing: 'border-box',
                    transition: '0.3s'
                  }}
                />
                
                {/* Блок счетчика с кнопками */}
                <div style={{ 
                  display: 'flex', alignItems: 'center', background: 'var(--bg-input)', 
                  borderRadius: '4px', border: `1px solid ${borderColor}`, padding: '2px',
                  transition: '0.3s'
                }}>
                  <button aria-label={t('combat.fewerRounds')} onClick={() => changeDuration(e.id, -1)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '4px' }}>
                    <Minus size={14} />
                  </button>
                  
                  <input
                    type="number"
                    min="0" max="9999"
                    aria-label={t('modules.effects.rounds')}
                    value={e.duration === '' ? '' : duration}
                    onChange={(evt) => handleUpdateEffect(e.id, 'duration', evt.target.value)}
                    style={{ 
                      width: '30px', textAlign: 'center', background: 'transparent', border: 'none', 
                      color: isExpired ? 'var(--effect-expired-text)' : 'var(--text-primary)',
                      fontWeight: 'bold', padding: '4px 0', boxSizing: 'border-box' 
                    }}
                  />
                  
                  <button aria-label={t('combat.moreRounds')} onClick={() => changeDuration(e.id, 1)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: '4px' }}>
                    <Plus size={14} />
                  </button>
                </div>
                
                <button className="delete-btn" aria-label={t('combat.removeEffect')} onClick={() => handleRemoveEffect(e.id)} style={{ padding: '6px', flexShrink: 0 }}>
                  <Trash2 size={16} />
                </button>
                </div>
                {(e.name || e.target) && (isExpired || round) && (
                  <span className="combat-effect-status" aria-live="polite">
                    {isExpired ? t('combat.expired') : t('combat.expires', { round: e.expiresAtRound ?? round + duration })}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Кнопки управления внизу */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="sort-btn" onClick={handleAddEffect} style={{ flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Plus size={16} /> {t('modules.effects.add')}
          </button>
          
          {!round && <button
            className="sort-btn" 
            onClick={handleNextRound} 
            style={{ 
              flex: 1, margin: 0, padding: '8px 0', display: 'flex', alignItems: 'center', 
              justifyContent: 'center', gap: '6px', 
              backgroundColor: 'var(--accent-primary)', // Выделяем кнопку цветом
              color: 'var(--on-accent)'
            }}
          >
            <FastForward size={16} /> {t('modules.effects.nextRound')}
          </button>}
        </div>

      </div>
    </BoardModule>
  );
}
