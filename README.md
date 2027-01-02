# Dominoes

Dominoes for [Omarchy](https://omarchy.org) Game Vibes: against the computer, in pairs, or with a friend at the same keyboard.

![A round of All Fives in pairs](screenshot.png)

- Three games: Draw, Block, and All Fives, where open ends that add up to a multiple of five score at once.
- Three levels. The computer sees only its own tiles; it works out the rest from what is on the table and from who had to pass.
- Two people can share the keyboard. Hands stay hidden until the next player is ready.
- Matches to 50, 100 or 150 points, with a saved game that waits for you.

The [story](docs/STORY.md) and the [walkthrough](docs/WALKTHROUGH.md) give everything away. [TECHNICAL.md](docs/TECHNICAL.md) says how it is built.

**[Play in the browser](https://lantern-row-games.github.io/dominoes/)**, with nothing to install. It needs a keyboard, a mouse or a gamepad.

## Install

```bash
omarchy games vibes install https://github.com/lantern-row-games/omarchy-dominoes-game.git
```

It then appears in Game Vibes as **Dominoes**. To remove it: `omarchy games vibes remove dominoes`.

## Play

| Key | What it does |
| --- | --- |
| Arrows or WASD | Choose a tile, or an end of the chain |
| Space | Play the tile |
| C | Draw a tile |
| H | Suggest a tile |
| X | Choose another tile |
| G | Give up, when paused (press twice) |
| I | Read out where things stand |
| O | Options, when paused or on the title |
| Esc or P | Pause, resume, or go back to the list |
| M | Sound on or off. The volumes are in the options |

Every key and every gamepad button can be changed, in the options (`O`) under Controls: two keys and one button for each action. If something else already had the key, the two swap. Button names follow the gamepad: PlayStation, Xbox, Nintendo, or numbers for any other. `Esc` always pauses.

With a gamepad, the stick or the cross stands for the arrows. A plays, B chooses another tile, X suggests, Y draws, the left trigger reads out, Start pauses. On the title, pause, end and options screens the stick or the cross goes from button to button, A presses and B goes back.

The mouse works too: click a tile, then the end it should go to.

One HTML file drawn with three.js, with nothing to download. It follows your Omarchy theme.

## Rules

- Each player holds seven tiles. In the first round the highest double leads; after that, whoever went out.
- If you can't play, you draw until you can (Draw, All Fives) or pass (Block, and in pairs, where every tile is dealt).
- Going out scores the pips the other side still holds. If nobody can play, the side with fewer pips scores the difference.
- In All Fives the first double is the spinner: once both its long sides are covered, its short ends can be played on too.

## For everyone

- English, Portuguese, Spanish, French, German and Chinese (Simplified). It follows your system, or choose in the options. The translations were made by an AI and no native speaker has checked them yet, so corrections are welcome.
- Playable by keyboard alone, with a gamepad, or with a mouse. The table, your tiles and the results are also there for screen readers, though this has been checked only by automated tests so far.
- Options (O) for less movement and no glow. Less movement is the default if your system asks for it. Text colours are adjusted where a theme would make them hard to read.
- If something goes wrong, the options have a log to look at or save. It stays on your computer, and leaves out file paths.

## Working on it

Change the parts in `src/`, then run `npm run build` to put them together into `index.html`. There is nothing to install.

- `npm test` runs the unit tests and checks that `index.html` is up to date.
- `npm run coverage` and `npm run mutation` hold the rules and the computer player in `src/rules.js`, and what all these games share in `src/shared/kit.js`, to 100% coverage and a 100% mutation score.
- All texts are in `src/words.js` and `src/shared/words.js`, one block for each language.
- `npm run browser` plays whole matches in a headless browser.

## Notes

It makes no network requests. Built with Claude Code.

Help is welcome, also without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
