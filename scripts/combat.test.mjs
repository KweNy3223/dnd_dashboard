import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyHealth, previewHealth, adjustEffectClock, changeParticipant, combatNumber, initiativeOrder, reconcileCombat, remainingRounds, setEffectDuration, stepCombat } from '../src/renderer/workspace/combat.mjs';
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

import {hpMeter,syncLinks} from '../src/renderer/workspace/combat.mjs';
test('HP bands, unknown maximum and ID based links survive reorder and rename',()=>{
  assert.equal(hpMeter(20,''),null);
  assert.equal(hpMeter(10,50).percent,20);
  assert.notEqual(hpMeter(10,50).color,hpMeter(40,50).color);
  const a={id:1,name:'A'}, b={id:2,name:'A'};
  const modules=[{type:'initiative',data:{participants:[a,b]}},{type:'effects',data:{effects:[{targetId:2}]}},{type:'bossTracker',data:{participantId:2}}];
  assert.equal(syncLinks(modules)[1].data.effects[0].target,'A · #2');
  modules[0].data.participants=[{...b,name:'B'},a];
  assert.equal(syncLinks(modules)[1].data.effects[0].target,'B · #1');
  modules[0].data.participants=[a];
  assert.equal(syncLinks(modules)[1].data.effects[0].targetId,undefined);
  assert.equal(syncLinks(modules)[2].data.participantId,undefined);
});
test('health previews show the actual change, honour caps and allow an unknown maximum', () => {
  const target = {hp:9,maxHp:12};
  assert.deepEqual(previewHealth(target,'damage','17'),{hp:0,maxHp:12,delta:-9});
  assert.deepEqual(previewHealth(target,'heal','17'),{hp:12,maxHp:12,delta:3});
  assert.deepEqual(previewHealth(target,'set','18','10'),{hp:10,maxHp:10,delta:1});
  assert.deepEqual(previewHealth({hp:0},'heal',17),{hp:17,maxHp:'',delta:17});
  assert.deepEqual(previewHealth({},'set','7',12),{hp:7,maxHp:12,delta:null});
  assert.equal(previewHealth({},'damage',4),null);
  for (const n of ['-2','0.5','',100000,'1e4']) assert.equal(previewHealth(target,'damage',n),null);
  assert.equal(previewHealth(target,'set',8,'-2'),null);
  assert.deepEqual(target,{hp:9,maxHp:12});
});

test('applying HP affects exactly one participant or the standalone boss and retains the old state', () => {
  const before = [
    {id:1,type:'initiative',data:{participants:roster,combat:{round:2,activeId:1}}},
    {id:2,type:'bossTracker',data:{participantId:2,bossData:{currentHp:55}}},
    {id:3,type:'bossTracker',data:{bossData:{name:'Dragon',legActions:2,currentHp:17,maxHp:22}}}
  ];
  const changed = applyHealth(before,1,2,{hp:3,maxHp:7});
  assert.equal(changed[0].data.participants[0].hp,18);
  assert.equal(changed[0].data.participants[1].hp,3);
  assert.equal(before[0].data.participants[1].hp,7);
  assert.equal(changed[0].data.combat,before[0].data.combat);
  assert.equal(changed[1],before[1]);
  const boss = applyHealth(changed,3,undefined,{hp:20,maxHp:22});
  assert.deepEqual(boss[2].data.bossData,{name:'Dragon',legActions:2,currentHp:20,maxHp:22});
});
