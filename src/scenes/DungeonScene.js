import Phaser from "phaser";
import { TILE_TYPES } from "../data/levels.js";
import {
  getDungeonFloor,
  checkFloorExit,
  checkDungeonVictory
} from '../data/dungeonFloors.js';
import GridMap from "../systems/GridMap.js";
import Player from "../entities/Player.js";
import Enemy from '../entities/Enemy.js';
import EnemyTurnSystem from '../systems/EnemyTurnSystem.js';
import EnemyView from '../ui/EnemyView.js';
import InputSystem from '../systems/InputSystem.js';
import PlayerHUD from '../ui/PlayerHUD.js';
import PathPreview from '../ui/PathPreview.js';
import CombatPresentation from '../ui/CombatPresentation.js';
import InventoryView from '../ui/InventoryView.js';
import FloorLoot from '../systems/FloorLoot.js';
import AudioEffects from '../systems/AudioEffects.js';
import {
  VISUAL_COLORS,
  drawTileDetails,
  createActorTrim
} from '../ui/VisualTheme.js';
import {
  getBrowserStorage,
  writeCheckpoint,
  clearCheckpoint
} from '../systems/SaveSystem.js';

/**
 * DungeonScene
 * M0: 地圖呈現與場景切換。
 * M1-A: 獨立關卡資料模組。
 * M1-B: 整合 GridMap 地圖管理系統。
 * M1-C: 整合 Player 角色資料與初始狀態顯示。
 * M1-E: 整合鍵盤輸入與格子移動，並更新基本位置顯示。
 */
export default class DungeonScene extends Phaser.Scene {
  constructor() {
    super({ key: "DungeonScene" });
  }

  create(data = {}) {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor("#101218");

    this.soundEffects = new AudioEffects();

    const pending = this.pendingFloor ?? null;
    const resumed = !pending &&
      data?.mode === 'continue' &&
      data?.checkpoint?.ok === true;

    const continuation = pending ?? (
      resumed ? {
        number: data.checkpoint.floor,
        player: data.checkpoint.player
      } : null
    );

    this.pendingFloor = null;
    this.floorTransitionPending = false;
    this.runWon = false;

    this.dungeonFloor = getDungeonFloor(
      continuation?.number ?? 1
    );

    const level = this.dungeonFloor.level;
    const offsetX = (width - level.width * level.tileSize) / 2;
    const offsetY = Math.min(100, height - level.height * level.tileSize - 204);

    // 建立獨立地圖管理物件。
    this.gridMap = new GridMap(level, { offsetX, offsetY });
    const grid = this.gridMap;

    // 場景標題。
    this.add
      .text(width / 2, 38, level.name.toUpperCase(), {
        fontFamily: "Georgia",
        fontSize: "28px",
        color: "#ead2a2",
      })
      .setOrigin(0.5);

    // 透過 GridMap 查詢並繪製地形。
    const tiles = [];

    for (let y = 0; y < grid.height; y++) {
      tiles[y] = [];
      for (let x = 0; x < grid.width; x++) {
        const tile = grid.getTile(x, y);
        const position = grid.toWorldPosition(x, y);
        const wall = tile === TILE_TYPES.WALL;

        const color = wall
          ? VISUAL_COLORS.wall
          : VISUAL_COLORS.floor;

        tiles[y][x] = this.add
          .rectangle(
            position.x,
            position.y,
            grid.tileSize - 2,
            grid.tileSize - 2,
            color,
          )
          .setStrokeStyle(1, 0x15171c);

        drawTileDetails(
          this, position, grid.tileSize, wall, x, y
        );
      }
    }

    // 驗證玩家起始位置，再轉換為畫面座標。
    const start = level.playerStart;
    if (!grid.isWalkable(start.x, start.y)) {
      throw new Error("Invalid player starting position.");
    }
    if (continuation) {
      this.player = continuation.player;
      this.player.setPosition(start.x, start.y);
    } else {
      this.player = new Player({
        x: start.x,
        y: start.y
      });

      // Starter items are granted only once per run.
      this.player.inventory.add('potion', 3);
      this.player.inventory.add('sword');
      this.player.inventory.add('armor');
    }

    const player = this.player;

    // Keep the exit independent of terrain and path colors.
    if (this.dungeonFloor.exit) {
      const exit = this.dungeonFloor.exit;
      const world = grid.toWorldPosition(exit.x, exit.y);

      this.add.text(world.x, world.y, 'E: EXIT', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#e6c979'
      }).setOrigin(0.5);
    }
    const position = player.getPosition();
    const playerPosition = grid.toWorldPosition(position.x, position.y);

    // 玩家測試圖形：移動成功後同步更新圖形及標籤。
    this.playerSprite = this.add
      .rectangle(
        playerPosition.x,
        playerPosition.y,
        32, 32, VISUAL_COLORS.player
      )
      .setStrokeStyle(2, 0xb4e1ff);

    this.playerTrim = createActorTrim(
      this, VISUAL_COLORS.playerTrim, 12
    );

    this.playerTrim.move(
      playerPosition.x, playerPosition.y
    );

    this.playerLabel = this.add
      .text(playerPosition.x, playerPosition.y, "P", {
        fontFamily: "Arial",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.playerHUD = new PlayerHUD(this, {
      x: (width - 420) / 2,
      y: offsetY + grid.height * grid.tileSize + 12,
      width: 420
    });

    this.playerHUD.render(player);

    // M2-C: path selection and visualization.
    const pathText = this.add
      .text(width / 2, 74, '', {
        fontFamily: 'Arial',
        fontSize: '15px',
        color: '#b6cbd9',
      })
      .setOrigin(0.5);

    this.pathPreview = new PathPreview(
      grid, player, tiles, pathText
    );

    this.movementHint = import.meta.env.DEV
      ? 'WASD / Arrows | DEV: K -25 HP / H +25 HP'
      : 'Move with WASD / Arrow Keys.';

    // 開發階段提示。
    this.movementText = this.add
      .text(width / 2, height - 100, this.movementHint, {
        fontFamily: "Arial",
        fontSize: "16px",
        color: "#a8a8a8",
      })
      .setOrigin(0.5);

    // 返回主選單按鈕。
    const backButton = this.add
      .rectangle(width / 2, height - 65, 220, 46, 0x594326)
      .setStrokeStyle(2, 0xb2935a)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(width / 2, height - 65, "BACK TO MENU", {
        fontFamily: "Georgia",
        fontSize: "18px",
        color: "#f5e9d0",
      })
      .setOrigin(0.5);

    backButton.on("pointerover", () => {
      backButton.setFillStyle(0x80643c);
    });

    backButton.on("pointerout", () => {
      backButton.setFillStyle(0x594326);
    });

    backButton.once("pointerup", () => {
      if (!this.floorTransitionPending) {
        this.scene.start("MenuScene");
      }
    });

    // M3-D/E: enemies and turn-based movement.
    const enemies = this.dungeonFloor.enemies.map(
      config => new Enemy(config)
    );

    this.enemyTurnSystem = new EnemyTurnSystem(
      grid, player, enemies
    );

    this.movementSystem =
      this.enemyTurnSystem.movementSystem;

    this.enemyViews = enemies.map(
      (enemy, i) => new EnemyView(
        this, grid, enemy, i + 1
      )
    );

    this.combatPresentation = new CombatPresentation(
      this, grid, player, enemies
    );

    this.inventoryView = new InventoryView(
      this, id => this.handleInventoryAction(id)
    );

    this.inventoryView.render(player);

    this.floorLoot = new FloorLoot(this.dungeonFloor);
    this.lootLabels = new Map();
    this.renderLoot();

    this.inputSystem = new InputSystem();
    this.bindMovementInput();

    // Save only at a successfully initialized floor start.
    this.checkpointStorage = getBrowserStorage();

    const saved = resumed
      ? { ok: true }
      : writeCheckpoint(
          this.checkpointStorage,
          this.dungeonFloor.number,
          this.player
        );

    this.checkpointOwned = saved.ok;

    this.checkpointText = this.add.text(
      width - 20, 38,
      resumed
        ? 'Checkpoint: loaded'
        : saved.ok
          ? 'Checkpoint: saved'
          : 'Checkpoint: unavailable',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: saved.ok ? '#a3c69d' : '#e0aa79'
      }
    ).setOrigin(1, 0.5);

    this.soundText = this.add.text(
      20, 38,
      this.soundEffects.enabled
        ? 'SFX: ON [M]'
        : 'SFX: OFF [M]',
      {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#ead6ac'
      }
    ).setOrigin(0, 0.5);

    console.info("[Dungeon Quest] GridMap initialized.", {
      levelId: level.id,
      width: grid.width,
      height: grid.height,
      tileSize: grid.tileSize,
      playerStart: start,
      neighbors: grid.getNeighbors(start.x, start.y),
    });

    console.info("[Dungeon Quest] Player initialized.", {
      position: player.getPosition(),
      hp: player.hp,
      maxHp: player.maxHp,
      attack: player.attack,
      defense: player.defense,
      level: player.level,
      exp: player.exp,
      alive: player.isAlive(),
    });
    console.info("[Dungeon Quest] InputSystem initialized.", {
      cooldownMs: this.inputSystem.cooldownMs,
    });
  }

  update(time, delta = 0) {
    this.combatPresentation?.update(delta);
    this.syncPlayerPresentation();
  }

  syncPlayerPresentation() {
    if (!this.playerHUD) return;

    const { x, y } = this.player.getPosition();
    const world = this.gridMap.toWorldPosition(x, y);

    if (world) {
      if (this.playerSprite.x !== world.x ||
          this.playerSprite.y !== world.y) {
        this.playerSprite.setPosition(world.x, world.y);
        this.playerTrim?.move(world.x, world.y);
      }

      if (this.playerLabel.x !== world.x ||
          this.playerLabel.y !== world.y) {
        this.playerLabel.setPosition(world.x, world.y);
      }
    }

    this.playerHUD.render(this.player);
    this.pathPreview?.sync();
    this.inventoryView?.render(this.player);

    for (const view of this.enemyViews ?? []) {
      view.render();
    }

    if (!this.runWon &&
        checkDungeonVictory(
          this.dungeonFloor,
          this.player,
          this.enemyTurnSystem?.enemies ?? []
        )) {
      this.runWon = true;

      // Do not remove an older save if this floor
      // could not establish its own checkpoint.
      if (this.checkpointOwned) {
        const cleared = clearCheckpoint(
          this.checkpointStorage
        );

        this.checkpointText?.setText(
          cleared.ok
            ? 'Checkpoint: cleared'
            : 'Checkpoint: clear failed'
        );
      }

      this.checkpointOwned = false;
      this.pathPreview?.destroy();
      this.pathPreview = null;
      this.combatPresentation?.showVictory(
        this.enemyTurnSystem.turn
      );
    }

    if (!this.player.isAlive() && !this.runWon) {
      this.combatPresentation?.showGameOver(
        this.enemyTurnSystem?.turn ?? 0
      );
    }
  }

  handleInventoryAction(id) {
    if (this.runWon || this.floorTransitionPending ||
        !this.enemyTurnSystem ||
        !this.player.isAlive()) {
      return null;
    }

    const result = this.enemyTurnSystem
      .tryInventoryAction(id);

    const action = result.inventoryAction;

    if (!action.ok) {
      this.movementText.setText(
        `Item blocked: ${action.reason}`
      );
      return result;
    }

    this.soundEffects?.play(
      action.action === 'used' ? 'potion' : 'equip'
    );

    this.combatPresentation?.record(result);
    this.syncPlayerPresentation();

    let message = action.action === 'used'
      ? `Potion: restored ${action.healed} HP`
      : `Item: ${id} ${action.action}`;

    const damage = result.combatEvents.reduce(
      (sum, hit) =>
        sum + (hit.defenderId === 'player'
          ? hit.damage : 0),
      0
    );

    if (damage > 0) message += ` | took ${damage}`;
    if (!this.player.isAlive()) message += ' | DEAD';

    this.movementText.setText(message);
    return result;
  }

  renderLoot() {
    if (!this.floorLoot || !this.lootLabels) return;

    const groups = new Map();

    for (const entry of this.floorLoot.entries) {
      const key = entry.x + ',' + entry.y;
      const group = groups.get(key) ?? [];
      group.push(entry);
      groups.set(key, group);
    }

    for (const [key, label] of this.lootLabels) {
      if (!groups.has(key)) {
        label.destroy();
        this.lootLabels.delete(key);
      }
    }

    for (const [key, group] of groups) {
      const entry = group[0];

      const text = group.length > 1
        ? 'C: LOOT'
        : entry.kind === 'chest'
          ? 'C: CHEST'
          : 'C: POT';

      const existing = this.lootLabels.get(key);

      if (existing) {
        if (existing.text !== text) {
          existing.setText(text);
        }
        continue;
      }

      const world = this.gridMap.toWorldPosition(
        entry.x, entry.y
      );

      const label = this.add.text(
        world.x, world.y + 17, text, {
          fontFamily: 'Arial',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e6c979'
        }
      ).setOrigin(0.5);

      this.lootLabels.set(key, label);
    }
  }

  tryCollectLoot() {
    if (this.runWon ||
        this.floorTransitionPending ||
        !this.floorLoot ||
        !this.player.isAlive()) {
      return { ok: false, reason: 'inactive' };
    }

    const result = this.floorLoot.collect(this.player);

    if (result.ok) {
      this.soundEffects?.play('loot');
      this.renderLoot();
      this.syncPlayerPresentation();
      this.movementText.setText(
        'Loot: +' + result.quantity + ' potion'
      );
    } else {
      this.movementText.setText(
        'Loot blocked: ' + result.reason
      );
    }

    return result;
  }

  tryDescendFloor() {
    if (this.runWon || this.floorTransitionPending ||
        !this.enemyTurnSystem) {
      return { ok: false, reason: 'transition-pending' };
    }

    const result = checkFloorExit(
      this.dungeonFloor,
      this.player,
      this.enemyTurnSystem.enemies
    );

    if (!result.ok) {
      const messages = {
        dead: 'Floor: player is dead.',
        'not-at-exit': 'Floor: stand on the exit.',
        'enemies-remain': 'Floor: enemies remain.',
        'no-next-floor': 'Floor: no next floor yet.'
      };

      this.movementText.setText(
        messages[result.reason]
      );

      return result;
    }

    this.floorTransitionPending = true;

    this.pendingFloor = {
      number: result.nextFloor,
      player: this.player
    };

    try {
      this.scene.restart({});
    } catch (error) {
      this.pendingFloor = null;
      this.floorTransitionPending = false;
      throw error;
    }

    return result;
  }

  bindMovementInput() {
    // 使用原生 KeyboardEvent，保留長按重複事件；冷卻統一由 InputSystem 管理。
    // 只在地下城場景有效，離開時解除同一個 listener。
    const input = this.inputSystem;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing)
        return;
      const target = event.target;
      if (
        target?.isContentEditable ||
        target?.closest?.('input, textarea, select, [contenteditable="true"]')
      )
        return;
      const key = event.key.toLowerCase();

      if (key === 'm') {
        event.preventDefault();

        if (!event.repeat && this.soundEffects) {
          const enabled = this.soundEffects.toggle();

          this.soundText?.setText(
            enabled ? 'SFX: ON [M]' : 'SFX: OFF [M]'
          );
        }

        return;
      }

      if (this.runWon || this.floorTransitionPending) return;

      if (key === 'c') {
        event.preventDefault();

        if (!event.repeat) {
          this.tryCollectLoot();
        }

        return;
      }

      if (key === 'e') {
        event.preventDefault();

        if (!event.repeat) {
          this.tryDescendFloor();
        }

        return;
      }

      const itemId = {
        '1': 'potion',
        '2': 'sword',
        '3': 'armor'
      };

      if (Object.hasOwn(itemId, key)) {
        event.preventDefault();

        if (!event.repeat) {
          this.handleInventoryAction(itemId[key]);
        }

        return;
      }

      if (import.meta.env.DEV && (key === 'k' || key === 'h')) {
        event.preventDefault();

        if (!event.repeat) {
          if (key === 'k') this.player.takeDamage(25);
          else this.player.heal(25);

          this.syncPlayerPresentation();
        }

        return;
      }

      if (!input.resolveDirection(event.key)) return;
      // 即使仍在冷卻，也阻止方向鍵造成網頁捲動。
      event.preventDefault();
      const direction = input.handleKey(event.key);
      if (!direction) return;

      const result = this.enemyTurnSystem.tryPlayerMove(
        direction.dx,
        direction.dy
      );
      if (!result.moved &&
          result.playerAction !== 'attack') {
        this.movementText.setText(`Blocked: ${result.reason}`);
        return;
      }

      this.combatPresentation?.record(result);

      const dropped = this.floorLoot.record(
        result, this.enemyTurnSystem.enemies
      );

      if (dropped > 0) this.renderLoot();

      this.syncPlayerPresentation();

      if (result.combatEvents.length > 0) {
        let dealt = 0;
        let taken = 0;
        let defeated = false;

        for (const hit of result.combatEvents) {
          if (hit.attackerId === 'player') {
            dealt += hit.damage;
            defeated ||= hit.killed;
          } else {
            taken += hit.damage;
          }
        }

        let message = `Combat: dealt ${dealt} | took ${taken}`;

        if (defeated) message += ' | defeated';
        if (dropped > 0) message += ' | loot dropped';

        if (result.progression?.gained > 0) {
          message += ` | +${result.progression.gained} EXP`;

          if (result.progression.levelsGained > 0) {
            message += ` | LEVEL UP! LV ${result.progression.level}`;
          }
        }

        if (!this.player.isAlive()) message += ' | DEAD';

        this.movementText.setText(message);
      } else {
        this.movementText.setText(this.movementHint);
      }
    };

    const cleanup = () => {
      window.removeEventListener("keydown", onKeyDown);
      this.events.off("shutdown", cleanup);
      this.events.off("destroy", cleanup);
      input.reset();

      this.soundEffects?.dispose();
      this.soundEffects = null;

      this.soundText?.destroy();
      this.soundText = null;

      this.playerTrim?.destroy();
      this.playerTrim = null;

      for (const label of this.lootLabels?.values() ?? []) {
        label.destroy();
      }

      this.lootLabels?.clear();
      this.lootLabels = null;
      this.floorLoot = null;

      this.checkpointText?.destroy();
      this.checkpointText = null;
      this.checkpointStorage = null;
      this.checkpointOwned = false;

      this.inventoryView?.destroy();
      this.inventoryView = null;

      this.combatPresentation?.destroy();
      this.combatPresentation = null;

      for (const view of this.enemyViews ?? []) {
        view.destroy();
      }

      this.enemyViews = [];
      this.enemyTurnSystem = null;

      this.pathPreview?.destroy();
      this.pathPreview = null;
      this.playerHUD?.destroy();
      this.playerHUD = null;
    };
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
    window.addEventListener("keydown", onKeyDown);
  }
}
