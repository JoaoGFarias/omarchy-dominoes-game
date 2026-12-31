import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/rules.js';
import { T, deckOf, names, shuffled } from '../testlib/helpers.js';

const { core } = D;
const META = { kind: 'draw', players: 2, two: 0, level: 1, target: 100 };
const chain = (spinners, ...plays) => plays.reduce((line, [name, arm = 0]) => core.place(line, { t: T(name), arm }, spinners), null);
const shows = line => line.arms.map(a => a.open);
const start = (hands, more = {}, stock) => D.begin({ ...META, ...more }, deckOf(hands, stock));
const go = (n, name, arm = 0) => D.advance(n, { t: T(name), arm });

test('there are 28 tiles, no two alike', () => {
  assert.equal(core.TILES.length, 28);
  assert.equal(new Set(core.TILES.map(String)).size, 28);
  assert.ok(core.TILES.every(([a, b]) => a >= 0 && a <= b && b <= 6));
  assert.deepEqual(
    [
      core.isDouble(T('3-3')),
      core.isDouble(T('3-4')),
      core.has(T('3-4'), 4),
      core.has(T('3-4'), 5),
      core.pips(T('3-4')),
      core.weigh([T('6-6'), T('0-1')]),
    ],
    [true, false, true, false, 7, 13],
  );
});

test('the chain shows a number at each end', () => {
  assert.deepEqual(shows(chain(false, ['2-5'])), [2, 5]);
  assert.deepEqual(shows(chain(false, ['2-5'], ['2-4'], ['5-5', 1], ['1-5', 1])), [4, 1]);
  assert.deepEqual(shows(chain(false, ['3-3'], ['3-4'], ['3-6', 1])), [4, 6]);
});

test('the first double is the spinner in All Fives, and opens its sides once both faces are covered', () => {
  assert.deepEqual(
    [shows(chain(true, ['3-3'], ['3-4'])), shows(chain(true, ['3-3'], ['3-4', 1]))],
    [
      [4, 3],
      [3, 4],
    ],
  );
  assert.deepEqual(shows(chain(true, ['3-3'], ['3-4'], ['3-6', 1])), [4, 6, 3, 3]);
  assert.deepEqual(shows(chain(true, ['2-5'], ['2-2'])), [2, 5]);
  assert.deepEqual(shows(chain(true, ['2-5'], ['2-2'], ['5-5', 1])), [2, 5]);
  assert.deepEqual(shows(chain(true, ['2-5'], ['2-2'], ['5-5', 1], ['2-6'])), [6, 5, 2, 2]);
  assert.deepEqual(shows(chain(true, ['2-5'], ['5-5', 1], ['5-6', 1], ['6-6', 1], ['1-5', 2])), [2, 6, 1, 5]);
  assert.equal(core.spinnerOf(chain(true, ['2-5'], ['2-2'], ['5-5', 1]), true), T('2-2'));
  assert.deepEqual(
    [core.spinnerOf(chain(false, ['3-3']), false), core.spinnerOf(chain(true, ['3-3']), true), core.spinnerOf(chain(true, ['3-4']), true)],
    [null, T('3-3'), null],
  );
});

test('laying a tile leaves the line it was laid on alone', () => {
  const line = chain(true, ['3-3'], ['3-4']);
  const was = structuredClone(line);
  core.place(line, { t: T('3-6'), arm: 1 }, true);
  assert.deepEqual(line, was);
});

test('open ends add up, doubles with both halves', () => {
  const sum = (...plays) => core.ends(chain(true, ...plays));
  assert.equal(sum(['2-5']), 7);
  assert.equal(sum(['5-5']), 10);
  assert.equal(sum(['5-5'], ['5-6']), 16);
  assert.equal(sum(['5-5'], ['5-6'], ['5-1', 1]), 7);
  assert.equal(sum(['5-5'], ['5-6'], ['5-1', 1], ['5-3', 2]), 10);
  assert.equal(sum(['5-5'], ['5-6'], ['5-1', 1], ['5-3', 2], ['5-2', 3]), 12);
  assert.equal(sum(['5-5'], ['5-6'], ['6-6']), 22);
  assert.equal(sum(['2-5'], ['2-2']), 9);
  assert.equal(sum(['5-5'], ['5-6', 1]), 16);
  assert.deepEqual([core.fives(chain(true, ['5-5'])), core.fives(chain(true, ['2-5'])), core.fives(chain(true, ['0-5']))], [10, 0, 5]);
});

test('a tile goes wherever its number shows, and like ends count once', () => {
  const at = (line, hand) => core.moves(line, hand.split(' ').map(T)).map(m => `${names([m.t])}@${m.arm}`);
  assert.deepEqual(at(null, '6-6 0-1'), ['6-6@0', '0-1@0']);
  assert.deepEqual(at(chain(false, ['2-5']), '2-5 5-5 1-1'), ['2-5@0', '2-5@1', '5-5@1']);
  assert.deepEqual(at(chain(false, ['3-3']), '3-4'), ['3-4@0']);
  assert.deepEqual(at(chain(false, ['3-3'], ['3-4']), '3-4 3-5'), ['3-4@0', '3-4@1', '3-5@1']);
  assert.deepEqual(at(chain(false, ['3-3'], ['3-3']), '3-4'), ['3-4@0', '3-4@1']);
  assert.deepEqual(at(chain(true, ['3-3'], ['3-4'], ['3-6', 1]), '3-5'), ['3-5@2']);
  assert.deepEqual(at(chain(true, ['3-3'], ['3-4'], ['3-6', 1], ['3-5', 2]), '3-1'), ['1-3@3']);
  assert.deepEqual(at(chain(true, ['2-5'], ['2-2'], ['2-4']), '2-6'), ['2-6@2']);
});

test('the highest double opens the first round, or else the heaviest tile', () => {
  const opener = (...hands) => names([D.opener(hands.map(h => h.split(' ').map(T)))])[0];
  assert.deepEqual(
    [
      opener('6-5 1-1', '6-4 2-2'),
      opener('6-5 1-2', '6-4'),
      opener('5-3', '6-2'),
      opener('6-2', '5-3'),
      opener('0-0', '6-5'),
      opener('6-1', '5-4'),
    ],
    ['2-2', '5-6', '2-6', '2-6', '0-0', '4-5'],
  );
  const n = start(['6-5', '5-5 1-2'], {}, ['6-6', '4-4', '3-3', '2-2', '1-1', '0-0']);
  assert.deepEqual([n.turn, n.led, names([n.must]), D.options(n)], [1, 1, ['5-5'], [{ t: T('5-5'), arm: 0 }]]);
  assert.equal(go(n, '1-2'), false);
  assert.ok(go(n, '5-5'));
  assert.deepEqual([n.must, n.turn, n.hands[1].length], [null, 0, 6]);
});

test('tiles are dealt seven each', () => {
  const deck = shuffled(3);
  const two = D.begin(META, deck);
  const four = D.begin({ ...META, players: 4 }, deck);
  assert.deepEqual(
    [two.hands.map(h => h.length), two.stock.length, four.hands.map(h => h.length), four.stock.length],
    [[7, 7], 14, [7, 7, 7, 7], 0],
  );
  assert.deepEqual(
    [two.scores, two.round, two.leader, two.list, two.tiles, two.line, two.passes, two.drawn, two.scored, two.lacks, two.done, two.start],
    [[0, 0], 1, null, [], [], null, 0, 0, 0, [[], []], null, [0, 0]],
  );
  assert.deepEqual([...two.hands.flat(), ...two.stock], deck);
});

test('what you must do: play if you can, else draw while there are tiles, else pass', () => {
  const setup = (kind, stock) => {
    const n = start(['6-6 6-5 1-1 1-2', '4-4 4-3 3-3 3-2 2-2 4-2 3-1'], { kind }, stock);
    go(n, '6-6');
    return n;
  };
  const n = setup('draw', ['0-1', '6-3']);
  assert.equal(D.duty(n), 'draw');
  assert.deepEqual(
    [D.advance(n, 'pass'), D.advance(n, 'nonsense'), D.advance(n, null), D.advance(n, undefined), go(n, '4-3'), n.list.length],
    [false, false, false, false, false, 1],
  );
  assert.ok(D.advance(n, 'draw'));
  assert.deepEqual([n.turn, names([n.hands[1].at(-1)]), n.stock.length, D.duty(n), n.lacks[1], n.drawn], [1, ['0-1'], 13, 'draw', [6], 1]);
  D.advance(n, 'draw');
  assert.deepEqual([D.duty(n), D.options(n)], ['play', [{ t: T('6-3'), arm: 0 }]]);
  assert.deepEqual([D.advance(n, null), D.advance(n, undefined), go(n, '6-3', 1)], [false, false, false]);
  go(n, '6-3');
  assert.deepEqual([n.turn, n.drawn, n.list.map(m => (m.t === undefined ? m : names([m.t])[0]))], [0, 0, ['6-6', 'draw', 'draw', '3-6']]);
  const b = setup('block', ['6-3']);
  assert.equal(D.duty(b), 'pass');
  assert.ok(D.advance(b, 'pass'));
  assert.deepEqual([b.turn, b.passes, b.lacks], [0, 1, [[], [6]]]);
  b.stock = [];
  b.kind = 'draw';
  b.turn = 1;
  assert.equal(D.duty(b), 'pass');
});

test('what a player has shown to be missing is remembered, until tiles are drawn and kept', () => {
  const n = start(['6-6 6-1 1-1', '4-4 4-3 3-3 3-2 2-2 4-2 0-0'], { kind: 'block' });
  go(n, '6-6');
  D.advance(n, 'pass');
  go(n, '6-1');
  D.advance(n, 'pass');
  assert.deepEqual(n.lacks, [[], [6, 1]]);
  const d = start(['6-6 6-1 1-1', '4-4 4-3 3-3 3-2 2-2 4-2 0-0'], {}, ['6-0', '5-5', '5-4', '0-1']);
  go(d, '6-6');
  D.advance(d, 'draw');
  go(d, '6-0');
  assert.deepEqual(d.lacks[1], [6]);
  go(d, '6-1', 1);
  d.hands[1].splice(d.hands[1].indexOf(T('0-0')), 1);
  D.advance(d, 'draw');
  assert.deepEqual(d.lacks[1], [6, 0, 1]); // one drawn, not kept yet
  D.advance(d, 'draw');
  assert.deepEqual(d.lacks[1], [0, 1]); // 5-5 was kept: only what shows now is sure
  d.stock = [];
  d.hands[1].pop();
  d.hands[1].pop();
  d.lacks[1] = [3];
  D.advance(d, 'pass');
  assert.deepEqual(d.lacks[1], [0, 1]);
});

test('going out scores what the others still hold', () => {
  const n = start(['6-6', '6-5']);
  n.hands = [[T('6-6')], [T('6-5'), T('1-2')]];
  go(n, '6-6');
  assert.deepEqual(
    [n.done, n.scores, n.start, D.options(n), D.duty(n), D.advance(n, 'pass')],
    [{ out: 0, winner: 0, points: 14, pair: [0, 14] }, [14, 0], [0, 0], [], null, false],
  );
  const settle = (hands, out, five) =>
    core.settle(
      hands.map(h => (h ? h.split(' ').map(T) : [])),
      out,
      five,
    );
  assert.deepEqual(settle(['', '1-2', '6-6', '4-4'], 0), { winner: 0, points: 11, pair: [12, 11] });
  assert.deepEqual(settle(['1-1', '', '6-6', '4-4'], 3), { winner: 1, points: 14, pair: [14, 8] });
  assert.deepEqual(
    [settle(['', '1-1'], 0, true).points, settle(['', '1-2'], 0, true).points, settle(['', '6-6'], 0, true).points],
    [0, 5, 10],
  );
});

test('when nobody can play, the lighter side scores the difference', () => {
  const settle = hands =>
    core.settle(
      hands.map(h => h.split(' ').map(T)),
      null,
      false,
    );
  assert.deepEqual(
    [settle(['1-1', '6-6']), settle(['6-6', '1-1']), settle(['1-1', '0-2'])],
    [
      { winner: 0, points: 10, pair: [2, 12] },
      { winner: 1, points: 10, pair: [12, 2] },
      { winner: null, points: 0, pair: [2, 2] },
    ],
  );
  const n = start(['6-6 6-5', '1-1'], { kind: 'block' });
  n.hands = [[T('6-6'), T('1-2')], [T('1-1')]];
  go(n, '6-6');
  D.advance(n, 'pass');
  assert.equal(n.done, null);
  D.advance(n, 'pass');
  assert.deepEqual([n.done, n.scores], [{ out: null, winner: 1, points: 1, pair: [3, 2] }, [0, 1]]);
});

test('All Fives scores as it goes', () => {
  const n = start(['5-5 5-0 1-1', '5-6 4-4'], { kind: 'fives' }, ['6-6']);
  go(n, '5-5');
  assert.deepEqual([n.scored, n.scores], [10, [10, 0]]);
  go(n, '5-6');
  assert.deepEqual([n.scored, n.scores], [0, [10, 0]]);
  n.turn = 1;
  n.hands[1].push(T('6-0'));
  go(n, '6-0');
  assert.deepEqual([n.scored, n.scores], [10, [10, 10]]);
  const plain = start(['5-5'], {}, ['6-6']);
  go(plain, '5-5');
  assert.deepEqual([plain.scored, plain.scores], [0, [0, 0]]);
  D.advance(n, D.duty(n));
  assert.equal(n.scored, 0);
});

test('a match runs to its target', () => {
  const won = (scores, done = {}) => D.champion({ scores, done, target: 100 });
  assert.deepEqual(
    [won([100, 40]), won([30, 120]), won([99, 98]), won([110, 110]), won([120, 110]), won([100, 0], null)],
    [0, 1, null, null, 0, null],
  );
});

test('the next round is led by whoever went out, or by whoever led the last', () => {
  const n = { ...D.begin(META, shuffled(1)), scores: [30, 12], round: 3, led: 1, done: { out: 0 } };
  const deck = shuffled(2);
  const next = D.nextRound(n, deck);
  assert.deepEqual(
    [next.leader, next.turn, next.led, next.must, next.round, next.scores, next.start, next.done, next.list],
    [0, 0, 0, null, 4, [30, 12], [30, 12], null, []],
  );
  assert.equal(D.options(next).length, 7);
  assert.equal(D.nextRound({ ...n, done: { out: null } }, deck).leader, 1);
  assert.deepEqual([next.kind, next.players, next.two, next.level, next.target], ['draw', 2, 0, 1, 100]);
});

test('a player is shown their own hand and what lies on the table, and no more', () => {
  const n = start(['6-6 6-5', '1-1 6-1']);
  assert.deepEqual(D.viewOf(n, 0).hand, [T('6-6')]);
  go(n, '6-6');
  const view = D.viewOf(n, 1);
  assert.deepEqual(view, { me: 1, kind: 'draw', hand: n.hands[1], line: n.line, counts: [6, 7], lacks: [[], []], unseen: view.unseen });
  assert.deepEqual(view.unseen.length, 28 - 7 - 1);
  assert.ok(![...n.hands[1], T('6-6')].some(t => view.unseen.includes(t)));
});

test('a saved match comes back exactly as it was', () => {
  const n = D.begin({ ...META, kind: 'fives' }, shuffled(7));
  for (let k = 0; k < 9; k++) D.advance(n, D.duty(n) === 'play' ? D.options(n)[0] : D.duty(n));
  const back = D.restore(JSON.parse(JSON.stringify(D.pack(n))));
  assert.deepEqual(back, { ...n, must: null });
  const later = D.nextRound({ ...n, done: { out: 1 }, scores: [5, 60] }, shuffled(8));
  D.advance(later, D.options(later)[0]);
  assert.deepEqual(D.restore(D.pack(later)), later);
  assert.deepEqual(
    [
      D.restore({ ...D.pack(D.begin({ ...META, two: 1 }, shuffled(1))) }).two,
      D.restore({ ...D.pack(D.begin({ ...META, two: 1, players: 4 }, shuffled(1))) }).two,
    ],
    [1, 0],
  );
});

test('a save that is damaged or not legal is refused', () => {
  const good = D.pack(D.begin(META, shuffled(5)));
  assert.ok(D.restore(good));
  const twice = [...good.deck];
  twice[0] = twice[1];
  for (const more of [
    { kind: 'snap' },
    { players: 3 },
    { target: 70 },
    { level: 3 },
    { level: -1 },
    { level: 0.5 },
    { round: 0 },
    { round: 'x' },
    { deck: null },
    { deck: twice },
    { deck: [...good.deck, 0] },
    { list: 'no' },
    { list: ['pass'] },
    { start: 4 },
    { start: [1] },
    { start: [0, -1] },
    { start: [0, 1, 2] },
    { leader: 2 },
    { leader: -1 },
    { leader: undefined },
  ])
    assert.equal(D.restore({ ...good, ...more }), null, JSON.stringify(more));
  assert.ok(
    D.restore({ ...good, leader: 1 }) &&
      D.restore({ ...good, leader: 0, round: 999, start: [9999, 0], level: 0 }) &&
      D.restore({ ...good, level: 2 }),
  );
  assert.deepEqual(
    [D.restore(null), D.restore(undefined), D.restore({ ...good, round: 1000 }), D.restore({ ...good, start: [10000, 0] })],
    [null, null, null, null],
  );
});
