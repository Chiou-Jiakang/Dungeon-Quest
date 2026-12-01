import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS, getItem } from '../src/data/items.js';
import Inventory from '../src/systems/Inventory.js';
import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import GridMap from '../src/systems/GridMap.js';
import EnemyTurnSystem from '../src/systems/EnemyTurnSystem.js';

function setup() {
  const player = new Player({ x: 0, y: 0 });
  const enemy = new Enemy({
    id: 'e1', x: 1, y: 0
  });

  const grid = new GridMap({
    map: [[0, 0, 0]],
    tileSize: 48
  });

  const turns = new EnemyTurnSystem(
    grid, player, [enemy]
  );

  return { player, enemy, turns };
}

test('M5-DEF01: item database is immutable', () => {
  assert.ok(Object.isFrozen(ITEMS));
  assert.ok(Object.isFrozen(getItem('potion')));
  assert.equal(getItem('potion').healing, 30);
  assert.throws(() => getItem('unknown'));
  assert.throws(() => getItem('__proto__'));
});

test('M5-DEF02: inventory capacity validation', () => {
  const bag = new Inventory();

  assert.equal(bag.capacity, 12);
  assert.equal(bag.usedSlots, 0);
  assert.deepEqual(bag.slots, []);

  for (const value of [0, -1, 1.5, NaN, 1001]) {
    assert.throws(() => new Inventory(value));
  }
});

test('M5-DEF03: consumable stacks split correctly', () => {
  const bag = new Inventory();

  assert.equal(bag.add('potion', 8), true);
  assert.equal(bag.count('potion'), 8);

  assert.deepEqual(bag.slots, [
    { id: 'potion', quantity: 5 },
    { id: 'potion', quantity: 3 }
  ]);
});

test('M5-DEF04: equipment never stacks', () => {
  const bag = new Inventory();

  assert.equal(bag.add('sword', 2), true);
  assert.equal(bag.usedSlots, 2);

  assert.ok(bag.slots.every(
    slot => slot.quantity === 1
  ));
});

test('M5-DEF05: full inventory rejects atomic addition', () => {
  const bag = new Inventory(1);

  bag.add('potion', 4);

  assert.equal(bag.add('potion', 2), false);
  assert.equal(bag.count('potion'), 4);
  assert.equal(bag.add('sword'), false);
  assert.equal(bag.usedSlots, 1);
});

test('M5-DEF06: removal across stacks is atomic', () => {
  const bag = new Inventory();

  bag.add('potion', 8);

  assert.equal(bag.remove('potion', 9), false);
  assert.equal(bag.count('potion'), 8);
  assert.equal(bag.remove('potion', 6), true);
  assert.equal(bag.count('potion'), 2);
  assert.equal(bag.usedSlots, 1);
  assert.equal(bag.remove('potion', 2), true);
  assert.equal(bag.usedSlots, 0);
});

test('M5-DEF07: invalid quantities and IDs are rejected', () => {
  const bag = new Inventory();

  for (const quantity of [0, -1, 1.5, Infinity, '2']) {
    assert.throws(() => bag.add('potion', quantity));
    assert.throws(() => bag.remove('potion', quantity));
  }

  assert.throws(() => bag.add('unknown'));
  assert.equal(bag.usedSlots, 0);
});

test('M5-DEF08: inventory snapshots protect internal state', () => {
  const bag = new Inventory();

  bag.add('potion', 3);

  const snapshot = bag.slots;

  assert.ok(Object.isFrozen(snapshot));
  assert.ok(Object.isFrozen(snapshot[0]));

  assert.throws(() => {
    snapshot[0].quantity = 999;
  });

  assert.equal(bag.count('potion'), 3);
});

test('M5-DEF09: potion heals and consumes exactly one', () => {
  const player = new Player();

  player.inventory.add('potion', 3);
  player.takeDamage(50);

  const action = player.useItem('potion');

  assert.equal(action.ok, true);
  assert.equal(action.healed, 30);
  assert.equal(player.hp, 80);
  assert.equal(player.inventory.count('potion'), 2);

  assert.equal(player.useItem('potion').healed, 20);
  assert.equal(player.hp, 100);
  assert.equal(player.inventory.count('potion'), 1);
});

test('M5-DEF10: full HP and dead players cannot use potions', () => {
  const player = new Player();

  player.inventory.add('potion', 2);

  assert.equal(
    player.useItem('potion').reason,
    'full-hp'
  );

  player.takeDamage(100);

  assert.equal(
    player.useItem('potion').reason,
    'dead'
  );

  assert.equal(player.hp, 0);
  assert.equal(player.inventory.count('potion'), 2);
});

test('M5-DEF11: equip and unequip update effective stats', () => {
  const player = new Player();

  player.inventory.add('sword');
  player.inventory.add('armor');

  assert.equal(player.useItem('sword').action, 'equipped');
  assert.equal(player.useItem('armor').action, 'equipped');

  assert.equal(player.attack, 15);
  assert.equal(player.defense, 8);
  assert.equal(player.inventory.usedSlots, 0);

  assert.equal(
    player.useItem('sword').action,
    'unequipped'
  );

  assert.equal(player.attack, 10);
  assert.equal(player.inventory.count('sword'), 1);

  player.gainExperience(100);

  assert.equal(player.attack, 13);
  assert.equal(player.defense, 10);

  player.useItem('armor');

  assert.equal(player.defense, 7);
});

test('M5-DEF12: full inventory prevents unequip without loss', () => {
  const player = new Player();

  player.inventory.add('sword');
  player.useItem('sword');
  player.inventory.add('potion', 60);

  assert.equal(player.inventory.usedSlots, 12);

  assert.equal(
    player.useItem('sword').reason,
    'inventory-full'
  );

  assert.equal(player.equipment.weapon, 'sword');
  assert.equal(player.attack, 15);
  assert.equal(player.inventory.count('sword'), 0);
});

test('M5-DEF13: equipment overflow does not mutate state', () => {
  const player = new Player({
    attack: Number.MAX_SAFE_INTEGER
  });

  player.inventory.add('sword');

  assert.throws(() => player.useItem('sword'));

  assert.equal(player.inventory.count('sword'), 1);
  assert.equal(player.equipment.weapon, null);

  const other = new Player({
    attack: Number.MAX_SAFE_INTEGER - 5
  });

  other.inventory.add('sword');
  other.useItem('sword');

  assert.throws(() => other.gainExperience(100));

  assert.equal(other.level, 1);
  assert.equal(other.exp, 0);
  assert.equal(other.attack, Number.MAX_SAFE_INTEGER);
});

test('M5-DEF14: inventory actions consume turns only on success', () => {
  const { player, turns } = setup();

  player.inventory.add('potion', 2);

  const invalid = turns.tryInventoryAction('potion');

  assert.equal(invalid.playerAction, 'invalid');
  assert.equal(turns.turn, 0);

  player.takeDamage(50);

  const result = turns.tryInventoryAction('potion');

  assert.equal(result.playerAction, 'item');
  assert.equal(result.inventoryAction.healed, 30);
  assert.equal(turns.turn, 1);
  assert.equal(result.combatEvents.length, 1);
  assert.equal(player.hp, 79);
  assert.equal(player.inventory.count('potion'), 1);
});

test('M5-DEF15: effective equipment stats enter actual combat', () => {
  const { player, enemy, turns } = setup();

  player.inventory.add('sword');

  const equipped = turns.tryInventoryAction('sword');

  assert.equal(equipped.inventoryAction.ok, true);
  assert.equal(turns.turn, 1);
  assert.equal(player.attack, 15);

  const result = turns.tryPlayerMove(1, 0);

  assert.equal(result.combatEvents[0].damage, 13);
  assert.equal(enemy.hp, 27);
  assert.equal(turns.turn, 2);
  assert.equal(player.exp, 0);
});
