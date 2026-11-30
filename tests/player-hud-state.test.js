import test from 'node:test';
import assert from 'node:assert/strict';
import Player from '../src/entities/Player.js';
import {
  capturePlayerHudState,
  arePlayerHudStatesEqual
} from '../src/ui/PlayerHudState.js';

const capture = capturePlayerHudState;
const equal = arePlayerHudStatesEqual;

test('M1-F01: default HUD snapshot matches player attributes', () => {
  assert.deepEqual(capture(new Player()), {
    x: 1, y: 1, hp: 100, maxHp: 100, attack: 10, defense: 5,
    level: 1, exp: 0, alive: true, hpRatio: 1, hpTone: 'healthy'
  });
});

test('M1-F02: custom player attributes are preserved', () => {
  const player = new Player({ x: 3, y: 4, maxHp: 80,
    attack: 17, defense: 8, level: 2, exp: 19 });
  assert.deepEqual(capture(player), {
    x: 3, y: 4, hp: 80, maxHp: 80, attack: 17, defense: 8,
    level: 2, exp: 19, alive: true, hpRatio: 1, hpTone: 'healthy'
  });
});

test('M1-F03: invalid player arguments are rejected', () => {
  for (const value of [null, undefined, {}, 1, 'player']) {
    assert.throws(() => capture(value), TypeError);
  }
});

test('M1-F04: snapshots are immutable and cannot mutate the player', () => {
  const player = new Player();
  const state = capture(player);
  assert.ok(Object.isFrozen(state));
  assert.throws(() => { state.hp = 1; }, TypeError);
  assert.equal(player.hp, 100);
});

test('M1-F05: movement changes position without changing old snapshots', () => {
  const player = new Player();
  const before = capture(player);
  player.setPosition(4, 5);
  const after = capture(player);
  assert.deepEqual([before.x, before.y], [1, 1]);
  assert.deepEqual([after.x, after.y], [4, 5]);
  assert.equal(after.hp, before.hp);
  assert.equal(equal(before, after), false);
});

test('M1-F06: damage updates HP and ratio', () => {
  const player = new Player({ maxHp: 80 });
  const before = capture(player);
  player.takeDamage(20);
  const after = capture(player);
  assert.equal(after.hp, 60);
  assert.equal(after.hpRatio, 0.75);
  assert.equal(after.hpTone, 'healthy');
  assert.equal(equal(before, after), false);
});

test('M1-F07: HP tone boundaries are consistent', () => {
  const player = new Player();
  player.takeDamage(49);
  assert.equal(capture(player).hpTone, 'healthy');
  player.takeDamage(1);
  assert.equal(capture(player).hpTone, 'warning');
  player.takeDamage(24);
  assert.equal(capture(player).hpTone, 'warning');
  player.takeDamage(1);
  assert.equal(capture(player).hpTone, 'critical');
});

test('M1-F08: healing updates the snapshot without exceeding maxHp', () => {
  const player = new Player();
  player.takeDamage(80);
  assert.equal(capture(player).hpTone, 'critical');
  player.heal(100);
  const state = capture(player);
  assert.equal(state.hp, 100);
  assert.equal(state.hpRatio, 1);
  assert.equal(state.hpTone, 'healthy');
});

test('M1-F09: death and non-reviving healing are reflected', () => {
  const player = new Player();
  player.takeDamage(1000);
  const state = capture(player);
  assert.equal(state.hp, 0);
  assert.equal(state.hpRatio, 0);
  assert.equal(state.alive, false);
  assert.equal(state.hpTone, 'critical');
  player.heal(50);
  assert.equal(equal(state, capture(player)), true);
});

test('M1-F10: unchanged snapshots compare equal, first render is required', () => {
  const player = new Player();
  const first = capture(player);
  const second = capture(player);
  assert.notEqual(first, second);
  assert.equal(equal(first, second), true);
  assert.equal(equal(null, first), false);
  assert.equal(equal(first, null), false);
  player.takeDamage(0);
  player.heal(0);
  assert.equal(equal(first, capture(player)), true);
});

test('M1-F11: comparison considers every HUD field', () => {
  const baseline = capture(new Player());
  const variants = { x: 2, y: 2, hp: 99, maxHp: 101, attack: 11,
    defense: 6, level: 2, exp: 1, alive: false, hpRatio: 0.99,
    hpTone: 'warning' };
  for (const [key, value] of Object.entries(variants)) {
    assert.equal(equal(baseline, { ...baseline, [key]: value }), false, key);
  }
});

test('M1-F12: player instances and their snapshots remain independent', () => {
  const a = new Player();
  const b = new Player();
  assert.equal(equal(capture(a), capture(b)), true);
  a.takeDamage(25);
  a.setPosition(4, 5);
  assert.equal(capture(b).hp, 100);
  assert.deepEqual([capture(b).x, capture(b).y], [1, 1]);
  assert.equal(equal(capture(a), capture(b)), false);
});