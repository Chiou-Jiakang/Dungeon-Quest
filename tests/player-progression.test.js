import test from 'node:test';
import assert from 'node:assert/strict';

import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import GridMap from '../src/systems/GridMap.js';
import EnemyTurnSystem from '../src/systems/EnemyTurnSystem.js';

function stats(player) {
  return {
    level: player.level,
    exp: player.exp,
    hp: player.hp,
    maxHp: player.maxHp,
    attack: player.attack,
    defense: player.defense
  };
}

function setup(options = {}, enemies = [
  new Enemy({ id: 'e1', x: 1, y: 0 })
]) {
  const grid = new GridMap({
    map: [[0, 0, 0, 0, 0]],
    tileSize: 48
  });

  const player = new Player({
    x: 0,
    y: 0,
    ...options
  });

  const turns = new EnemyTurnSystem(grid, player, enemies);

  return { player, turns, enemies };
}

test('M5-ABC01: experience accumulates below threshold', () => {
  const player = new Player();

  const result = player.gainExperience(50);

  assert.deepEqual(result, {
    gained: 50,
    levelsGained: 0,
    level: 1,
    exp: 50
  });

  assert.equal(player.experienceRequired, 100);
  assert.equal(player.attack, 10);
  assert.equal(Object.isFrozen(result), true);
});

test('M5-ABC02: exact threshold levels up and restores HP', () => {
  const player = new Player();

  player.takeDamage(80);
  player.gainExperience(100);

  assert.deepEqual(stats(player), {
    level: 2,
    exp: 0,
    hp: 120,
    maxHp: 120,
    attack: 13,
    defense: 7
  });

  assert.equal(player.experienceRequired, 150);
});

test('M5-ABC03: multiple levels retain excess experience', () => {
  const player = new Player();

  const result = player.gainExperience(475);

  assert.equal(result.levelsGained, 3);
  assert.equal(player.level, 4);
  assert.equal(player.exp, 25);
  assert.equal(player.maxHp, 160);
  assert.equal(player.attack, 19);
  assert.equal(player.defense, 11);
  assert.equal(player.experienceRequired, 250);
});

test('M5-ABC04: zero experience is a no-op', () => {
  const player = new Player();

  player.takeDamage(20);

  const before = stats(player);

  assert.equal(player.gainExperience(0).gained, 0);
  assert.deepEqual(stats(player), before);
});

test('M5-ABC05: invalid experience does not change state', () => {
  const player = new Player();

  const before = stats(player);

  for (const amount of [-1, 1.5, NaN, Infinity, '50', null]) {
    assert.throws(() => player.gainExperience(amount));
    assert.deepEqual(stats(player), before);
  }
});

test('M5-ABC06: dead players cannot gain EXP or revive', () => {
  const player = new Player();

  player.takeDamage(100);

  assert.equal(player.gainExperience(500).gained, 0);
  assert.equal(player.hp, 0);
  assert.equal(player.exp, 0);
  assert.equal(player.level, 1);
});

test('M5-ABC07: overflow is rejected before state mutation', () => {
  const player = new Player({
    maxHp: Number.MAX_SAFE_INTEGER
  });

  const before = stats(player);

  assert.throws(() => player.gainExperience(100));
  assert.deepEqual(stats(player), before);

  const other = new Player();

  other.gainExperience(Number.MAX_SAFE_INTEGER);

  assert.ok(Number.isSafeInteger(other.level));
  assert.ok(other.exp < other.experienceRequired);
  assert.ok(other.level > 1000);
});

test('M5-ABC08: nonlethal and invalid actions award nothing', () => {
  const { player, turns } = setup();

  const invalid = turns.tryPlayerMove(-1, 0);
  const hit = turns.tryPlayerMove(1, 0);

  assert.equal(invalid.progression, null);
  assert.equal(hit.progression, null);
  assert.equal(player.exp, 0);
  assert.equal(player.level, 1);
});

test('M5-ABC09: kill awards experience exactly once', () => {
  const { player, turns, enemies } = setup({
    attack: 100
  });

  const hit = turns.tryPlayerMove(1, 0);

  assert.equal(enemies[0].hp, 0);
  assert.equal(hit.progression.gained, 50);
  assert.equal(player.exp, 50);

  const move = turns.tryPlayerMove(1, 0);

  assert.equal(move.moved, true);
  assert.equal(move.progression, null);
  assert.equal(player.exp, 50);
});

test('M5-ABC10: two kills level up without extra turns', () => {
  const enemies = [
    new Enemy({ id: 'e1', x: 1, y: 0 }),
    new Enemy({ id: 'e2', x: 3, y: 0 })
  ];

  const { player, turns } = setup({
    attack: 100
  }, enemies);

  const first = turns.tryPlayerMove(1, 0);

  assert.equal(first.progression.gained, 50);
  assert.equal(player.level, 1);

  // Enter the tile released by the first enemy.
  const move = turns.tryPlayerMove(1, 0);

  assert.equal(move.moved, true);
  assert.equal(move.progression, null);

  // Remaining enemy is now adjacent after chasing.
  const second = turns.tryPlayerMove(1, 0);

  assert.equal(second.progression.gained, 50);
  assert.equal(second.progression.levelsGained, 1);
  assert.equal(player.level, 2);
  assert.equal(player.exp, 0);
  assert.equal(player.attack, 103);
  assert.equal(player.defense, 7);
  assert.equal(player.hp, 120);
  assert.equal(turns.turn, 3);

  assert.ok(enemies.every(enemy => !enemy.isAlive()));
});
