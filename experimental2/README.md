# Deep Elements · Second Experimental Edition

Built on the edition in `../experimental`, which stays as it was. New here:

- **Eight kinds of cavern.** Every mission has its own earth, stone, plants and
  light, with the title painting deep behind the tunnels (`scenery.js`, `atmosphere.js`).
- **Gems with a meaning.** Their shape tells a metal, another solid, a gas or a liquid
  at room temperature.
- **Ore, chains and the Gold Rush.** Glittering earth pays points and fills the cart;
  a full cart doubles everything for eight seconds. Quick finds, crushed creatures and
  narrow escapes keep a chain going (`rewards.js`).
- **Crystal pockets.** Three in every mission, one in every endless mine. Their 30
  minerals stay in the Mineral Cabinet on the title screen (`treasure.js`).

Open [index.html](index.html) in this folder to play offline. The copy has its own
levels, editor, artwork, audio and tests. No build or installation is required.

The title screen accepts the up and down arrows and Enter, as well as clicks
and taps. Edit the miner name at the top left. The settings button opens
sound and effects controls, credits, sources and the teacher’s guide.

Complete the first tutorial and the Tutorial button will let you continue to
the next lesson or replay a completed one. Completed lessons, high scores,
mission progress and preferences use separate browser storage keys starting
with `deepElementsExperimental2_`. Storage must be available for these to
survive a reload. The field notebook still lasts for one session.

[Watch a short, silent gameplay clip](action-preview.mp4) from the first lesson.
Hold a direction to ease into a run. A quick turn during a step takes effect
at the next tile. Digging, wading, pushing and collecting each have their own
effects. Select **Settings → Effects** to reduce motion.

The experimental interface is in `menu.js` and `cavern.css`. The title is
drawn in `title.svg`. See [ART.md](ART.md) for the new artwork and prompt.

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24346235.svg)](https://doi.org/10.5281/zenodo.24346235)

A browser mining puzzle game about the periodic table and the supply chains behind
everyday technology. Dig, dodge cave creatures and falling boulders, and collect the real
elements inside a smartphone, a wind turbine or an MRI scanner - each one comes with a
sourced fact about what it does and where it really comes from.

> The facts are real. The mining is a game.

## Play

The [published original](https://nockemann-lab.github.io/deep-elements/) is separate from this local experiment.

To run it from a copy, there is no build step. Either:

- open `index.html` directly in a browser, or
- serve the folder and open it over HTTP:

  ```sh
  python3 -m http.server 8765
  # then visit http://localhost:8765
  ```

Controls: arrow keys or WASD to move and dig, `1`–`5` to use a tool, `P` to pause, `R` to
restart. On a touch screen, push the joystick to take one step (keep it pushed to keep
walking), and tap a tool to use it. The 🔍 button zooms; the pause menu can move the
joystick to the left-hand side.

## Modes

| Mode | What it is |
|---|---|
| Tutorial | Six guided lessons: every block, tool, machine and creature is met as a small task that has to be solved to get on |
| Critical Missions | 31 hand-built missions at real mines on a zoomable world map |
| Endless Depths | Procedural mines with a push-your-luck periodic-table collection |
| Element Runs | Three timed caverns built on the periodic table: a sprint over the first twenty elements, and two routes through all 94 elements found in nature |
| Shared levels | Paste a level made in the level editor (its **Copy JSON** button) into *Play a shared level* |

Everything collected is kept in the **Field notebook** on the main menu. It starts empty
each time the game is opened, so it always matches what has been found in that sitting.

## Project layout

- `index.html`, `style.css` - page shell and styling
- `config.js`, `data.js` - constants; element encyclopedia, device recipes, glossary
- `state.js`, `level-sets.js`, `level-gen.js` - game state, level loading, building a level
- `game.js`, `input.js`, `physics.js`, `enemies.js`, `machines.js` - rules, controls, gravity and fluids, creatures, machinery
- `render*.js` - drawing; `ui.js`, `mission-map.js`, `shared-level.js`, `sound.js` - interface and audio
- `Levels/`, `Tutorials/`, `ElementRun/` - level files (JSON) with a `manifest.json` each
- `levels-inline.js`, `docs-inline.js` - **generated** bundles, so the game also runs from `file://`
- `Level Editor.html` - level editor with solvability validation and a live preview
- `tests/` - smoke tests

`ARCHITECTURE.md` explains how the pieces fit together.

## Tests

```sh
tests/run.sh
```

Runs the game in headless Chrome and checks that every level starts and that the main
rules still hold. Set `CHROME=/path/to/chrome` if Chrome is not found.

```sh
tests/typecheck.sh
```

Type-checks the scripts (needs Node). It reports misspelt state fields and tile names,
wrong argument counts and misuse of page elements. Nothing is built, and VS Code shows
the same warnings as you type.

## Editing levels

Levels are plain JSON; the format is documented in `Tutorials/_SPEC.md`.

In the level editor, **Load JSON** opens a level file and **Save JSON** writes it back to
the same file under the same name (in Chrome or Edge directly; other browsers download
it under that name). A new level is saved under a name you choose. Each folder's
`manifest.json` lists which files the game loads, in order: a renamed or added level must
be listed there too. Lessons' hint banners are placed and edited with the editor's **Hint** tool.

After changing any level file, regenerate the bundle, or the game will keep loading the
old version:

```sh
node generate-levels-inline.js
```

The sources, teacher's guide and credits open inside the game. After editing any of
those three Markdown files, regenerate their bundle the same way:

```sh
node generate-docs-inline.js
```

Validate a level's structure and solvability with:

```sh
node Tutorials/_validate.js Levels/01_Circuit_Board.json
```

## Documentation

- `TEACHERS_GUIDE.md` - learning objectives, a lesson plan and a game-versus-reality table
- `ANSWER_KEY.md` - every quiz question with its answer, written from the level files by `generate-answer-key.js`
- `SOURCES.md` - references for the facts, mines and device recipes
- `CREDITS.md` - asset provenance and licences
- `LICENSE`, `LICENSE-CONTENT.md` - the licences in full

Found a factual error? It is treated as a bug - please open an issue.

## Licence

- **Code:** MIT - see `LICENSE`.
- **Educational content** (levels, element facts, quiz questions, the teacher's guide and
  sources): CC BY-NC-SA 4.0 - see `LICENSE-CONTENT.md`. Use it, adapt it and translate it
  for teaching and any other non-commercial purpose; give credit and share what you make
  under the same licence. Commercial use needs the author's permission.
- **Music** is used under a licence personal to the author and is not relicensed; the
  AI-generated images, the NASA world map and the fonts have their own terms. Details are
  in `LICENSE-CONTENT.md` and `CREDITS.md`.

## Website and DOI

- Website: https://nockemann-lab.github.io/deep-elements/ (GitHub Pages, from the `main` branch)
- Source: https://github.com/nockemann-lab/deep-elements
- DOI: https://doi.org/10.5281/zenodo.24346235 (Zenodo). This "concept" DOI always points
  to the latest version; each GitHub release is archived by Zenodo automatically and also
  gets its own version DOI (v1.0.0: 10.5281/zenodo.24346236; v1.1.0:
  10.5281/zenodo.24446032). The record's metadata comes
  from `.zenodo.json` (which Zenodo reads in preference to `CITATION.cff`).
- For a new version: update `version` and `date-released` in `CITATION.cff` and `version`
  in `.zenodo.json`, then create a GitHub release with a new tag (e.g. `v1.1.0`).

## How to cite

> Nockemann, P. (2026). *Deep Elements: A Mining Puzzle Game about the Periodic Table and
> Critical Raw Materials* (Version 1.1.0) [Computer software]. Zenodo.
> https://doi.org/10.5281/zenodo.24346235

Author: Peter Nockemann, Queen's University Belfast
([ORCID 0000-0001-9864-9702](https://orcid.org/0000-0001-9864-9702)) - p.nockemann@qub.ac.uk

GitHub's "Cite this repository" button gives the same reference in APA and BibTeX form; it
is generated from `CITATION.cff`.

