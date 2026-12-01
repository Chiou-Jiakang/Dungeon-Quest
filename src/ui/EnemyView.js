import { isBoss, bossPhase } from '../data/bossRules.js';
import {
  VISUAL_COLORS,
  createActorTrim
} from './VisualTheme.js';

const COLORS = Object.freeze({
  IDLE: 0x80858e,
  PATROL: 0xb64e4e,
  CHASE: 0xc39848,
  ATTACK: 0xe05a45,
  DEAD: 0x777b85
});

export default class EnemyView {
  #grid;
  #enemy;
  #last = null;
  #disposed = false;
  #items;

  constructor(scene, grid, enemy, index) {
    this.#grid = grid;
    this.#enemy = enemy;

    this.body = scene.add
      .rectangle(0, 0, 26, 26, COLORS.IDLE)
      .setStrokeStyle(
        2,
        isBoss(enemy) ? 0xffd36c : 0xf0b0a0
      );

    this.trim = createActorTrim(
      scene,
      isBoss(enemy)
        ? VISUAL_COLORS.bossTrim
        : VISUAL_COLORS.enemyTrim,
      10
    );

    this.label = scene.add
      .text(0, 0, isBoss(enemy) ? 'B' : `E${index}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    this.status = scene.add
      .text(0, 0, '', {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#f1d6a3'
      })
      .setOrigin(0.5);

    this.barBackground = scene.add
      .rectangle(0, 0, 26, 4, 0x373b42)
      .setOrigin(0, 0.5);

    this.bar = scene.add
      .rectangle(0, 0, 26, 4, 0x84aa73)
      .setOrigin(0, 0.5);

    this.#items = [
      this.body,
      this.label,
      this.status,
      this.barBackground,
      this.bar
    ];

    this.render();
  }

  render() {
    if (this.#disposed) return false;

    const enemy = this.#enemy;
    const p = enemy.getPosition();
    const alive = enemy.isAlive();

    const snapshot =
      `${p.x},${p.y}:${enemy.hp}:${enemy.state}`;

    if (snapshot === this.#last) {
      return false;
    }

    const world = this.#grid.toWorldPosition(p.x, p.y);

    if (!world) {
      throw new RangeError('Invalid enemy display position.');
    }

    for (const item of this.#items) {
      item.setVisible(alive);
    }

    this.body.setPosition(world.x, world.y);
    this.label.setPosition(world.x, world.y);

    this.trim.move(world.x, world.y);
    this.trim.setVisible(alive);

    this.status.setPosition(
      world.x, world.y - 18
    );

    this.barBackground.setPosition(
      world.x - 13, world.y + 18
    );

    this.bar.setPosition(
      world.x - 13, world.y + 18
    );

    this.body.setFillStyle(
      bossPhase(enemy) === 2
        ? 0x9b3448
        : (COLORS[enemy.state] ?? COLORS.IDLE)
    );

    this.status.setText(isBoss(enemy)
      ? `P${bossPhase(enemy)} ${enemy.state}`
      : enemy.state);

    this.bar.setScale(
      enemy.hp / enemy.maxHp, 1
    );

    this.#last = snapshot;

    return true;
  }

  destroy() {
    if (this.#disposed) return;

    this.#disposed = true;
    this.trim.destroy();

    for (const item of this.#items) {
      item.destroy();
    }

    this.#items = [];
    this.#grid = null;
    this.#enemy = null;
  }
}
