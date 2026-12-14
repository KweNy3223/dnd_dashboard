import React, { useRef } from 'react';
import BoardModule from './BoardModule.jsx';
import { healthShortcut } from './HealthDialog.jsx';
import { HeartPulse, Skull, Heart, Shield, Zap, ChevronDown, Check, Link2 } from 'lucide-react';
import ModuleHeader from './ModuleHeader.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { targetOptions, changeParticipant, combatNumber, orderedCombatants } from '../workspace/combat.mjs';

const legendaryCounters = [
  { field: 'legResistances', label: 'legendaryResistances', Icon: Shield },
  { field: 'legActions', label: 'legendaryActions', Icon: Zap, color: '#3b82f6' },
];

export default function BossTracker({ 
  onClose, 
  bossData = { name: '', currentHp: 100, maxHp: 100, legResistances: 3, legActions: 3 },
  setBossData, 
  participants = [],
  participantId,
  setParticipantId,
  onParticipantChange,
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
  const participantList = useRef(null);
  const roster = orderedCombatants(participants);
  const participant = roster.find(item => item.id === participantId);
  const currentHp = combatNumber('hp', participant ? participant.hp : bossData.currentHp);
  const maxHp = combatNumber('maxHp', participant ? participant.maxHp : bossData.maxHp);
  const name = participant ? participant.name : bossData.name;

  const adjust = mode => onHealth(participant, {name, hp:currentHp, maxHp}, mode);

  function chooseParticipant(id) {
    setParticipantId(id);
    const list = participantList.current;
    list.open = false;
    list.querySelector('summary').focus();
  }

  const updateData = (field, value) => {
    if (participant && ['name', 'currentHp', 'maxHp'].includes(field)) {
      onParticipantChange(participant.id, field === 'currentHp' ? 'hp' : field, value);
      return;
    }
    if (field === 'currentHp' || field === 'maxHp') {
      const { hp, maxHp: maximum } = changeParticipant({ hp: currentHp, maxHp }, field === 'currentHp' ? 'hp' : field, value);
      setBossData({ ...bossData, currentHp: hp, maxHp: maximum });
      return;
    }
    setBossData({ ...bossData, [field]: value });
  };

  const handleHpChange = (delta) => {
    updateData('currentHp', Number(currentHp) + delta);
  };

  // Вычисляем процент здоровья для полоски
  const hpPercent = maxHp > 0 ? Math.max(0, Math.min(100, (Number(currentHp) / maxHp) * 100)) : 0;
  
  // Цвет полоски меняется в зависимости от состояния
  const getHpColor = () => {
    if (hpPercent > 50) return '#22c55e'; // Зеленый
    if (hpPercent > 20) return '#eab308'; // Желтый
    return '#ef4444'; // Красный
  };

  return (
    <BoardModule className="boss-card" {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      {/* 1. ШАПКА */}
      <ModuleHeader icon={Skull} title={t('modules.boss.title')}
        summary={[name || t('modules.boss.title'), currentHp + ' / ' + maxHp].join(' · ')}
        {...{isPinned, isMinimized, setIsPinned, setIsMinimized, onClose}}>
        <button type="button" className="health-trigger" aria-label={t('health.title')} title={t('health.title')}
          onClick={() => adjust()}><HeartPulse size={17}/></button>
      </ModuleHeader>

      {/* 2. ТЕЛО */}
      <div className={`tracker-body boss-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined}>
        {roster.length > 0 && (
          <details className="boss-participants" ref={participantList}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={event => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.preventDefault();
              event.stopPropagation();
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary').focus();
            }}>
            <summary title={t('combat.linkBoss')}>
              <Link2 size={15} aria-hidden="true" />
              <span>{participant ? participant.name || t('combat.unnamed') : t('combat.linkBoss')}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <ul aria-label={t('combat.linkBoss')}>
              {roster.map(item => (
                <li key={item.id}>
                  <button type="button" aria-pressed={participant === item} onClick={() => chooseParticipant(item.id)}>
                    <span>{targetOptions(participants).find(o=>o.id===item.id)?.label}</span>
                    {participant === item && <Check size={14} aria-hidden="true" />}
                  </button>
                </li>
              ))}
              {participant && <li><button type="button" onClick={() => chooseParticipant(undefined)}>{t('combat.unlinkBoss')}</button></li>}
            </ul>
          </details>
        )}
        
        {/* Имя Босса */}
        <input
          type="text"
          placeholder={t('modules.boss.namePlaceholder')}
          aria-label={t('modules.boss.namePlaceholder')}
          value={name ?? ''}
          onChange={(e) => updateData('name', e.target.value)}
          className="boss-name"
        />

        {/* Блок Здоровья */}
        <div className="boss-health">
          <div className="boss-health-header">
            <div className="boss-health-label">
              <Heart size={16} /> {t('modules.boss.health')}
            </div>
            <div className="boss-hp-inputs">
              <input 
                type="number" 
                aria-label={t('combat.currentHp')} min="0" max={maxHp === '' ? 99999 : maxHp}
                title={t('health.hint')} onKeyDown={event => healthShortcut(event, adjust)}
                value={currentHp}
                onChange={(e) => updateData('currentHp', e.target.value)}
              />
              <span aria-hidden="true">/</span>
              <input 
                type="number" 
                aria-label={t('combat.maxHp')} min="0" max="99999"
                value={maxHp}
                onChange={(e) => updateData('maxHp', e.target.value)}
              />
            </div>
          </div>

          {/* Визуальная полоска ХП */}
          <div className="boss-health-bar">
            <div style={{ 
              height: '100%', 
              width: `${hpPercent}%`, 
              backgroundColor: getHpColor(), 
              transition: 'width 0.3s ease, background-color 0.3s ease' 
            }} />
          </div>

          {/* Кнопки быстрого урона/лечения */}
          <div className="boss-hp-actions">
            {[-10, -5, 5, 10].map(delta => (
              <button type="button" key={delta} onClick={() => handleHpChange(delta)} className="sort-btn">
                {delta > 0 ? '+' : ''}{delta} {t('modules.initiative.hp')}
              </button>
            ))}
          </div>
        </div>

        {legendaryCounters.map(({ field, label, Icon, color }) => {
          const title = t('modules.boss.' + label);
          const current = bossData[field];
          return (
            <div key={field} className="boss-counter">
              <span className="boss-counter-label"><Icon size={18} color={color} /> {title}</span>
              <div className="boss-counter-dots">
                {[0, 1, 2].map(index => (
                  <button type="button" className="boss-counter-dot" key={index}
                    aria-pressed={index < current}
                    aria-label={t('combat.legendarySlot', { name: title, number: index + 1 })}
                    onClick={() => updateData(field, index < current ? index : index + 1)} />
                ))}
              </div>
            </div>
          );
        })}

      </div>
    </BoardModule>
  );
}
