/*
 * Pinched: the five lumbar levels as data.
 *
 * Each entry describes a herniation just beside the midline, which touches the
 * nerve root that is passing down to the next opening. The wording follows
 * section 6 of docs/BUILD_BRIEF.md. Dr. Cardone reviews every word.
 */
window.PinchedLevels = [
  {
    id: "L1-L2",
    root: "L2",
    path: "the groin and the upper front of the thigh",
    weakness: "Bending the hip may be weak.",
    reflex: "No reflex test is reliable for this level."
  },
  {
    id: "L2-L3",
    root: "L3",
    path: "the front of the thigh, down to the knee",
    weakness: "Bending the hip and straightening the knee may be weak.",
    reflex: "The knee reflex may be reduced."
  },
  {
    id: "L3-L4",
    root: "L4",
    path: "the front of the thigh, the knee and the inner shin",
    weakness: "Straightening the knee may be weak.",
    reflex: "The knee reflex may be reduced."
  },
  {
    id: "L4-L5",
    root: "L5",
    path: "the outer leg, the top of the foot and the big toe",
    weakness: "Lifting the big toe and the ankle may be weak.",
    reflex: "No reflex test is reliable for this level."
  },
  {
    id: "L5-S1",
    root: "S1",
    path: "the buttock, the back of the thigh and calf, and the outer foot",
    weakness: "Pushing off and standing on tiptoe may be weak.",
    reflex: "The ankle reflex may be reduced."
  }
];
