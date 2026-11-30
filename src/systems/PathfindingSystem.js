import GridMap from './GridMap.js';

// Four-direction movement, unit cost per edge.
const valid = p => p !== null && typeof p === 'object' &&
  Number.isInteger(p.x) && Number.isInteger(p.y);

const key = p => `${p.x},${p.y}`;

export const manhattanDistance = (a, b) => {
  if (!valid(a) || !valid(b)) {
    throw new TypeError('Invalid position.');
  }

  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
};

const compare = (a, b) =>
  a.f - b.f || a.h - b.h || a.order - b.order;

// Binary min-heap.
class MinHeap {
  #items = [];

  get size() {
    return this.#items.length;
  }

  push(item) {
    const a = this.#items;
    let i = a.push(item) - 1;

    while (i > 0) {
      const p = (i - 1) >> 1;

      if (compare(a[p], a[i]) <= 0) break;

      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }

  pop() {
    const a = this.#items;

    if (!a.length) return undefined;

    const first = a[0];
    const last = a.pop();

    if (a.length) {
      a[0] = last;
      let i = 0;

      while (true) {
        let m = i;
        const l = 2 * i + 1;
        const r = l + 1;

        if (l < a.length && compare(a[l], a[m]) < 0) {
          m = l;
        }

        if (r < a.length && compare(a[r], a[m]) < 0) {
          m = r;
        }

        if (m === i) break;

        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }

    return first;
  }
}

export default class PathfindingSystem {
  #grid;

  constructor(grid) {
    if (!(grid instanceof GridMap)) {
      throw new TypeError('GridMap required.');
    }

    this.#grid = grid;
  }

  // Returns a fresh path including start and goal, or null.
  findPath(start, goal, { isBlocked = () => false } = {}) {
    const grid = this.#grid;

    if (typeof isBlocked !== 'function') {
      throw new TypeError('Invalid obstacle predicate.');
    }

    if (!valid(start) || !valid(goal) ||
        !grid.isWalkable(start.x, start.y) ||
        !grid.isWalkable(goal.x, goal.y) ||
        isBlocked(start) || isBlocked(goal)) {
      return null;
    }

    const open = new MinHeap();
    const best = new Map();
    let order = 0;

    const make = (p, g, parent) => {
      const h = manhattanDistance(p, goal);

      return {
        x: p.x,
        y: p.y,
        g,
        h,
        f: g + h,
        parent,
        order: order++
      };
    };

    const first = make(start, 0, null);

    best.set(key(first), 0);
    open.push(first);

    while (open.size) {
      const current = open.pop();

      if (best.get(key(current)) !== current.g) {
        continue;
      }

      if (current.x === goal.x && current.y === goal.y) {
        const path = [];

        for (let n = current; n; n = n.parent) {
          path.push({ x: n.x, y: n.y });
        }

        return path.reverse();
      }

      for (const next of grid.getNeighbors(current.x, current.y)) {
        if (isBlocked(next)) continue;

        const g = current.g + 1;
        const k = key(next);

        if (g >= (best.get(k) ?? Infinity)) {
          continue;
        }

        best.set(k, g);
        open.push(make(next, g, current));
      }
    }

    return null;
  }
}
