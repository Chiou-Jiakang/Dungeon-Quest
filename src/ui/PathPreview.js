import PathfindingSystem from '../systems/PathfindingSystem.js';

export const PATH_COLORS = Object.freeze({
  FLOOR: 0x282c35,
  PATH: 0x397c55,
  GOAL: 0xc39848
});

export default class PathPreview {
  #grid;
  #player;
  #tiles;
  #status;
  #finder;
  #target = null;
  #lastKey = null;
  #painted = [];
  #handlers = [];
  #disposed = false;

  constructor(grid, player, tiles, status) {
    this.#grid = grid;
    this.#player = player;
    this.#tiles = tiles;
    this.#status = status;
    this.#finder = new PathfindingSystem(grid);

    status.setText('Path: click a floor tile.');

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const tile = tiles[y][x];

        const handler = pointer => {
          if (pointer?.button != null && pointer.button !== 0) {
            return;
          }

          this.select(x, y);
        };

        tile.setInteractive({
          useHandCursor: grid.isWalkable(x, y)
        });

        tile.on('pointerdown', handler);
        this.#handlers.push({ tile, handler });
      }
    }
  }

  #clearPaint() {
    for (const tile of this.#painted) {
      tile.setFillStyle(PATH_COLORS.FLOOR);
    }

    this.#painted = [];
  }

  #paint(position, color) {
    const tile = this.#tiles[position.y][position.x];

    tile.setFillStyle(color);
    this.#painted.push(tile);
  }

  select(x, y) {
    if (this.#disposed) return;

    if (!this.#player.isAlive()) {
      this.sync();
      return;
    }

    if (!this.#grid.isWalkable(x, y)) {
      this.#target = null;
      this.#lastKey = null;
      this.#clearPaint();

      this.#status.setText('Path: blocked target.');
      return;
    }

    if (this.#target?.x !== x || this.#target?.y !== y) {
      this.#target = { x, y };
      this.#lastKey = null;
    }

    this.sync();
  }

  sync() {
    if (this.#disposed) return;

    if (!this.#player.isAlive()) {
      if (this.#lastKey !== 'dead') {
        this.#target = null;
        this.#clearPaint();
        this.#lastKey = 'dead';

        this.#status.setText('Path: player defeated.');
      }

      return;
    }

    if (!this.#target) return;

    const start = this.#player.getPosition();
    const goal = this.#target;

    const cacheKey =
      `${start.x},${start.y}:${goal.x},${goal.y}`;

    if (cacheKey === this.#lastKey) return;

    const path = this.#finder.findPath(start, goal);

    this.#clearPaint();

    if (path === null) {
      this.#paint(goal, PATH_COLORS.GOAL);

      this.#status.setText('Path: no route found.');
      this.#lastKey = cacheKey;
      return;
    }

    for (const position of path.slice(1, -1)) {
      this.#paint(position, PATH_COLORS.PATH);
    }

    this.#paint(goal, PATH_COLORS.GOAL);

    const steps = path.length - 1;

    this.#status.setText(
      `Path: (${goal.x}, ${goal.y}) | ${steps} steps` +
      (steps === 0 ? ' (arrived)' : '')
    );

    this.#lastKey = cacheKey;
  }

  destroy() {
    if (this.#disposed) return;

    this.#disposed = true;

    for (const { tile, handler } of this.#handlers) {
      tile.off('pointerdown', handler);
    }

    this.#handlers = [];
    this.#painted = [];
    this.#target = null;
    this.#lastKey = null;

    // Phaser owns and destroys the scene display objects.
    this.#grid = null;
    this.#player = null;
    this.#tiles = null;
    this.#status = null;
    this.#finder = null;
  }
}
