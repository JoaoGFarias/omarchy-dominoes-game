import { core } from '../src/rules.js';

// Tiles by their halves: T('6-4').
export const T = name => {
  const [a, b] = name
    .split('-')
    .map(Number)
    .sort((x, y) => x - y);
  return core.TILES.findIndex(([x, y]) => x === a && y === b);
};

export const names = list => list.map(t => core.TILES[t].join('-'));
// A deck that deals the hands given, then the stock in the order it will be drawn.
export function deckOf(hands, stock = []) {
  const dealt = hands.map(hand => hand.split(' ').map(T));
  const drawn = stock.map(T);
  const used = new Set([...dealt.flat(), ...drawn]);
  const rest = core.TILES.map((_, t) => t).filter(t => !used.has(t));
  for (const hand of dealt) while (hand.length < 7) hand.push(rest.shift());
  return [...dealt.flat(), ...rest, ...drawn.reverse()];
}

// A clock that moves on by `tick` milliseconds each time it is read.
export const ticking = tick => {
  let t = 0;
  return () => (t += tick);
};

export function shuffled(seed) {
  core.reseed(seed);
  return core.shuffle([...core.TILES.keys()]);
}
