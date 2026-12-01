import { isBoss } from '../data/bossRules.js';
import { chooseCombatCue } from '../systems/AudioEffects.js';

const MAX_LOG_ENTRIES = 5;
const MAX_EFFECTS = 12;
const EFFECT_MS = 650;
const FLASH_MS = 180;

export default class CombatPresentation {
  #scene;
  #grid;
  #actors = new Map();
  #names = new Map();
  #objects = [];
  #effects = [];
  #entries = [];
  #overlay = [];
  #logText;
  #restartButton = null;
  #restartHandler = null;
  #lastTurn = 0;
  #gameOver = false;
  #victory = false;
  #disposed = false;

  constructor(scene, grid, player, enemies) {
    this.#scene = scene;
    this.#grid = grid;

    this.#actors.set('player', player);
    this.#names.set('player', 'Player');

    enemies.forEach((enemy, index) => {
      this.#actors.set(enemy.id, enemy);
      this.#names.set(enemy.id,
        isBoss(enemy) ? 'Boss' : `E${index + 1}`);
    });

    const panel = scene.add
      .rectangle(110, 268, 184, 336, 0x1c2028)
      .setStrokeStyle(1, 0x565044);

    const title = scene.add
      .text(26, 113, 'COMBAT LOG', {
        fontFamily: 'Arial',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ead6ac'
      })
      .setOrigin(0, 0);

    this.#logText = scene.add
      .text(26, 145, 'No combat yet.', {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#dce0e8',
        lineSpacing: 4
      })
      .setOrigin(0, 0);

    this.#objects.push(panel, title, this.#logText);
  }

  get entries() {
    return [...this.#entries];
  }

  get effectCount() {
    return this.#effects.length;
  }

  get gameOver() {
    return this.#gameOver;
  }

  get victory() {
    return this.#victory;
  }

  record(result) {
    if (this.#disposed ||
        this.#gameOver ||
        this.#victory ||
        !result ||
        !Array.isArray(result.combatEvents) ||
        result.combatEvents.length === 0 ||
        result.turn <= this.#lastTurn) {
      return false;
    }

    this.#lastTurn = result.turn;

    const cue = chooseCombatCue(result);

    if (cue) {
      this.#scene.soundEffects?.play(cue);
    }

    for (const hit of result.combatEvents) {
      const attacker = this.#names.get(hit.attackerId)
        ?? hit.attackerId;

      const defender = this.#names.get(hit.defenderId)
        ?? hit.defenderId;

      const line =
        `T${result.turn} ${attacker} -> ${defender}\n` +
        `${hit.damage} damage` +
        (hit.killed ? ' | defeated' : '');

      this.#entries.push(line);

      while (this.#entries.length > MAX_LOG_ENTRIES) {
        this.#entries.shift();
      }

      this.#spawnEffect(hit);
    }

    this.#logText.setText(
      this.#entries.join('\n\n')
    );

    return true;
  }

  #spawnEffect(hit) {
    const actor = this.#actors.get(hit.defenderId);

    if (!actor) return;

    const p = actor.getPosition();
    const world = this.#grid.toWorldPosition(p.x, p.y);

    if (!world) return;

    const playerHit = hit.defenderId === 'player';

    const color = playerHit ? '#f87171' : '#ffd36c';
    const stroke = playerHit ? 0xf87171 : 0xffd36c;

    const flash = this.#scene.add
      .rectangle(world.x, world.y, 38, 38, stroke, 0.18)
      .setStrokeStyle(2, stroke);

    const label = this.#scene.add
      .text(world.x, world.y - 22, `-${hit.damage}`, {
        fontFamily: 'Arial',
        fontSize: '17px',
        fontStyle: 'bold',
        color
      })
      .setOrigin(0.5);

    this.#effects.push({
      label,
      flash,
      x: world.x,
      y: world.y - 22,
      elapsed: 0
    });

    while (this.#effects.length > MAX_EFFECTS) {
      this.#disposeEffect(this.#effects.shift());
    }
  }

  #disposeEffect(effect) {
    effect.label.destroy();
    effect.flash.destroy();
  }

  update(delta = 0) {
    if (this.#disposed ||
        !Number.isFinite(delta) ||
        delta <= 0) {
      return;
    }

    const remaining = [];

    for (const effect of this.#effects) {
      effect.elapsed += delta;

      if (effect.elapsed >= EFFECT_MS) {
        this.#disposeEffect(effect);
        continue;
      }

      effect.label.setPosition(
        effect.x,
        effect.y - 30 * (effect.elapsed / EFFECT_MS)
      );

      if (effect.elapsed >= FLASH_MS) {
        effect.flash.setVisible(false);
      }

      remaining.push(effect);
    }

    this.#effects = remaining;
  }

  showGameOver(turn) {
    return this.#showEnd(turn, false);
  }

  showVictory(turn) {
    return this.#showEnd(turn, true);
  }

  #showEnd(turn, won) {
    if (this.#disposed ||
        this.#gameOver ||
        this.#victory) {
      return false;
    }

    this.#gameOver = !won;
    this.#victory = won;

    this.#scene.soundEffects?.play(
      won ? 'victory' : 'death'
    );

    const scene = this.#scene;
    const x = scene.scale.width / 2;
    const y = scene.scale.height / 2 - 50;

    const panel = scene.add
      .rectangle(x, y, 340, 184, 0x17191f)
      .setStrokeStyle(2, 0xb2935a)
      .setInteractive();

    const title = scene.add
      .text(x, y - 55, won ? 'VICTORY' : 'GAME OVER', {
        fontFamily: 'Georgia',
        fontSize: '30px',
        color: won ? '#e6c979' : '#e8857e'
      })
      .setOrigin(0.5);

    const detail = scene.add
      .text(x, y - 12, won
        ? `Run cleared. Floor 03 | Turn ${turn}`
        : `Run ended. Turn ${turn}`, {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: '#b6b6bc'
      })
      .setOrigin(0.5);

    this.#restartButton = scene.add
      .rectangle(x, y + 45, 210, 44, 0x594326)
      .setStrokeStyle(2, 0xb2935a)
      .setInteractive({ useHandCursor: true });

    const label = scene.add
      .text(x, y + 45, 'RESTART RUN', {
        fontFamily: 'Georgia',
        fontSize: '18px',
        color: '#f5e9d0'
      })
      .setOrigin(0.5);

    this.#restartHandler = () => {
      if (!this.#disposed) {
        scene.scene.restart({});
      }
    };

    this.#restartButton.once(
      'pointerup',
      this.#restartHandler
    );

    this.#overlay.push(
      panel,
      title,
      detail,
      this.#restartButton,
      label
    );

    return true;
  }

  destroy() {
    if (this.#disposed) return;

    this.#disposed = true;

    if (this.#restartButton && this.#restartHandler) {
      this.#restartButton.off(
        'pointerup',
        this.#restartHandler
      );
    }

    for (const effect of this.#effects) {
      this.#disposeEffect(effect);
    }

    for (const item of this.#objects) {
      item.destroy();
    }

    for (const item of this.#overlay) {
      item.destroy();
    }

    this.#effects = [];
    this.#objects = [];
    this.#overlay = [];
    this.#entries = [];

    this.#actors.clear();
    this.#names.clear();

    this.#restartButton = null;
    this.#restartHandler = null;
    this.#logText = null;
    this.#grid = null;
    this.#scene = null;
  }
}
