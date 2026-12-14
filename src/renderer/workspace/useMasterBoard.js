import { initialLayout } from './boardLayout.mjs';
import { useCallback } from 'react';
import { useWorkspaceField } from './WorkspaceContext.jsx';
import { syncLinks, adjustEffectClock, combatNumber, isCombatant, reconcileCombat, stepCombat } from './combat.mjs';
import { DEFAULT_TIMER, toggleTimer } from './timer.mjs';

const initialData = {
  initiative: { participants: [{ id: 1, name: '', init: '', ac: '', hp: '', conditions: '' }] },
  dice: { history: [] },
  notes: { text: '' },
  timer: {},
  effects: { effects: [{ id: 1, name: '', target: '', duration: 10 }] },
  tasks: { tasks: [] },
  counters: { counters: [] },
  bossTracker: { bossData: { name: '', currentHp: 100, maxHp: 100, legResistances: 3, legActions: 3 } },
};

export function createModule(type, data = initialData[type]) {
  return { id: crypto.randomUUID(), type, data: { isPinned: false, isMinimized: false, ...data } };
}

function findInitiative(modules) {
  return modules.find(module => module.type === 'initiative');
}

function upsertModule(modules, type, change) {
  const module = modules.find(item => item.type === type);
  if (!module) return [...modules, createModule(type, change({}))];
  return modules.map(item => item === module ? { ...item, data: change(item.data) } : item);
}

export function useMasterBoard() {
  const [modules, setModules] = useWorkspaceField('modules');

  function addModule(type, viewport) {
    const item = createModule(type);
    setModules(previous => {
      if (!viewport?.width || !viewport.height) return [...previous, item];
      const layout = initialLayout(type, previous, viewport);
      return [...previous, {...item, data: {...item.data, layout}}];
    });
    return item.id;
  }

  function removeModule(previous, id) {
    const current = findInitiative(previous);
    const next = previous.filter(module => module.id !== id);
    if (current?.id !== id) return next;
    const effects = adjustEffectClock(syncLinks(next,true), current.data.combat?.round, undefined);
    return adjustEffectClock(effects, undefined, findInitiative(next)?.data.combat?.round);
  }

  const updateModuleData = useCallback((id, patch) => {
    setModules(previous => {
      const current = findInitiative(previous);
      const next = previous.map(module => {
        if (module.id !== id) return module;
        const data = typeof patch === 'function' ? patch(module.data) : patch;
        const updated = { ...module.data, ...data };
        if (data.participants) {
          updated.combat = reconcileCombat(updated.combat, module.data.participants || [], data.participants);
        }
        return { ...module, data: updated };
      });
      if (current?.id === id && current.data.combat && !findInitiative(next).data.combat) {
        return adjustEffectClock(syncLinks(next), current.data.combat.round, undefined);
      }
      return current?.id === id ? syncLinks(next) : next;
    });
  }, [setModules]);

  function step(id, direction) {
    setModules(previous => {
      const source = previous.find(module => module.id === id);
      const before = source.data.combat;
      const combat = stepCombat(before, source.data.participants || [], direction);
      if (combat === before) return previous;
      const next = previous.map(module => module === source ? { ...module, data: { ...module.data, combat } } : module);
      if (source !== findInitiative(previous) || before?.round === combat?.round) return next;
      return adjustEffectClock(next, before?.round, combat?.round);
    });
  }

  function addEncounter(roster) {
    const participants = roster.flatMap(monster => {
      const count = Math.max(1, Math.min(100, Math.trunc(Number(monster.count)) || 1));
      const hp = combatNumber('hp', monster.hp);
      return Array.from({ length: count }, (_, index) => ({
        id: crypto.randomUUID(),
        name: count > 1 ? `${monster.name} #${index + 1}` : monster.name,
        init: '',
        ac: combatNumber('ac', monster.ac),
        hp,
        maxHp: hp,
        conditions: '',
      }));
    });
    if (participants.length) {
      setModules(previous => upsertModule(previous, 'initiative', data => ({
        ...data,
        participants: [...(data.participants || []).filter(isCombatant), ...participants],
      })));
    }
    return participants.length;
  }

  function addNote(text) {
    setModules(previous => upsertModule(previous, 'notes', data => ({
      ...data,
      text: [data.text, text].filter(value => value?.trim()).join('\n\n═════════════════════════════\n\n'),
    })));
  }

  function quickTimer() {
    setModules(previous => upsertModule(previous, 'timer', data => ({
      ...data,
      isMinimized: false,
      timer: toggleTimer(data.timer || DEFAULT_TIMER, Date.now(), data.durationMs || DEFAULT_TIMER.remainingMs),
    })));
  }

  return { modules, setModules, addModule, removeModule, updateModuleData, step, addEncounter, addNote, quickTimer };
}
