import Phaser from "phaser";
import { FLOOR_01, TILE_TYPES } from "../data/levels.js";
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

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor("#101218");

    const level = FLOOR_01;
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
        const color = tile === TILE_TYPES.WALL ? 0x525661 : 0x282c35;

        tiles[y][x] = this.add
          .rectangle(
            position.x,
            position.y,
            grid.tileSize - 2,
            grid.tileSize - 2,
            color,
          )
          .setStrokeStyle(1, 0x15171c);
      }
    }

    // 驗證玩家起始位置，再轉換為畫面座標。
    const start = level.playerStart;
    if (!grid.isWalkable(start.x, start.y)) {
      throw new Error("Invalid player starting position.");
    }
    // 每次進入地下城都建立新的玩家物件；存檔機制留待後續。
    this.player = new Player({ x: start.x, y: start.y });
    const player = this.player;

    // M5 starter items; reset on a new run.
    player.inventory.add('potion', 3);
    player.inventory.add('sword');
    player.inventory.add('armor');
    const position = player.getPosition();
    const playerPosition = grid.toWorldPosition(position.x, position.y);

    // 玩家測試圖形：移動成功後同步更新圖形及標籤。
    this.playerSprite = this.add
      .rectangle(playerPosition.x, playerPosition.y, 32, 32, 0x4f9bcf)
      .setStrokeStyle(2, 0xb4e1ff);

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
      this.scene.start("MenuScene");
    });

    // M3-D/E: enemies and turn-based movement.
    const enemies = [
      new Enemy({
        id: 'goblin-01',
        x: 8,
        y: 5,
        patrolRoute: [
          { x: 8, y: 5 },
          { x: 9, y: 5 }
        ]
      }),
      new Enemy({
        id: 'goblin-02',
        x: 9,
        y: 3,
        patrolRoute: [
          { x: 9, y: 3 },
          { x: 9, y: 4 }
        ]
      })
    ];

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

    this.inputSystem = new InputSystem();
    this.bindMovementInput();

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

    if (!this.player.isAlive()) {
      this.combatPresentation?.showGameOver(
        this.enemyTurnSystem?.turn ?? 0
      );
    }
  }

  handleInventoryAction(id) {
    if (!this.enemyTurnSystem || !this.player.isAlive()) {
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
