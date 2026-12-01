import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DUNGEON_FLOORS,
  FLOOR_02,
  getDungeonFloor,
  checkFloorExit
} from '../src/data/dungeonFloors.js';

import { FLOOR_01 } from '../src/data/levels.js';
import GridMap from '../src/systems/GridMap.js';
import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import EnemyTurnSystem from '../src/systems/EnemyTurnSystem.js';
import PathfindingSystem from '../src/systems/PathfindingSystem.js';

test('M6-AB01: floor database is immutable', () => {
  assert.equal(DUNGEON_FLOORS.length, 3);
  assert.equal(getDungeonFloor(1).level, FLOOR_01);
  assert.equal(getDungeonFloor(2).level, FLOOR_02);

  assert.ok(Object.isFrozen(DUNGEON_FLOORS));

  for (const floor of DUNGEON_FLOORS) {
    assert.ok(Object.isFrozen(floor));
    assert.ok(Object.isFrozen(floor.enemies));
    assert.ok(Object.isFrozen(floor.enemies[0]));
    assert.ok(Object.isFrozen(floor.enemies[0].patrolRoute));
  }

  for (const n of [0, -1, 4, 1.5, NaN, '1']) {
    assert.throws(() => getDungeonFloor(n));
  }
});

test('M6-AB02: every floor has valid reachable terrain', () => {
  for (const floor of DUNGEON_FLOORS) {
    const grid = new GridMap(floor.level);
    const finder = new PathfindingSystem(grid);
    const start = floor.level.playerStart;

    assert.equal(grid.width, 11);
    assert.equal(grid.height, 7);
    assert.ok(grid.isWalkable(start.x, start.y));

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        if (grid.isWalkable(x, y)) {
          assert.ok(
            finder.findPath(start, { x, y })
          );
        }
      }
    }

    if (floor.exit) {
      assert.ok(grid.isWalkable(
        floor.exit.x, floor.exit.y
      ));
    }
  }
});

test('M6-AB03: enemy configurations satisfy turn rules', () => {
  for (const floor of DUNGEON_FLOORS) {
    const grid = new GridMap(floor.level);

    const player = new Player(
      floor.level.playerStart
    );

    const enemies = floor.enemies.map(
      config => new Enemy(config)
    );

    const turns = new EnemyTurnSystem(
      grid, player, enemies
    );

    assert.equal(turns.turn, 0);
    assert.equal(turns.enemies.length, floor.number === 3 ? 1 : 2);
  }

  assert.ok(
    getDungeonFloor(2).enemies[0].maxHp > 40
  );
});

test('M6-AB04: exit requires location and cleared enemies', () => {
  const floor = getDungeonFloor(1);
  const player = new Player();

  const enemies = floor.enemies.map(
    config => new Enemy(config)
  );

  assert.equal(
    checkFloorExit(floor, player, enemies).reason,
    'not-at-exit'
  );

  player.setPosition(floor.exit.x, floor.exit.y);

  assert.equal(
    checkFloorExit(floor, player, enemies).reason,
    'enemies-remain'
  );

  for (const enemy of enemies) {
    enemy.takeDamage(enemy.hp);
  }

  assert.deepEqual(
    checkFloorExit(floor, player, enemies),
    { ok: true, nextFloor: 2 }
  );
});

test('M6-AB05: dead players and unfinished final floor are blocked', () => {
  const player = new Player();

  assert.equal(
    checkFloorExit(getDungeonFloor(3), player, []).reason,
    'no-next-floor'
  );

  player.takeDamage(player.hp);

  assert.equal(
    checkFloorExit(getDungeonFloor(1), player, []).reason,
    'dead'
  );
});
