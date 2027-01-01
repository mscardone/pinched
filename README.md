# Pinched

**Back and leg pain explained.** Pinched is an animated, plain-language guide to a herniated disc in the lower back, built as a bedside teaching tool for patients.

Live site: https://projects.scottcardone.com/pinched/

## What it does

- Three linked views show the same moment: a side view of the lower spine, a view of one disc from above, and a pain map of the legs.
- Eight stories play in short captioned steps: a healthy disc, how a disc herniates, why the leg hurts, McKenzie exercises, calming the nerve, how it heals, moving again, and when surgery helps.
- Explore mode has sliders for posture and load, a picker for the stage of the herniation, and quick buttons for standing, sitting, lifting and lying flat. It shows a typical pattern, and it says so on screen.
- A level picker covers L1-L2 to L5-S1 on the left or the right. Each level lights its own nerve root and pain path.
- The Get help now button is always visible. It lists the warning signs that need care quickly.
- Play, pause, step, scrub, half speed and quarter speed let a physician walk a patient through each story.
- Links open a story or a level directly, for example `#story-3` or `#level-L4-L5`.
- The app works offline after the first visit, and it can be installed on a phone or a tablet.
- With reduced motion turned on, stories advance one still step at a time and nothing pulses.

The app teaches. It never diagnoses, scores symptoms, stores answers or gives a medicine dose.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, styles and patient text |
| `app.js` | State, clock, controls and the story player |
| `stories.js` | The eight stories as data: steps, captions and target values |
| `levels.js` | The five lumbar levels as data |
| `scene.js` | All artwork and motion |
| `scene-lab.html` | A test page with one slider for each state value. The app does not link to it. |
| `tests/check.html` | Contract checks that run in the browser and print pass or fail |
| `version.js`, `sw.js` | The version number and offline support |
| `site.webmanifest`, `favicon.*`, `apple-touch-icon.png`, `icon-maskable-512.png` | App icons and install details |
| `brand/` | The Pinched symbol, the Cardone Medical lockup, and Nunito Bold with its license |
| `docs/` | The build brief, the scene brief, the prompts and the screenshots |

There is no build step, and there are no outside libraries, analytics or network calls. All paths are relative, because the app lives in a subfolder.

## How the pieces fit

`app.js` owns one plain state object and passes it to `PinchedScene.draw(state)` on every frame. `scene.js` draws the three views from that object and nothing else. The contract between them is `docs/SCENE_BRIEF.md`.

`scene.js` is a placeholder that ChatGPT Astra will replace with finished artwork. No other file draws anatomy, so no other file should need to change when that happens. `tests/check.html` tests the contract, not the placeholder, so it stays valid for the new file.

## Editing the content

- The topic cards and the Get help now panel are in `index.html`.
- The story captions are in `stories.js`. A caption has one or two sentences.
- The level text is in `levels.js`.
- Section 6 of `docs/BUILD_BRIEF.md` sets the clinical limits. Dr. Cardone reviews every word before patients see it.
- Text uses complete sentences and no em dashes, and no sentence begins with "And". `tests/check.html` checks these rules.

## Checking a change

Serve the folder with any static file server, then open these two pages:

- `tests/check.html` runs the contract checks and the writing checks. Every line should read PASS.
- `scene-lab.html` has one slider for each state value. Move each slider through its full range and watch the three views.

Both pages also open from disk, but two checks that read files are skipped there.

## Releasing

Raise the number in `version.js` with every release. The service worker names its cache `pinched-` plus that number, so installed copies update. On activation it deletes only caches whose names begin with `pinched-`, because other apps share the web address.

The site is served by GitHub Pages from the root of `main`. Work happens on a branch and arrives by pull request.

## Disclaimer

Pinched is a simplified illustration for education. It is not a diagnostic tool, and it does not replace the advice of a physician.

© 2027 Cardone Medical Consulting, LLC. Code is released under the MIT License (see `LICENSE`). Text and graphics may be reused for patient education with attribution.
