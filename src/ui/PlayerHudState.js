import Player from "../entities/Player.js";

/**
 * Dungeon Quest - M1-F: Player HUD state.
 * Read-only presentation snapshot; independent of Phaser.
 * Player remains the single source of truth.
 */
const STATE_KEYS = Object.freeze([
  "x",
  "y",
  "hp",
  "maxHp",
  "attack",
  "defense",
  "level",
  "exp",
  "alive",
  "hpRatio",
  "hpTone",
]);

/** Capture the current player state without exposing mutable references. */
export function capturePlayerHudState(player) {
  if (!(player instanceof Player)) {
    throw new TypeError("A valid Player is required.");
  }

  const { x, y } = player.getPosition();
  const hp = player.hp;
  const maxHp = player.maxHp;
  // Player guarantees maxHp > 0 and 0 <= hp <= maxHp.
  const hpRatio = hp / maxHp;
  const alive = player.isAlive();
  const hpTone =
    hpRatio > 0.5 ? "healthy" : hpRatio > 0.25 ? "warning" : "critical";

  return Object.freeze({
    x,
    y,
    hp,
    maxHp,
    attack: player.attack,
    defense: player.defense,
    level: player.level,
    exp: player.exp,
    alive,
    hpRatio,
    hpTone,
  });
}

/**
 * Compare snapshots produced by capturePlayerHudState.
 * A null previous snapshot means the first render is required.
 */
export function arePlayerHudStatesEqual(previous, current) {
  if (previous === null || current === null) return false;
  return STATE_KEYS.every((key) => previous[key] === current[key]);
}
