
import test from 'node:test';
import assert from 'node:assert/strict';

import Player from '../src/entities/Player.js';
import Inventory from '../src/systems/Inventory.js';

import {
  SAVE_KEY,
  createCheckpoint,
  decodeCheckpoint,
  writeCheckpoint,
  readCheckpoint,
  clearCheckpoint
} from '../src/systems/SaveSystem.js';

function memoryStorage() {
  const data = new Map();

  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
}

function equippedPlayer() {
  const player = new Player();

  player.inventory.add('potion', 13);
  player.inventory.add('sword');
  player.inventory.add('armor');

  player.useItem('sword');
  player.useItem('armor');

  player.gainExperience(150);
  player.takeDamage(37);

  return player;
}

test('M7-AB01: player roundtrip preserves base and effective stats', () => {
  const player = equippedPlayer();
  const data = player.toSaveData();

  const restored = Player.fromSaveData(
    JSON.parse(JSON.stringify(data))
  );

  assert.equal(restored.hp, 83);
  assert.equal(restored.maxHp, 120);
  assert.equal(restored.attack, 18);
  assert.equal(restored.defense, 10);
  assert.equal(restored.level, 2);
  assert.equal(restored.exp, 50);

  assert.deepEqual(restored.toSaveData(), data);
});

test('M7-AB02: player snapshots are independent', () => {
  const player = equippedPlayer();
  const data = player.toSaveData();
  const restored = Player.fromSaveData(data);

  data.hp = 1;
  data.inventory[0].quantity = 1;
  data.equipment.weapon = null;

  assert.equal(restored.hp, 83);
  assert.equal(restored.attack, 18);
  assert.equal(restored.inventory.count('potion'), 13);

  restored.takeDamage(10);

  assert.equal(player.hp, 83);
});

test('M7-AB03: exact inventory slot order is preserved', () => {
  const slots = [
    { id: 'potion', quantity: 2 },
    { id: 'armor', quantity: 1 },
    { id: 'potion', quantity: 5 }
  ];

  const inventory = Inventory.fromSlots(slots);

  assert.deepEqual(inventory.slots, slots);

  slots[0].quantity = 1;

  assert.equal(inventory.count('potion'), 7);
});

test('M7-AB04: illegal stack quantities and capacity are rejected', () => {
  assert.throws(() =>
    Inventory.fromSlots([
      { id: 'potion', quantity: 6 }
    ])
  );

  assert.throws(() =>
    Inventory.fromSlots([
      { id: 'potion', quantity: 0 }
    ])
  );

  assert.throws(() =>
    Inventory.fromSlots(
      Array.from({ length: 13 }, () => ({
        id: 'sword', quantity: 1
      }))
    )
  );

  assert.throws(() =>
    Inventory.fromSlots([
      { id: 'unknown', quantity: 1 }
    ])
  );
});

test('M7-AB05: invalid player attributes are rejected', () => {
  for (const patch of [
    { hp: -1 },
    { hp: 101 },
    { level: 0 },
    { exp: 100 },
    { attack: Infinity },
    { defense: undefined }
  ]) {
    const data = {
      ...new Player().toSaveData(),
      ...patch
    };

    assert.throws(() => Player.fromSaveData(data));
  }
});

test('M7-AB06: incompatible equipment is rejected', () => {
  const data = new Player().toSaveData();

  data.equipment.weapon = 'armor';

  assert.throws(() => Player.fromSaveData(data));
});

test('M7-AB07: effective attribute overflow is rejected', () => {
  const data = new Player().toSaveData();

  data.attack = Number.MAX_SAFE_INTEGER;
  data.equipment.weapon = 'sword';

  assert.throws(() => Player.fromSaveData(data));
});

test('M7-AB08: checkpoint stores the correct floor', () => {
  for (const floor of [1, 2, 3]) {
    const player = equippedPlayer();

    const restored = decodeCheckpoint(JSON.stringify(
      createCheckpoint(floor, player)
    ));

    assert.equal(restored.floor, floor);
    assert.deepEqual(
      restored.player.toSaveData(),
      player.toSaveData()
    );
  }
});

test('M7-AB09: invalid floor and inactive checkpoints are rejected', () => {
  const player = new Player();

  assert.throws(() => createCheckpoint(4, player));

  player.setPosition(2, 1);

  assert.throws(() => createCheckpoint(1, player));

  player.setPosition(1, 1);
  player.takeDamage(player.hp);

  assert.throws(() => createCheckpoint(1, player));
});

test('M7-AB10: invalid JSON and incompatible versions are rejected', () => {
  for (const raw of [
    '',
    '{broken',
    'null',
    '{"version":999}',
    'x'.repeat(16385)
  ]) {
    assert.throws(() => decodeCheckpoint(raw));
  }
});

test('M7-AB11: storage roundtrip and failed writes preserve saves', () => {
  const storage = memoryStorage();
  const player = equippedPlayer();

  assert.equal(
    readCheckpoint(storage).reason, 'missing-save'
  );

  assert.equal(
    writeCheckpoint(storage, 2, player).ok, true
  );

  const original = storage.getItem(SAVE_KEY);

  player.takeDamage(player.hp);

  assert.equal(
    writeCheckpoint(storage, 3, player).reason,
    'invalid-state'
  );

  assert.equal(storage.getItem(SAVE_KEY), original);

  const loaded = readCheckpoint(storage);

  assert.equal(loaded.ok, true);
  assert.equal(loaded.floor, 2);
  assert.equal(loaded.player.hp, 83);
  assert.equal(loaded.player.attack, 18);

  assert.equal(clearCheckpoint(storage).ok, true);
  assert.equal(
    readCheckpoint(storage).reason, 'missing-save'
  );
});

test('M7-AB12: corrupt and unavailable storage fail safely', () => {
  const storage = memoryStorage();

  storage.setItem(SAVE_KEY, 'not-json');

  assert.equal(
    readCheckpoint(storage).reason, 'invalid-save'
  );

  assert.equal(storage.getItem(SAVE_KEY), 'not-json');

  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  };

  assert.equal(
    readCheckpoint(blocked).reason,
    'storage-unavailable'
  );

  assert.equal(
    writeCheckpoint(blocked, 1, new Player()).reason,
    'storage-unavailable'
  );

  assert.equal(
    clearCheckpoint(blocked).reason,
    'storage-unavailable'
  );
});
