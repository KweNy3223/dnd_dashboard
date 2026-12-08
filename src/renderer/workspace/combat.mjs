export const COMBAT_LIMITS = {
  init: [-999, 999],
  ac: [0, 99],
  hp: [0, 99999],
  maxHp: [0, 99999],
  duration: [0, 9999],
};

export function combatNumber(field, value) {
  if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value))) return '';
  const [min, max] = COMBAT_LIMITS[field];
  return Math.min(max, Math.max(min, Math.trunc(Number(value))));
}

export function isCombatant(participant) {
  return Boolean(participant.name?.trim() || participant.conditions?.trim() ||
    ['init', 'ac', 'hp'].some(field => combatNumber(field, participant[field]) !== ''));
}

export function orderedCombatants(participants) {
  return participants.filter(isCombatant);
}

export function initiativeOrder(participants) {
  const score = participant => (participant.init ?? '') === '' ? -Infinity : Number(participant.init);
  return [...participants].sort((a, b) => score(b) - score(a) || 0);
}

export function reconcileCombat(combat, previous, next) {
  if (!combat) return combat;
  const roster = orderedCombatants(next);
  if (roster.some(participant => participant.id === combat.activeId)) return combat;
  if (!roster.length) return undefined;
  const priorIndex = orderedCombatants(previous).findIndex(participant => participant.id === combat.activeId);
  return { ...combat, activeId: roster[Math.min(Math.max(0, priorIndex), roster.length - 1)].id };
}

export function stepCombat(combat, participants, direction) {
  const roster = orderedCombatants(participants);
  if (!roster.length) return undefined;
  const index = roster.findIndex(participant => participant.id === combat?.activeId);
  if (index < 0) return direction > 0 ? { activeId: roster[0].id, round: 1 } : combat;
  const next = index + direction;
  if (next < 0 && combat.round === 1) return combat;
  if (next >= roster.length) return { activeId: roster[0].id, round: combat.round + 1 };
  if (next < 0) return { activeId: roster.at(-1).id, round: combat.round - 1 };
  return { activeId: roster[next].id, round: combat.round };
}

export function remainingRounds(effect, round) {
  const duration = combatNumber('duration', effect.duration) || 0;
  if (round && Number.isSafeInteger(effect.expiresAtRound)) return Math.min(duration, Math.max(0, effect.expiresAtRound - round));
  return duration;
}

export function setEffectDuration(effect, duration, round) {
  const value = combatNumber('duration', duration);
  return { ...effect, duration: value, expiresAtRound: round ? round + (value || 0) : undefined };
}

export function adjustEffectClock(modules, previousRound, nextRound) {
  if (!previousRound && !nextRound) return modules;
  return modules.map(module => {
    if (module.type !== 'effects') return module;
    return {
      ...module,
      data: {
        ...module.data,
        effects: (module.data.effects || []).map(effect => {
          if (previousRound && nextRound && Number.isSafeInteger(effect.expiresAtRound)) return effect;
          return setEffectDuration(effect, remainingRounds(effect, previousRound), nextRound);
        }),
      },
    };
  });
}

export function changeParticipant(participant, field, value) {
  if (!Object.hasOwn(COMBAT_LIMITS, field)) return { ...participant, [field]: value };
  let next = combatNumber(field, value);
  const maximum = combatNumber('maxHp', participant.maxHp);
  if (field === 'hp' && next !== '' && maximum !== '') next = Math.min(next, maximum);
  const updated = { ...participant, [field]: next };
  if (field === 'maxHp' && next !== '' && Number(updated.hp) > next) updated.hp = next;
  return updated;
}
