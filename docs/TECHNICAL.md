# How it is built

`npm run build` puts the parts named in `src/page.html` together into one `index.html`, without `import` lines and the word `export`. The page loads three.js from the folder above. All names share one scope, and the build fails if two parts use the same one.

## The parts

| File | What it does |
| --- | --- |
| `src/rules.js` | The rules, the computer player, a match, where tiles lie on the table, saving |
| `src/table.js` | The table and candles in 3D, the computer's thread, scene steps, the title, giving up, the end of a match |
| `src/game.js` | The tiles in 3D, input, turns, hints and the panels of dominoes |
| `src/words.js` | All texts of this game |
| `src/page.html` | The page and its styles |

`rules.js` draws nothing and is tested.

## The shared frame

`src/shared/` holds what the Game Vibes games by this author have in common.

| File | What it does |
| --- | --- |
| `kit.js` | What can be tested without a page: picking the language, joining sentences, colour contrast, the log book, lowering sharpness on a slow computer, lines for a screen reader, the gamepad |
| `binds.js` | Changing keys and gamepad buttons |
| `base.js` | The 3D renderer and camera, theme colours, saves, language, keys, gamepad, pointer and sound |
| `aid.js` | Options, the controls screen, screen readers, and what happens when something breaks |
| `effects.js` | Glow, music and slow motion |
| `loop.js` | Screens, rounds and the loop: keys, then the game's steps, then the picture |
| `log.js`, `words.js` | The log, and the texts every game shares |

## The computer player

`dominoCore` is self-contained. The page hands its own text to a worker, so the computer thinks off the main thread. So it must not use anything outside itself. It gets only `viewOf(match, player)`, never the other hands. Its randomness comes from a seed.

## State and saves

A match is the options, the score, the deal and the list of moves. `restore` plays the list again, and refuses a save that does not fit the rules.

Saves are in the browser's storage under `omarchy-game:dominoes:`. `state` is the match, removed when it ends. `options` holds the title choices and `tally` the wins and losses. The shared frame keeps language, comfort, sound, keys and a log.

## Adding a variant

Add it to `KINDS`, give it its rules in `rules.js`, a button in `page.html` and texts in six languages.

## Tests

- `npm test`: checks that `index.html` is up to date, then unit tests. Some results are compared with recordings; `npm run record` makes new ones.
- `npm run coverage`: 100% of lines, branches and functions of `rules.js` and two shared files.
- `npm run mutation`: fails if a change to them goes unnoticed. Needs Node 24 or newer.
- `npm run browser`: plays matches in a headless browser. Needs `playwright-cli`.

## Known limits

- The translations were made by an AI and no native speaker has checked them.
- Screen reader support has been checked only by automated tests.
- Hard thinks against a clock, so its strength depends on the computer's speed.
