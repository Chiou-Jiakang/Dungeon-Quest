import test from "node:test";
import assert from "node:assert/strict";
import InputSystem, {
  DEFAULT_INPUT_COOLDOWN_MS,
} from "../src/systems/InputSystem.js";
import MovementSystem, { MOVE_REASONS } from "../src/systems/MovementSystem.js";
import GridMap from "../src/systems/GridMap.js";
import Player from "../src/entities/Player.js";
import { TILE_TYPES } from "../src/data/levels.js";

const UP = { dx: 0, dy: -1 };
const RIGHT = { dx: 1, dy: 0 };
const DOWN = { dx: 0, dy: 1 };
const LEFT = { dx: -1, dy: 0 };

test("M1-E01: default and custom cooldowns are correct", () => {
  assert.equal(DEFAULT_INPUT_COOLDOWN_MS, 150);
  assert.equal(new InputSystem().cooldownMs, 150);
  assert.equal(new InputSystem({ cooldownMs: 80 }).cooldownMs, 80);
  assert.equal(new InputSystem({ cooldownMs: 12.5 }).cooldownMs, 12.5);
});

test("M1-E02: invalid cooldown values are rejected", () => {
  for (const cooldownMs of [-1, NaN, Infinity, -Infinity, "150", null, true]) {
    assert.throws(() => new InputSystem({ cooldownMs }), RangeError);
  }
});

test("M1-E03: WASD keys map to cardinal directions", () => {
  const input = new InputSystem();
  for (const [key, direction] of [
    ["w", UP],
    ["a", LEFT],
    ["s", DOWN],
    ["d", RIGHT],
  ]) {
    assert.deepEqual(input.resolveDirection(key), direction);
  }
});

test("M1-E04: arrow keys map to cardinal directions", () => {
  const input = new InputSystem();
  for (const [key, direction] of [
    ["ArrowUp", UP],
    ["ArrowLeft", LEFT],
    ["ArrowDown", DOWN],
    ["ArrowRight", RIGHT],
  ]) {
    assert.deepEqual(input.resolveDirection(key), direction);
  }
});

test("M1-E05: key mapping is case insensitive", () => {
  const input = new InputSystem();
  for (const [key, direction] of [
    ["W", UP],
    ["A", LEFT],
    ["S", DOWN],
    ["D", RIGHT],
    ["ARROWUP", UP],
    ["arrowLEFT", LEFT],
    ["ARROWDOWN", DOWN],
    ["arrowRIGHT", RIGHT],
  ]) {
    assert.deepEqual(input.resolveDirection(key), direction);
  }
});

test("M1-E06: unsupported keys and non-string values are ignored", () => {
  const input = new InputSystem();
  for (const key of [
    "",
    " ",
    "Escape",
    "Enter",
    "w ",
    "KeyW",
    "constructor",
    "__proto__",
    null,
    undefined,
    1,
    {},
    ["w"],
  ]) {
    assert.equal(input.resolveDirection(key), null);
    assert.equal(input.handleKey(key, 0), null);
  }
  assert.deepEqual(input.handleKey("w", 0), UP);
});

test("M1-E07: direction queries are read-only and return independent objects", () => {
  const input = new InputSystem();
  const direction = input.resolveDirection("w");
  direction.dx = 99;
  direction.dy = 99;
  assert.deepEqual(input.resolveDirection("w"), UP);
  assert.deepEqual(input.handleKey("w", 0), UP);
  assert.equal(input.handleKey("w", 1), null);
  assert.deepEqual(input.resolveDirection("w"), UP);
  assert.deepEqual(input.handleKey("w", 150), UP);
});

test("M1-E08: first recognized input at timestamp zero is accepted", () => {
  const input = new InputSystem();
  assert.deepEqual(input.handleKey("d", 0), RIGHT);
  assert.equal(input.handleKey("d", 0), null);
});

test("M1-E09: cooldown boundary accepts input at exactly 150 ms", () => {
  const input = new InputSystem();
  assert.deepEqual(input.handleKey("w", 1000), UP);
  assert.equal(input.handleKey("w", 1149.9), null);
  assert.deepEqual(input.handleKey("w", 1150), UP);
  assert.equal(input.handleKey("w", 1299), null);
  assert.deepEqual(input.handleKey("w", 1300), UP);
});

test("M1-E10: all directions and key aliases share one cooldown", () => {
  const input = new InputSystem();
  assert.deepEqual(input.handleKey("w", 0), UP);
  assert.equal(input.handleKey("ArrowRight", 50), null);
  assert.equal(input.handleKey("s", 100), null);
  assert.equal(input.handleKey("ArrowLeft", 149), null);
  assert.deepEqual(input.handleKey("ArrowRight", 150), RIGHT);
  assert.equal(input.handleKey("d", 151), null);
  assert.deepEqual(input.handleKey("a", 300), LEFT);
});

test("M1-E11: ignored keys do not consume or extend cooldown", () => {
  const input = new InputSystem();
  assert.equal(input.handleKey("Escape", 0), null);
  assert.deepEqual(input.handleKey("w", 1), UP);
  assert.equal(input.handleKey("Enter", 150), null);
  assert.deepEqual(input.handleKey("d", 151), RIGHT);
});

test("M1-E12: invalid timestamps are rejected without changing state", () => {
  const input = new InputSystem();
  assert.deepEqual(input.handleKey("w", 100), UP);
  for (const now of [-1, NaN, Infinity, -Infinity, "250", null, true]) {
    assert.throws(() => input.handleKey("d", now), RangeError);
  }
  assert.equal(input.handleKey("d", 249), null);
  assert.deepEqual(input.handleKey("d", 250), RIGHT);
});

test("M1-E13: reset clears cooldown without changing its configuration", () => {
  const input = new InputSystem({ cooldownMs: 80 });
  assert.deepEqual(input.handleKey("w", 100), UP);
  assert.equal(input.handleKey("d", 110), null);
  input.reset();
  assert.equal(input.cooldownMs, 80);
  assert.deepEqual(input.handleKey("d", 0), RIGHT);
  assert.equal(input.handleKey("s", 79), null);
  assert.deepEqual(input.handleKey("s", 80), DOWN);
});

test("M1-E14: input instances have independent cooldown state", () => {
  const first = new InputSystem();
  const second = new InputSystem();
  assert.deepEqual(first.handleKey("w", 0), UP);
  assert.deepEqual(second.handleKey("d", 100), RIGHT);
  first.reset();
  assert.deepEqual(first.handleKey("s", 101), DOWN);
  assert.equal(second.handleKey("s", 101), null);
});

test("M1-E15: zero cooldown and backward timestamps follow the clock contract", () => {
  const input = new InputSystem({ cooldownMs: 0 });
  assert.deepEqual(input.handleKey("w", 100), UP);
  assert.deepEqual(input.handleKey("a", 100), LEFT);
  assert.equal(input.handleKey("d", 99), null);
  assert.deepEqual(input.handleKey("d", 101), RIGHT);
});

test("M1-E16: input integrates with movement, collision and player state", () => {
  const { FLOOR, WALL } = TILE_TYPES;
  const grid = new GridMap({
    map: [
      [WALL, WALL, WALL, WALL],
      [WALL, FLOOR, FLOOR, WALL],
      [WALL, FLOOR, FLOOR, WALL],
      [WALL, WALL, WALL, WALL],
    ],
    tileSize: 48,
  });
  const movement = new MovementSystem(grid);
  const player = new Player({ x: 1, y: 1 });
  const input = new InputSystem();
  // Simulate the future scene adapter without using a real keyboard or Phaser.
  function press(key, now) {
    const direction = input.handleKey(key, now);
    return direction === null
      ? null
      : movement.tryMove(player, direction.dx, direction.dy);
  }
  assert.equal(press("w", 0).reason, MOVE_REASONS.BLOCKED);
  assert.deepEqual(player.getPosition(), { x: 1, y: 1 });
  assert.equal(press("d", 149), null); // A blocked attempt also consumes cooldown.
  assert.deepEqual(player.getPosition(), { x: 1, y: 1 });
  assert.equal(press("ArrowRight", 150).moved, true);
  assert.deepEqual(player.getPosition(), { x: 2, y: 1 });
  assert.equal(press("s", 300).moved, true);
  assert.deepEqual(player.getPosition(), { x: 2, y: 2 });
  assert.equal(press("d", 450).reason, MOVE_REASONS.BLOCKED);
  assert.equal(player.hp, 100);
  player.takeDamage(100);
  assert.equal(press("a", 600).reason, MOVE_REASONS.DEAD);
  assert.deepEqual(player.getPosition(), { x: 2, y: 2 });
});
