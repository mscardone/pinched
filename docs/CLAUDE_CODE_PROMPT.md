# Prompt for Claude Code

Start a cloud session on `mscardone/pinched` and paste everything below the line.

---

Build version 1 of Pinched, a bedside web app that shows patients how a lumbar disc herniates and why the leg hurts.

Read `docs/BUILD_BRIEF.md` and `docs/SCENE_BRIEF.md` in full before you write any code. They are the specification, and the clinical limits in them are firm. For style and structure, use my existing app as the reference: clone https://github.com/mscardone/beatmap into a folder outside this repository and read its `index.html`. Do not change that repository or any other.

Do the whole job in one session, following the order in section 7 of the build brief, with a commit for each step. Do not stop to ask me between steps. If something is unclear, take the most sensible reading, carry on, and list the choice in the pull request.

Three things matter most:

1. All artwork and motion stay in `scene.js` and follow the scene contract exactly. ChatGPT Astra will replace that one file later, and nothing else should need to change when it does. Keep your version plain, but make the anatomy and the movement correct.
2. The motion must be right at every level, posture and load. Open the app in a real browser with Playwright, take screenshots, look at them, and fix what looks wrong. Passing tests are not enough.
3. The patient text must stay within section 6 of the build brief. Use no em dashes, write complete sentences, and never begin a sentence with "And".

When every item in section 8 is true, open one pull request against `main`. In it, give me a short summary, the screenshots, the choices you made, any clinical sentence I need to check, and anything that is not finished. Do not merge it.
