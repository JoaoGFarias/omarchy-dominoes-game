import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/rules.js';
import { T, shuffled } from '../testlib/helpers.js';

const { core } = D;
const lay = (spinners, ...plays) =>
  D.spots(
    plays.map(([name, arm = 0]) => ({ t: T(name), arm })),
    spinners,
  ).map(({ x, z, dx, dz }) => [x, z, dx, dz].map(v => v + 0));

test('overlap is how much two tiles share, with the gap asked for', () => {
  const tile = (x, z, dx = 1, dz = 0) => ({ x, z, dx, dz });
  assert.equal(D.overlap(tile(0, 0), tile(2, 0), 0), 0);
  assert.equal(D.overlap(tile(0, 0), tile(1, 0), 0), 1);
  assert.equal(D.overlap(tile(0, 0), tile(-1, 0.5), 0), 0.5);
  assert.equal(D.overlap(tile(0, 0), tile(0, 1.5, 0, 1), 0), 0);
  assert.equal(D.overlap(tile(0, 0), tile(0, 1, 0, -1), 0), 0.75);
  assert.ok(Math.abs(D.overlap(tile(0, 0), tile(2, 0), 0.5) - 0.75) < 1e-9);
  assert.equal(D.overlap(tile(0, 0), tile(9, 9), 0), 0);
});

test('the chain runs both ways from the first tile, doubles across, like numbers touching', () => {
  assert.deepEqual(lay(false, ['2-5']), [[0, 0, 1, 0]]);
  assert.deepEqual(lay(false, ['3-3']), [[0, 0, 0, 1]]);
  assert.deepEqual(lay(false, ['2-5'], ['2-4'], ['5-1', 1], ['4-4'], ['4-6']), [
    [0, 0, 1, 0],
    [-2, 0, -1, 0],
    [2, 0, -1, 0],
    [-3.5, 0, 0, 1],
    [-5, 0, -1, 0],
  ]);
  assert.deepEqual(lay(false, ['3-3'], ['3-4'], ['1-3', 1]), [
    [0, 0, 0, 1],
    [-1.5, 0, -1, 0],
    [1.5, 0, -1, 0],
  ]);
});

test("a spinner's side arms leave from its short ends", () => {
  assert.deepEqual(lay(true, ['3-3'], ['3-4'], ['3-6', 1], ['3-5', 2], ['1-3', 3]).slice(3), [
    [0, -2, 0, -1],
    [0, 2, 0, -1],
  ]);
  assert.deepEqual(lay(true, ['2-5'], ['2-2'], ['2-4'], ['2-6', 3]).slice(3), [[-1.5, 2, 0, 1]]);
});

test('an arm turns at the edge of the table, then runs back', () => {
  const plays = ['0-1', '1-2', '2-3', '3-4', '4-5', '5-6', '6-0', '0-2'].map((name, i) => [name, i ? 1 : 0]);
  const at = lay(false, ...plays);
  assert.deepEqual(
    at.slice(0, 5).map(([x, z]) => [x, z]),
    [
      [0, 0],
      [2, 0],
      [4, 0],
      [6, 0],
      [8, 0],
    ],
  );
  assert.deepEqual(
    at.slice(5),
    [
      [8.5, 1.5, 0, 1],
      [7, 2, 1, 0],
      [5, 2, -1, 0],
    ].map(([x, z, dx, dz]) => [x, z, dx, dz]),
  );
});

test('side arms begin at the short ends of a spinner, whichever way it lies', () => {
  const at = (dx, dz) =>
    D.sidesOf({ x: 3, z: 1, dx, dz })
      .flatMap(end => [end, D.ahead(end)])
      .map(o => [o.x, o.z, o.dx, o.dz].map(v => v + 0));
  assert.deepEqual(at(0, 1), [
    [3, 0, 0, -1],
    [3, -1, 0, -1],
    [3, 2, 0, 1],
    [3, 3, 0, 1],
  ]);
  assert.deepEqual(at(1, 0), [
    [2, 1, -1, 0],
    [1, 1, -1, 0],
    [4, 1, 1, 0],
    [5, 1, 1, 0],
  ]);
});

test('room is kept for the side arms of a spinner until they begin, on whichever arm the chain comes round', () => {
  for (const arm of [0, 1]) {
    const names = ['3-3', '3-4', '4-5', '5-6', '6-0', '0-1', '1-2', '2-3', '3-0', '0-2', '2-4', '4-6', '6-1'];
    const at = lay(true, ...names.map((name, i) => [name, i ? arm : 0])).map(([x, z, dx, dz]) => ({ x, z, dx, dz }));
    assert.ok(
      at.slice(1).some(o => Math.abs(o.x) < 2 && Math.abs(o.z) > 1),
      'the chain has come round',
    );
    for (const side of [-2, 2])
      assert.ok(
        at.every(o => D.overlap(o, { x: 0, z: side, dx: 0, dz: 1 }, 0) === 0),
        `arm ${arm}, side ${side}`,
      );
  }
});

test('and of a spinner that was not the first tile', () => {
  const names = ['5-6', '6-0', '0-1', '1-3', '3-4', '4-5', '5-0', '0-3', '3-6', '6-1', '1-4', '4-0'];
  const at = lay(true, ['2-5'], ['2-2'], ...names.map(name => [name, 1])).map(([x, z, dx, dz]) => ({ x, z, dx, dz }));
  assert.deepEqual([at[1].x, at.slice(2).some(o => Math.abs(o.x + 1.5) < 2 && Math.abs(o.z) > 1)], [-1.5, true]);
  for (const side of [-2, 2])
    assert.ok(
      at.every(o => D.overlap(o, { x: -1.5, z: side, dx: 0, dz: 1 }, 0) === 0),
      `side ${side}`,
    );
});

test('any round fits on the table without tiles touching', () => {
  let far = 0;
  for (let k = 1; k < 90; k++) {
    const n = D.begin({ kind: D.KINDS[k % 3], players: k % 2 ? 4 : 2, two: 0, level: 1, target: 100 }, shuffled(k * 31));
    for (let i = 0; !n.done; i++) {
      const all = D.options(n);
      assert.ok(D.advance(n, D.duty(n) === 'play' ? all[(i * 13 + k) % all.length] : D.duty(n)));
    }
    const s = D.spots(n.tiles, n.kind === 'fives');
    assert.equal(s.length, n.tiles.length);
    for (let i = 0; i < s.length; i++)
      for (let j = 0; j < i; j++) assert.ok(D.overlap(s[i], s[j], -0.001) < 1e-9, `round ${k}: ${i} on ${j}`);
    far = Math.max(far, ...s.map(o => Math.max(Math.abs(o.x) - D.TABLE.w / 2, Math.abs(o.z) - D.TABLE.d / 2)));
  }
  assert.ok(far < 1, `${far}`);
});

// Recorded tables pin the layout down, so any change to it shows up. Meant it? Run `npm run record`.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const file = new URL('./layouts.json', import.meta.url);
function layouts() {
  return Array.from({ length: 24 }, (_, k) => {
    const n = D.begin({ kind: D.KINDS[k % 3], players: k % 2 ? 4 : 2, two: 0, level: 1, target: 100 }, shuffled(k * 77 + 5));
    for (let i = 0; !n.done; i++) {
      const all = D.options(n);
      D.advance(n, D.duty(n) === 'play' ? all[(i * 7 + k) % all.length] : D.duty(n));
    }
    return createHash('sha256')
      .update(JSON.stringify([n.list, n.scores, n.lacks, D.spots(n.tiles, n.kind === 'fives')]))
      .digest('hex')
      .slice(0, 16);
  });
}

if (process.env.RECORD) fs.writeFileSync(file, JSON.stringify(layouts(), null, 1) + '\n');
test('the recorded rounds lie as they did', () => assert.deepEqual(layouts(), JSON.parse(fs.readFileSync(file, 'utf8'))));
