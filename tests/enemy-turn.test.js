import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';

import { FLOOR_01 } from '../src/data/levels.js';
import GridMap from '../src/systems/GridMap.js';
import Player from '../src/entities/Player.js';
import Enemy from '../src/entities/Enemy.js';
import EnemyAI from '../src/systems/EnemyAI.js';
import EnemyTurnSystem from '../src/systems/EnemyTurnSystem.js';
import PathfindingSystem from '../src/systems/PathfindingSystem.js';

import {
  ENEMY_STATES as S
} from '../src/systems/EnemyStateMachine.js';

const sceneUrl = new URL(
  '../src/scenes/DungeonScene.js',
  import.meta.url
);

// Load actual scene logic with a minimal Phaser test substitute.
// Only module resolution and the Vite DEV flag are adapted.
async function loadScene(dev) {
  let source = await readFile(sceneUrl, 'utf8');

  const phaserImport =
    /^import Phaser from ["']phaser["'];/m;

  assert.match(source, phaserImport);

  source = source.replace(
    phaserImport,
    'const Phaser = { Scene: class {} };'
  );

  source = source.replace(
    /from (["'])(\.\.?\/[^"']+)\1/g,
    (_, quote, path) =>
      'from ' + JSON.stringify(new URL(path, sceneUrl).href)
  );

  assert.equal(
    (source.match(/import\.meta\.env\.DEV/g) ?? []).length,
    2
  );

  source = source.replaceAll(
    'import.meta.env.DEV',
    String(dev)
  );

  const module = await import(
    'data:text/javascript;charset=utf-8,' +
    encodeURIComponent(source)
  );

  return module.default;
}

import {
  SAVE_KEY as M7_SAVE_KEY,
  writeCheckpoint as m7Write,
  readCheckpoint as m7Read
} from '../src/systems/SaveSystem.js';

async function loadM7Menu() {
  const url = new URL(
    '../src/scenes/MenuScene.js', import.meta.url
  );

  let source = await readFile(url, 'utf8');

  source = source.replace(
    /^import Phaser from ["']phaser["'];/m,
    'const Phaser = { Scene: class {} };'
  );

  source = source.replace(
    /from (["'])(\.?\.?\/[^"']+)\1/g,
    (_, quote, path) =>
      'from ' + JSON.stringify(new URL(path, url).href)
  );

  return (await import(
    'data:text/javascript;charset=utf-8,' +
    encodeURIComponent(source)
  )).default;
}

const M7MenuScene = await loadM7Menu();

const DevScene = await loadScene(true);
const ProdScene = await loadScene(false);

class DisplayObject extends EventEmitter {
  constructor(data) {
    super();
    Object.assign(this, data);
    this.destroyCount = 0;
  }

  setOrigin() { return this; }
  setStrokeStyle() { return this; }
  setInteractive() { return this; }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  setText(text) {
    this.text = text;
    return this;
  }

  setScale(x, y) {
    this.scale = [x, y];
    return this;
  }

  setFillStyle(fill) {
    this.fill = fill;
    return this;
  }

  setVisible(visible) {
    this.visible = visible;
    return this;
  }

  setColor(color) {
    this.color = color;
    return this;
  }

  destroy() {
    this.destroyCount++;
  }
}

function fixture(t, Scene = DevScene, options = {}) {
  const scene = new Scene();
  const keyboard = new EventEmitter();

  const oldWindow = Object.getOwnPropertyDescriptor(
    globalThis, 'window'
  );

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      get localStorage() {
        if (options.storageError) {
          throw new Error('Storage blocked');
        }
        return options.storage;
      },
      addEventListener: (name, fn) =>
        keyboard.on(name, fn),
      removeEventListener: (name, fn) =>
        keyboard.off(name, fn)
    }
  });

  t.after(() => {
    try {
      scene.events.emit('shutdown');
    } finally {
      if (oldWindow) {
        Object.defineProperty(
          globalThis, 'window', oldWindow
        );
      } else {
        delete globalThis.window;
      }
    }
  });

  scene.scale = { width: 960, height: 640 };
  scene.events = new EventEmitter();
  scene.items = [];

  scene.cameras = {
    main: { setBackgroundColor() {} }
  };

  scene.add = {
    text(x, y, text, style) {
      const item = new DisplayObject({
        x, y, text, style
      });
      scene.items.push(item);
      return item;
    },

    rectangle(x, y, width, height, fill) {
      const item = new DisplayObject({
        x, y, width, height, fill
      });
      scene.items.push(item);
      return item;
    }
  };

  const transitions = [];
  const restartPayloads = [];

  scene.scene = {
    restart(data) {
      restartPayloads.push(data);
      transitions.push('DungeonScene:restart');
      scene.events.emit('shutdown');
    },
    start(name) {
      transitions.push(name);
      scene.events.emit('shutdown');
    }
  };

  let now = 0;

  function create(data) {
    scene.items = [];
    scene.create(data);

    const original =
      scene.inputSystem.handleKey.bind(scene.inputSystem);

    scene.inputSystem.handleKey = key =>
      original(key, now);
  }

  create(options.data);

  function key(value, time = 0, extra = {}) {
    now = time;

    const event = {
      key: value,
      repeat: false,
      prevented: false,
      preventDefault() {
        this.prevented = true;
      },
      ...extra
    };

    keyboard.emit('keydown', event);
    return event;
  }

  function text(prefix) {
    const item = scene.items.find(
      i => typeof i.text === 'string' &&
        i.text.startsWith(prefix)
    );
    assert.ok(item, `Missing text: ${prefix}`);
    return item;
  }

  function bar() {
    const item = scene.items.find(
      i => i.height === 12 &&
        Array.isArray(i.scale)
    );
    assert.ok(item, 'Missing HP bar');
    return item;
  }

  return {
    scene, keyboard, transitions, restartPayloads,
    create, key, text, bar
  };
}

function verifyPosition(scene, x, y) {
  assert.deepEqual(
    scene.player.getPosition(), { x, y }
  );

  const world = scene.gridMap.toWorldPosition(x, y);

  for (const item of [
    scene.playerSprite,
    scene.playerLabel
  ]) {
    assert.deepEqual(
      { x: item.x, y: item.y },
      world
    );
  }
}


const p = (x, y) => ({ x, y });

const open = (w, h) =>
  new GridMap({
    map: Array.from(
      { length: h },
      () => Array(w).fill(0)
    ),
    tileSize: 48
  });

const enemyAt = (id, x, y, options = {}) =>
  new Enemy({ id, x, y, ...options });

test('M3-DE01: A-star avoids dynamic obstacles', () => {
  const finder = new PathfindingSystem(open(3, 3));

  const path = finder.findPath(
    p(0, 1), p(2, 1),
    {
      isBlocked: v => v.x === 1 && v.y === 1
    }
  );

  assert.equal(path.length, 5);

  assert.ok(path.every(
    v => !(v.x === 1 && v.y === 1)
  ));
});

test('M3-DE02: occupied endpoints and disconnected paths', () => {
  const finder = new PathfindingSystem(open(3, 1));

  assert.equal(
    finder.findPath(p(0, 0), p(2, 0), {
      isBlocked: v => v.x === 1
    }),
    null
  );

  assert.equal(
    finder.findPath(p(0, 0), p(2, 0), {
      isBlocked: v => v.x === 2
    }),
    null
  );

  assert.throws(() =>
    finder.findPath(p(0, 0), p(2, 0), {
      isBlocked: true
    })
  );
});

test('M3-DE03: chasing enemy routes around walls', () => {
  const grid = new GridMap({
    map: [[0, 1, 0], [0, 0, 0]],
    tileSize: 48
  });

  const e = enemyAt('e1', 0, 0);
  const player = new Player(p(2, 0));

  const r = new EnemyAI(grid).tick(e, player);

  assert.equal(r.action, 'chase-moved');
  assert.deepEqual(r.to, p(0, 1));
});

test('M3-DE04: chase cannot cross occupied corridors', () => {
  const e = enemyAt('e1', 0, 0);
  const player = new Player(p(3, 0));

  const r = new EnemyAI(open(4, 1)).tick(e, player, {
    isOccupied: v => v.x === 1
  });

  assert.equal(r.action, 'chase-blocked');
  assert.deepEqual(e.getPosition(), p(0, 0));
});

test('M3-DE05: chase stops adjacent without damage', () => {
  const ai = new EnemyAI(open(3, 1));
  const e = enemyAt('e1', 0, 0);
  const player = new Player(p(2, 0));

  assert.equal(
    ai.tick(e, player).action,
    'chase-moved'
  );

  assert.deepEqual(e.getPosition(), p(1, 0));
  assert.equal(e.state, S.ATTACK);

  assert.equal(
    ai.tick(e, player).action,
    'attack-ready'
  );

  assert.equal(player.hp, 100);
  assert.deepEqual(e.getPosition(), p(1, 0));
});

test('M3-DE06: patrol respects occupied tiles', () => {
  const e = enemyAt('e1', 0, 0, {
    detectionRange: 1,
    patrolRoute: [p(0, 0), p(1, 0)]
  });

  const player = new Player(p(3, 0));

  const r = new EnemyAI(open(4, 1)).tick(e, player, {
    isOccupied: v => v.x === 1
  });

  assert.equal(r.action, 'patrol-blocked');
  assert.deepEqual(e.getPosition(), p(0, 0));
});

test('M3-DE07: enemy rejoins nearest reachable patrol tile', () => {
  const ai = new EnemyAI(open(5, 3));

  const e = enemyAt('e1', 0, 0, {
    detectionRange: 1,
    patrolRoute: [p(0, 0), p(1, 0)]
  });

  e.setPosition(2, 1);

  const player = new Player(p(4, 2));

  assert.equal(
    ai.tick(e, player).action,
    'patrol-return-moved'
  );

  assert.equal(
    ai.tick(e, player).action,
    'patrol-return-moved'
  );

  assert.deepEqual(e.getPosition(), p(1, 0));
});

test('M3-DE08: invalid initial occupancy is rejected', () => {
  const grid = open(4, 1);
  const player = new Player(p(0, 0));

  assert.throws(() => new EnemyTurnSystem(
    grid, player,
    [enemyAt('e1', 0, 0)]
  ));

  assert.throws(() => new EnemyTurnSystem(
    grid, player,
    [
      enemyAt('e1', 1, 0),
      enemyAt('e2', 1, 0)
    ]
  ));

  assert.throws(() => new EnemyTurnSystem(
    grid, player,
    [
      enemyAt('e1', 1, 0),
      enemyAt('e1', 2, 0)
    ]
  ));
});

test('M3-DE09: valid movement advances one enemy turn', () => {
  const grid = new GridMap(FLOOR_01);
  const player = new Player(p(1, 1));

  const e1 = enemyAt('e1', 8, 5, {
    patrolRoute: [p(8, 5), p(9, 5)]
  });

  const e2 = enemyAt('e2', 9, 3, {
    patrolRoute: [p(9, 3), p(9, 4)]
  });

  const turns = new EnemyTurnSystem(
    grid, player, [e1, e2]
  );

  const r = turns.tryPlayerMove(1, 0);

  assert.equal(r.moved, true);
  assert.equal(turns.turn, 1);
  assert.equal(r.enemyActions.length, 2);

  assert.deepEqual(e1.getPosition(), p(9, 5));
  assert.deepEqual(e2.getPosition(), p(9, 4));
});

test('M3-DE10: attacks consume turns but invalid moves do not', () => {
  const player = new Player(p(0, 0));
  const e = enemyAt('e1', 1, 0);

  const turns = new EnemyTurnSystem(
    open(3, 1), player, [e]
  );

  assert.equal(
    turns.tryPlayerMove(1, 0).reason,
    'attack'
  );

  assert.equal(
    turns.tryPlayerMove(-1, 0).moved,
    false
  );

  assert.equal(turns.turn, 1);
  assert.deepEqual(player.getPosition(), p(0, 0));
  assert.deepEqual(e.getPosition(), p(1, 0));
  assert.equal(e.hp, 32);
  assert.equal(player.hp, 99);
});

test('M3-DE11: multiple enemies never overlap', () => {
  const player = new Player(p(4, 0));
  const e1 = enemyAt('e1', 0, 0);
  const e2 = enemyAt('e2', 1, 0);

  const turns = new EnemyTurnSystem(
    open(5, 1), player, [e1, e2]
  );

  const r = turns.tryPlayerMove(-1, 0);

  assert.equal(r.enemyActions[0].action, 'chase-blocked');
  assert.equal(r.enemyActions[1].action, 'chase-moved');

  assert.deepEqual(e1.getPosition(), p(0, 0));
  assert.deepEqual(e2.getPosition(), p(2, 0));
  assert.deepEqual(player.getPosition(), p(3, 0));

  assert.equal(
    turns.tryPlayerMove(-1, 0).reason,
    'attack'
  );

  assert.equal(turns.turn, 2);
  assert.deepEqual(player.getPosition(), p(3, 0));
  assert.deepEqual(e2.getPosition(), p(2, 0));
  assert.equal(e2.hp, 32);
  assert.equal(player.hp, 99);
  assert.notDeepEqual(e1.getPosition(), e2.getPosition());
});

test('M3-DE12: dead enemies do not block and dead players cannot act', () => {
  const player = new Player(p(0, 0));
  const e = enemyAt('e1', 1, 0);

  const turns = new EnemyTurnSystem(
    open(3, 1), player, [e]
  );

  e.takeDamage(e.hp);

  assert.equal(
    turns.tryPlayerMove(1, 0).moved,
    true
  );

  assert.deepEqual(player.getPosition(), p(1, 0));

  player.takeDamage(player.hp);

  assert.equal(
    turns.tryPlayerMove(1, 0).reason,
    'dead'
  );

  assert.equal(turns.turn, 1);
});

test('M3-DE13: scene spawns two enemies without idle turns', t => {
  const { scene } = fixture(t, ProdScene);

  assert.equal(scene.enemyViews.length, 2);
  assert.equal(scene.enemyTurnSystem.enemies.length, 2);

  const before = scene.enemyTurnSystem.enemies.map(
    e => e.getPosition()
  );

  scene.pathPreview.select(4, 1);

  for (let i = 0; i < 30; i++) {
    scene.update();
  }

  assert.equal(scene.enemyTurnSystem.turn, 0);

  assert.deepEqual(
    scene.enemyTurnSystem.enemies.map(e => e.getPosition()),
    before
  );
});

test('M3-DE14: keyboard turns synchronize enemy presentation', t => {
  const { scene, key } = fixture(t, ProdScene);

  key('d', 0);

  assert.equal(scene.enemyTurnSystem.turn, 1);

  verifyPosition(scene, 2, 1);

  scene.enemyTurnSystem.enemies.forEach((e, i) => {
    const p = e.getPosition();
    const world = scene.gridMap.toWorldPosition(p.x, p.y);
    const view = scene.enemyViews[i];

    assert.equal(view.body.x, world.x);
    assert.equal(view.body.y, world.y);
    assert.equal(view.status.text, e.state);
  });

  key('d', 50, { repeat: true });

  assert.equal(scene.enemyTurnSystem.turn, 1);
});

test('M3-DE15: scene chase and player collision are integrated', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(4, 5);
  scene.update();

  key('d', 0);

  const e = scene.enemyTurnSystem.enemies[0];

  assert.deepEqual(e.getPosition(), p(7, 5));
  verifyPosition(scene, 5, 5);

  key('d', 150);

  verifyPosition(scene, 6, 5);
  assert.equal(e.state, S.ATTACK);

  key('d', 300);

  verifyPosition(scene, 6, 5);

  assert.equal(
    scene.movementText.text,
    'Combat: dealt 8 | took 1'
  );

  assert.equal(scene.enemyTurnSystem.turn, 3);
  assert.equal(scene.player.hp, 98);
  assert.equal(e.hp, 32);
});

test('M3-DE16: scene exit destroys enemy views and resets turns', t => {
  const f = fixture(t);
  const { scene, key, keyboard } = f;

  key('d', 0);

  const oldView = scene.enemyViews[0];

  scene.events.emit('shutdown');

  assert.equal(oldView.body.destroyCount, 1);
  assert.equal(oldView.bar.destroyCount, 1);
  assert.equal(scene.enemyTurnSystem, null);
  assert.equal(scene.enemyViews.length, 0);
  assert.equal(keyboard.listenerCount('keydown'), 0);

  assert.doesNotThrow(() => scene.update());

  f.create();

  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(scene.enemyViews.length, 2);
  assert.notEqual(scene.enemyViews[0], oldView);
  assert.equal(keyboard.listenerCount('keydown'), 1);
});

test('M3-DE17: enemy HP and death presentation synchronize', t => {
  const { scene } = fixture(t);

  const e = scene.enemyTurnSystem.enemies[0];
  const view = scene.enemyViews[0];

  e.takeDamage(10);
  scene.update();

  assert.deepEqual(view.bar.scale, [0.75, 1]);

  e.takeDamage(30);
  scene.update();

  assert.equal(e.state, S.DEAD);
  assert.equal(view.body.visible, false);
  assert.equal(view.bar.visible, false);
  assert.equal(view.status.visible, false);
});

test('M4-ABC13: keyboard attack obeys shared cooldown', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  const e = scene.enemyTurnSystem.enemies[0];

  key('d', 0);

  assert.equal(e.hp, 32);
  assert.equal(scene.player.hp, 99);
  assert.equal(scene.enemyTurnSystem.turn, 1);

  key('d', 50, { repeat: true });

  assert.equal(e.hp, 32);
  assert.equal(scene.enemyTurnSystem.turn, 1);

  key('ArrowRight', 150);

  assert.equal(e.hp, 24);
  assert.equal(scene.enemyTurnSystem.turn, 2);
  verifyPosition(scene, 7, 5);

  assert.deepEqual(
    scene.enemyViews[0].bar.scale,
    [0.6, 1]
  );
});

test('M4-ABC14: enemy death updates scene and releases tile', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  const e = scene.enemyTurnSystem.enemies[0];

  for (let i = 0; i < 5; i++) {
    key('d', i * 150);
  }

  assert.equal(e.hp, 0);
  assert.equal(e.state, 'DEAD');
  assert.equal(scene.enemyViews[0].body.visible, false);
  assert.equal(scene.enemyViews[0].bar.visible, false);

  assert.equal(scene.enemyTurnSystem.turn, 5);
  verifyPosition(scene, 7, 5);

  const other = scene.enemyTurnSystem.enemies[1];
  other.takeDamage(other.hp);
  scene.update();

  key('d', 750);

  verifyPosition(scene, 8, 5);
  assert.equal(scene.enemyTurnSystem.turn, 6);
});

test('M4-ABC15: lethal combat updates HUD and blocks input', t => {
  const { scene, key, text, bar } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.player.takeDamage(99);

  scene.update();
  scene.pathPreview.select(6, 5);

  key('d', 0);

  assert.equal(scene.player.hp, 0);
  assert.equal(scene.player.isAlive(), false);
  assert.equal(bar().visible, false);
  assert.equal(text('Path:').text, 'Path: player defeated.');

  assert.match(scene.movementText.text, /DEAD/);

  const e = scene.enemyTurnSystem.enemies[0];

  key('d', 150);

  assert.equal(e.hp, 32);
  assert.equal(scene.enemyTurnSystem.turn, 1);
  assert.equal(scene.movementText.text, 'Blocked: dead');
});

test('M4-DEF01: combat presentation initializes empty', t => {
  const { scene, text } = fixture(t, ProdScene);

  assert.equal(text('COMBAT LOG').text, 'COMBAT LOG');
  assert.equal(text('No combat yet.').text, 'No combat yet.');
  assert.deepEqual(scene.combatPresentation.entries, []);
  assert.equal(scene.combatPresentation.effectCount, 0);
  assert.equal(scene.combatPresentation.gameOver, false);
});

test('M4-DEF02: attack events enter log in turn order', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 0);

  assert.deepEqual(scene.combatPresentation.entries, [
    'T1 Player -> E1\n8 damage',
    'T1 E1 -> Player\n1 damage'
  ]);

  assert.equal(scene.combatPresentation.effectCount, 2);

  const copy = scene.combatPresentation.entries;
  copy.length = 0;

  assert.equal(scene.combatPresentation.entries.length, 2);
});

test('M4-DEF03: invalid moves and cooldown do not add logs', t => {
  const { scene, key } = fixture(t, ProdScene);

  key('a', 0);

  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(scene.combatPresentation.entries.length, 0);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 150);

  const before = scene.combatPresentation.entries;

  key('d', 200);

  assert.deepEqual(scene.combatPresentation.entries, before);
  assert.equal(scene.enemyTurnSystem.turn, 1);
});

test('M4-DEF04: combat log retains only five recent entries', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.enemyTurnSystem.enemies[1].takeDamage(40);
  scene.update();

  key('d', 0);
  key('d', 150);
  key('d', 300);

  const entries = scene.combatPresentation.entries;

  assert.equal(entries.length, 5);
  assert.equal(entries[0], 'T1 E1 -> Player\n1 damage');
  assert.equal(entries.at(-1), 'T3 E1 -> Player\n1 damage');
});

test('M4-DEF05: damage numbers use defender grid position', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 0);

  const enemyWorld = scene.gridMap.toWorldPosition(8, 5);
  const playerWorld = scene.gridMap.toWorldPosition(7, 5);

  const dealt = text('-8');
  const taken = text('-1');

  assert.equal(dealt.x, enemyWorld.x);
  assert.equal(dealt.y, enemyWorld.y - 22);

  assert.equal(taken.x, playerWorld.x);
  assert.equal(taken.y, playerWorld.y - 22);
});

test('M4-DEF06: damage floats upward and flash expires', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 0);

  const label = text('-8');
  const before = label.y;

  const flashes = scene.items.filter(
    item => item.width === 38 && item.height === 38
  );

  assert.equal(flashes.length, 2);

  scene.update(100, 100);

  assert.ok(label.y < before);
  assert.equal(label.destroyCount, 0);

  scene.update(200, 100);

  assert.ok(flashes.every(item => item.visible === false));
});

test('M4-DEF07: effects expire without duplicate turns', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 0);

  const label = text('-8');
  const entries = scene.combatPresentation.entries;

  scene.update(700, 700);
  scene.update(800, 100);

  assert.equal(scene.combatPresentation.effectCount, 0);
  assert.equal(label.destroyCount, 1);
  assert.equal(scene.enemyTurnSystem.turn, 1);
  assert.deepEqual(scene.combatPresentation.entries, entries);
});

test('M4-DEF08: lethal hit is logged without retaliation', t => {
  const { scene, key } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.enemyTurnSystem.enemies[1].takeDamage(40);
  scene.update();

  for (let i = 0; i < 5; i++) {
    key('d', i * 150);
  }

  assert.equal(scene.enemyTurnSystem.enemies[0].hp, 0);
  assert.equal(scene.player.hp, 96);

  assert.equal(
    scene.combatPresentation.entries.at(-1),
    'T5 Player -> E1\n8 damage | defeated'
  );

  key('d', 750);

  verifyPosition(scene, 8, 5);
});

test('M4-DEF09: lethal combat opens game over once', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.player.takeDamage(99);
  scene.update();

  key('d', 0);

  assert.equal(scene.player.hp, 0);
  assert.equal(scene.combatPresentation.gameOver, true);
  assert.equal(text('GAME OVER').text, 'GAME OVER');
  assert.equal(text('Run ended.').text, 'Run ended. Turn 1');

  key('d', 150);
  scene.update();

  assert.equal(scene.enemyTurnSystem.turn, 1);

  assert.equal(
    scene.items.filter(item => item.text === 'GAME OVER').length,
    1
  );
});

test('M4-DEF10: development death uses the same overlay', t => {
  const { scene, key, text } = fixture(t, DevScene);

  for (let i = 0; i < 4; i++) {
    key('k', i);
  }

  assert.equal(scene.combatPresentation.gameOver, true);
  assert.equal(text('Run ended.').text, 'Run ended. Turn 0');

  key('h', 200);
  scene.update();

  assert.equal(scene.player.hp, 0);

  assert.equal(
    scene.items.filter(item => item.text === 'GAME OVER').length,
    1
  );
});

test('M4-DEF11: restart resets run and keyboard listeners', t => {
  const f = fixture(t, ProdScene);
  const { scene, keyboard, transitions } = f;

  const oldPlayer = scene.player;
  const oldPresentation = scene.combatPresentation;

  scene.player.takeDamage(100);
  scene.update();

  const restart = scene.items.find(
    item => item.width === 210 &&
      item.listenerCount('pointerup') === 1
  );

  assert.ok(restart);

  restart.emit('pointerup');
  restart.emit('pointerup');

  assert.deepEqual(transitions, ['DungeonScene:restart']);
  assert.equal(keyboard.listenerCount('keydown'), 0);
  assert.equal(scene.combatPresentation, null);
  assert.equal(restart.destroyCount, 1);

  f.create();

  assert.notEqual(scene.player, oldPlayer);
  assert.notEqual(scene.combatPresentation, oldPresentation);
  assert.equal(scene.player.hp, 100);
  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(keyboard.listenerCount('keydown'), 1);
  assert.deepEqual(scene.combatPresentation.entries, []);
  assert.equal(scene.combatPresentation.gameOver, false);

  verifyPosition(scene, 1, 1);

  assert.ok(
    scene.enemyTurnSystem.enemies.every(e => e.hp === e.maxHp)
  );
});

test('M4-DEF12: active effects and log dispose idempotently', t => {
  const { scene, key, text, keyboard } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.update();

  key('d', 0);

  const presentation = scene.combatPresentation;
  const damageLabel = text('-8');
  const logTitle = text('COMBAT LOG');

  scene.events.emit('shutdown');
  scene.events.emit('destroy');

  presentation.destroy();
  presentation.update(1000);

  assert.equal(scene.combatPresentation, null);
  assert.equal(presentation.effectCount, 0);
  assert.equal(damageLabel.destroyCount, 1);
  assert.equal(logTitle.destroyCount, 1);
  assert.equal(keyboard.listenerCount('keydown'), 0);
  assert.doesNotThrow(() => scene.update());
});

test('M5-ABC11: enemy defeat updates experience in HUD', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.setPosition(7, 5);
  scene.enemyTurnSystem.enemies[1].takeDamage(40);
  scene.update();

  for (let i = 0; i < 5; i++) {
    key('d', i * 150);
  }

  assert.equal(scene.player.exp, 50);
  assert.equal(scene.player.level, 1);
  assert.equal(text('ATK ').text, 'ATK 10 | DEF 5 | EXP 50');

  assert.match(scene.movementText.text, /\+50 EXP/);
  assert.equal(scene.enemyTurnSystem.turn, 5);

  key('d', 750);

  assert.equal(scene.player.exp, 50);
});

test('M5-ABC12: level-up synchronizes HUD and restart resets growth', t => {
  const f = fixture(t, ProdScene);
  const { scene, key, text } = f;

  scene.player.gainExperience(50);
  scene.player.setPosition(7, 5);
  scene.enemyTurnSystem.enemies[1].takeDamage(40);
  scene.update();

  for (let i = 0; i < 5; i++) {
    key('d', i * 150);
  }

  assert.equal(scene.player.level, 2);
  assert.equal(scene.player.exp, 0);

  assert.equal(
    text('PLAYER STATUS').text,
    'PLAYER STATUS | LV 2'
  );

  assert.equal(text('HP ').text, 'HP 120 / 120');

  assert.equal(
    text('ATK ').text,
    'ATK 13 | DEF 7 | EXP 0'
  );

  assert.match(scene.movementText.text, /LEVEL UP! LV 2/);

  scene.player.takeDamage(120);
  scene.update();

  const restart = scene.items.find(
    item => item.width === 210 &&
      item.listenerCount('pointerup') === 1
  );

  assert.ok(restart);
  restart.emit('pointerup');

  f.create();

  assert.equal(scene.player.level, 1);
  assert.equal(scene.player.exp, 0);
  assert.equal(scene.player.maxHp, 100);
  assert.equal(scene.player.attack, 10);
  assert.equal(scene.player.defense, 5);
  assert.equal(scene.enemyTurnSystem.turn, 0);
});

test('M5-DEF16: starter inventory and equipment synchronize HUD', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  assert.equal(scene.player.inventory.count('potion'), 3);
  assert.equal(scene.player.inventory.usedSlots, 3);
  assert.equal(text('Slots:').text, 'Slots: 3 / 12');

  key('2', 0);

  assert.equal(scene.player.attack, 15);
  assert.equal(scene.player.equipment.weapon, 'sword');
  assert.equal(scene.enemyTurnSystem.turn, 1);
  assert.equal(
    text('ATK ').text,
    'ATK 15 | DEF 5 | EXP 0'
  );

  key('3', 150);

  assert.equal(scene.player.defense, 8);
  assert.equal(scene.player.inventory.usedSlots, 1);
  assert.equal(scene.enemyTurnSystem.turn, 2);
  assert.equal(
    text('ATK ').text,
    'ATK 15 | DEF 8 | EXP 0'
  );
});

test('M5-DEF17: potion input ignores repeat and dead player', t => {
  const { scene, key, text } = fixture(t, ProdScene);

  scene.player.takeDamage(50);

  key('1', 0);

  assert.equal(scene.player.hp, 80);
  assert.equal(scene.player.inventory.count('potion'), 2);
  assert.equal(scene.enemyTurnSystem.turn, 1);
  assert.equal(text('HP ').text, 'HP 80 / 100');

  key('1', 150, { repeat: true });

  assert.equal(scene.player.inventory.count('potion'), 2);
  assert.equal(scene.enemyTurnSystem.turn, 1);

  scene.player.takeDamage(scene.player.hp);
  scene.update();

  key('1', 300);

  assert.equal(scene.player.hp, 0);
  assert.equal(scene.player.inventory.count('potion'), 2);
  assert.equal(scene.enemyTurnSystem.turn, 1);
});

test('M5-DEF18: inventory buttons and scene cleanup are integrated', t => {
  const f = fixture(t, ProdScene);
  const { scene, keyboard } = f;

  const oldView = scene.inventoryView;
  const oldPlayer = scene.player;

  const swordButton = scene.items.find(
    item => item.width === 156 &&
      item.y === 372 &&
      item.listenerCount('pointerup') === 1
  );

  assert.ok(swordButton);

  swordButton.emit('pointerup');

  assert.equal(oldPlayer.attack, 15);

  scene.events.emit('shutdown');
  scene.events.emit('destroy');

  assert.equal(scene.inventoryView, null);
  assert.equal(swordButton.destroyCount, 1);
  assert.equal(swordButton.listenerCount('pointerup'), 0);
  assert.equal(keyboard.listenerCount('keydown'), 0);

  assert.equal(oldView.render(oldPlayer), false);

  f.create();

  assert.equal(scene.player.attack, 10);
  assert.equal(scene.player.defense, 5);
  assert.equal(scene.player.inventory.usedSlots, 3);
  assert.equal(scene.player.inventory.count('potion'), 3);
  assert.equal(scene.player.equipment.weapon, null);
  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(keyboard.listenerCount('keydown'), 1);
});

test('M6-AB06: new runs initialize floor one and exit', t => {
  const { scene, text } = fixture(t, ProdScene);

  assert.equal(scene.dungeonFloor.number, 1);
  assert.equal(scene.player.inventory.usedSlots, 3);
  assert.equal(scene.enemyTurnSystem.turn, 0);

  assert.equal(text('E: EXIT').text, 'E: EXIT');
});

test('M6-AB07: exit rejection consumes no turns', t => {
  const { scene, key, transitions } = fixture(t, ProdScene);

  key('e', 0);

  assert.equal(
    scene.movementText.text,
    'Floor: stand on the exit.'
  );

  scene.player.setPosition(9, 5);
  scene.update();

  key('e', 150);

  assert.equal(
    scene.movementText.text,
    'Floor: enemies remain.'
  );

  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(transitions.length, 0);
});

test('M6-AB08: floor transition preserves full player state', t => {
  const f = fixture(t, ProdScene);
  const { scene, key, transitions, keyboard } = f;

  const player = scene.player;

  player.inventory.remove('potion');
  player.useItem('sword');
  player.useItem('armor');
  player.gainExperience(120);
  player.takeDamage(17);

  const expected = {
    hp: player.hp,
    maxHp: player.maxHp,
    attack: player.attack,
    defense: player.defense,
    level: player.level,
    exp: player.exp,
    slots: player.inventory.slots,
    equipment: player.equipment
  };

  const oldGrid = scene.gridMap;
  const oldEnemies = scene.enemyTurnSystem.enemies;

  for (const enemy of oldEnemies) {
    enemy.takeDamage(enemy.hp);
  }

  player.setPosition(9, 5);
  scene.update();

  key('e', 0);

  assert.deepEqual(transitions, ['DungeonScene:restart']);
  assert.equal(keyboard.listenerCount('keydown'), 0);

  f.create();

  assert.equal(scene.dungeonFloor.number, 2);
  assert.equal(scene.player, player);
  assert.notEqual(scene.gridMap, oldGrid);
  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(keyboard.listenerCount('keydown'), 1);

  verifyPosition(scene, 1, 1);

  assert.deepEqual({
    hp: player.hp,
    maxHp: player.maxHp,
    attack: player.attack,
    defense: player.defense,
    level: player.level,
    exp: player.exp,
    slots: player.inventory.slots,
    equipment: player.equipment
  }, expected);

  assert.ok(scene.enemyTurnSystem.enemies.every(
    enemy => enemy.isAlive() && !oldEnemies.includes(enemy)
  ));

  assert.equal(scene.enemyTurnSystem.enemies[0].maxHp, 65);
  assert.equal(f.text('No combat yet').text, 'No combat yet.');
});

test('M6-AB09: floor transition ignores repeated input', t => {
  const f = fixture(t, ProdScene);
  const { scene, key, transitions } = f;

  for (const enemy of scene.enemyTurnSystem.enemies) {
    enemy.takeDamage(enemy.hp);
  }

  scene.player.setPosition(9, 5);
  scene.update();

  key('e', 0, { repeat: true });

  assert.equal(transitions.length, 0);

  key('e', 150);

  assert.equal(transitions.length, 1);

  assert.equal(
    scene.tryDescendFloor().reason,
    'transition-pending'
  );

  f.create();

  assert.equal(scene.dungeonFloor.number, 2);

  key('e', 300);

  assert.equal(
    scene.movementText.text,
    'Floor: stand on the exit.'
  );

  assert.equal(transitions.length, 1);
  assert.equal(scene.enemyTurnSystem.turn, 0);
});

test('M6-AB10: fresh run after floor two resets player and inventory', t => {
  const f = fixture(t, ProdScene);
  const { scene, key, keyboard } = f;

  const original = scene.player;

  original.useItem('sword');
  original.gainExperience(100);

  for (const enemy of scene.enemyTurnSystem.enemies) {
    enemy.takeDamage(enemy.hp);
  }

  original.setPosition(9, 5);

  key('e', 0);
  f.create();

  assert.equal(scene.dungeonFloor.number, 2);

  scene.events.emit('shutdown');
  f.create();

  assert.equal(scene.dungeonFloor.number, 1);
  assert.notEqual(scene.player, original);
  assert.equal(scene.player.hp, 100);
  assert.equal(scene.player.level, 1);
  assert.equal(scene.player.attack, 10);
  assert.equal(scene.player.defense, 5);
  assert.equal(scene.player.exp, 0);
  assert.equal(scene.player.inventory.count('potion'), 3);
  assert.equal(scene.player.inventory.usedSlots, 3);
  assert.equal(scene.player.equipment.weapon, null);
  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(keyboard.listenerCount('keydown'), 1);
});

function enterBossFloor(f) {
  for (let number = 1; number <= 2; number++) {
    for (const enemy of f.scene.enemyTurnSystem.enemies) {
      enemy.takeDamage(enemy.hp);
    }

    f.scene.player.setPosition(9, 5);
    f.key('e', number * 150);
    f.create();
  }

  assert.equal(f.scene.dungeonFloor.number, 3);
}

test('M6-CDEF09: chest input updates inventory without extra turns', t => {
  const f = fixture(t, ProdScene);
  const { scene, key } = f;
  const label = f.text('C: CHEST');

  scene.player.setPosition(1, 3);
  scene.update();

  key('c', 0, { repeat: true });
  assert.equal(scene.player.inventory.count('potion'), 3);

  key('c', 150);

  assert.equal(scene.player.inventory.count('potion'), 5);
  assert.equal(scene.enemyTurnSystem.turn, 0);
  assert.equal(label.destroyCount, 1);

  key('c', 300);

  assert.equal(scene.player.inventory.count('potion'), 5);
  assert.equal(scene.enemyTurnSystem.turn, 0);
});

test('M6-CDEF10: actual enemy defeat creates collectable loot', t => {
  const f = fixture(t, ProdScene);
  const { scene, key } = f;

  scene.player.setPosition(7, 5);

  const enemy = scene.enemyTurnSystem.enemies[0];

  enemy.takeDamage(enemy.hp - 1);
  scene.update();

  key('d', 0);

  assert.equal(enemy.isAlive(), false);

  assert.ok(scene.floorLoot.entries.some(
    item => item.id === 'drop:' + enemy.id
  ));

  scene.player.setPosition(8, 5);
  scene.update();

  const turn = scene.enemyTurnSystem.turn;

  key('c', 150);

  assert.equal(scene.player.inventory.count('potion'), 4);
  assert.equal(scene.enemyTurnSystem.turn, turn);

  assert.ok(!scene.floorLoot.entries.some(
    item => item.id === 'drop:' + enemy.id
  ));
});

test('M6-CDEF11: boss floor preserves player and resets floor loot', t => {
  const f = fixture(t, ProdScene);
  const player = f.scene.player;

  player.useItem('sword');
  player.useItem('armor');
  player.takeDamage(20);

  enterBossFloor(f);

  assert.equal(f.scene.player, player);
  assert.equal(player.hp, 80);
  assert.equal(player.attack, 15);
  assert.equal(player.defense, 8);
  assert.equal(f.scene.enemyTurnSystem.turn, 0);
  assert.equal(f.scene.enemyTurnSystem.enemies.length, 1);
  assert.equal(f.scene.enemyTurnSystem.enemies[0].id, 'boss-01');

  assert.equal(f.scene.floorLoot.entries.length, 1);
  assert.equal(f.scene.items.filter(item => item.text === 'B').length, 1);

  verifyPosition(f.scene, 1, 1);
});

test('M6-CDEF12: boss phase changes during actual scene combat', t => {
  const f = fixture(t, ProdScene);

  enterBossFloor(f);

  const { scene, key } = f;
  const boss = scene.enemyTurnSystem.enemies[0];

  boss.takeDamage(48);
  scene.player.setPosition(7, 3);
  scene.update();

  key('d', 450);

  assert.equal(boss.hp, 47);
  assert.equal(scene.player.hp, 86);

  assert.ok(scene.combatPresentation.entries.some(
    line => line.includes('Boss -> Player') &&
      line.includes('14 damage')
  ));

  assert.ok(scene.enemyViews[0].status.text.startsWith('P2'));
});

test('M6-CDEF13: victory locks actions and restart resets run', t => {
  const f = fixture(t, ProdScene);

  enterBossFloor(f);

  const { scene, key, transitions, keyboard } = f;
  const boss = scene.enemyTurnSystem.enemies[0];

  scene.player.setPosition(7, 3);
  boss.takeDamage(99);
  scene.update();

  key('d', 450);

  assert.equal(boss.isAlive(), false);
  assert.equal(scene.runWon, true);
  assert.equal(scene.combatPresentation.victory, true);
  assert.equal(scene.combatPresentation.gameOver, false);
  assert.equal(f.text('VICTORY').text, 'VICTORY');

  const turn = scene.enemyTurnSystem.turn;
  const position = scene.player.getPosition();

  key('a', 600);
  key('2', 750);
  key('c', 900);
  key('e', 1050);
  scene.update();

  assert.equal(scene.enemyTurnSystem.turn, turn);
  assert.deepEqual(scene.player.getPosition(), position);

  assert.equal(
    scene.items.filter(i => i.text === 'VICTORY').length, 1
  );

  const restart = scene.items.find(item =>
    item.width === 210 &&
    item.listenerCount('pointerup') === 1
  );

  assert.ok(restart);

  const oldPlayer = scene.player;
  const count = transitions.length;

  restart.emit('pointerup');
  restart.emit('pointerup');

  assert.equal(transitions.length, count + 1);

  f.create();

  assert.equal(scene.dungeonFloor.number, 1);
  assert.equal(scene.runWon, false);
  assert.notEqual(scene.player, oldPlayer);
  assert.equal(scene.player.inventory.count('potion'), 3);
  assert.equal(keyboard.listenerCount('keydown'), 1);
});

test('M6-CDEF14: final floor death cannot produce victory', t => {
  const f = fixture(t, ProdScene);

  enterBossFloor(f);

  const { scene } = f;
  const boss = scene.enemyTurnSystem.enemies[0];

  boss.takeDamage(boss.hp);
  scene.player.takeDamage(scene.player.hp);
  scene.update();

  assert.equal(scene.runWon, false);
  assert.equal(scene.combatPresentation.victory, false);
  assert.equal(scene.combatPresentation.gameOver, true);
  assert.equal(f.text('GAME OVER').text, 'GAME OVER');
});


function m7Storage() {
  const values = new Map();

  return {
    writes: 0,
    removes: 0,
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      this.writes++;
      values.set(key, value);
    },
    removeItem(key) {
      this.removes++;
      values.delete(key);
    }
  };
}

function m7MenuFixture(t, storage, denied = false) {
  const previous = Object.getOwnPropertyDescriptor(
    globalThis, 'window'
  );

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      get localStorage() {
        if (denied) throw new Error('Blocked');
        return storage;
      }
    }
  });

  t.after(() => {
    if (previous) {
      Object.defineProperty(
        globalThis, 'window', previous
      );
    } else {
      delete globalThis.window;
    }
  });

  const scene = new M7MenuScene();

  scene.scale = { width: 960, height: 640 };
  scene.items = [];

  scene.cameras = {
    main: { setBackgroundColor() {} }
  };

  scene.add = {
    text(x, y, text, style) {
      const item = new DisplayObject({
        x, y, text, style
      });
      scene.items.push(item);
      return item;
    },
    rectangle(x, y, width, height, fill) {
      const item = new DisplayObject({
        x, y, width, height, fill
      });
      scene.items.push(item);
      return item;
    }
  };

  const transitions = [];

  scene.scene = {
    start(name, data) {
      transitions.push({ name, data });
    }
  };

  scene.create();

  function click(label) {
    const index = scene.items.findIndex(
      item => item.text === label
    );

    assert.ok(index > 0, 'Missing menu button: ' + label);
    scene.items[index - 1].emit('pointerup');
  }

  return { scene, transitions, click };
}

function m7NextFloor(f) {
  for (const enemy of f.scene.enemyTurnSystem.enemies) {
    enemy.takeDamage(enemy.hp);
  }

  f.scene.player.setPosition(9, 5);
  f.key('e', 150);
  f.create();
}

test('M7-CD01: fresh run saves once at floor entry', t => {
  const storage = m7Storage();
  const f = fixture(t, ProdScene, { storage });

  assert.equal(storage.writes, 1);
  assert.equal(m7Read(storage).floor, 1);
  assert.equal(
    m7Read(storage).player.inventory.count('potion'), 3
  );

  const raw = storage.getItem(M7_SAVE_KEY);

  f.key('d', 0);
  f.scene.update();
  f.scene.update();

  assert.equal(storage.writes, 1);
  assert.equal(storage.getItem(M7_SAVE_KEY), raw);
});

test('M7-CD02: floor entry saves full carried state', t => {
  const storage = m7Storage();
  const f = fixture(t, ProdScene, { storage });
  const player = f.scene.player;

  player.useItem('sword');
  player.useItem('armor');
  player.gainExperience(120);
  player.takeDamage(20);

  m7NextFloor(f);

  const loaded = m7Read(storage);

  assert.equal(storage.writes, 2);
  assert.equal(loaded.floor, 2);
  assert.deepEqual(
    loaded.player.toSaveData(),
    f.scene.player.toSaveData()
  );

  assert.deepEqual(f.restartPayloads, [{}]);
});

test('M7-CD03: continue restores a checkpoint without new items', t => {
  const storage = m7Storage();
  const player = new Player();

  player.inventory.add('potion', 7);
  player.inventory.add('sword');
  player.useItem('sword');
  player.takeDamage(31);

  assert.equal(m7Write(storage, 2, player).ok, true);

  const checkpoint = m7Read(storage);

  const f = fixture(t, ProdScene, {
    storage,
    data: { mode: 'continue', checkpoint }
  });

  assert.equal(f.scene.dungeonFloor.number, 2);
  assert.equal(f.scene.player.hp, 69);
  assert.equal(f.scene.player.attack, 15);
  assert.equal(
    f.scene.player.inventory.count('potion'), 7
  );
  assert.equal(
    f.scene.player.inventory.count('armor'), 0
  );
  assert.equal(storage.writes, 1);
  assert.equal(f.scene.enemyTurnSystem.turn, 0);
});

test('M7-CD04: death keeps save and restart starts a fresh run', t => {
  const storage = m7Storage();
  const f = fixture(t, ProdScene, { storage });

  m7NextFloor(f);

  const raw = storage.getItem(M7_SAVE_KEY);

  f.scene.player.takeDamage(f.scene.player.hp);
  f.scene.update();

  assert.equal(f.scene.combatPresentation.gameOver, true);
  assert.equal(storage.getItem(M7_SAVE_KEY), raw);

  const restart = f.scene.items.find(item =>
    item.width === 210 &&
    item.listenerCount('pointerup') === 1
  );

  assert.ok(restart);
  restart.emit('pointerup');

  assert.deepEqual(f.restartPayloads.at(-1), {});

  f.create(f.restartPayloads.at(-1));

  assert.equal(f.scene.dungeonFloor.number, 1);
  assert.equal(f.scene.player.hp, 100);
  assert.equal(m7Read(storage).floor, 1);
  assert.equal(storage.writes, 3);
});

test('M7-CD05: victory clears the checkpoint once', t => {
  const storage = m7Storage();
  const f = fixture(t, ProdScene, { storage });

  enterBossFloor(f);

  assert.equal(m7Read(storage).floor, 3);

  const boss = f.scene.enemyTurnSystem.enemies[0];

  boss.takeDamage(boss.hp);
  f.scene.update();
  f.scene.update();

  assert.equal(f.scene.runWon, true);
  assert.equal(storage.removes, 1);
  assert.equal(m7Read(storage).reason, 'missing-save');
});

test('M7-CD06: denied storage does not block dungeon gameplay', t => {
  const f = fixture(t, ProdScene, {
    storageError: true
  });

  assert.equal(
    f.scene.checkpointText.text,
    'Checkpoint: unavailable'
  );

  f.key('d', 0);

  assert.deepEqual(
    f.scene.player.getPosition(), { x: 2, y: 1 }
  );
});

test('M7-CD07: empty menu allows new game but not continue', t => {
  const storage = m7Storage();
  const f = m7MenuFixture(t, storage);

  assert.equal(f.scene.saveStatus.text, 'No saved checkpoint.');

  f.click('CONTINUE GAME');
  assert.equal(f.transitions.length, 0);

  f.click('NEW GAME');
  f.click('NEW GAME');

  assert.deepEqual(f.transitions, [{
    name: 'DungeonScene',
    data: { mode: 'new' }
  }]);
});

test('M7-CD08: menu continue passes a validated player checkpoint', t => {
  const storage = m7Storage();
  const player = new Player();

  player.takeDamage(22);
  m7Write(storage, 2, player);

  const f = m7MenuFixture(t, storage);

  assert.match(f.scene.saveStatus.text, /Floor 02/);

  f.click('CONTINUE GAME');

  assert.equal(f.transitions.length, 1);
  assert.equal(f.transitions[0].name, 'DungeonScene');

  const data = f.transitions[0].data;

  assert.equal(data.mode, 'continue');
  assert.equal(data.checkpoint.floor, 2);
  assert.equal(data.checkpoint.player.hp, 78);
});

test('M7-CD09: new game requires overwrite confirmation', t => {
  const storage = m7Storage();
  m7Write(storage, 1, new Player());

  const raw = storage.getItem(M7_SAVE_KEY);
  const f = m7MenuFixture(t, storage);

  f.click('NEW GAME');

  assert.equal(f.transitions.length, 0);
  assert.equal(storage.getItem(M7_SAVE_KEY), raw);

  f.click('NEW GAME');

  assert.equal(f.transitions.length, 1);
  assert.equal(f.transitions[0].data.mode, 'new');

  // Actual replacement occurs when DungeonScene initializes.
  assert.equal(storage.getItem(M7_SAVE_KEY), raw);
});

test('M7-CD10: clear save requires confirmation', t => {
  const storage = m7Storage();
  m7Write(storage, 2, new Player());

  const f = m7MenuFixture(t, storage);

  f.click('CLEAR SAVE');
  assert.equal(storage.removes, 0);

  f.click('CLEAR SAVE');
  assert.equal(storage.removes, 1);
  assert.equal(f.scene.saveStatus.text, 'No saved checkpoint.');

  f.click('CONTINUE GAME');
  assert.equal(f.transitions.length, 0);
});

test('M7-CD11: corrupt saves are retained until explicit replacement', t => {
  const storage = m7Storage();
  storage.setItem(M7_SAVE_KEY, 'broken-json');

  const f = m7MenuFixture(t, storage);

  f.click('CONTINUE GAME');

  assert.equal(f.transitions.length, 0);
  assert.match(f.scene.saveStatus.text, /Invalid save/);
  assert.equal(storage.getItem(M7_SAVE_KEY), 'broken-json');

  f.click('CLEAR SAVE');
  assert.equal(storage.removes, 0);

  f.click('CLEAR SAVE');
  assert.equal(storage.removes, 1);
});

test('M7-CD12: unavailable menu storage fails safely', t => {
  const f = m7MenuFixture(t, null, true);

  assert.equal(
    f.scene.saveStatus.text,
    'Browser storage unavailable.'
  );

  f.click('CONTINUE GAME');
  f.click('CLEAR SAVE');

  assert.equal(f.transitions.length, 0);

  f.click('NEW GAME');
  assert.equal(f.transitions.length, 0);

  f.click('NEW GAME');

  assert.equal(f.transitions.length, 1);
  assert.equal(f.transitions[0].data.mode, 'new');
});


test('M7-EF11: mute key changes presentation without consuming a turn', t => {
  const f = fixture(t, ProdScene);

  const initial = f.scene.soundEffects.enabled;
  const turn = f.scene.enemyTurnSystem.turn;

  try {
    assert.equal(f.key('m', 0).prevented, true);

    assert.equal(
      f.scene.soundEffects.enabled, !initial
    );

    assert.equal(
      f.scene.soundText.text,
      initial ? 'SFX: OFF [M]' : 'SFX: ON [M]'
    );

    f.key('m', 1, { repeat: true });

    assert.equal(
      f.scene.soundEffects.enabled, !initial
    );

    assert.equal(
      f.scene.enemyTurnSystem.turn, turn
    );
  } finally {
    if (f.scene.soundEffects.enabled !== initial) {
      f.scene.soundEffects.toggle();
    }
  }
});

test('M7-EF12: player decoration follows movement and cleans up', t => {
  const f = fixture(t, ProdScene);

  const parts = f.scene.items.filter(item =>
    item.fill === 0xa5d8ff &&
    item.width === 3 &&
    item.height === 3
  );

  assert.equal(parts.length, 4);

  f.scene.player.setPosition(2, 1);
  f.scene.update();

  const world = f.scene.gridMap.toWorldPosition(2, 1);

  assert.deepEqual(
    parts.map(item => [item.x, item.y]),
    [
      [world.x - 12, world.y - 12],
      [world.x + 12, world.y - 12],
      [world.x - 12, world.y + 12],
      [world.x + 12, world.y + 12]
    ]
  );

  f.scene.events.emit('shutdown');
  f.scene.events.emit('destroy');

  assert.ok(parts.every(item => item.destroyCount === 1));

  assert.equal(f.scene.playerTrim, null);
  assert.equal(f.scene.soundEffects, null);
});

test('M7-EF13: combat equipment and death produce appropriate cues', t => {
  const f = fixture(t, ProdScene);

  const cues = [];

  f.scene.soundEffects.play = name => {
    cues.push(name);
    return true;
  };

  f.scene.player.setPosition(7, 5);
  f.scene.update();

  f.key('d', 0);

  assert.ok(cues.some(name =>
    ['attack', 'clash', 'level'].includes(name)
  ));

  f.scene.handleInventoryAction('sword');

  assert.ok(cues.includes('equip'));

  f.scene.player.takeDamage(f.scene.player.hp);

  f.scene.update();
  f.scene.update();

  assert.equal(
    cues.filter(name => name === 'death').length, 1
  );
});
