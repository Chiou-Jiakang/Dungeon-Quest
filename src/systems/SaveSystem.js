
import Player from '../entities/Player.js';
import { getDungeonFloor } from '../data/dungeonFloors.js';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'dungeon-quest.checkpoint.v1';

const MAX_SAVE_LENGTH = 16384;

export function createCheckpoint(floorNumber, player) {
  const floor = getDungeonFloor(floorNumber);

  if (!(player instanceof Player) || !player.isAlive()) {
    throw new TypeError('Checkpoint requires a living player.');
  }

  const start = floor.level.playerStart;

  if (player.x !== start.x || player.y !== start.y) {
    throw new RangeError('Checkpoint requires floor start.');
  }

  const snapshot = {
    version: SAVE_VERSION,
    floor: floorNumber,
    player: player.toSaveData()
  };

  // Validate before any persistent storage operation.
  decodeCheckpoint(JSON.stringify(snapshot));

  return snapshot;
}

export function decodeCheckpoint(raw) {
  if (typeof raw !== 'string' ||
      raw.length === 0 ||
      raw.length > MAX_SAVE_LENGTH) {
    throw new TypeError('Invalid save payload.');
  }

  const data = JSON.parse(raw);

  if (!data || data.version !== SAVE_VERSION) {
    throw new RangeError('Unsupported save version.');
  }

  const floor = getDungeonFloor(data.floor);
  const player = Player.fromSaveData(data.player);
  const start = floor.level.playerStart;

  if (!player.isAlive() ||
      player.x !== start.x ||
      player.y !== start.y) {
    throw new RangeError('Invalid checkpoint position or HP.');
  }

  return {
    floor: floor.number,
    player
  };
}

export function writeCheckpoint(storage, floor, player) {
  let raw;

  try {
    raw = JSON.stringify(createCheckpoint(floor, player));
  } catch {
    return { ok: false, reason: 'invalid-state' };
  }

  try {
    storage.setItem(SAVE_KEY, raw);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'storage-unavailable' };
  }
}

export function readCheckpoint(storage) {
  let raw;

  try {
    raw = storage.getItem(SAVE_KEY);
  } catch {
    return { ok: false, reason: 'storage-unavailable' };
  }

  if (raw === null) {
    return { ok: false, reason: 'missing-save' };
  }

  try {
    return {
      ok: true,
      ...decodeCheckpoint(raw)
    };
  } catch {
    return { ok: false, reason: 'invalid-save' };
  }
}

export function clearCheckpoint(storage) {
  try {
    storage.removeItem(SAVE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'storage-unavailable' };
  }
}


export function getBrowserStorage() {
  try {
    return globalThis.window?.localStorage ?? null;
  } catch {
    return null;
  }
}
