/*
 * Pinched: the eight stories as data.
 *
 * Each story has a starting state and a list of steps. Each step has a caption
 * of one or two sentences and a length in seconds. A step starts where the
 * step before it ended.
 *
 *   to:    number fields that ease to a new value during the step
 *   pose:  the small figure blends to this pose during the step
 *   cycle: { n, pose, flex, load } swings toward these values n times and
 *          returns, for repeated movements such as bending
 *   tool:  the treatment overlay from this step on. A tool is out of the
 *          picture when toolK is 0 and again when toolK is 1.
 *   view:  the view that a phone shows when the step begins
 *   still: how much of the cycle a still frame shows, for reduced motion
 *
 * In a caption, {level}, {root} and {path} are filled in from levels.js.
 *
 * The wording follows section 6 of docs/BUILD_BRIEF.md. Dr. Cardone reviews
 * every word before patients see it.
 */
window.PinchedStories = [
  {
    id: "healthy",
    title: "A healthy disc",
    start: { flex: 0, load: 0.3, tear: 0, hern: 0, swell: 0, pain: 0, reach: 0, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "Your spine is a stack of bones called vertebrae. A disc sits between each pair and works as a cushion.",
        dur: 6, view: "side" },
      { caption: "Each disc has a tough wall made of rings. Inside the wall is a soft center.",
        dur: 6, view: "axial" },
      { caption: "A disc carries your weight all day. It flattens a little under load and springs back.",
        dur: 7, view: "side", cycle: { n: 2, load: 1 }, still: 1 },
      { caption: "A disc also lets you bend. When you bend forward, the soft center shifts back a little.",
        dur: 7, cycle: { n: 1, flex: 0.9, pose: "bend" }, still: 1 },
      { caption: "When you arch back, the soft center shifts forward a little. Bending is normal.",
        dur: 7, cycle: { n: 1, flex: -0.9, pose: "backbend" }, still: 1 }
    ]
  },
  {
    id: "herniates",
    title: "How it herniates",
    start: { flex: 0, load: 0.3, tear: 0, hern: 0, swell: 0, pain: 0, reach: 0, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "A herniation often builds up over time. Repeated bending under load can contribute, along with age, heredity and smoking.",
        dur: 9, view: "side", to: { tear: 0.2 }, cycle: { n: 3, flex: 0.85, load: 0.95, pose: "lift" }, still: 1 },
      { caption: "Small tears can form in the wall of the disc. They start on the inside and grow outward.",
        dur: 9, view: "axial", to: { tear: 0.75 }, cycle: { n: 3, flex: 0.85, load: 0.95, pose: "lift" } },
      { caption: "The soft center moves into the tears. It pushes backward and to one side, and the edge of the disc bulges.",
        dur: 8, to: { hern: 1, tear: 0.85 }, cycle: { n: 2, flex: 0.85, load: 0.95, pose: "lift" } },
      { caption: "As the center pushes farther, it forms a protrusion. The outer wall still holds.",
        dur: 7, to: { hern: 2, tear: 0.95 } },
      { caption: "Sometimes the center breaks through the wall. This is called an extrusion.",
        dur: 7, to: { hern: 3, tear: 1 } },
      { caption: "Often no single event is to blame. Bending is a normal part of life.",
        dur: 6, view: "side" }
    ]
  },
  {
    id: "leg",
    title: "Why the leg hurts",
    start: { flex: 0, load: 0.35, tear: 0.9, hern: 2, swell: 0, pain: 0, reach: 0, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "A nerve root passes just behind each disc on its way to the leg. A herniation at {level} sits next to the {root} nerve root.",
        dur: 7, view: "side", to: { hern: 2.5 } },
      { caption: "The first cause of pain is contact. The herniated disc presses on the nerve root.",
        dur: 7, view: "axial", to: { hern: 3, pain: 0.35 } },
      { caption: "The second cause is chemical irritation. The soft center irritates the nerve root, which becomes swollen and sore.",
        dur: 8, to: { swell: 0.9, pain: 0.7 } },
      { caption: "An irritated nerve sends pain along its path. That is why a problem in the back can hurt in the leg.",
        dur: 8, view: "map", to: { reach: 1, pain: 0.9 } },
      { caption: "From {level}, the pain often travels to {path}. Real pain maps overlap, so yours may differ.",
        dur: 8 }
    ]
  },
  {
    id: "mckenzie",
    title: "McKenzie exercises",
    start: { flex: 0, load: 0.35, tear: 1, hern: 3, swell: 0.7, pain: 0.8, reach: 1, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "McKenzie exercises bend the spine backward in gentle stages. The first stage is lying face down.",
        dur: 8, view: "side", pose: "prone", to: { flex: -0.12, load: 0.05, reach: 0.85, pain: 0.75 } },
      { caption: "The second stage is propping up on your elbows. Your hips stay on the floor.",
        dur: 8, pose: "elbows", to: { flex: -0.45, reach: 0.65, pain: 0.7 } },
      { caption: "The third stage is the press-up. Your arms push your chest up while your hips stay down.",
        dur: 10, pose: "pressup", to: { flex: -0.85, reach: 0.45, pain: 0.62 }, cycle: { n: 2, flex: -0.4 } },
      { caption: "The fourth stage is the standing back bend. You place your hands on your hips and lean back.",
        dur: 10, pose: "backbend", to: { flex: -0.8, load: 0.35, reach: 0.3, pain: 0.55 }, cycle: { n: 2, flex: -0.25 } },
      { caption: "Pain that leaves the leg and gathers in the back is called centralization. It is a good sign, even if the back feels sorer for a while.",
        dur: 9, view: "map", pose: "stand", to: { flex: 0, reach: 0.08, pain: 0.45 } },
      { caption: "How this is thought to work: bending backward may ease the pressure and irritation on the nerve root. The herniation itself does not go back in.",
        dur: 9, view: "side" },
      { caption: "If the pain moves farther down the leg, stop and call your clinician.",
        dur: 8, view: "map", to: { reach: 1, pain: 0.8 } },
      { caption: "Some people do better with other directions of movement. A physical therapist can find the right one for you.",
        dur: 8, to: { reach: 0.1, pain: 0.45 } }
    ]
  },
  {
    id: "calming",
    title: "Calming the nerve",
    start: { flex: 0, load: 0.35, tear: 1, hern: 3, swell: 1, pain: 0.85, reach: 0.9, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "A swollen nerve root can settle with time. Several treatments may help it calm down.",
        dur: 6, view: "axial" },
      { caption: "The first is a change in activity. You stay active, but you ease off what makes the leg pain worse.",
        dur: 8, pose: "walk", to: { swell: 0.86, pain: 0.78, reach: 0.82 } },
      { caption: "Heat on the low back is another simple step.",
        dur: 7, pose: "supine", to: { swell: 0.74, load: 0.05, pain: 0.7, reach: 0.74 } },
      { caption: "Anti-inflammatory medicine can lower the swelling.",
        dur: 7, pose: "stand", to: { swell: 0.6, load: 0.35, pain: 0.62, reach: 0.66 } },
      { caption: "Steroid pills are another medicine that a clinician may prescribe.",
        dur: 7, to: { swell: 0.48, pain: 0.55, reach: 0.6 } },
      { caption: "An epidural injection places steroid medicine beside the swollen nerve root.",
        dur: 9, tool: "injection", to: { toolK: 0.8, swell: 0.3, pain: 0.42, reach: 0.45 } },
      { caption: "The relief from these treatments is modest, and it is mostly short term. They calm the nerve, but they do not change the disc.",
        dur: 8, to: { toolK: 1 } },
      { caption: "Ask which medicines are safe for you. Ask first if you have kidney disease or stomach ulcers, take blood thinners, or are pregnant.",
        dur: 9, tool: "none", to: { toolK: 0 } }
    ]
  },
  {
    id: "heals",
    title: "How it heals",
    start: { flex: 0, load: 0.35, tear: 1, hern: 3, swell: 0.6, pain: 0.6, reach: 0.7, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "The body can clear a herniation without help. Immune cells gather around the herniated piece.",
        dur: 8, view: "axial", to: { cells: 1 } },
      { caption: "Over months, the cells break the piece down, and it shrinks.",
        dur: 10, to: { hern: 1.8, swell: 0.35, pain: 0.35, reach: 0.4 } },
      { caption: "In pooled studies, about 7 in 10 herniations got smaller without surgery. Most of that happened within 6 months.",
        dur: 10, to: { hern: 1, swell: 0.15, pain: 0.15, reach: 0.15, cells: 0.6 } },
      { caption: "Pieces that had broken through the wall, or had broken free, shrank more often than contained bulges.",
        dur: 8, to: { cells: 0.2 } },
      { caption: "As the piece shrinks and the swelling settles, the nerve has more room and the leg pain can fade.",
        dur: 8, view: "map", to: { pain: 0, reach: 0, swell: 0, cells: 0 } }
    ]
  },
  {
    id: "moving",
    title: "Moving again",
    start: { flex: 0, load: 0.35, tear: 1, hern: 2.4, swell: 0.4, pain: 0.4, reach: 0.4, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "Movement helps recovery. Walking is a good way to begin.",
        dur: 8, view: "side", pose: "walk", to: { pain: 0.32, reach: 0.32 } },
      { caption: "Short rests are fine when you need them. Long bed rest does not help.",
        dur: 8, pose: "supine", to: { load: 0.05 } },
      { caption: "To lift, you can hinge at the hips and keep your back straight.",
        dur: 8, pose: "hinge", to: { load: 0.75, flex: 0.15 } },
      { caption: "Compare that with a rounded lift, where the low back bends while it carries the load.",
        dur: 8, pose: "lift", to: { flex: 0.9, load: 1, pain: 0.5, reach: 0.55, swell: 0.5 } },
      { caption: "Go back to your usual activities step by step.",
        dur: 8, pose: "walk", to: { flex: 0, load: 0.35, pain: 0.25, reach: 0.25, swell: 0.3 } }
    ]
  },
  {
    id: "surgery",
    title: "When surgery helps",
    start: { flex: 0, load: 0.35, tear: 1, hern: 3.2, swell: 0.8, pain: 0.85, reach: 1, cells: 0, toolK: 0, pose: "stand", tool: "none" },
    steps: [
      { caption: "Surgery is one way to treat a herniated disc. It is considered in three situations.",
        dur: 6, view: "side" },
      { caption: "The first is weakness that is getting worse.",
        dur: 6 },
      { caption: "The second is cauda equina syndrome, which is an emergency. The Get help now button lists the warning signs.",
        dur: 8 },
      { caption: "The third is leg pain that has not settled after weeks of care.",
        dur: 6 },
      { caption: "In the operation, the surgeon reaches the herniated piece through a small opening in the back.",
        dur: 8, view: "axial", tool: "surgery", to: { toolK: 0.45 } },
      { caption: "The surgeon removes the piece that is pressing on the nerve root.",
        dur: 9, to: { toolK: 1, hern: 1, pain: 0.3, reach: 0.25, swell: 0.4 } },
      { caption: "With the piece gone, the nerve root has room again.",
        dur: 7, tool: "none", to: { toolK: 0, pain: 0.15, reach: 0.1, swell: 0.2 } }
    ]
  }
];
