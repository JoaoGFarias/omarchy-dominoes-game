import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as D from '../src/rules.js';
import { T, names, shuffled, ticking } from '../testlib/helpers.js';

const mind = D.dominoCore(ticking(1));
const META = { kind: 'draw', players: 2, two: 0, level: 1, target: 100 };
const view = more => ({ me: 0, kind: 'block', hand: [], line: mind.lay(T('2-5')), counts: [2, 2], lacks: [[], []], unseen: [], ...more });
const tiles = text => text.split(' ').map(T);

test('it deals the hidden tiles out so that they fit what it knows', () => {
  mind.reseed(5);
  for (let k = 0; k < 40; k++) {
    const v = view({
      me: 1,
      hand: tiles('1-1'),
      counts: [2, 1, 3],
      lacks: [[6], [], [6, 5]],
      unseen: tiles('6-6 6-5 5-5 4-4 4-3 3-3 2-2 0-0'),
    });
    const { hands, stock } = mind.guess(v);
    assert.deepEqual([hands.map(h => h.length), hands[1], stock.length], [[2, 1, 3], tiles('1-1'), 3]);
    assert.deepEqual(
      [...hands[0], ...hands[2], ...stock].sort((a, b) => a - b),
      [...v.unseen].sort((a, b) => a - b),
    );
    assert.ok(!hands[0].some(t => mind.has(t, 6)) && !hands[2].some(t => mind.has(t, 6) || mind.has(t, 5)));
  }
});

test('the player with most numbers missing is dealt first', () => {
  mind.reseed(9);
  for (let k = 0; k < 20; k++)
    assert.deepEqual(
      mind.guess(view({ hand: [], counts: [0, 1, 1], lacks: [[], [6], [6, 5]], unseen: tiles('5-5 4-4 6-6') })).hands.slice(1),
      [tiles('5-5'), tiles('4-4')],
    );
});

test('if what it knows cannot be met, it deals anyway', () => {
  for (let k = 1; k < 20; k++) {
    mind.reseed(k);
    const { hands, stock } = mind.guess(view({ counts: [0, 2], lacks: [[], [6, 5]], unseen: tiles('6-6 6-4 1-1') }));
    assert.deepEqual([hands[1].length, hands[1][0], [...hands[1], ...stock].sort((a, b) => a - b)], [2, T('1-1'), tiles('1-1 6-4 6-6')]);
  }
});

test('with one move there is nothing to think about', () => {
  assert.deepEqual(mind.think({ view: view({ hand: tiles('2-3 1-1'), unseen: tiles('6-6 4-4') }), runs: 50, ms: 1e3 }, 1), {
    move: { t: T('2-3'), arm: 0 },
    runs: 0,
    value: 0,
  });
});

test('it goes out when it can, and is sure of what that earns', () => {
  const r = mind.think({ view: view({ hand: tiles('2-5'), unseen: tiles('6-6 4-4') }), runs: 30, ms: 1e3 }, 1);
  assert.deepEqual([r.runs, r.value], [30, 20]);
  const other = mind.think({ view: view({ me: 1, hand: tiles('2-5'), unseen: tiles('6-6 4-4') }), runs: 30, ms: 1e3 }, 1);
  assert.equal(other.value, 20);
});

test('it shuts out an opponent it knows to lack a number', () => {
  const v = view({ hand: tiles('5-6 5-4 2-6'), counts: [3, 3], lacks: [[], [6]], unseen: tiles('3-3 0-0 1-4') });
  assert.equal(mind.has(mind.think({ view: v, runs: 200, ms: 1e3 }, 3).move.t, 6), true);
});

test('in All Fives it takes the points', () => {
  const v = view({ kind: 'fives', hand: tiles('5-3 5-1'), counts: [2, 2], unseen: tiles('6-6 6-4 0-0 1-1') });
  assert.deepEqual(names([mind.think({ view: v, runs: 200, ms: 1e3 }, 3).move.t]), ['3-5']);
});

test('it stops when its time is up', () => {
  const v = view({ hand: tiles('2-5 2-3'), unseen: tiles('6-6 4-4') });
  assert.deepEqual(
    [1, 2, 9].map(ms => D.dominoCore(ticking(1)).think({ view: v, runs: 1e9, ms }, 1).runs),
    [0, 1, 8],
  );
});

test('a quick playing-out adds up points for either side, blocks and draws included', () => {
  const out = (v, first) => {
    mind.reseed(1);
    return mind.rollout(view(v), first);
  };
  assert.equal(out({ hand: tiles('2-3 1-1'), unseen: tiles('6-6 4-4') }, { t: T('2-3'), arm: 0 }), 18); // nobody can go on: 2 against 20
  assert.equal(out({ hand: tiles('2-3 6-6'), counts: [2, 1], unseen: tiles('0-1') }, { t: T('2-3'), arm: 0 }), -11);
  assert.equal(out({ hand: tiles('2-3 1-1'), counts: [2, 1], unseen: tiles('2-0') }, { t: T('2-3'), arm: 0 }), 0);
  assert.equal(out({ hand: tiles('2-3 1-1'), counts: [2, 1], unseen: tiles('3-6') }, { t: T('2-3'), arm: 0 }), -2);
  assert.equal(out({ kind: 'fives', hand: tiles('2-5'), counts: [1, 1], unseen: tiles('6-6') }, { t: T('2-5'), arm: 0 }), 10 + 10);
});

const file = new URL('./recorded.json', import.meta.url);
function games() {
  const out = [];
  for (const [kind, players, runs, seed] of [
    ['draw', 2, 14, 11],
    ['fives', 2, 10, 12],
    ['block', 4, 8, 13],
    ['fives', 4, 6, 14],
  ]) {
    const n = D.begin({ ...META, kind, players }, shuffled(seed));
    for (let k = 0; !n.done; k++) {
      if (D.duty(n) !== 'play') {
        D.advance(n, D.duty(n));
        continue;
      }
      const r = mind.think({ view: D.viewOf(n, n.turn), runs, ms: 1e3 }, seed * 100 + k);
      out.push(`${kind} ${players}: ${n.turn} plays ${names([r.move.t])} on ${r.move.arm}, worth ${r.value.toFixed(3)}`);
      D.advance(n, r.move);
    }
    out.push(`${kind} ${players}: ${JSON.stringify(n.done)} ${n.scores}`);
  }
  return out;
}

if (process.env.RECORD) fs.writeFileSync(file, JSON.stringify(games(), null, 1) + '\n');
test('the computer plays the recorded rounds tile for tile', () => {
  const was = JSON.parse(fs.readFileSync(file, 'utf8'));
  const now = games();
  const k = now.findIndex((line, i) => line !== was[i]);
  assert.deepEqual([now[k], now.length], [k < 0 ? undefined : was[k], was.length]);
});
