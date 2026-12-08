import React, { useLayoutEffect, useRef, useState } from 'react';
import { Trash2, Swords, Dices, StickyNote, Hourglass, Sparkles, Skull } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import DiceRoller from './DiceRoller.jsx';
import InitiativeTracker from './InitiativeTracker.jsx';
import NotepadModule from './NotepadModule.jsx';
import TimerModule from './TimerModule.jsx';
import EffectTracker from './EffectTracker.jsx';
import BossTracker from './BossTracker.jsx';
import { changeParticipant } from '../workspace/combat.mjs';
import { visibleLayout } from '../workspace/boardLayout.mjs';

const moduleDefinitions = {
  initiative: { Icon: Swords, Component: InitiativeTracker, fields: { participants: ['setParticipants', []] } },
  dice: { Icon: Dices, Component: DiceRoller, fields: { history: ['setHistory', []] } },
  notes: { Icon: StickyNote, Component: NotepadModule, fields: { text: ['setText', ''] } },
  timer: { Icon: Hourglass, Component: TimerModule, fields: { timer: ['setTimer'] } },
  effects: { Icon: Sparkles, Component: EffectTracker, fields: { effects: ['setEffects', []] } },
  bossTracker: { Icon: Skull, Component: BossTracker, fields: { bossData: ['setBossData'] } },
};

export default function MasterBoard({ board, snapToGrid, handleClearBoardClick }) {
  const { t } = useTranslation();
  const [isModuleMenuOpen, setIsModuleMenuOpen] = useState(false);
  const [frontModule, setFrontModule] = useState(null);
  const surface = useRef(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const { modules, addModule, removeModule, updateModuleData, step } = board;
  const primaryInitiative = modules.find(module => module.type === 'initiative');
  const participants = primaryInitiative?.data.participants || [];
  const round = primaryInitiative?.data.combat?.round;

  useLayoutEffect(() => {
    const node = surface.current;
    const measure = () => setViewport({ width: node.clientWidth, height: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function updateBossParticipant(id, field, value) {
    updateModuleData(primaryInitiative.id, data => ({
      participants: data.participants.map(participant => participant.id === id
        ? changeParticipant(participant, field, value) : participant),
    }));
  }

  return (
    <div ref={surface} className="table-surface">
      {modules.map(item => {
        const definition = moduleDefinitions[item.type];
        if (!definition) return null;
        const { Component, fields } = definition;
        const layout = visibleLayout(item.type, item.data.layout, viewport, item.data.isMinimized);
        const change = field => value => updateModuleData(item.id, { [field]: value });
        const props = {};
        for (const [field, [setter, fallback]] of Object.entries(fields)) {
          props[field] = item.data[field] ?? fallback;
          props[setter] = change(field);
        }
        if (item.type === 'initiative') {
          props.combat = item.data.combat;
          props.onStep = direction => step(item.id, direction);
        }
        if (item.type === 'dice') {
          props.latestRoll = item.data.latestRoll;
          props.recordRoll = ({ entry, latestRoll }) => updateModuleData(item.id, data => ({
            latestRoll,
            history: [entry, ...(data.history || [])],
          }));
        }
        if (item.type === 'effects') {
          props.round = round;
          props.participants = participants;
        }
        if (item.type === 'bossTracker') {
          props.participants = participants;
          props.participantId = item.data.participantId;
          props.setParticipantId = change('participantId');
          props.onParticipantChange = updateBossParticipant;
        }
        return (
          <Component key={item.id} {...props} snapToGrid={snapToGrid}
            front={frontModule === item.id} onActivate={() => setFrontModule(item.id)}
            onClose={() => removeModule(item.id)}
            isPinned={item.data.isPinned} setIsPinned={change('isPinned')}
            isMinimized={item.data.isMinimized} setIsMinimized={change('isMinimized')}
            layout={layout} setLayout={value => change('layout')({ ...item.data.layout, ...value })} />
        );
      })}

      <div className="table-actions">
        {isModuleMenuOpen && (
          <div className="fab-menu">
            {Object.entries(moduleDefinitions).map(([name, { Icon }]) => (
              <button key={name} type="button" onClick={() => {
                addModule(name);
                setIsModuleMenuOpen(false);
              }}>
                <Icon size={16} aria-hidden="true" />
                <span>{t('modules.' + name)}</span>
              </button>
            ))}
          </div>
        )}
        {modules.length > 0 && !isModuleMenuOpen && (
          <button type="button" className="trash-btn" onClick={handleClearBoardClick}
            aria-label={t('table.clearBoard')} title={t('table.clearBoard')}>
            <Trash2 size={20} />
          </button>
        )}
        <button type="button" className={isModuleMenuOpen ? 'fab-button open' : 'fab-button'}
          onClick={() => setIsModuleMenuOpen(open => !open)} aria-expanded={isModuleMenuOpen}
          aria-label={t('table.addModule')} title={t('table.addModule')}>+</button>
      </div>
    </div>
  );
}
