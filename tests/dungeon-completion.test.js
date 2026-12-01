
import test from 'node:test';
import assert from 'node:assert/strict';

import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import GridMap from '../src/systems/GridMap.js';
import FloorLoot from '../src/systems/FloorLoot.js';
import CombatSystem from '../src/systems/CombatSystem.js';

import {
  DUNGEON_FLOORS,
  getDungeonFloor,
  checkDungeonVictory
} from '../src/data/dungeonFloors.js';

import {
  bossPhase,
  effectiveCombatAttack
} from '../src/data/bossRules.js';

test('M6-CDEF01: three floors have valid chest terrain', () => {
  assert.equal(DUNGEON_FLOORS.length, 3);

  for (const floor of DUNGEON_FLOORS) {
    const grid = new GridMap(floor.level);

    assert.ok(grid.isWalkable(
      floor.chest.x, floor.chest.y
    ));

    assert.ok(Object.isFrozen(floor.chest));

    if (floor.number < 3) {
      assert.ok(grid.isWalkable(
        floor.exit.x, floor.exit.y
      ));
    }
  }

  assert.equal(getDungeonFloor(3).exit, null);
});

test('M6-CDEF02: chest can be collected exactly once', () => {
  const floor = getDungeonFloor(1);
  const loot = new FloorLoot(floor);
  const player = new Player();

  assert.equal(loot.collect(player).reason, 'nothing-here');

  player.setPosition(floor.chest.x, floor.chest.y);

  assert.equal(loot.collect(player).ok, true);
  assert.equal(player.inventory.count('potion'), 2);
  assert.equal(loot.entries.length, 0);

  assert.equal(loot.collect(player).ok, false);
  assert.equal(player.inventory.count('potion'), 2);
});

test('M6-CDEF03: full inventory preserves chest contents', () => {
  const floor = getDungeonFloor(1);
  const loot = new FloorLoot(floor);
  const player = new Player(floor.chest);

  assert.equal(player.inventory.add('sword', 12), true);

  assert.equal(loot.collect(player).reason, 'inventory-full');
  assert.equal(loot.entries.length, 1);
  assert.equal(player.inventory.count('potion'), 0);

  player.inventory.remove('sword');

  assert.equal(loot.collect(player).ok, true);
  assert.equal(player.inventory.count('potion'), 2);
});

test('M6-CDEF04: kill rewards are created once', () => {
  const loot = new FloorLoot(getDungeonFloor(1));
  const enemy = new Enemy({ id: 'test-enemy', maxHp: 1 });

  const result = {
    combatEvents: [{
      attackerId: 'player',
      defenderId: enemy.id,
      killed: true
    }]
  };

  assert.equal(loot.record(result, [enemy]), 0);

  enemy.takeDamage(1);

  assert.equal(loot.record(result, [enemy]), 1);
  assert.equal(loot.record(result, [enemy]), 0);

  assert.equal(
    loot.entries.filter(e => e.kind === 'drop').length,
    1
  );
});

test('M6-CDEF05: drops require a living player on their tile', () => {
  const loot = new FloorLoot(getDungeonFloor(1));
  const enemy = new Enemy({ id: 'test-drop', x: 8, y: 5 });

  enemy.takeDamage(enemy.hp);

  loot.record({
    combatEvents: [{
      attackerId: 'player',
      defenderId: enemy.id,
      killed: true
    }]
  }, [enemy]);

  const player = new Player();

  assert.equal(loot.collect(player).ok, false);

  player.setPosition(8, 5);

  assert.equal(loot.collect(player).quantity, 1);
  assert.equal(player.inventory.count('potion'), 1);

  player.takeDamage(player.hp);

  assert.equal(loot.collect(player).reason, 'dead');
});

test('M6-CDEF06: boss enrages at half HP and changes damage', () => {
  const boss = new Enemy({
    id: 'boss-01',
    x: 2, y: 1,
    maxHp: 100,
    attack: 15,
    defense: 5
  });

  const player = new Player();
  const combat = new CombatSystem();

  assert.equal(bossPhase(boss), 1);
  assert.equal(combat.attack(boss, player).damage, 10);

  boss.takeDamage(49);
  assert.equal(bossPhase(boss), 1);

  boss.takeDamage(1);

  assert.equal(bossPhase(boss), 2);
  assert.equal(effectiveCombatAttack(boss), 19);
  assert.equal(combat.attack(boss, player).damage, 14);
});

test('M6-CDEF07: regular enemy damage and terminal death stay valid', () => {
  const enemy = new Enemy({ id: 'ordinary', attack: 6 });

  enemy.takeDamage(enemy.hp - 1);

  assert.equal(bossPhase(enemy), null);
  assert.equal(effectiveCombatAttack(enemy), 6);

  const boss = new Enemy({
    id: 'boss-01', x: 2, y: 1
  });

  boss.takeDamage(boss.hp);

  assert.equal(bossPhase(boss), 0);

  assert.throws(() =>
    new CombatSystem().attack(boss, new Player())
  );
});

test('M6-CDEF08: victory requires final floor and living player', () => {
  const floor = getDungeonFloor(3);
  const player = new Player();
  const boss = new Enemy(floor.enemies[0]);

  assert.equal(checkDungeonVictory(floor, player, []), false);
  assert.equal(checkDungeonVictory(floor, player, [boss]), false);

  boss.takeDamage(boss.hp);

  assert.equal(
    checkDungeonVictory(getDungeonFloor(2), player, [boss]),
    false
  );

  assert.equal(checkDungeonVictory(floor, player, [boss]), true);

  player.takeDamage(player.hp);

  assert.equal(checkDungeonVictory(floor, player, [boss]), false);
});
