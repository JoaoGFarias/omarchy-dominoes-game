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
| `mixer.js` | Volumes, the sound of places and of things that are knocked on. Works without a page |
| `instruments.js` | Tones that glide, air, voices without words, and places made before they are heard. Works without a page. Only for games that include it; this one doesn't |
| `base.js` | The 3D renderer and camera, theme colours, saves, language, keys, gamepad, pointer and sound |
| `aid.js` | Options, the controls screen, screen readers, and what happens when something breaks |
| `effects.js` | Glow, music, surroundings, knocks and slow motion |
| `loop.js` | Screens, rounds and the loop: keys, then the game's steps, then the picture |
| `log.js`, `words.js` | The log, and the texts every game shares |

## The computer player

`dominoCore` is self-contained. The page hands its own text to a worker, so the computer thinks off the main thread. So it must not use anything outside itself. It gets only `viewOf(match, player)`, never the other hands. Its randomness comes from a seed.

## Sound

Everything is made by code while it plays. Nothing that matters is told by sound alone.

**The way of a sound.** Each kind (`effects`, `surroundings`, `voices`, `music`) has an input with its own volume. They meet in a compressor, which keeps many sounds at once together. Then comes a curve that leaves everything below 0.8 as it is and bends what is louder, so that nothing passes 1 and crackles. Last comes the volume of everything. At full volume a sound is the same as before there were volumes; `test-browser/7-sound.js` compares the two sample by sample.

**Volumes** are steps from 0 (off) to 5. The gain is (step / 5)², since ears hear that as even. They are saved as `volumes`. `muted` is as it always was.

What a game writes:

| Name | What it does |
| --- | --- |
| `SOUND_KINDS` | The kinds this game has, and the step each starts at: `{ effects: 5, surroundings: 5, music: 5 }`. Only these show in the options. Left out, it is effects and music |
| `SOUND_SAMPLES` | What is played when a volume is changed, by kind. Left out, a sample of the frame's own |
| `sound(…, kind)`, `noise(…, kind)` | As before; the last argument is the kind, effects if left out |
| `speakers(kind, context)` | The node where a game's own audio nodes connect. A second audio context gets volumes and the curve, but no compressor |
| `ambience(name, layers, on)` | The sound of a place. Call it from `draw()`. It goes over when the name changes, and fades with pause, round end, `M` and a hidden window |
| `knockOn(body, { volume, pitch, pan, wait, kind })` | A knock on one of `BODIES` in `mixer.js`, or on a thing described the same way |
| `setMuted(on)`, `setVolume(kind, step)` | For a game with controls of its own |

Here `SOUND_KINDS`, the candles (`CANDLES`) and the sounds of the tiles stand in `src/game.js` under "Sound".

**To judge them:** `npm run build && node measure/page.mjs` makes `sounds.html`, a page with a play button for every sound, its picture and its numbers. `npm run sounds` also prints the numbers, and fails if a sound clips or is silent, or after four minutes, with what it was waiting for. The sounds are listed in `measure/list.js`. For another game, copy `measure/` and write its own list. With a `REAL_ROUND` in it, a real round plays itself and the page shows its busiest moment. The numbers can't say whether a sound is good: that takes ears.

## State and saves

A match is the options, the score, the deal and the list of moves. `restore` plays the list again, and refuses a save that does not fit the rules.

Saves are in the browser's storage under `omarchy-game:dominoes:`. `state` is the match, removed when it ends. `options` holds the title choices and `tally` the wins and losses. The shared frame keeps language, comfort, sound, volumes, keys and a log.

## Adding a variant

Add it to `KINDS`, give it its rules in `rules.js`, a button in `page.html` and texts in six languages.

## Tests

- `npm test`: checks that `index.html` is up to date, then unit tests. Some results are compared with recordings; `npm run record` makes new ones.
- `npm run coverage`: 100% of lines, branches and functions of `rules.js` and four shared files.
- `npm run mutation`: fails if a change to them goes unnoticed. Needs Node 24 or newer.
- `npm run browser`: plays matches in a headless browser. Needs `playwright-cli`.

## Known limits

- The translations were made by an AI and no native speaker has checked them.
- Screen reader support has been checked only by automated tests.
- Hard thinks against a clock, so its strength depends on the computer's speed.
