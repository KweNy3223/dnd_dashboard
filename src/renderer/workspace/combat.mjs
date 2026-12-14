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

export function hpMeter(hp,max) {
  if (combatNumber('hp',hp)==='' || !(Number(max)>0)) return null;
  const percent = Math.max(0,Math.min(100,Number(hp)*100/Number(max)));
  return {percent,color:percent>50?'#22c55e':percent>20?'#eab308':'#ef4444'};
}

export function targetOptions(participants) {
  return participants.map((p,i)=>({id:p.id,label:(p.name || '—') + ' · #' + (i+1)}));
}

export function syncLinks(modules, reset=false) {
  const roster = reset ? [] : modules.find(m=>m.type==='initiative')?.data.participants || [];
  const options = targetOptions(roster);
  return modules.map(m=>{
    const data=m.data;
    if (m.type==='bossTracker' && data.participantId!=null && !roster.some(p=>p.id===data.participantId))
      return {...m,data:{...data,participantId:undefined}};
    if (m.type!=='effects' || !data.effects) return m;
    const effects=data.effects.map(e=>{
      if (e.targetId==null) return e;
      const match=options.find(o=>o.id===e.targetId);
      return {...e,targetId:match?.id,target:match?.label || ''};
    });
    return {...m,data:{...data,effects}};
  });
}

// Unset maximums stay unset unless the user explicitly supplies one.
export function previewHealth(target, mode, amount, maximum = target.maxHp) {
  const hp = combatNumber('hp',target.hp);
  const maxHp = combatNumber('maxHp',mode === 'set' ? maximum : target.maxHp);
  if (!['heal','damage','set'].includes(mode) || (mode !== 'set' && hp === '')) return null;
  if (!/^\d+$/.test(String(amount)) || Number(amount) > COMBAT_LIMITS.hp[1]) return null;
  if (mode === 'set' && maximum != null && maximum !== '' &&
      (!/^\d+$/.test(String(maximum)) || Number(maximum) > COMBAT_LIMITS.maxHp[1])) return null;
  const n = Number(amount);
  const desired = mode === 'set' ? n : mode === 'heal' ? hp + n : hp - n;
  const next = changeParticipant({hp,maxHp}, 'hp', desired);
  return {hp:next.hp, maxHp, delta:hp === '' ? null : next.hp-hp};
}

export function applyHealth(modules, moduleId, participantId, {hp,maxHp}) {
  return modules.map(item => {
    if (item.id !== moduleId) return item;
    if (item.type === 'bossTracker') {
      return {...item,data:{...item.data,bossData:{...item.data.bossData,currentHp:hp,maxHp}}};
    }
    if (item.type !== 'initiative') return item;
    const participants = item.data.participants.map(p => p.id === participantId ? {...p,hp,maxHp} : p);
    return {...item,data:{...item.data,participants}};
  });
}
