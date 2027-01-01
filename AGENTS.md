# Pinched: notes for coding agents

This is a bedside teaching web app about back and leg pain, by M. Scott Cardone, MD. GitHub Pages serves it from `main` at https://projects.scottcardone.com/pinched/.

- `docs/BUILD_BRIEF.md` is the specification for the app. Its section 6 sets the clinical limits.
- `docs/SCENE_BRIEF.md` is the contract for `scene.js`, which holds all artwork and motion.
- The app is plain HTML, CSS and JavaScript, with no build step, outside libraries, analytics or network calls.
- All paths are relative, because the app lives in a subfolder.
- Raise the number in `version.js` with every release, so that installed copies update.
- Text uses complete sentences and no em dashes, and no sentence begins with "And".
- Work on a branch and open a pull request. Dr. Cardone merges.
