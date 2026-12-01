
import Phaser from "phaser";
import {
  getBrowserStorage,
  readCheckpoint,
  clearCheckpoint
} from '../systems/SaveSystem.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: "MenuScene" });
  }

  create() {
    const { width, height } = this.scale;
    const x = width / 2;
    const y = height / 2;

    this.cameras.main.setBackgroundColor("#101218");

    for (let row = 0; row < height / 48; row++) {
      for (let col = 0; col < width / 80; col++) {
        const color = (row + col) % 2 === 0
          ? 0x1b1e26 : 0x20232c;

        this.add.rectangle(
          col * 80 + 40,
          row * 48 + 24,
          78, 46, color
        ).setStrokeStyle(1, 0x111318);
      }
    }

    this.add.rectangle(
      x, y, 620, 570, 0x101218, 0.97
    ).setStrokeStyle(2, 0x80643c);

    const heading = (py, text, size, color) =>
      this.add.text(x, py, text, {
        fontFamily: 'Georgia',
        fontSize: size + 'px',
        color
      }).setOrigin(0.5);

    heading(y - 240,
      'A DUNGEON ADVENTURE', 16, '#ac9671');

    heading(y - 184,
      'DUNGEON QUEST', 46, '#ead2a2');

    this.add.rectangle(
      x, y - 143, 420, 2, 0x80643c
    );

    heading(y - 113,
      'Explore. Fight. Survive.', 20, '#b9b1a3');

    const storage = getBrowserStorage();

    let pending = null;
    let leaving = false;

    const button = (py, label, callback) => {
      const bg = this.add.rectangle(
        x, py, 290, 48, 0x594326
      )
        .setStrokeStyle(2, 0xb2935a)
        .setInteractive({ useHandCursor: true });

      this.add.text(x, py, label, {
        fontFamily: 'Georgia',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f5e9d0'
      }).setOrigin(0.5);

      bg.on('pointerover', () =>
        bg.setFillStyle(0x80643c));

      bg.on('pointerout', () =>
        bg.setFillStyle(0x594326));

      bg.on('pointerup', () => {
        if (!leaving) callback();
      });

      return bg;
    };

    const start = data => {
      if (leaving) return;
      leaving = true;
      this.scene.start('DungeonScene', data);
    };

    button(y - 60, 'NEW GAME', () => {
      const saved = readCheckpoint(storage);

      if (saved.reason === 'missing-save') {
        start({ mode: 'new' });
        return;
      }

      if (pending !== 'new') {
        pending = 'new';

        this.saveStatus.setText(
          saved.reason === 'storage-unavailable'
            ? 'Storage unavailable. Click NEW GAME again.'
            : 'Click NEW GAME again to replace the checkpoint.'
        );
        return;
      }

      start({ mode: 'new' });
    });

    button(y + 1, 'CONTINUE GAME', () => {
      pending = null;

      const saved = readCheckpoint(storage);

      if (!saved.ok) {
        showStatus(saved);
        return;
      }

      start({
        mode: 'continue',
        checkpoint: saved
      });
    });

    button(y + 62, 'CLEAR SAVE', () => {
      const saved = readCheckpoint(storage);

      if (saved.reason === 'missing-save' ||
          saved.reason === 'storage-unavailable') {
        pending = null;
        showStatus(saved);
        return;
      }

      if (pending !== 'clear') {
        pending = 'clear';

        this.saveStatus.setText(
          'Click CLEAR SAVE again to confirm.'
        );
        return;
      }

      pending = null;

      const result = clearCheckpoint(storage);

      if (!result.ok) {
        this.saveStatus.setText('Checkpoint: clear failed');
        return;
      }

      showStatus(readCheckpoint(storage));
    });

    this.saveStatus = this.add.text(
      x, y + 112, '', {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: '#a3c69d'
      }
    ).setOrigin(0.5);

    const showStatus = saved => {
      const messages = {
        'missing-save': 'No saved checkpoint.',
        'invalid-save': 'Invalid save. Start new or clear it.',
        'storage-unavailable': 'Browser storage unavailable.'
      };

      this.saveStatus.setText(saved.ok
        ? 'Checkpoint: Floor ' +
          String(saved.floor).padStart(2, '0') +
          ' | LV ' + saved.player.level
        : messages[saved.reason] ?? 'Checkpoint unavailable.'
      );
    };

    showStatus(readCheckpoint(storage));

    this.add.rectangle(
      x, y + 148, 420, 1, 0x565044
    );

    for (const [offset, label] of [
      [171, 'WASD / Arrow Keys: Move and Attack'],
      [194, '1: Potion   2: Sword   3: Armor'],
      [217, 'C: Collect Loot   E: Next Floor'],
      [245, 'M: Sound On / Off | Automatic floor checkpoints']
    ]) {
      this.add.text(x, y + offset, label, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#b9b1a3'
      }).setOrigin(0.5);
    }
  }
}
