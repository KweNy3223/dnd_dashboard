import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adjustEffectClock, changeParticipant, combatNumber, initiativeOrder, reconcileCombat, remainingRounds, setEffectDuration, stepCombat } from '../src/renderer/workspace/combat.mjs';
import { rollDice } from '../src/renderer/workspace/dice.mjs';

const roster = [
  { id: 1, name: 'Fighter', init: 12, hp: 18 },
  { id: 2, name: 'Goblin', init: -2, hp: 7 },
  { id: 3, name: '', init: '', hp: '' },
];

test('initiative cycles across rounds and backward skips empty rows', () => {
  const first = stepCombat(undefined, roster, 1);
  const second = stepCombat(first, roster, 1);
  const nextRound = stepCombat(second, roster, 1);
  assert.deepEqual(first, { activeId: 1, round: 1 });
  assert.deepEqual(stepCombat(first, roster, -1), first);
  assert.deepEqual(second, { activeId: 2, round: 1 });
  assert.deepEqual(nextRound, { activeId: 1, round: 2 });
  assert.deepEqual(stepCombat(nextRound, roster, -1), second);
  assert.deepEqual(reconcileCombat(first, roster, roster.slice(1)), { activeId: 2, round: 1 });
  assert.deepEqual(initiativeOrder([...roster].reverse()).map(row => row.id), [1, 2, 3]);
});

test('effects expire at their round boundary and recover when reversing a turn', () => {
  const effects = [{ type: 'effects', data: { effects: [{ id: 1, duration: 2 }] } }];
  const [tracked] = adjustEffectClock(effects, undefined, 1)[0].data.effects;
  assert.equal(remainingRounds(tracked, 1), 2);
  assert.equal(remainingRounds(tracked, 2), 1);
  assert.equal(remainingRounds(tracked, 3), 0);
  assert.equal(remainingRounds(tracked, 2), 1);
  assert.equal(remainingRounds(setEffectDuration(tracked, 5, 6), 5), 5);
  const [detached] = adjustEffectClock([{ ...effects[0], data: { effects: [tracked] } }], 2)[0].data.effects;
  assert.equal(remainingRounds(detached), 1);
});

test('combat inputs preserve empty values and clamp invalid bounds', () => {
  assert.equal(combatNumber('init', '-8'), -8);
  assert.equal(combatNumber('hp', ''), '');
  assert.equal(combatNumber('ac', '-1'), 0);
  assert.equal(combatNumber('ac', '124'), 99);
  assert.deepEqual(changeParticipant({ hp: 8, maxHp: 10 }, 'hp', 30), { hp: 10, maxHp: 10 });
  assert.deepEqual(changeParticipant({ hp: 8, maxHp: 10 }, 'maxHp', 5), { hp: 5, maxHp: 5 });
});

test('dice total, modifier and natural 20 or 1 use the actual rolled values', () => {
  assert.deepEqual(rollDice(20, 1, -2, () => 0.99), { rolls: [20], total: 18, isCrit: true, isFail: false });
  assert.deepEqual(rollDice(20, 1, 4, () => 0), { rolls: [1], total: 5, isCrit: false, isFail: true });
  assert.deepEqual(rollDice(6, 2, 2, () => 0.5), { rolls: [4, 4], total: 10, isCrit: false, isFail: false });
});
