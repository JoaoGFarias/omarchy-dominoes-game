// The rules of dominoes and its computer player. No drawing in here, so all of it can be tested.
// build.mjs puts this file into index.html without the word `export`.

// Self-contained: the page also hands this function's own text to the thread the computer thinks in.
// A tile is a number from 0 to 27; TILES says which two halves it has, the lower first.
export function dominoCore(now = Date.now) {
  const TILES = [];
  for (let b = 0; b < 7; b++) for (let a = 0; a <= b; a++) TILES.push([a, b]);
  const isDouble = t => TILES[t][0] === TILES[t][1];
  const has = (t, v) => TILES[t].includes(v);
  const pips = t => TILES[t][0] + TILES[t][1];
  const weigh = hand => hand.reduce((sum, t) => sum + pips(t), 0);
  const other = (t, v) => (TILES[t][0] === v ? TILES[t][1] : TILES[t][0]);

  // The tiles on the table. They grow in arms: 0 and 1 run either way from the first tile. In All Fives
  // the first double is the spinner, and arms 2 and 3 leave its sides once both its faces are covered.
  // Each arm: the number it shows, the last tile on it (null: none yet), and how many tiles it has.
  const lay = t => ({ first: t, spinner: null, arms: TILES[t].map(open => ({ open, last: null, count: 0 })), from: null });
  function extend(line, t, arm, spinners) {
    const arms = line.arms.map(a => ({ ...a }));
    const a = arms[arm];
    const next = { ...line, arms };
    a.open = other(t, a.open);
    a.last = t;
    a.count++;
    if (spinners && line.spinner === null && !isDouble(line.first) && isDouble(t)) {
      next.spinner = t;
      next.from = [arm, a.count];
    }
    const spinner = spinnerOf(next, spinners);
    if (arms.length === 2 && spinner !== null && covered(next))
      for (let k = 0; k < 2; k++) arms.push({ open: TILES[spinner][0], last: null, count: 0 });
    return next;
  }
  const spinnerOf = (line, spinners) => (spinners && isDouble(line.first) ? line.first : line.spinner);
  // Both faces of the spinner are taken: on either side if it was the first tile, else by one more tile on its arm.
  const covered = line => (line.from ? line.arms[line.from[0]].count > line.from[1] : line.arms.every(a => a.count));

  // What the open ends add up to, which is what All Fives scores by. A double counts both its halves.
  function ends(line) {
    const { first, arms } = line;
    if (isDouble(first) && !(arms[0].count && arms[1].count)) return pips(first) + arms.reduce((sum, a) => sum + endOf(a), 0);
    return (
      arms.slice(0, 2).reduce((sum, a) => sum + (a.count ? endOf(a) : a.open), 0) + arms.slice(2).reduce((sum, a) => sum + endOf(a), 0)
    );
  }
  const endOf = a => (a.last === null ? 0 : isDouble(a.last) ? pips(a.last) : a.open);

  // Where a hand can play: { t, arm }. Two empty arms that are the same count as one.
  function moves(line, hand) {
    if (!line) return hand.map(t => ({ t, arm: 0 }));
    const same = k => k % 2 && !line.arms[k].count && !line.arms[k - 1].count && (k > 1 || isDouble(line.first));
    return hand.flatMap(t => line.arms.flatMap((a, arm) => (has(t, a.open) && !same(arm) ? [{ t, arm }] : [])));
  }
  const place = (line, m, spinners) => (line ? extend(line, m.t, m.arm, spinners) : lay(m.t));
  const fives = line => (ends(line) % 5 === 0 ? ends(line) : 0);

  // Random numbers from a seed, so the same seed always thinks the same thoughts.
  let dice = 1;
  const rnd = n => {
    dice ^= dice << 13;
    dice ^= dice >>> 17;
    dice ^= dice << 5;
    return (dice >>> 0) % n;
  };
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // How a round ends for each side: pips caught in the losers' hands. Blocked, the lighter side scores the difference.
  function settle(hands, out, five) {
    const caught = side => hands.reduce((sum, hand, p) => sum + (p % 2 === side ? weigh(hand) : 0), 0);
    const pair = [caught(0), caught(1)];
    const winner = out !== null ? out % 2 : [1, null, 0][Math.sign(pair[1] - pair[0]) + 1];
    if (winner === null) return { winner, points: 0, pair };
    const points = pair[1 - winner] - (out !== null ? 0 : pair[winner]);
    return { winner, points: five ? Math.round(points / 5) * 5 : points, pair };
  }

  // A guess at everyone's tiles that fits what a player at the table knows: how many each holds, and
  // which numbers each has shown to be missing. Gives up on the missing numbers if they can't be met.
  function guess(view) {
    const pool = shuffle([...view.unseen]);
    const hands = view.counts.map(() => [...view.hand]);
    const order = view.counts
      .map((_, p) => p)
      .filter(p => p !== view.me)
      .sort((a, b) => view.lacks[b].length - view.lacks[a].length);
    for (const p of order) {
      const fits = pool.filter(t => !view.lacks[p].some(v => has(t, v)));
      const rest = pool.filter(t => view.lacks[p].some(v => has(t, v)));
      hands[p] = [...fits, ...rest].slice(0, view.counts[p]);
      for (const t of hands[p]) pool.splice(pool.indexOf(t), 1);
    }
    return { hands, stock: pool };
  }

  // Plays a round out quickly: everyone mostly plays the heaviest tile that goes, doubles first.
  // Says how many points side 0 comes out ahead by.
  function rollout(view, first) {
    const { hands, stock } = guess(view);
    const five = view.kind === 'fives';
    let line = view.line;
    let turn = view.me;
    let passes = 0;
    let ahead = 0;
    let move = first;
    for (;;) {
      const hand = hands[turn];
      const sign = turn % 2 ? -1 : 1;
      if (!move) {
        let best = -1;
        for (const m of moves(line, hand)) {
          const v = pips(m.t) + (isDouble(m.t) ? 4 : 0) + rnd(6) + (five ? 3 * fives(place(line, m, five)) : 0);
          if (v > best) {
            best = v;
            move = m;
          }
        }
      }
      if (move) {
        line = place(line, move, five);
        hand.splice(hand.indexOf(move.t), 1);
        if (five) ahead += sign * fives(line);
        passes = 0;
        move = null;
        if (!hand.length) return ahead + sign * settle(hands, turn, five).points;
      } else if (stock.length) {
        hand.push(stock.pop());
        continue;
      } else if (++passes === hands.length) {
        const { winner, points } = settle(hands, null, five);
        return ahead + (winner ? -points : points);
      }
      turn = (turn + 1) % hands.length;
    }
  }

  // The computer's move, from what it can see: its own hand, the table, and what the others have shown.
  // It deals out the hidden tiles over and over, plays each deal to the end, and keeps to what does best.
  function think({ view, runs, ms }, seed) {
    dice = seed;
    const list = moves(view.line, view.hand).map(m => ({ m, n: 0, sum: 0 }));
    const sign = view.me % 2 ? -1 : 1;
    const end = now() + ms;
    let done = 0;
    if (list.length > 1)
      for (; done < runs && now() < end; done++) {
        const pick = list.reduce((a, k) => (worth(k, done) > worth(a, done) ? k : a));
        pick.n++;
        pick.sum += sign * rollout(view, pick.m);
      }
    const best = list.reduce((a, k) => (k.n > a.n ? k : a));
    return { move: best.m, runs: done, value: best.sum / (best.n || 1) };
  }
  const worth = (k, done) => (k.n ? k.sum / k.n + 14 * Math.sqrt(Math.log(done) / k.n) : 1e9);

  return {
    TILES,
    isDouble,
    has,
    pips,
    weigh,
    lay,
    extend,
    spinnerOf,
    ends,
    fives,
    moves,
    place,
    settle,
    guess,
    rollout,
    think,
    shuffle,
    reseed: seed => {
      dice = seed;
    },
  };
}

// ---- A match -------------------------------------------------------------------------------------
// A match is a set of options, the score so far, and the round being played: how the tiles were dealt
// and the moves since, from which everything else follows. Players 0 and 2 are one side, 1 and 3 the other.
export const core = dominoCore();
export const KINDS = ['draw', 'block', 'fives'];
export const TARGETS = [50, 100, 150];
export const HAND = 7;

// meta: { kind, players (2 or 4), two (two people at one keyboard), level, target }.
export function begin(meta, deck) {
  return deal({ ...meta, scores: [0, 0], round: 1, leader: null }, deck);
}

export function deal(before, deck) {
  const hands = Array.from({ length: before.players }, (_, p) => deck.slice(p * HAND, (p + 1) * HAND));
  const round = {
    ...before,
    deck,
    list: [],
    hands,
    stock: deck.slice(before.players * HAND),
    line: null,
    passes: 0,
    lacks: hands.map(() => []),
    drawn: 0,
    done: null,
    tiles: [],
    start: before.scores,
    scored: 0,
  };
  round.must = before.leader === null ? opener(hands) : null;
  round.turn = round.must === null ? before.leader : hands.findIndex(hand => hand.includes(round.must));
  round.led = round.turn;
  return round;
}

// The first round is opened with the highest double anyone holds, or else the heaviest tile.
export function opener(hands) {
  const rank = t => core.pips(t) + (core.isDouble(t) ? 100 : 0) + core.TILES[t][1] / 10;
  return hands.flat().sort((a, b) => rank(b) - rank(a))[0];
}

export const options = game => (game.done ? [] : core.moves(game.line, game.must === null ? game.hands[game.turn] : [game.must]));
// What the player whose turn it is has to do: play, draw or pass.
export const duty = game =>
  game.done ? null : options(game).length ? 'play' : game.kind !== 'block' && game.stock.length ? 'draw' : 'pass';

// Does what a move says: { t, arm }, 'draw' or 'pass'. False, with nothing changed, if it isn't allowed.
// n.scored: what the last move earned.
export function advance(game, move) {
  const need = duty(game);
  const player = game.turn;
  const hand = game.hands[player];
  if (typeof move === 'string') {
    if (move !== need) return false;
    const shown = [...new Set(game.line.arms.map(a => a.open))];
    game.scored = 0;
    game.list.push(move);
    game.lacks[player] = game.drawn ? shown : [...new Set([...game.lacks[player], ...shown])]; // a tile drawn and kept may hold a number missing before
    if (move === 'draw') {
      hand.push(game.stock.pop());
      game.drawn++;
      return true;
    }
    if (++game.passes === game.players) finishRound(game, null);
    else pass(game);
    return true;
  }
  if (!options(game).some(m => m.t === move?.t && m.arm === move.arm)) return false;
  const { t, arm } = move;
  game.line = core.place(game.line, move, game.kind === 'fives');
  game.list.push({ t, arm });
  game.tiles.push({ t, arm });
  hand.splice(hand.indexOf(t), 1);
  game.must = null;
  game.passes = 0;
  game.scored = game.kind === 'fives' ? core.fives(game.line) : 0;
  game.scores = game.scores.map((v, side) => v + (side === player % 2 ? game.scored : 0));
  if (!hand.length) finishRound(game, player);
  else pass(game);
  return true;
}

function pass(game) {
  game.turn = (game.turn + 1) % game.players;
  game.drawn = 0;
}

function finishRound(game, out) {
  const { winner, points, pair } = core.settle(game.hands, out, game.kind === 'fives');
  game.scores = game.scores.map((v, side) => v + (side === winner ? points : 0));
  game.done = { out, winner, points, pair };
}

// Who has won the match, once a round is over: the side at the target with more points. null: play on.
export function champion(game) {
  const [a, b] = game.scores;
  const most = Math.max(a, b);
  return game.done && most >= game.target && a !== b ? [a, b].indexOf(most) : null;
}

// The next round, led by whoever went out, or after a block by whoever led the last one.
export const nextRound = (game, deck) => {
  const { kind, players, two, level, target, scores, round, led, done } = game;
  return deal({ kind, players, two, level, target, scores, round: round + 1, leader: done.out ?? led }, deck);
};

// All that player p may know, which is all the computer is ever told.
export function viewOf(game, player) {
  const seen = new Set([...game.hands[player], ...game.tiles.map(m => m.t)]);
  return {
    me: player,
    kind: game.kind,
    hand: game.must === null ? game.hands[player] : [game.must],
    line: game.line,
    counts: game.hands.map(h => h.length),
    lacks: game.lacks,
    unseen: core.TILES.map((_, t) => t).filter(t => !seen.has(t)),
  };
}

// ---- Where the tiles lie -------------------------------------------------------------------------
// The table is TABLE.w by TABLE.d, a tile is 2 by 1, doubles lie across. Arms run straight until they near
// an edge or each other, then turn. Gives { t, x, z, dx, dz }: the middle of each tile, and which way it
// points from its low half to its high one.
export const TABLE = { w: 19, d: 10.5 };
export const GAP = 0.3;
export function spots(tiles, spinners) {
  const out = [];
  const tips = [];
  let line = null;
  for (const m of tiles) {
    if (!line) {
      const across = core.isDouble(m.t);
      const half = across ? 0.5 : 1;
      out.push(tile(m.t, 0, 0, across ? 0 : 1, across ? 1 : 0));
      for (const dx of [-1, 1]) tips.push({ x: dx * half, z: 0, dx, dz: 0, on: out[0] });
    } else {
      const found = spotFor(out, line, tips, m, spinners);
      out.push(found.tile);
      tips[m.arm] = found.tip;
    }
    line = core.place(line, m, spinners);
    if (line.arms.length > tips.length) {
      const on = out.find(o => o.t === core.spinnerOf(line, true));
      tips.push(...sidesOf(on));
    }
  }
  return out;
}

const tile = (t, x, z, dx, dz) => ({ t, x, z, dx, dz });
// The two short ends of a spinner, where its side arms begin; and the tile that would go straight on from an end.
export const sidesOf = on =>
  [
    [-on.dx, -on.dz],
    [on.dx, on.dz],
  ].map(([dx, dz]) => ({ x: on.x + dx, z: on.z + dz, dx, dz, on }));
export const ahead = ({ x, z, dx, dz }) => tile(null, x + dx, z + dz, dx, dz);
// Half the room a tile takes up each way.
const reach = o => [Math.abs(o.dx) + 0.5 * Math.abs(o.dz), Math.abs(o.dz) + 0.5 * Math.abs(o.dx)];
export function overlap(a, b, gap) {
  const [aw, ad] = reach(a);
  const [bw, bd] = reach(b);
  return Math.max(0, aw + bw + gap - Math.abs(a.x - b.x)) * Math.max(0, ad + bd + gap - Math.abs(a.z - b.z));
}

// The ways on from the end of an arm: straight, or turned to either side.
function waysOn(tip) {
  const { on, x, z, dx, dz } = tip;
  const ways = [{ x, z, dx, dz, turn: 0 }];
  const across = core.isDouble(on.t);
  for (const [ex, ez] of [
    [-dz, dx],
    [dz, -dx],
  ])
    ways.push({ x: across ? on.x + ex : x + (ex - dx) / 2, z: across ? on.z + ez : z + (ez - dz) / 2, dx: ex, dz: ez, turn: 1 });
  return ways;
}

const crowding = (o, others, on) => others.reduce((sum, b) => sum + (b === on ? 0 : overlap(o, b, GAP)), 0);
const outside = o => {
  const [w, d] = reach(o);
  return Math.max(0, Math.abs(o.x) + w - TABLE.w / 2) + Math.max(0, Math.abs(o.z) + d - TABLE.d / 2);
};

// The best place for a tile at the end of an arm. Touching another tile is worst, then boxing an arm in,
// then leaving the table, then turning when there is no need.
export function spotFor(out, line, tips, { t, arm }, spinners) {
  const tip = tips[arm];
  const across = core.isDouble(t);
  const spinner = core.spinnerOf(line, spinners);
  const flip = core.TILES[t][0] !== line.arms[arm].open;
  const upright = arm < 2 && tip.dz !== 0; // the two main arms run along the table, and go up or down only to turn round
  const blocks = spinner === null || arm > 1 ? [] : sidesOf(out.find(o => o.t === spinner)).map(ahead); // room kept for the spinner's side arms
  let best = null;
  for (const { x, z, dx, dz, turn } of waysOn(tip)) {
    const long = across ? 1 : 2;
    const mx = x + (dx * long) / 2;
    const mz = z + (dz * long) / 2;
    const o = across ? tile(t, mx, mz, Math.abs(dz), Math.abs(dx)) : tile(t, mx, mz, flip ? -dx : dx, flip ? -dz : dz);
    const next = { x: x + dx * long, z: z + dz * long, dx, dz, on: o };
    const all = [...out, ...blocks, o];
    const stuck = tips.reduce((sum, other, k) => {
      const end = k === arm ? next : other;
      return sum + Math.min(...waysOn(end).map(w => crowding(ahead(w), all, end.on)));
    }, 0);
    const cost = crowding(o, [...out, ...blocks], tip.on) * 1000 + stuck * 200 + outside(o) * 10 + (upright ? 1 - turn : turn);
    if (!best || cost < best.cost) best = { cost, tile: o, tip: next };
  }
  return best;
}

// ---- Saving --------------------------------------------------------------------------------------
export const pack = game => {
  const { kind, players, two, level, target, round, leader, deck, list, start } = game;
  return { kind, players, two, level, target, round, leader, deck, list, start };
};

// A saved match, played through again move by move, or null if it isn't one worth going back to.
export function restore(saved) {
  const whole = (v, from, to) => Number.isInteger(v) && v >= from && v <= to;
  if (
    !saved ||
    !KINDS.includes(saved.kind) ||
    ![2, 4].includes(saved.players) ||
    !TARGETS.includes(saved.target) ||
    !whole(saved.level, 0, 2) ||
    !whole(saved.round, 1, 999)
  )
    return null;
  if (
    !Array.isArray(saved.deck) ||
    !Array.isArray(saved.list) ||
    !Array.isArray(saved.start) ||
    saved.start.length !== 2 ||
    !saved.start.every(v => whole(v, 0, 9999))
  )
    return null;
  if (
    saved.deck.length !== 28 ||
    !core.TILES.every((_, t) => saved.deck.includes(t)) ||
    !(saved.leader === null || whole(saved.leader, 0, saved.players - 1))
  )
    return null;
  const { kind, players, level, target, round, leader, deck, start } = saved;
  const game = deal({ kind, players, two: players === 2 && saved.two ? 1 : 0, level, target, round, leader, scores: start }, deck);
  return saved.list.every(move => advance(game, move)) ? game : null;
}
