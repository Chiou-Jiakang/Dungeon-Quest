import { capturePlayerHudState, arePlayerHudStatesEqual } from './PlayerHudState.js';

const COLORS = Object.freeze({
  healthy: 0x50965d,
  warning: 0xc39848,
  critical: 0xb64e4e
});

export default class PlayerHUD {
  #objects = [];
  #previous = null;
  #destroyed = false;
  #title;
  #hp;
  #bar;
  #stats;
  #status;

  constructor(scene, { x = 0, y = 0, width = 420 } = {}) {
    if (typeof scene?.add?.text !== 'function' ||
        typeof scene?.add?.rectangle !== 'function') {
      throw new TypeError('A scene with text and rectangle factories is required.');
    }

    if (![x, y, width].every(Number.isFinite) || width < 260) {
      throw new RangeError('Invalid HUD layout.');
    }

    const text = (dy, size, color) => {
      const item = scene.add.text(x, y + dy, '', {
        fontFamily: 'Arial',
        fontSize: `${size}px`,
        color
      });
      this.#objects.push(item);
      return item.setOrigin(0, 0.5);
    };

    const rect = (dy, color) => {
      const item = scene.add.rectangle(x, y + dy, width, 12, color);
      this.#objects.push(item);
      return item.setOrigin(0, 0.5);
    };

    this.#title = text(0, 16, '#ead6ac');
    this.#hp = text(19, 15, '#dce9e0');
    rect(36, 0x393d46);
    this.#bar = rect(36, COLORS.healthy).setVisible(false);
    this.#stats = text(55, 15, '#dce9e0');
    this.#status = text(74, 15, '#a8c7e0');
  }

  render(player) {
    if (this.#destroyed) return false;

    const state = capturePlayerHudState(player);

    if (arePlayerHudStatesEqual(this.#previous, state)) {
      return false;
    }

    this.#title.setText(`PLAYER STATUS | LV ${state.level}`);

    this.#hp.setText(`HP ${state.hp} / ${state.maxHp}`);

    this.#bar
      .setScale(state.hpRatio, 1)
      .setFillStyle(COLORS[state.hpTone])
      .setVisible(state.hp > 0);

    this.#stats.setText(
      `ATK ${state.attack} | DEF ${state.defense} | EXP ${state.exp}`
    );

    this.#status.setText(
      `Position: (${state.x}, ${state.y}) | ${state.alive ? 'ALIVE' : 'DEAD'}`
    );

    this.#status.setColor(
      state.alive ? '#a8c7e0' : '#f87171'
    );

    this.#previous = state;
    return true;
  }

  destroy() {
    if (this.#destroyed) return;

    this.#destroyed = true;

    for (const item of this.#objects) {
      item.destroy();
    }

    this.#objects = [];
    this.#previous = null;
  }
}