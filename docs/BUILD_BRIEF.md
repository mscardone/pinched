# Pinched: build brief

This brief covers the whole first version. The artwork is a placeholder that ChatGPT Astra replaces afterward, under `docs/SCENE_BRIEF.md`.

## 1. What we are building

Pinched is a bedside teaching tool about low back pain, made by M. Scott Cardone, MD, for use with patients in the emergency department. It explains lumbar disc herniation and radiculopathy with animation: how a disc herniates, why the pain travels down the leg, how McKenzie exercises and conservative care are thought to help, and how the body heals.

- The line under the name is "Back and leg pain explained".
- The address is https://projects.scottcardone.com/pinched/, served by GitHub Pages from the root of `main`.
- The user is a physician holding a phone or a tablet beside a patient. Patients may also open the link at home.
- Version 1 covers disc herniation and radiculopathy only. Section 9 lists version 2.

## 2. Rules that do not bend

1. The app uses plain HTML, CSS and JavaScript, with no build step, no framework, no outside libraries, no analytics and no network calls.
2. Use classic scripts, not ES modules, so that the pages also open from disk by double-clicking.
3. All artwork and motion live in `scene.js`. No other file draws anatomy. ChatGPT Astra will replace `scene.js` later, so follow the contract in `docs/SCENE_BRIEF.md` exactly.
4. All paths are relative, because the app lives in a subfolder.
5. Patient text uses no em dashes, uses complete sentences, and never begins a sentence with "And". Aim for a sixth to eighth grade reading level.
6. The app teaches. It never diagnoses, scores symptoms, stores answers, or gives a medicine dose.
7. Keep the clinical limits in section 6. Do not make a claim stronger to suit an animation.

## 3. Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, styles and patient text |
| `app.js` | State, clock, controls, story player |
| `stories.js` | The eight stories as data: keyframes and captions |
| `levels.js` | The five lumbar levels as data |
| `scene.js` | All artwork and motion (placeholder first, then Astra's version) |
| `scene-lab.html` | Test page with one slider per state value; not linked from the app |
| `tests/check.html` | Contract checks that run in the browser and print pass or fail |
| `version.js`, `sw.js` | Version number and offline support |
| `site.webmanifest`, icons, `README.md` | Same pattern as BeatMap |
| `brand/`, `.nojekyll`, `LICENSE` | Already in the repository; add the Pinched symbol to `brand/` |

## 4. State

`app.js` owns one plain object and passes it to the scene on every frame. The full contract is in `docs/SCENE_BRIEF.md`.

| Field | Range | Meaning |
| --- | --- | --- |
| `level` | `"L1-L2"` to `"L5-S1"` | Herniated level; the default is `"L5-S1"` |
| `side` | `"L"` or `"R"` | The patient's left or right |
| `flex` | -1 to 1 | -1 is full extension, 0 is neutral, 1 is full flexion |
| `load` | 0 to 1 | Axial load |
| `tear` | 0 to 1 | Annular tearing |
| `hern` | 0 to 4 | 0 none, 1 bulge, 2 protrusion, 3 extrusion, 4 sequestration; continuous |
| `swell` | 0 to 1 | Inflammation around the nerve root |
| `pain` | 0 to 1 | Pain intensity |
| `reach` | 0 to 1 | How far down the leg the pain travels; 0 is the back only |
| `pose` | See the scene brief | What the small whole-body figure is doing |
| `cells` | 0 to 1 | Immune cleanup activity |
| `tool` | `"none"`, `"injection"`, `"surgery"` | Treatment overlay |
| `t` | seconds | Clock for pulses; it stops when paused |
| `reduced` | boolean | The viewer prefers reduced motion |

In Explore mode, `app.js` derives `pain`, `reach` and `swell` from the herniation, posture and load with simple smooth formulas. Flexion and load raise them, and unloading lowers them. Extension lowers `reach` in the typical case. Label this as "a typical pattern" on screen, because patients differ.

## 5. Screens and controls

Match BeatMap's look: teal `#145C60`, sea glass `#A7CEC7`, ivory `#F5F3EC`, Nunito Bold headings, rounded white cards, pill buttons, and the Cardone Medical footer with the credit and disclaimer.

- **Three linked views:** the side view, the view from above, and the pain map. From 900 px wide, show all three. On a phone, one view fills the stage and tabs switch views. Keep a small pain map visible at all times.
- **Story mode:** eight story buttons, a caption of one or two sentences for each step, previous and next step buttons, and a scrubber.
- **Explore mode:** sliders for posture (Arch back to Bend forward) and load, a stage picker for the herniation, and quick buttons for Standing, Sitting, Lifting and Lying flat.
- **Level picker:** five chips and a left or right switch. Changing the level in the middle of a story keeps the story's place.
- **Playback:** Pause, real time, half speed and quarter speed, as in BeatMap.
- **Get help now:** always visible. It opens a panel with the warning signs in section 6.
- **Links:** `#story-3` and `#level-L4-L5` open that story or level.
- **Patient text:** one `<details>` card per topic below the stage, each with a "Show this in the animation" button.

Accessibility:

- Every control works by keyboard and has a visible focus ring.
- Touch targets are at least 44 px.
- Captions are real text in a polite live region.
- Pain is never shown by color alone.
- With `prefers-reduced-motion`, stories advance one still step at a time and nothing pulses.

## 6. Clinical content

Dr. Cardone reviews every word before patients see it. Draft to these limits.

### Levels (paracentral herniation, traversing root)

| Level | Root | Pain path | Possible weakness | Reflex |
| --- | --- | --- | --- | --- |
| L1-L2 | L2 | Groin, upper front thigh | Hip flexion | None reliable |
| L2-L3 | L3 | Front of thigh to the knee | Hip flexion, knee extension | Knee may be reduced |
| L3-L4 | L4 | Front of thigh, knee, inner shin | Knee extension | Knee |
| L4-L5 | L5 | Outer leg, top of foot, big toe | Big toe and ankle lifting | None reliable |
| L5-S1 | S1 | Buttock, back of thigh and calf, outer foot | Push-off, standing on tiptoe | Ankle |

Say that most herniations occur at L4-L5 and L5-S1, and that real pain maps overlap.

### Stories

1. **A healthy disc.** The disc has a tough ringed wall and a soft center. It moves and carries weight all day. Bending is normal.
2. **How it herniates.** Show many small bend-and-load cycles, tears that grow from the inside outward, and then the center pushing backward and to one side. Say that repeated bending under load can contribute, along with age, heredity and smoking, and that often no single event is to blame. Do not say that bending is dangerous.
3. **Why the leg hurts.** Show two causes together: contact with the nerve root, and chemical irritation with swelling. Pulses then travel down the pain path for the chosen level.
4. **McKenzie exercises.** Show four steps: lying face down, propped on elbows, press-ups with the hips down, and standing back bends. `reach` falls while `hern` stays the same. Explain centralization: pain that leaves the leg and gathers in the back is a good sign, even if the back feels sorer for a while. End with a fork: if the pain moves farther down the leg, stop and call your clinician. Say that some people do better with other directions, and that a physical therapist can find the right one. Label the mechanism as "how this is thought to work".
5. **Calming the nerve.** Show activity changes, heat, anti-inflammatory medicine, steroid pills and an epidural injection, each lowering `swell` partway. Call the relief modest and mostly short term. Tell patients to ask which medicines are safe for them, and name kidney disease, stomach ulcers, blood thinners and pregnancy as reasons to ask first. Give no doses.
6. **How it heals.** Immune cells shrink the herniation over months. Say that about 7 in 10 herniations got smaller without surgery in pooled studies, mostly within 6 months, and that pieces which had broken through the wall or broken free shrank more often than contained bulges.
7. **Moving again.** Show walking, short rests and a hip hinge beside a rounded lift. Long bed rest does not help.
8. **When surgery helps.** Show the fragment being removed. Surgery is considered for worsening weakness, for cauda equina syndrome as an emergency, or for leg pain that has not settled after weeks of care.

### Get help now

- Numbness in the groin, genitals or inner thighs (the saddle area)
- New trouble starting or holding urine, or loss of bowel control
- Weakness that is new, spreading or getting worse, or weakness in both legs
- Fever, a history of cancer, unexplained weight loss, a weakened immune system, or injected drug use
- A major fall or crash, or a minor fall in someone with fragile bones

Tell the viewer to go to an emergency department for the first three items, and to be seen promptly for the others.

### Scans

Say that bulging discs are common in people without pain, rising from about 30% at age 20 to 84% at age 80, so many people with back pain do not need a scan right away.

### Sources to list on the page

- Callaghan and McGill 2001, disc herniation in pig neck segments under repeated bending: https://doi.org/10.1016/s0268-0033(00)00063-2
- May 2018, centralization and prognosis: https://doi.org/10.1016/j.msksp.2018.09.006
- Cochrane 2023, McKenzie method for recent nonspecific back pain: https://doi.org/10.1002/14651858.CD009711.pub2
- Cochrane 2016, anti-inflammatory medicines for sciatica: https://doi.org/10.1002/14651858.CD012382
- Cochrane 2022, steroids by mouth or injection into muscle or vein: https://doi.org/10.1002/14651858.CD012450.pub2
- Cochrane 2020, epidural steroid injections: https://doi.org/10.1002/14651858.CD013577
- 2024 meta-analysis of herniation shrinkage: https://doi.org/10.1097/BSD.0000000000001490
- Brinjikji 2015, scan findings in people without pain: https://doi.org/10.3174/ajnr.A4173

These were checked at the abstract level. Do not add a statistic that is not listed here without a source that Dr. Cardone has approved.

## 7. Order of work

Do all of this in one pull request, with a separate commit for each step. Keep going from one step to the next without waiting for approval.

1. **Skeleton and placeholder scene.** Build the page, state, clock, controls, level data, `scene-lab.html`, `tests/check.html`, and a `scene.js` that is plain but anatomically correct. The placeholder must obey the whole scene contract, because it is the reference that Astra works from.
2. **Stories.** Build all eight, then the Get help now panel, then reduced motion.
3. **Patient text.** Write the topic cards, the sources and the README.
4. **Icons and offline.** Design an original, simple symbol: two vertebrae with a disc between them that touches a nerve line, in the BeatMap symbol's weight and colors. Make the favicon set, the maskable icon and the manifest. Name the cache `pinched-` plus the version, and on activation delete only caches whose names begin with `pinched-`, because other apps share this web address.
5. **Checks.** Confirm everything in section 8, and fix what fails.

## 8. Done means

- All five levels, both sides and all herniation stages draw without errors.
- No two vertebrae overlap at any posture or load, at any level.
- The same state always draws the same picture, and no field causes a visible jump as it moves.
- `tests/check.html` passes. It tests the contract itself, not details of the placeholder, so that it stays valid for Astra's version.
- The page works at 360, 768 and 1280 px wide without sideways scrolling or overlapping labels.
- All eight stories play, pause, step and scrub at every level.
- The app opens with the network off after one visit.
- No patient text contains an em dash or a sentence that begins with "And".
- The pull request includes screenshots of the side view at each level with `flex` at -1, 0 and 1, and of stories 2, 3, 4 and 6 on a phone. Put them in the pull request or in `docs/screenshots/`.
- The pull request lists every clinical sentence that goes beyond section 6, so that Dr. Cardone can check it.

## 9. Version 2, not now

Stenosis, disc degeneration, spondylolisthesis, muscle strain, facet pain, and far lateral and central herniations. The scene contract already reserves `canal`, `height`, `slip` and `zone` for them. Version 1 passes their defaults and shows no controls for them.

## 10. Outside this repository

Do not change any other repository. The cards on projects.scottcardone.com and cardonemed.com are handled separately, after this app is live. Dr. Cardone merges the pull request and turns on GitHub Pages.
