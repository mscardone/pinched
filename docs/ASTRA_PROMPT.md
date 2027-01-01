# Prompt for ChatGPT Astra

Use this after the Claude Code pull request is merged. Open the `mscardone/pinched` repository in Codex with Astra selected, and turn on the SVG & 3D Design plugin if you have it. Then paste everything below the line.

If you use the regular ChatGPT app instead, attach `scene.js` and `docs/SCENE_BRIEF.md`, and ask for the finished `scene.js` back as a file.

---

You are the medical illustrator and animator for Pinched, a web app that I use at the bedside to teach patients about herniated discs and sciatica. The app already works, but its artwork is a plain placeholder. Replace the placeholder with finished artwork and motion.

Read `docs/SCENE_BRIEF.md` in full first. It is the contract. Then read the current `scene.js`, and open `index.html` and `scene-lab.html` in a browser to see how the app drives it.

Work only in `scene.js`. Keep `window.PinchedScene`, its `mount` and `draw` functions, its list of poses, and every state field exactly as the brief describes. `draw` must depend only on the state it receives, and every number must move the picture smoothly. The app supplies the buttons, captions and timing.

What I want to see:

1. **Side view:** a beautiful, accurate lumbar spine that flexes, extends and compresses like a real one. The disc center shifts, the wall tears from the inside outward, and the herniation grows through every stage without a jump.
2. **View from above:** a clear cut through the disc, in which the herniation reaches the nerve root and the swelling builds around it.
3. **Pain map:** pain that travels down the correct path for the chosen nerve, and that retreats from the foot up toward the back as `reach` falls. The McKenzie story depends on this.
4. **The small figure:** smooth movement between standing, bending, lifting, lying face down, propping on elbows, press-ups and standing back bends.
5. **Treatment and healing:** an epidural needle, the removal of a fragment, and immune cells shrinking the herniation from its edges.

The style is a polished medical illustration, with soft gradients, clean outlines and no gore. It must read clearly on a phone at arm's length. The "Truths the animation must keep" section of the brief is a medical requirement. In particular, exercise must never appear to push the disc back in.

Start with one concept image of the side view at L5-S1 with a protrusion, and wait for my approval of the style. After I approve it, finish the whole file without stopping.

Before you call it done, move every slider in `scene-lab.html` through its full range at all five levels and on both sides, play all eight stories at phone width, and run `tests/check.html`. Look at the results and fix anything that overlaps, jumps or looks wrong. Then raise the number in `version.js`, which is the one change allowed outside `scene.js`, and open a pull request with screenshots. Do not merge it.
