import test from 'node:test';
import assert from 'node:assert/strict';

import Enemy from '../src/entities/Enemy.js';
import Player from '../src/entities/Player.js';
import GridMap from '../src/systems/GridMap.js';
import { FLOOR_01 } from '../src/data/levels.js';

import FSM, {
  ENEMY_STATES as S
} from '../src/systems/EnemyStateMachine.js';

import EnemyAI from '../src/systems/EnemyAI.js';

const p = (x, y) => ({ x, y });
const route = () => [p(8, 5), p(9, 5)];

const enemy = (options = {}) =>
  new Enemy({ patrolRoute: route(), ...options });

const player = (x = 1, y = 1) =>
  new Player({ x, y });

const ai = () =>
  new EnemyAI(new GridMap(FLOOR_01));

const context = (options = {}) => ({
  alive: true,
  playerAlive: true,
  distance: 6,
  detectionRange: 4,
  hasPatrol: false,
  ...options
});

test('M3-ABC01: default enemy attributes', () => {
  const e = new Enemy();

  assert.deepEqual(e.getPosition(), p(8, 5));

  assert.deepEqual(
    [e.hp, e.maxHp, e.attack, e.defense, e.state],
    [40, 40, 6, 2, S.IDLE]
  );

  assert.equal(e.isAlive(), true);
});

test('M3-ABC02: custom attributes and independent state', () => {
  const e = new Enemy({
    id: 'e2',
    name: 'Slime',
    x: 2,
    y: 1,
    maxHp: 20,
    attack: 3,
    defense: 0,
    detectionRange: 2
  });

  assert.deepEqual(
    [e.id, e.name, e.hp, e.attack, e.defense, e.detectionRange],
    ['e2', 'Slime', 20, 3, 0, 2]
  );

  e.takeDamage(5);

  assert.equal(new Enemy().hp, 40);
});

test('M3-ABC03: invalid attributes rejected', () => {
  for (const options of [
    { id: '' },
    { name: null },
    { x: -1 },
    { y: 1.5 },
    { maxHp: 0 },
    { attack: -1 },
    { defense: NaN },
    { detectionRange: 0 }
  ]) {
    assert.throws(() => new Enemy(options));
  }
});

test('M3-ABC04: snapshots and attributes protected', () => {
  const input = route();
  const e = enemy({ patrolRoute: input });

  input[0].x = 0;
  e.getPatrolRoute()[0].x = 1;
  e.getPosition().x = 2;

  assert.deepEqual(e.getPatrolRoute(), route());
  assert.deepEqual(e.getPosition(), p(8, 5));

  assert.throws(() => {
    e.attack = 999;
  }, TypeError);
});

test('M3-ABC05: invalid patrol geometry rejected', () => {
  for (const r of [
    null,
    [p(8, 5)],
    [p(7, 5), p(8, 5)],
    [p(8, 5), p(9, 4)],
    [p(8, 5), p(9, 5), p(8, 5)],
    [p(8, 5), p(9, 5), p(9, 4)]
  ]) {
    assert.throws(() => enemy({ patrolRoute: r }));
  }
});

test('M3-ABC06: position validation is atomic', () => {
  const e = new Enemy();

  e.setPosition(9, 5);

  assert.throws(() => e.setPosition(2, -1));
  assert.deepEqual(e.getPosition(), p(9, 5));
});

test('M3-ABC07: damage and healing are bounded', () => {
  const e = new Enemy();

  assert.equal(e.takeDamage(10), 10);
  assert.equal(e.heal(99), 10);
  assert.equal(e.hp, 40);

  assert.throws(() => e.takeDamage(-1));
  assert.throws(() => e.heal(0.5));
});

test('M3-ABC08: death is immediate and irreversible', () => {
  const e = enemy();

  e.evaluateState(true, 2);

  assert.equal(e.takeDamage(99), 40);
  assert.equal(e.state, S.DEAD);
  assert.equal(e.heal(99), 0);
  assert.equal(e.takeDamage(1), 0);

  assert.throws(() => e.setPosition(9, 5));
});

test('M3-ABC09: FSM initializes idle', () => {
  assert.equal(new FSM().state, S.IDLE);
});

test('M3-ABC10: patrol and idle fallback', () => {
  const f = new FSM();

  assert.equal(
    f.update(context({ hasPatrol: true })),
    S.PATROL
  );

  assert.equal(f.update(context()), S.IDLE);
});

test('M3-ABC11: inclusive detection range', () => {
  const f = new FSM();

  assert.equal(
    f.update(context({ distance: 4 })),
    S.CHASE
  );

  assert.equal(
    f.update(context({ distance: 5 })),
    S.IDLE
  );
});

test('M3-ABC12: attack and chase transitions', () => {
  const f = new FSM();

  assert.equal(
    f.update(context({ distance: 1 })),
    S.ATTACK
  );

  assert.equal(
    f.update(context({ distance: 2 })),
    S.CHASE
  );
});

test('M3-ABC13: losing target resumes patrol', () => {
  const f = new FSM();

  f.update(context({ distance: 1 }));

  assert.equal(
    f.update(context({ hasPatrol: true })),
    S.PATROL
  );
});

test('M3-ABC14: dead player is not targeted', () => {
  assert.equal(
    new FSM().update(
      context({ playerAlive: false, distance: 1 })
    ),
    S.IDLE
  );
});

test('M3-ABC15: invalid context and terminal death', () => {
  const f = new FSM();

  assert.throws(() =>
    f.update(context({ distance: -1 }))
  );

  assert.equal(f.state, S.IDLE);

  assert.equal(
    f.update({ alive: false }),
    S.DEAD
  );

  assert.equal(
    f.update(context({ distance: 1 })),
    S.DEAD
  );
});

test('M3-ABC16: AI validates dependencies', () => {
  assert.throws(
    () => new EnemyAI({}),
    TypeError
  );

  assert.throws(
    () => ai().tick({}, player()),
    TypeError
  );
});

test('M3-ABC17: patrol cycles by one cardinal tile', () => {
  const a = ai();
  const e = enemy();
  const u = player();

  for (let i = 0; i < 6; i++) {
    const r = a.tick(e, u);

    assert.equal(r.action, 'patrol-moved');
    assert.equal(r.state, S.PATROL);

    assert.deepEqual(
      r.to,
      p(i % 2 === 0 ? 9 : 8, 5)
    );
  }
});

test('M3-ABC18: idle enemy stays still', () => {
  const r = ai().tick(new Enemy(), player());

  assert.equal(r.action, 'idle');
  assert.deepEqual(r.from, r.to);
});

test('M3-ABC19: chase decision moves one cardinal tile', () => {
  const r = ai().tick(enemy(), player(5, 5));

  assert.equal(r.state, S.CHASE);
  assert.equal(r.action, 'chase-moved');
  assert.deepEqual(r.from, p(8, 5));
  assert.deepEqual(r.to, p(7, 5));
});

test('M3-ABC20: attack-ready does not damage player', () => {
  const u = player(7, 5);
  const e = enemy();

  assert.equal(
    ai().tick(e, u).action,
    'attack-ready'
  );

  assert.equal(u.hp, 100);
  assert.deepEqual(e.getPosition(), p(8, 5));
});

test('M3-ABC21: lost target resumes patrol', () => {
  const a = ai();
  const e = enemy();
  const u = player(5, 5);

  a.tick(e, u);
  u.setPosition(1, 1);

  assert.equal(
    a.tick(e, u).action,
    'patrol-return-moved'
  );

  assert.equal(e.state, S.PATROL);
  assert.deepEqual(e.getPosition(), p(8, 5));
});

test('M3-ABC22: dead enemy performs no action', () => {
  const e = enemy();

  e.takeDamage(40);

  const r = ai().tick(e, player());

  assert.equal(r.action, 'dead');
  assert.equal(r.state, S.DEAD);
  assert.deepEqual(r.from, r.to);
});

test('M3-ABC23: invalid terrain and actor overlap rejected', () => {
  const a = ai();

  assert.throws(() =>
    a.tick(new Enemy({ x: 0, y: 0 }), player())
  );

  assert.throws(() =>
    a.tick(enemy(), player(0, 0))
  );

  assert.throws(() =>
    a.tick(
      enemy({ patrolRoute: [p(8, 5), p(8, 6)] }),
      player()
    )
  );

  assert.throws(() =>
    a.tick(enemy(), player(8, 5))
  );
});

test('M3-ABC24: off-route and occupied patrol handled', () => {
  const a = ai();
  const e = enemy();
  const u = player(9, 5);

  u.takeDamage(100);

  assert.equal(
    a.tick(e, u).action,
    'patrol-blocked'
  );

  e.setPosition(6, 5);

  assert.equal(
    a.tick(e, u).action,
    'patrol-return-moved'
  );

  assert.deepEqual(e.getPosition(), p(7, 5));
});
