/**
 * Dungeon Quest - InputSystem (M1-E)
 * Pure keyboard mapping and input throttling; no Phaser dependency.
 * The scene owns event registration and cleanup.
 */
const KEY_DIRECTIONS = Object.freeze({
  w: Object.freeze({ dx: 0, dy: -1 }),
  arrowup: Object.freeze({ dx: 0, dy: -1 }),
  d: Object.freeze({ dx: 1, dy: 0 }),
  arrowright: Object.freeze({ dx: 1, dy: 0 }),
  s: Object.freeze({ dx: 0, dy: 1 }),
  arrowdown: Object.freeze({ dx: 0, dy: 1 }),
  a: Object.freeze({ dx: -1, dy: 0 }),
  arrowleft: Object.freeze({ dx: -1, dy: 0 }),
});

export const DEFAULT_INPUT_COOLDOWN_MS = 150;

export default class InputSystem {
  #cooldownMs;
  #lastAcceptedAt = null;

  constructor({ cooldownMs = DEFAULT_INPUT_COOLDOWN_MS } = {}) {
    if (!Number.isFinite(cooldownMs) || cooldownMs < 0) {
      throw new RangeError("cooldownMs must be finite and non-negative.");
    }
    this.#cooldownMs = cooldownMs;
  }

  get cooldownMs() {
    return this.#cooldownMs;
  }

  // Read-only query. A new object protects the shared direction mapping.
  resolveDirection(key) {
    if (typeof key !== "string") return null;
    const normalized = key.toLowerCase();
    if (!Object.hasOwn(KEY_DIRECTIONS, normalized)) return null;
    return { ...KEY_DIRECTIONS[normalized] };
  }

  // A recognized key consumes the cooldown even if movement is later blocked.
  // Use one monotonic clock (performance.now by default) for each instance.
  handleKey(key, now = performance.now()) {
    const direction = this.resolveDirection(key);
    if (direction === null) return null;

    if (!Number.isFinite(now) || now < 0) {
      throw new RangeError("now must be finite and non-negative.");
    }
    if (
      this.#lastAcceptedAt !== null &&
      now - this.#lastAcceptedAt < this.#cooldownMs
    ) {
      return null;
    }

    this.#lastAcceptedAt = now;
    return direction;
  }

  // Clear the cooldown when starting a new input session.
  reset() {
    this.#lastAcceptedAt = null;
  }
}
