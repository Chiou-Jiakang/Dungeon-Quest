import test from 'node:test';
import assert from 'node:assert/strict';

import GridMap from '../src/systems/GridMap.js';
import { FLOOR_01 } from '../src/data/levels.js';
import PathfindingSystem, {
  manhattanDistance
} from '../src/systems/PathfindingSystem.js';

const p = (x, y) => ({ x, y });

const grid = map =>
  new GridMap({ map, tileSize: 48 });

const pathfinder = map =>
  new PathfindingSystem(grid(map));

const real =
  new PathfindingSystem(new GridMap(FLOOR_01));

const dirs = [
  [0, -1], [1, 0], [0, 1], [-1, 0]
];

// Independent BFS reference implementation.
function bfs(map, start, goal) {
  const q = [[start.x, start.y, 0]];
  const seen = new Set([`${start.x},${start.y}`]);

  for (let i = 0; i < q.length; i++) {
    const [x, y, d] = q[i];

    if (x === goal.x && y === goal.y) {
      return d;
    }

    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;

      if (map[ny]?.[nx] !== 0 || seen.has(k)) {
        continue;
      }

      seen.add(k);
      q.push([nx, ny, d + 1]);
    }
  }

  return null;
}

function verify(path, map, start, goal, cost) {
  if (cost === null) {
    assert.equal(path, null);
    return;
  }

  assert.ok(Array.isArray(path));
  assert.deepEqual(path[0], start);
  assert.deepEqual(path.at(-1), goal);
  assert.equal(path.length - 1, cost);

  for (let i = 0; i < path.length; i++) {
    const { x, y } = path[i];

    assert.equal(map[y]?.[x], 0);

    if (i) {
      assert.equal(
        Math.abs(x - path[i - 1].x) +
        Math.abs(y - path[i - 1].y),
        1
      );
    }
  }
}

function allPairs(map, finder) {
  const cells = [];

  map.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v === 0) cells.push(p(x, y));
    });
  });

  for (const a of cells) {
    for (const b of cells) {
      verify(
        finder.findPath(a, b),
        map,
        a,
        b,
        bfs(map, a, b)
      );
    }
  }

  return cells.length ** 2;
}

test('M2-AB01: constructor rejects invalid grid', () => {
  for (const x of [null, {}, undefined]) {
    assert.throws(
      () => new PathfindingSystem(x),
      TypeError
    );
  }
});

test('M2-AB02: Manhattan distance and symmetry', () => {
  assert.equal(manhattanDistance(p(1, 2), p(5, 7)), 9);
  assert.equal(manhattanDistance(p(5, 7), p(1, 2)), 9);
  assert.equal(manhattanDistance(p(1, 2), p(1, 2)), 0);
});

test('M2-AB03: invalid heuristic position', () => {
  assert.throws(
    () => manhattanDistance(null, p(1, 1)),
    TypeError
  );

  assert.throws(
    () => manhattanDistance(p(1, 1), p(1.5, 1)),
    TypeError
  );
});

test('M2-AB04: same start and goal', () => {
  assert.deepEqual(
    real.findPath(p(1, 1), p(1, 1)),
    [p(1, 1)]
  );
});

test('M2-AB05: adjacent tiles', () => {
  assert.deepEqual(
    real.findPath(p(1, 1), p(2, 1)),
    [p(1, 1), p(2, 1)]
  );
});

test('M2-AB06: horizontal shortest path', () => {
  verify(
    real.findPath(p(1, 1), p(9, 1)),
    FLOOR_01.map,
    p(1, 1), p(9, 1), 8
  );
});

test('M2-AB07: vertical shortest path', () => {
  verify(
    real.findPath(p(1, 1), p(1, 5)),
    FLOOR_01.map,
    p(1, 1), p(1, 5), 4
  );
});

test('M2-AB08: wall detour', () => {
  const map = [[0, 1, 0], [0, 0, 0]];

  verify(
    pathfinder(map).findPath(p(0, 0), p(2, 0)),
    map,
    p(0, 0), p(2, 0), 4
  );
});

test('M2-AB09: disconnected goal', () => {
  assert.equal(
    pathfinder([[0, 1, 0]]).findPath(p(0, 0), p(2, 0)),
    null
  );
});

test('M2-AB10: walls as endpoints', () => {
  assert.equal(real.findPath(p(0, 0), p(1, 1)), null);
  assert.equal(real.findPath(p(1, 1), p(0, 0)), null);
});

test('M2-AB11: invalid endpoints', () => {
  const invalid = [
    null, undefined, {},
    p(-1, 1), p(11, 1), p(1, 7),
    p(1.5, 1), p('1', 1),
    p(NaN, 1), p(Infinity, 1)
  ];

  for (const bad of invalid) {
    assert.equal(real.findPath(bad, p(1, 1)), null);
    assert.equal(real.findPath(p(1, 1), bad), null);
  }
});

test('M2-AB12: diagonal movement forbidden', () => {
  assert.equal(
    pathfinder([[0, 1], [1, 0]])
      .findPath(p(0, 0), p(1, 1)),
    null
  );

  const map = [[0, 0], [0, 0]];

  verify(
    pathfinder(map).findPath(p(0, 0), p(1, 1)),
    map,
    p(0, 0), p(1, 1), 2
  );
});

test('M2-AB13: deterministic equal-cost choice', () => {
  const finder = pathfinder([[0, 0], [0, 0]]);

  const expected = [
    p(0, 0), p(1, 0), p(1, 1)
  ];

  for (let i = 0; i < 10; i++) {
    assert.deepEqual(
      finder.findPath(p(0, 0), p(1, 1)),
      expected
    );
  }
});

test('M2-AB14: result and input isolation', () => {
  const a = Object.freeze(p(1, 1));
  const b = Object.freeze(p(2, 1));

  const result = real.findPath(a, b);

  result[0].x = 999;
  result.pop();

  assert.deepEqual(real.findPath(a, b), [a, b]);
});

test('M2-AB15: all 1444 real dungeon pairs match BFS', () => {
  assert.equal(allPairs(FLOOR_01.map, real), 1444);
});

test('M2-AB16: seeded custom maps match BFS', () => {
  let seed = 123456;

  for (let i = 0; i < 20; i++) {
    const map = Array.from({ length: 6 }, () =>
      Array.from({ length: 7 }, () => {
        seed = (
          Math.imul(seed, 1664525) + 1013904223
        ) >>> 0;

        return seed % 100 < 35 ? 1 : 0;
      })
    );

    allPairs(map, pathfinder(map));
  }
});
