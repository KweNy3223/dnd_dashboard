import React, { useLayoutEffect, useRef, useState } from 'react';
import { LayoutGrid, Plus, Trash2, Swords, Dices, StickyNote, Hourglass, Sparkles, Layers, ListChecks, Skull } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import DiceRoller from './DiceRoller.jsx';
import InitiativeTracker from './InitiativeTracker.jsx';
import NotepadModule from './NotepadModule.jsx';
import TimerModule from './TimerModule.jsx';
import EffectTracker from './EffectTracker.jsx';
import TaskList from './TaskList.jsx';
import ResourceCounters from './ResourceCounters.jsx';
import BossTracker from './BossTracker.jsx';
import HealthDialog from './HealthDialog.jsx';
import { applyHealth, changeParticipant } from '../workspace/combat.mjs';
import { shortcutLabel } from '../workspace/shortcuts.mjs';
import { useWorkspace } from '../workspace/WorkspaceContext.jsx';
import { arrangeModules, boardExtent, visibleLayout } from '../workspace/boardLayout.mjs';

const moduleDefinitions = {
  initiative: { Icon: Swords, Component: InitiativeTracker, fields: { participants: ['setParticipants', []] } },
  dice: { Icon: Dices, Component: DiceRoller, fields: { history: ['setHistory', []] } },
  notes: { Icon: StickyNote, Component: NotepadModule, fields: { text: ['setText', ''] } },
  timer: { Icon: Hourglass, Component: TimerModule, fields: { timer: ['setTimer'] } },
  effects: { Icon: Sparkles, Component: EffectTracker, fields: { effects: ['setEffects', []] } },
  bossTracker: { Icon: Skull, Component: BossTracker, fields: { bossData: ['setBossData'] } },
  counters: { Icon: Layers, Component: ResourceCounters, fields: {} },
  tasks: { Icon: ListChecks, Component: TaskList, fields: {} },
};

export default function MasterBoard({ board, snapToGrid, handleClearBoardClick, request, onHandled, onDiscard }) {
  const { t } = useTranslation();
  const { workspace } = useWorkspace();
  const fantasy = workspace.preferences.interfaceStyle === 'fantasy';
  const menuShortcut = shortcutLabel(workspace.shortcuts.addModule);
  const menuButton = useRef(null);
  const menu = useRef(null);
  const keyboardOpen = useRef(false);
  const [isModuleMenuOpen, setIsModuleMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [stack, setStack] = useState([]);
  const scroller = useRef(null);
  const surface = useRef(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const { modules, addModule, removeModule, updateModuleData, step } = board;
  const extent = boardExtent(modules, viewport, !fantasy);
  const canArrange = modules.some(item => !item.data.isPinned);
  function addWindow(type) {
    // New modules are placed in the first viewport even on a long table.
    scroller.current.scrollTo(0,0);
    activate(addModule(type, viewport));
  }
  function arrange() {
    const options = {classic:!fantasy, scene:!fantasy && Boolean(workspace.activeScene)};
    onDiscard('arranged', list => arrangeModules(list, viewport, options));
    scroller.current.scrollTo(0,0);
  }
  // Keep the visual stacking order independent of the combat and save order.
  const ids = new Set(modules.map(item => item.id));
  const layers = stack.filter(id => ids.has(id));
  function activate(id) {
    setStack(previous => previous.at(-1) === id ? previous :
      [...previous.filter(other => other !== id && ids.has(other)), id]);
  }
  useLayoutEffect(() => {
    if (!request || !viewport.width) return;
    setIsModuleMenuOpen(false);
    if (request.menu) {
      keyboardOpen.current = true;
      if (isModuleMenuOpen) menuButton.current.focus();
      setIsModuleMenuOpen(!isModuleMenuOpen);
    } else if (request.type) {
      addWindow(request.type);
    } else if (ids.has(request.id)) {
      const index = modules.findIndex(item => item.id === request.id);
      if (modules[index].data.isMinimized) updateModuleData(request.id, {isMinimized:false});
      activate(request.id);
      const card = surface.current.children[index];
      // The requested window may need to expand or reveal a filtered row first.
      requestAnimationFrame(() => {
        if (!card?.isConnected) return;
        const row = request.rowId == null ? null : Array.from(card.querySelectorAll('[data-board-row]'))
          .find(node => node.dataset.boardRow === String(request.rowId));
        card.scrollIntoView({block:'nearest',inline:'nearest'});
        (row || card.querySelector('.tracker-header'))?.focus({preventScroll:true});
        row?.scrollIntoView({block:'nearest'});
      });
    }
    onHandled();
  }, [request, viewport.width]);

  const primaryInitiative = modules.find(module => module.type === 'initiative');
  const participants = primaryInitiative?.data.participants || [];
  const round = primaryInitiative?.data.combat?.round;

  useLayoutEffect(() => {
    const node = scroller.current;
    const measure = () => setViewport({ width: node.offsetWidth, height: node.offsetHeight });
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

  useLayoutEffect(() => {
    if (!isModuleMenuOpen) return;
    if (keyboardOpen.current) menu.current.querySelector('button').focus();
    const dismiss = event => {
      if (event.type === 'keydown') {
        if (event.key !== 'Escape') return;
        menuButton.current.focus();
      } else if (event.target.closest('.table-actions')) return;
      setIsModuleMenuOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [isModuleMenuOpen]);

  function moveInMenu(event) {
    if (!isModuleMenuOpen || !['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const options = Array.from(menu.current.querySelectorAll('button'));
    const index = options.indexOf(event.target);
    const last = options.length - 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last :
      event.key === 'ArrowDown' ? (index + 1) % options.length : index <= 0 ? last : index - 1;
    options[next].focus();
  }
  return (
    <div ref={scroller} className="table-viewport">
      <div ref={surface} className="table-surface" style={{minWidth:extent.width > viewport.width ? extent.width : undefined, minHeight:extent.height > viewport.height ? extent.height : undefined}}>
      {modules.map(item => {
        const definition = moduleDefinitions[item.type];
        if (!definition) return null;
        const { Component, fields } = definition;
        const layout = visibleLayout(item.type, item.data.layout, item.data.layout?.arranged ? extent : viewport, item.data.isMinimized);
        const {x,y,width,height} = layout;
        const position = {x,y,width,height,...(item.data.layout?.arranged ? {arranged:true} : {})};
        const change = field => value => updateModuleData(item.id, { [field]: value });
        const props = {};
        for (const [field, [setter, fallback]] of Object.entries(fields)) {
          props[field] = item.data[field] ?? fallback;
          props[setter] = change(field);
        }
        if (item.type === 'initiative') {
          props.onHealth = (id, mode) => setHealth({
            moduleId:item.id, targets:item.data.participants, initial:id, mode
          });
          props.combat = item.data.combat;
          props.onStep = direction => step(item.id, direction);
        }
        if (['tasks', 'counters', 'notes', 'timer'].includes(item.type)) {
          props.title = item.data.title || '';
          props.setTitle = change('title');
        }
        if (item.type === 'tasks' || item.type === 'counters') {
          const field = item.type;
          props[field] = item.data[field] || [];
          props.changeItems = (transform, reason) => {
            const patch = data => ({ [field]: transform(data[field] || []) });
            if (!reason) return updateModuleData(item.id, patch);
            onDiscard(reason, list => list.map(m => m.id === item.id
              ? {...m, data: {...m.data, ...patch(m.data)}} : m));
          };
        }
        if (item.type === 'tasks' && request?.id === item.id && request.rowId != null) {
          props.reveal = request;
        }
        if (item.type === 'timer') {
          props.durationMs = item.data.durationMs;
          props.setDuration = durationMs => updateModuleData(item.id, {
            durationMs, timer: {remainingMs:durationMs,deadline:null}
          });
        }
        if (item.type === 'notes') {
          props.replaceText = (text, reason) => onDiscard(reason, list => list.map(note =>
            note.id === item.id ? {...note, data:{...note.data,text}} : note));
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
          props.onHealth = (participant, boss, mode) => setHealth(participant
            ? {moduleId:primaryInitiative.id, targets:[participant], initial:participant.id, mode}
            : {moduleId:item.id, targets:[boss], mode});
          props.participantId = item.data.participantId;
          props.setParticipantId = change('participantId');
          props.onParticipantChange = updateBossParticipant;
        }
        return (
          <Component key={item.id} {...props} snapToGrid={snapToGrid}
            front={{active: layers.at(-1) === item.id, level: layers.indexOf(item.id) + 2}}
            onActivate={() => activate(item.id)}
            onClose={() => onDiscard('closed', list => removeModule(list, item.id))}
            isPinned={item.data.isPinned} setIsPinned={isPinned => updateModuleData(item.id, isPinned ? {isPinned, layout: item.data.layout || position} : {isPinned})}
            isMinimized={item.data.isMinimized} setIsMinimized={change('isMinimized')}
            layout={layout} setLayout={value => change('layout')({...position,...value})} />
        );
      })}

      </div>
      {health && <HealthDialog {...health} onClose={() => setHealth(null)}
        onApply={(id, next) => {
          onDiscard('healthChanged', list => applyHealth(list,health.moduleId,id,next));
          setHealth(null);
        }}/>}
      <div className="table-actions" onKeyDown={moveInMenu}>
        {(fantasy || isModuleMenuOpen) && (
          <div inert={!isModuleMenuOpen} className="fab-menu" id="board-module-menu" ref={menu} role="group" aria-label={t('table.addModule')}>
            {Object.entries(moduleDefinitions).map(([name, { Icon }]) => (
              <button key={name} data-module={name} type="button" onClick={event => {
                if (event.detail === 0) menuButton.current.focus();
                addWindow(name);
                setIsModuleMenuOpen(false);
              }}>
                <Icon size={16} aria-hidden="true" />
                <span>{t('modules.' + name)}</span>
              </button>
            ))}
          </div>
        )}
        {canArrange && !isModuleMenuOpen && (
          <button type="button" className="arrange-btn" onClick={arrange}
            aria-label={t('table.arrange')} title={t('table.arrange')}>
            <LayoutGrid size={20} aria-hidden="true"/>
          </button>
        )}
        {modules.length > 0 && !isModuleMenuOpen && (
          <button type="button" className="trash-btn" onClick={handleClearBoardClick}
            aria-label={t('table.clearBoard')} title={t('table.clearBoard')}>
            <Trash2 size={20} />
          </button>
        )}
        <button type="button" ref={menuButton} aria-controls={isModuleMenuOpen ? "board-module-menu" : undefined} className={isModuleMenuOpen ? 'fab-button open' : 'fab-button'}
          onClick={event => { keyboardOpen.current = event.detail === 0; setIsModuleMenuOpen(open => !open); }} aria-expanded={isModuleMenuOpen}
          aria-label={t('table.addModule')} title={[t('table.addModule'), menuShortcut].filter(Boolean).join(' · ')}>
          {fantasy
            ? <Plus size={28} strokeWidth={2.25} aria-hidden="true" />
            : '+'}
        </button>
      </div>
    </div>
  );
}
