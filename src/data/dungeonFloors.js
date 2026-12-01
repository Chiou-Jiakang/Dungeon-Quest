import { FLOOR_01 } from './levels.js';

const point = (x, y) => Object.freeze({ x, y });

const freezeEnemy = enemy => Object.freeze({
  ...enemy,
  patrolRoute: Object.freeze(
    (enemy.patrolRoute ?? []).map(
      p => point(p.x, p.y)
    )
  )
});

const freezeFloor = floor => Object.freeze({
  ...floor,
  enemies: Object.freeze(
    floor.enemies.map(freezeEnemy)
  )
});

export const FLOOR_02_MAP = Object.freeze([
  [1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,1,0,0,0,0,0,1],
  [1,0,1,0,1,0,1,1,1,0,1],
  [1,0,1,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1]
].map(row => Object.freeze(row)));

export const FLOOR_02 = Object.freeze({
  id: 'floor-02',
  name: 'Dungeon - Floor 02',
  tileSize: 48,
  width: 11,
  height: 7,
  map: FLOOR_02_MAP,
  playerStart: point(1, 1)
});

export const FLOOR_03_MAP = Object.freeze([
  [1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,1,0,0,0,1,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,1],
  [1,0,0,1,0,0,0,1,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1]
].map(row => Object.freeze(row)));

export const FLOOR_03 = Object.freeze({
  id: 'floor-03',
  name: 'Dungeon - Floor 03',
  tileSize: 48,
  width: 11,
  height: 7,
  map: FLOOR_03_MAP,
  playerStart: point(1, 1)
});

export const DUNGEON_FLOORS = Object.freeze([
  freezeFloor({
    number: 1,
    level: FLOOR_01,
    exit: point(9, 5),
    chest: point(1, 3),
    enemies: [
      {
        id: 'goblin-01',
        x: 8,
        y: 5,
        patrolRoute: [point(8,5), point(9,5)]
      },
      {
        id: 'goblin-02',
        x: 9,
        y: 3,
        patrolRoute: [point(9,3), point(9,4)]
      }
    ]
  }),

  freezeFloor({
    number: 2,
    level: FLOOR_02,
    exit: point(9, 5),
    chest: point(3, 1),
    enemies: [
      {
        id: 'orc-01',
        name: 'Orc',
        x: 8,
        y: 1,
        maxHp: 65,
        attack: 12,
        defense: 4,
        detectionRange: 5,
        patrolRoute: [point(8,1), point(9,1)]
      },
      {
        id: 'orc-02',
        name: 'Orc',
        x: 9,
        y: 5,
        maxHp: 70,
        attack: 13,
        defense: 5,
        detectionRange: 5,
        patrolRoute: [point(9,5), point(8,5)]
      }
    ]
  }),

  freezeFloor({
    number: 3,
    level: FLOOR_03,
    exit: null,
    chest: point(1, 3),
    enemies: [
      {
        id: 'boss-01',
        name: 'Dungeon Guardian',
        x: 8,
        y: 3,
        maxHp: 100,
        attack: 15,
        defense: 5,
        detectionRange: 12,
        patrolRoute: []
      }
    ]
  })
]);

export function getDungeonFloor(number) {
  if (!Number.isSafeInteger(number) ||
      number < 1 ||
      number > DUNGEON_FLOORS.length) {
    throw new RangeError('Invalid dungeon floor.');
  }

  return DUNGEON_FLOORS[number - 1];
}

export function checkFloorExit(floor, player, enemies) {
  if (!player.isAlive()) {
    return { ok: false, reason: 'dead' };
  }

  if (!floor.exit ||
      floor.number >= DUNGEON_FLOORS.length) {
    return { ok: false, reason: 'no-next-floor' };
  }

  if (player.x !== floor.exit.x ||
      player.y !== floor.exit.y) {
    return { ok: false, reason: 'not-at-exit' };
  }

  if (enemies.some(enemy => enemy.isAlive())) {
    return { ok: false, reason: 'enemies-remain' };
  }

  return {
    ok: true,
    nextFloor: floor.number + 1
  };
}

export function checkDungeonVictory(floor, player, enemies) {
  return floor.number === DUNGEON_FLOORS.length &&
    player.isAlive() &&
    enemies.some(enemy => enemy.id === 'boss-01') &&
    enemies.every(enemy => !enemy.isAlive());
}
