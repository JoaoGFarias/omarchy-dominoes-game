// Every sound of this game, for the page that page.mjs makes. Runs inside the game's page: see render.js.
const forgetSounds = () => {};
const before = (noises, tones) => () => {
  for (const given of noises) noise(...given);
  for (const given of tones) sound(...given);
};

const held = () => tiles.slice(0, 9).map((_, t) => t);
const SOUND_LIST = [
  { name: 'Tile laid', says: '2-3, in the middle', play: () => clack(8, 1) },
  { name: 'Tile laid', says: '1-6, far left', play: () => clack(22, 1, -12) },
  { name: 'Double laid', says: '6-6', play: () => clack(27, 1.25) },
  {
    name: 'Before: tile laid',
    says: 'Version 1.1.0, every tile the same',
    play: before(
      [
        [0.045, 0.34, 2300],
        [0.09, 0.2, 520],
      ],
      [[185, 0.06, 'triangle', 120, 0.17]],
    ),
  },
  { name: 'Last tile of a hand', says: 'Slammed down; the others jump', play: () => clack(8, 1, 3, true) },
  { name: 'Hands turned over', says: 'The round is over', play: () => unfold(held()) },
  { name: 'Pass', says: 'Two knocks on the table', play: () => rap(0) },
  { name: 'Tile drawn', says: 'From the stock on the right', play: () => pull(0) },
  { name: 'Before: tile drawn', says: 'Version 1.1.0', play: before([[0.12, 0.1, 1700]], []) },
  { name: 'Tiles stirred', says: 'A new round', play: () => stir(0.75, 1) },
  { name: 'Before: tiles stirred', says: 'Version 1.1.0', play: before([[0.5, 0.18, 1500]], []) },
  { name: 'Tiles pushed together', says: 'Somebody gives up', play: () => stir(0.5, 0.7) },
  { name: 'Another tile chosen', says: 'With the keys', play: () => touch(0.06) },
  { name: 'Fits nowhere', play: () => sound(150, 0.09, 'triangle', 110, 0.12) },
  { name: 'Hint', play: () => sound(880, 0.1, 'triangle', 990, 0.1) },
  {
    name: 'Points',
    says: 'All Fives',
    play: () => [659, 880, 1175].forEach((f, i) => setTimeout(() => sound(f, 0.14, 'triangle', f, 0.11), i * 60)),
  },
  { name: 'Round won', play: () => sound(523, 0.3, 'triangle', 784, 0.13) },
  { name: 'Round lost', play: () => sound(262, 0.3, 'triangle', 220, 0.13) },
  {
    name: 'Round blocked',
    says: 'Nobody could go on',
    play: () => [392, 370].forEach((f, i) => sound(f, 0.45, 'triangle', f, 0.08 + i * 0.01)),
  },
  { name: 'Match won', play: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound(f, 0.3, 'triangle', f, 0.13), i * 110)) },
  { name: 'Match lost', play: () => sound(330, 0.5, 'triangle', 220, 0.14) },
  { name: 'Room with candles', says: 'Surroundings, all the time', each: () => ambience('candles', CANDLES), seconds: 12 },
  { name: 'Music', each: () => music(98, [0, 2, 3, 5, 7, 9, 10], false, true), seconds: 14 },
  {
    name: 'Music and room together',
    each: () => {
      ambience('candles', CANDLES);
      music(98, [0, 2, 3, 5, 7, 9, 10], false, true);
    },
    seconds: 14,
  },
];
