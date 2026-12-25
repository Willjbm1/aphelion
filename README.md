# Aphelion

A browser trivia game. Name something that fits the prompt: the less obvious your answer, the farther your probe travels from Earth. Five prompts a round, 30 seconds each.

It is a static site with no build step. GitHub Pages serves the files as they are.

## Changing the prompts

Everything is in `data/answers.json`:

- `prompts`: each has a `prompt`, a `hint`, and a list of `answers`. An answer has a `rarity` from 1 (obvious) to 100 (least obvious), which is also its points, and optional `aliases`.
- `decoys`: lists of real but wrong answers, so that typo matching doesn't turn Gambia into Zambia. Each prompt names the list it uses.

Rarity scores are hand-set estimates, relative to the other answers for the same prompt. They are not survey results.

## Typos

Answers ignore case, accents and punctuation. Words of 4 to 7 letters may be one slip off, longer ones two. Shorter words must be exact.

## Running it locally

Browsers block the JSON file when `index.html` is opened directly, so use any local web server, for example `npx serve`.

## Files

- `js/game.js`: rounds, timer and screens
- `js/match.js`: answer matching
- `js/scene.js`: the drawn sky, planets and probe
