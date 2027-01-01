# Pinched: scene brief

This is the contract for `scene.js`. Claude Code builds a plain version of the file first. ChatGPT Astra then replaces it with the finished artwork and motion, using `docs/ASTRA_PROMPT.md`.

## What the scene is

One JavaScript file draws three linked SVG views from a set of numbers. It contains all the artwork and all the motion. It contains no buttons, no captions and no story timing, because the app supplies those.

## The contract

`scene.js` is a classic script that defines one global object:

```js
window.PinchedScene = {
  version: "1.0.0",
  mount(els) {},   // els = { side, axial, map }: three empty <svg> elements
  draw(state) {},  // draws one moment; called on every animation frame
  poses: ["stand","sit","bend","lift","hinge","walk","supine",
          "prone","elbows","pressup","backbend"]
};
```

Rules for `draw(state)`:

1. The same state always gives the same picture. Do not use `Math.random()`, the system clock, or memory of earlier frames.
2. All number fields are continuous. A small change in a number makes a small change in the picture, with no jumps, including between herniation stages.
3. `mount` creates the elements once. `draw` only changes attributes, so that it stays smooth at 60 frames per second on a phone.
4. Do not start timers or animation loops. Pulses come from `state.t`, which stops when the app is paused.
5. Do not load images, fonts, libraries or anything from the network. Do not use SMIL animation or CSS animation.
6. A missing field takes its default. A number outside its range is clamped.

### State fields

| Field | Range and default | What the scene shows |
| --- | --- | --- |
| `level` | `"L1-L2"`, `"L2-L3"`, `"L3-L4"`, `"L4-L5"`, `"L5-S1"` (default) | Which disc is affected, which root is lit, which pain path is used |
| `side` | `"L"` or `"R"` (default) | The patient's side |
| `flex` | -1 to 1, default 0 | -1 is extension, 1 is flexion |
| `load` | 0 to 1, default 0.3 | Discs flatten slightly and widen; soft arrows show the weight |
| `tear` | 0 to 1, default 0 | Small tears grow outward through the rings of the annulus |
| `hern` | 0 to 4, default 0 | 0 none, 1 bulge, 2 protrusion, 3 extrusion, 4 sequestration |
| `swell` | 0 to 1, default 0 | Reddened, swollen tissue around the nerve root |
| `pain` | 0 to 1, default 0 | Brightness and pulse strength along the nerve and on the map |
| `reach` | 0 to 1, default 0 | How far along the pain path the pain extends; 0 is the low back only |
| `pose` | One of `poses`, default `"stand"` | The small whole-body figure |
| `poseMix` | `{from, to, k}` or null | A blend between two poses, with `k` from 0 to 1 |
| `cells` | 0 to 1, default 0 | Immune cells gathered around the herniated piece |
| `tool` | `"none"`, `"injection"`, `"surgery"` | Needle near the root, or a small instrument at the fragment |
| `toolK` | 0 to 1, default 0 | Progress of that tool |
| `labels` | `"full"`, `"few"`, `"none"` | How many anatomy labels appear |
| `t` | seconds | Clock for pulses |
| `reduced` | boolean, default false | No pulsing; show the pain as a steady shape |
| `canal`, `height`, `slip`, `zone` | defaults 0, 1, 0, `"paracentral"` | Reserved for version 2. Accept them, and draw the defaults correctly. |

## The three views

### Side view, `viewBox="0 0 400 520"`

- It is a midline cut from T12 to the sacrum, with the front of the body on the left.
- Show the vertebral bodies, discs with a ringed wall and a soft center, the spinal canal with the nerve sac, the spinous processes and facet outlines, and the nerve roots leaving through their openings.
- The spinal cord ends near L1-L2. Below that, draw separate nerve strands (the cauda equina), not a solid cord.
- At `flex` 0 the lumbar spine curves gently inward. Each joint shares the motion, with more at L4-L5 and L5-S1.
- In flexion, the front of each disc narrows and the back opens. In extension, the reverse happens.
- The soft center of a healthy disc shifts slightly, a few percent of the disc's depth: backward in flexion and forward in extension.
- The herniation is the hero. Ease the camera toward the chosen level as `hern` rises from 0 to 1, and keep the neighboring vertebrae visible.
- A small whole-body figure in a corner shows `pose`, with the same bend as the spine.

### View from above, `viewBox="0 0 400 400"`

- It is a cut through the affected disc, with the front of the body at the top. The viewer looks down from above, so the patient's right is on the right of the picture. This matches the back view on the pain map and is the reverse of a CT or MRI. Mark "Right" and "Left" so that nobody is confused.
- Show the ringed annulus, the soft center, the nerve sac, the two nerve roots, the facet joints and the lamina.
- The herniation goes backward and to the chosen side, just beside the midline, and meets the root that is passing down to the next opening.
- Show the stages faithfully:
  - **Bulge:** the edge widens broadly and the wall stays whole.
  - **Protrusion:** the base is wider than the part that sticks out, and the outer wall still holds.
  - **Extrusion:** the center breaks through, and the part outside is wider than its neck.
  - **Sequestration:** a piece has separated and sits apart from the disc.

### Pain map, `viewBox="0 0 220 460"`

- Draw a simple, neutral adult figure from the waist down. Show the front and the back side by side, so that every path can be seen. The patient's right leg is on the left in the front view and on the right in the back view. Label both.
- Pain starts in the low back and spreads along the path as `reach` rises. When `reach` falls, the pain retreats from the foot upward. This is the most important motion in the exercise story.

| Level | Root | Path |
| --- | --- | --- |
| L1-L2 | L2 | Groin and upper front thigh |
| L2-L3 | L3 | Front of the thigh to the knee |
| L3-L4 | L4 | Front of the thigh, knee, inner shin |
| L4-L5 | L5 | Outer thigh and leg, top of the foot, big toe |
| L5-S1 | S1 | Buttock, back of the thigh and calf, outer foot |

Show pain with both color and a dotted texture, so that it does not depend on color alone.

## Look

- The style is a polished medical illustration, in the same family as the BeatMap heart: soft gradients, clean outlines, gentle shadows, and no gore.
- Interface colors: teal `#145C60`, sea glass `#A7CEC7`, ivory `#F5F3EC`. The background is transparent over a white card.
- Suggested tissue colors: warm ivory bone, blue-gray annulus, a pale teal center, soft yellow nerves, and red `#c8402f` only for irritation and pain.
- Labels are real SVG text of at least 11 units, with a white outline so that they can be read over the artwork. They never overlap one another.
- Everything must read clearly on a phone held at arm's length.

## Truths the animation must keep

1. Exercise does not push the herniation back in. The app lowers `reach` and `pain` while `hern` stays the same. Never shrink the herniation because `flex` is negative.
2. Flexion and load raise pressure on the disc, but ordinary bending of a healthy disc looks smooth and harmless.
3. The herniation shrinks only when the app lowers `hern`. With `cells` above 0, the piece looks softer and smaller from its edges inward.
4. Medicines lower `swell`. They do not change the disc.

## Before you return the file

- Open `scene-lab.html` with your file, and move every slider through its full range.
- Check that no bones overlap at `flex` -1 and 1 with `load` at 1, at every level.
- Check that all five levels light the root and the path in the table, on both sides.
- Open `tests/check.html` and confirm that every check passes.
- Keep the file under 400 KB.
