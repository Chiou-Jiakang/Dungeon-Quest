import test from 'node:test';
import assert from 'node:assert/strict';

import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import GridMap from '../src/systems/GridMap.js';
import EnemyTurnSystem from '../src/systems/EnemyTurnSystem.js';

import CombatSystem, {
  calculateDamage
} from '../src/systems/CombatSystem.js';

const p = (x, y = 0) => ({ x, y });

const playerAt = (x, options = {}) =>
  new Player({ ...p(x), ...options });

const enemyAt = (id, x, options = {}) =>
  new Enemy({ id, ...p(x), ...options });

const grid = (width = 5) =>
  new GridMap({
    map: [Array(width).fill(0)],
    tileSize: 48
  });

test('M4-ABC01: deterministic damage formula', () => {
  assert.equal(calculateDamage(10, 2), 8);
  assert.equal(calculateDamage(6, 5), 1);
  assert.equal(calculateDamage(5, 20), 1);
  assert.equal(calculateDamage(0, 0), 1);
});

test('M4-ABC02: invalid damage attributes rejected', () => {
  for (const value of [-1, 1.5, NaN, Infinity, '10']) {
    assert.throws(() => calculateDamage(value, 2));
    assert.throws(() => calculateDamage(10, value));
  }
});

test('M4-ABC03: adjacent player attack applies damage', () => {
  const u = playerAt(0);
  const e = enemyAt('e1', 1);

  const hit = new CombatSystem().attack(u, e);

  assert.deepEqual(hit, {
    type: 'attack',
    attackerId: 'player',
    defenderId: 'e1',
    rawDamage: 8,
    damage: 8,
    hpBefore: 40,
    hpAfter: 32,
    killed: false
  });

  assert.equal(e.hp, 32);
  assert.equal(u.hp, 100);
  assert.deepEqual(u.getPosition(), p(0));
  assert.equal(Object.isFrozen(hit), true);
});

test('M4-ABC04: lethal damage is clamped and reported once', () => {
  const u = playerAt(0, { attack: 99 });
  const e = enemyAt('e1', 1);

  const combat = new CombatSystem();
  const hit = combat.attack(u, e);

  assert.equal(hit.rawDamage, 97);
  assert.equal(hit.damage, 40);
  assert.equal(hit.killed, true);
  assert.equal(e.hp, 0);
  assert.equal(e.state, 'DEAD');

  assert.throws(() => combat.attack(u, e));
  assert.equal(e.hp, 0);
});

test('M4-ABC05: invalid attack targets cause no mutation', () => {
  const combat = new CombatSystem();
  const u = playerAt(0);
  const e = enemyAt('e1', 2);

  assert.throws(() => combat.attack(u, e));
  assert.throws(() => combat.attack(u, u));
  assert.throws(() => combat.attack({}, e));

  e.setPosition(0, 0);
  assert.throws(() => combat.attack(u, e));

  e.setPosition(1, 0);
  u.takeDamage(100);

  assert.throws(() => combat.attack(u, e));
  assert.throws(() => combat.attack(e, u));

  assert.equal(e.hp, 40);
});

test('M4-ABC06: bump attack consumes exactly one turn', () => {
  const u = playerAt(0);
  const e = enemyAt('e1', 1);

  const turns = new EnemyTurnSystem(
    grid(), u, [e]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(r.moved, false);
  assert.equal(r.playerAction, 'attack');
  assert.equal(r.reason, 'attack');
  assert.equal(r.turn, 1);

  assert.deepEqual(u.getPosition(), p(0));
  assert.deepEqual(e.getPosition(), p(1));

  assert.equal(e.hp, 32);
  assert.equal(u.hp, 99);

  assert.equal(r.combatEvents.length, 2);
  assert.equal(r.combatEvents[0].attackerId, 'player');
  assert.equal(r.combatEvents[1].attackerId, 'e1');

  assert.equal(r.enemyActions[0].action, 'attack');
});

test('M4-ABC07: killed enemy cannot retaliate or block', () => {
  const u = playerAt(0, { attack: 100 });
  const e = enemyAt('e1', 1);

  const turns = new EnemyTurnSystem(
    grid(), u, [e]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(e.hp, 0);
  assert.equal(u.hp, 100);
  assert.equal(r.combatEvents.length, 1);
  assert.equal(r.combatEvents[0].killed, true);
  assert.equal(r.enemyActions.length, 0);

  assert.deepEqual(u.getPosition(), p(0));

  const next = turns.tryPlayerMove(1, 0);

  assert.equal(next.moved, true);
  assert.equal(next.turn, 2);
  assert.deepEqual(u.getPosition(), p(1));
  assert.equal(next.combatEvents.length, 0);
});

test('M4-ABC08: moving enemy cannot also attack', () => {
  const u = playerAt(0);
  const e = enemyAt('e1', 3);

  const turns = new EnemyTurnSystem(
    grid(), u, [e]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(r.moved, true);
  assert.equal(r.turn, 1);
  assert.deepEqual(e.getPosition(), p(2));
  assert.equal(e.state, 'ATTACK');
  assert.equal(u.hp, 100);
  assert.equal(r.combatEvents.length, 0);
  assert.equal(r.enemyActions[0].action, 'chase-moved');
});

test('M4-ABC09: invalid movement causes no combat or turn', () => {
  const u = playerAt(0);
  const e = enemyAt('e1', 1);

  const turns = new EnemyTurnSystem(
    grid(), u, [e]
  );

  for (const [dx, dy] of [
    [-1, 0], [0, 0], [1, 1], [2, 0]
  ]) {
    const r = turns.tryPlayerMove(dx, dy);

    assert.equal(r.moved, false);
    assert.equal(r.playerAction, 'invalid');
    assert.equal(r.turn, 0);
    assert.equal(r.combatEvents.length, 0);
    assert.equal(r.enemyActions.length, 0);
  }

  assert.equal(u.hp, 100);
  assert.equal(e.hp, 40);
});

test('M4-ABC10: multiple enemies attack once in stable order', () => {
  const u = playerAt(1);
  const e1 = enemyAt('e1', 0);
  const e2 = enemyAt('e2', 2);

  const turns = new EnemyTurnSystem(
    grid(), u, [e1, e2]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(r.turn, 1);
  assert.equal(u.hp, 98);
  assert.equal(e1.hp, 40);
  assert.equal(e2.hp, 32);

  assert.deepEqual(
    r.combatEvents.map(hit => hit.attackerId),
    ['player', 'e1', 'e2']
  );

  assert.equal(r.enemyActions.length, 2);
});

test('M4-ABC11: lethal enemy attack ends remaining actions', () => {
  const u = playerAt(1, { maxHp: 1 });
  const e1 = enemyAt('e1', 0);
  const e2 = enemyAt('e2', 2);

  const turns = new EnemyTurnSystem(
    grid(), u, [e1, e2]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(u.hp, 0);
  assert.equal(r.turn, 1);
  assert.equal(r.enemyActions.length, 1);

  assert.deepEqual(
    r.combatEvents.map(hit => hit.attackerId),
    ['player', 'e1']
  );

  assert.equal(r.combatEvents[1].killed, true);
  assert.equal(r.combatEvents[1].damage, 1);
});

test('M4-ABC12: dead player cannot attack or advance turns', () => {
  const u = playerAt(0);
  const e = enemyAt('e1', 1);

  const turns = new EnemyTurnSystem(
    grid(), u, [e]
  );

  u.takeDamage(100);

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(r.reason, 'dead');
  assert.equal(r.playerAction, 'invalid');
  assert.equal(r.turn, 0);
  assert.equal(e.hp, 40);
  assert.equal(r.combatEvents.length, 0);
});
