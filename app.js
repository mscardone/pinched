/*
 * Pinched: state, clock, controls and the story player.
 *
 * This file owns one plain state object and passes it to PinchedScene.draw()
 * on every frame. It draws no anatomy. The pure helpers are exposed as
 * window.PinchedCore, so that tests/check.html can test them without the page.
 */
(function () {
  "use strict";

  var LEVEL_IDS = ["L1-L2", "L2-L3", "L3-L4", "L4-L5", "L5-S1"];
  var POSES = ["stand", "sit", "bend", "lift", "hinge", "walk", "supine",
               "prone", "elbows", "pressup", "backbend"];
  var TOOLS = ["none", "injection", "surgery"];
  var NUM = ["flex", "load", "tear", "hern", "swell", "pain", "reach", "cells", "toolK"];
  var RANGE = { flex: [-1, 1], load: [0, 1], tear: [0, 1], hern: [0, 4], swell: [0, 1],
                pain: [0, 1], reach: [0, 1], cells: [0, 1], toolK: [0, 1] };
  var DEFAULTS = {
    level: "L5-S1", side: "R", flex: 0, load: 0.3, tear: 0, hern: 0, swell: 0,
    pain: 0, reach: 0, pose: "stand", poseMix: null, cells: 0, tool: "none",
    toolK: 0, labels: "full", t: 0, reduced: false,
    canal: 0, height: 1, slip: 0, zone: "paracentral"
  };
  var MOTION = 0.7;      /* the share of each step that moves; the rest holds still */
  var BLEND = 0.5;       /* seconds for a soft change after a jump */

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }

  /* ---------------------------------------------------------------- stories */

  function storyDuration(story) {
    var d = 0, i;
    for (i = 0; i < story.steps.length; i++) { d += story.steps[i].dur; }
    return d;
  }

  function stepStart(story, index) {
    var d = 0, i;
    for (i = 0; i < index && i < story.steps.length; i++) { d += story.steps[i].dur; }
    return d;
  }

  /* Which step is showing at this time, and how far into it we are. */
  function stepAt(story, time) {
    var n = story.steps.length, start = 0, i;
    time = clamp(time, 0, storyDuration(story));
    for (i = 0; i < n; i++) {
      if (time < start + story.steps[i].dur || i === n - 1) {
        return { index: i, start: start, dur: story.steps[i].dur, local: time - start };
      }
      start += story.steps[i].dur;
    }
    return { index: 0, start: 0, dur: 1, local: 0 };
  }

  /*
   * The story's state at one moment. Each step starts where the step before
   * it ended, so nothing jumps between steps.
   *
   *   to:    number fields that ease to a new value during the step
   *   pose:  the figure blends to this pose during the step
   *   cycle: { n, pose, flex, load, ... } swings toward these values n times
   *          and returns, for repeated movements such as bending
   *   tool:  the treatment overlay from this step on
   *   still: how much of the cycle a still frame shows (0 to 1)
   */
  function evalStory(story, time, reduced) {
    var at = stepAt(story, time), base = {}, k, i, f, step, out = {};
    for (i = 0; i < NUM.length; i++) {
      f = NUM[i];
      base[f] = (story.start && story.start[f] !== undefined) ? story.start[f] : DEFAULTS[f];
    }
    base.pose = (story.start && story.start.pose) || "stand";
    base.tool = (story.start && story.start.tool) || "none";
    for (i = 0; i < at.index; i++) {
      step = story.steps[i];
      if (step.to) { for (f in step.to) { base[f] = step.to[f]; } }
      if (step.pose) { base.pose = step.pose; }
      if (step.tool) { base.tool = step.tool; }
    }
    step = story.steps[at.index];
    var motion = step.motion || MOTION;
    var u = reduced ? 1 : clamp(at.local / (step.dur * motion), 0, 1);
    k = ease(u);
    for (i = 0; i < NUM.length; i++) {
      f = NUM[i];
      out[f] = (step.to && step.to[f] !== undefined) ? lerp(base[f], step.to[f], k) : base[f];
    }
    out.tool = step.tool || base.tool;
    out.pose = base.pose;
    out.poseMix = null;
    if (step.pose && step.pose !== base.pose) {
      out.poseMix = { from: base.pose, to: step.pose, k: k };
      if (k >= 1) { out.pose = step.pose; out.poseMix = null; }
    }
    if (step.cycle) {
      var w = reduced ? (step.still || 0)
                      : 0.5 - 0.5 * Math.cos(2 * Math.PI * (step.cycle.n || 1) * u);
      for (i = 0; i < NUM.length; i++) {
        f = NUM[i];
        if (step.cycle[f] !== undefined) { out[f] = lerp(out[f], step.cycle[f], w); }
      }
      if (step.cycle.pose && !out.poseMix) {
        out.poseMix = { from: out.pose, to: step.cycle.pose, k: w };
      }
    }
    for (i = 0; i < NUM.length; i++) {
      f = NUM[i];
      out[f] = clamp(out[f], RANGE[f][0], RANGE[f][1]);
    }
    return out;
  }

  /* ---------------------------------------------------------------- explore */

  /*
   * A typical pattern, not a rule. Bending forward and load raise the swelling,
   * the pain and how far it travels. Unloading lowers them, and arching back
   * lowers how far the pain travels. The herniation itself never changes with
   * posture.
   */
  function explore(hern, flex, load) {
    var h = clamp(hern, 0, 4), f = clamp(flex, -1, 1), l = clamp(load, 0, 1);
    var irritable = sstep(0.4, 2.4, h);
    var mech = sstep(-0.35, 1.25, 0.45 + 0.35 * f + 0.5 * (l - 0.3));
    return {
      tear: sstep(0, 1.8, h),
      swell: irritable * (0.5 + 0.5 * mech),
      pain: irritable * (0.25 + 0.75 * mech),
      reach: irritable * mech
    };
  }

  /* ------------------------------------------------------------- text rules */

  /*
   * Returns a list of problems in a piece of patient text: an em dash, a
   * sentence that begins with "And", or a sentence that is not complete.
   */
  function textProblems(text) {
    var out = [], clean = String(text).replace(/\s+/g, " ").trim(), parts, i, s;
    if (!clean) { return out; }
    if (/\u2014|\u2015| -- /.test(clean)) { out.push("It contains an em dash: " + clean); }
    parts = clean.split(/(?<=[.!?])["\u201d)]?\s+(?=["\u201c(]?[A-Z0-9])/);
    for (i = 0; i < parts.length; i++) {
      s = parts[i].trim();
      if (!s) { continue; }
      if (/^["\u201c(]?And\b/.test(s)) { out.push("A sentence begins with And: " + s); }
      if (!/^["\u201c(]?[A-Z0-9]/.test(s)) { out.push("A sentence does not begin with a capital letter: " + s); }
      if (!/[.!?]["\u201d)]?$/.test(s)) { out.push("A sentence does not end with a full stop: " + s); }
      if (s.split(" ").length < 2) { out.push("A sentence is too short to be complete: " + s); }
    }
    return out;
  }

  /* Fill {level}, {root} and {path} in a caption from one entry of levels.js. */
  function fillCaption(text, lv) {
    if (!lv) { return text; }
    return String(text).replace(/\{level\}/g, lv.id).replace(/\{root\}/g, lv.root).replace(/\{path\}/g, lv.path);
  }

  window.PinchedCore = {
    DEFAULTS: DEFAULTS, LEVELS: LEVEL_IDS, POSES: POSES, TOOLS: TOOLS, NUM: NUM, RANGE: RANGE,
    storyDuration: storyDuration, stepStart: stepStart, stepAt: stepAt,
    evalStory: evalStory, explore: explore, textProblems: textProblems, fillCaption: fillCaption
  };

  /* ------------------------------------------------------------------- page */

  if (typeof document === "undefined") { return; }
  var $ = function (id) { return document.getElementById(id); };
  if (!$("views") || !window.PinchedScene) { return; }

  var Scene = window.PinchedScene;
  var STORIES = window.PinchedStories || [];
  var LEVELS = window.PinchedLevels || [];

  var STAGES = [
    { name: "None", text: "This disc is healthy. The wall is whole, and the soft center sits in the middle." },
    { name: "Bulge", text: "This is a bulge. The edge of the disc widens, and the wall stays whole." },
    { name: "Protrusion", text: "This is a protrusion. The soft center pushes into the wall, and the outer wall still holds." },
    { name: "Extrusion", text: "This is an extrusion. The soft center has broken through the wall." },
    { name: "Free piece", text: "This is a sequestration. A piece has separated and sits apart from the disc." }
  ];
  var QUICK = {
    stand: { pose: "stand", flex: 0, load: 0.35 },
    sit: { pose: "sit", flex: 0.45, load: 0.5 },
    lift: { pose: "lift", flex: 0.85, load: 1 },
    lie: { pose: "supine", flex: 0, load: 0.05 }
  };

  var U = {
    mode: STORIES.length ? "story" : "explore",
    story: 0, time: 0, playing: !STORIES.length, speed: 1, stopAt: null,
    view: "side", labels: "full", level: "L5-S1", side: "R",
    ex: { flex: 0, load: 0.35, hern: 2, pose: "stand", quick: "stand" },
    blend: null, t: 0, reduced: false
  };
  var S = {}, shown = null, last = 0, raf = 0, ui = {};
  (function () { for (var k in DEFAULTS) { S[k] = DEFAULTS[k]; } })();

  function story() { return U.mode === "story" ? STORIES[U.story] : null; }
  function level() {
    for (var i = 0; i < LEVELS.length; i++) { if (LEVELS[i].id === U.level) { return LEVELS[i]; } }
    return null;
  }

  /* The state the current mode asks for, before any soft blend. */
  function target() {
    var st = story();
    if (st) { return evalStory(st, U.time, U.reduced); }
    var e = explore(U.ex.hern, U.ex.flex, U.ex.load);
    return { flex: U.ex.flex, load: U.ex.load, hern: U.ex.hern, tear: e.tear, swell: e.swell,
             pain: e.pain, reach: e.reach, cells: 0, toolK: 0, tool: "none",
             pose: U.ex.pose, poseMix: null };
  }

  /* Remember what is on screen, so that the next picture eases in from it. */
  function soften() {
    if (U.reduced || !shown) { U.blend = null; return; }
    var from = {}, i;
    for (i = 0; i < NUM.length; i++) { from[NUM[i]] = shown[NUM[i]]; }
    from.pose = shown.poseMix ? (shown.poseMix.k > 0.5 ? shown.poseMix.to : shown.poseMix.from) : shown.pose;
    U.blend = { from: from, k: 0 };
  }

  function compose() {
    var tg = target(), i, f, k;
    if (U.blend) {
      k = ease(U.blend.k);
      for (i = 0; i < NUM.length; i++) { f = NUM[i]; tg[f] = lerp(U.blend.from[f], tg[f], k); }
      if (!tg.poseMix && U.blend.from.pose !== tg.pose && k < 1) {
        tg.poseMix = { from: U.blend.from.pose, to: tg.pose, k: k };
      }
    }
    for (i = 0; i < NUM.length; i++) { S[NUM[i]] = tg[NUM[i]]; }
    S.pose = tg.pose; S.poseMix = tg.poseMix; S.tool = tg.tool;
    S.level = U.level; S.side = U.side; S.labels = U.labels;
    S.reduced = U.reduced; S.t = U.reduced ? 0 : U.t;
    shown = tg;
  }

  /* ------------------------------------------------------------------ clock */

  function advance(dt) {
    if (U.blend) {
      U.blend.k += dt / BLEND;
      if (U.blend.k >= 1) { U.blend = null; }
    }
    if (!U.playing) { return; }
    var step = dt * U.speed, st = story();
    U.t += step;
    if (!st) { return; }
    U.time += step;
    var total = storyDuration(st);
    if (U.stopAt !== null && U.time >= U.stopAt - 0.001) {
      U.time = Math.min(U.stopAt - 0.001, total);
      U.stopAt = null; U.playing = false;
    } else if (U.time >= total) {
      U.time = total; U.playing = false; U.stopAt = null;
    }
  }

  function frame(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    advance(dt);
    render();
    if (U.playing || U.blend) { raf = requestAnimationFrame(frame); } else { last = 0; }
  }
  function kick() { if (!raf) { raf = requestAnimationFrame(frame); } }

  function render() {
    compose();
    Scene.draw(S);
    sync();
  }

  /* --------------------------------------------------------------- controls */

  function set(el, key, value) {
    var id = el.id + ":" + key;
    if (ui[id] === value) { return false; }
    ui[id] = value;
    return true;
  }
  function text(el, value) { if (el && set(el, "text", value)) { el.textContent = value; } }
  function pressed(el, on) { if (set(el, "pressed", on)) { el.setAttribute("aria-pressed", on ? "true" : "false"); } }
  function hide(el, on) { if (el && set(el, "hidden", on)) { el.hidden = on; } }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  function exploreCaption() {
    var stage = STAGES[clamp(Math.round(U.ex.hern), 0, 4)].text, more;
    if (U.ex.hern < 0.5) {
      more = "Bending and carrying weight are normal for a healthy disc.";
    } else if (U.ex.flex < -0.3) {
      more = "In a typical pattern, arching back draws the leg pain back toward the spine.";
    } else if (U.ex.flex > 0.3 || U.ex.load > 0.6) {
      more = "In a typical pattern, bending forward or carrying weight sends the pain farther down the leg.";
    } else if (U.ex.load < 0.2) {
      more = "In a typical pattern, taking the weight off eases the leg pain.";
    } else {
      more = "Move the sliders to see a typical pattern. Patients differ.";
    }
    return stage + " " + more;
  }

  function levelSummary() {
    var lv = level();
    if (!lv) { return ""; }
    return "A herniation at " + lv.id + " usually touches the " + lv.root + " nerve root. " +
      "The pain may travel to " + lv.path + ". " + lv.weakness + " " + lv.reflex;
  }

  function sync() {
    var st = story(), at, i;
    document.body.classList.toggle("is-paused", !U.playing);
    pressed($("playbtn"), U.playing);
    text($("playtxt"), U.playing ? "Pause" : (st && U.time >= storyDuration(st) ? "Replay" : "Play"));
    if (set($("playbtn"), "icon", U.playing)) {
      $("playicon").innerHTML = U.playing
        ? '<rect x="1" y="1" width="3" height="8"/><rect x="6" y="1" width="3" height="8"/>'
        : '<path d="M2 1l7 4-7 4z"/>';
    }
    hide($("transport"), !st);
    hide($("prevstep"), !st);
    hide($("nextstep"), !st);
    hide($("storypanel"), U.mode !== "story");
    hide($("explorepanel"), U.mode !== "explore");
    each("[data-mode]", function (b) { pressed(b, b.getAttribute("data-mode") === U.mode); });
    each("[data-speed]", function (b) { pressed(b, +b.getAttribute("data-speed") === U.speed); });
    each("[data-labels]", function (b) { pressed(b, b.getAttribute("data-labels") === U.labels); });
    each("[data-level]", function (b) { pressed(b, b.getAttribute("data-level") === U.level); });
    each("[data-side]", function (b) { pressed(b, b.getAttribute("data-side") === U.side); });
    each("[data-story]", function (b) { pressed(b, U.mode === "story" && +b.getAttribute("data-story") === U.story); });
    each("[data-hern]", function (b) { pressed(b, +b.getAttribute("data-hern") === Math.round(U.ex.hern)); });
    each("[data-quick]", function (b) { pressed(b, b.getAttribute("data-quick") === U.ex.quick); });
    text($("levelsum"), levelSummary());
    text($("sidenote"), "The " + (U.side === "L" ? "left" : "right") + " leg is shown.");

    if (st) {
      at = stepAt(st, U.time);
      text($("steplbl"), (U.story + 1) + ". " + st.title + ", step " + (at.index + 1) + " of " + st.steps.length);
      text($("caption"), fillCaption(st.steps[at.index].caption, level()));
      if (set($("views"), "stepkey", U.story + ":" + at.index) && st.steps[at.index].view) { U.view = st.steps[at.index].view; }
      if (set($("scrub"), "max", storyDuration(st))) { $("scrub").max = storyDuration(st); }
      if (document.activeElement !== $("scrub") || U.playing) { $("scrub").value = U.time; }
      if (set($("scrub"), "step", at.index + "/" + U.story)) {
        $("scrub").setAttribute("aria-valuetext", "Step " + (at.index + 1) + " of " + st.steps.length);
        var ticks = $("ticks"), html = "";
        for (i = 0; i < st.steps.length; i++) {
          html += '<span style="flex:' + st.steps[i].dur + '"' + (i === at.index ? ' class="on"' : (i < at.index ? ' class="done"' : "")) + "></span>";
        }
        ticks.innerHTML = html;
      }
    } else {
      set($("views"), "stepkey", "");
      text($("steplbl"), "Explore: a typical pattern");
      text($("caption"), exploreCaption());
      if (document.activeElement !== $("f-flex")) { $("f-flex").value = U.ex.flex; }
      if (document.activeElement !== $("f-load")) { $("f-load").value = U.ex.load; }
    }
    each("[data-view]", function (b) { pressed(b, b.getAttribute("data-view") === U.view); });
    if (set($("views"), "view", U.view)) { $("views").setAttribute("data-view", U.view); }
  }

  function setMode(mode) {
    if (mode === "story" && !STORIES.length) { mode = "explore"; }
    if (mode === U.mode) { return; }
    if (mode === "explore" && shown) {
      U.ex.flex = shown.flex; U.ex.load = shown.load;
      U.ex.hern = shown.hern < 0.5 ? 2 : Math.round(shown.hern);
      U.ex.pose = "stand"; U.ex.quick = "";
    }
    soften();
    U.mode = mode; U.stopAt = null;
    if (mode === "explore") { U.playing = !U.reduced; }
    kick();
  }

  function pickStory(index, play) {
    if (!STORIES.length) { return; }
    soften();
    U.mode = "story";
    U.story = clamp(index, 0, STORIES.length - 1);
    U.time = 0; U.stopAt = null;
    U.playing = !!play;
    kick();
  }

  function gotoStep(index) {
    var st = story();
    if (!st) { return; }
    index = clamp(index, 0, st.steps.length - 1);
    var wasPlaying = U.playing;
    soften();
    U.time = stepStart(st, index);
    if (U.reduced) {
      U.playing = false; U.stopAt = null;
    } else if (!wasPlaying) {
      /* When paused, show this one step and then wait. */
      U.stopAt = U.time + st.steps[index].dur;
      U.playing = true;
    }
    kick();
  }
  function nextStep() { var st = story(); if (st) { gotoStep(stepAt(st, U.time).index + 1); } }
  function prevStep() {
    var st = story();
    if (!st) { return; }
    var at = stepAt(st, U.time);
    gotoStep(at.local > 1.2 && U.playing ? at.index : at.index - 1);
  }

  function togglePlay() {
    var st = story();
    U.stopAt = null;
    if (!U.playing && st && U.time >= storyDuration(st) - 0.002) { soften(); U.time = 0; }
    U.playing = !U.playing;
    kick();
  }

  function setLevel(id) {
    if (LEVEL_IDS.indexOf(id) < 0) { return; }
    U.level = id; kick();
  }

  /* Links such as #story-3 and #level-L4-L5 open that story or level. */
  function applyLink(hash, play) {
    var parts = String(hash || "").replace(/^#/, "").split("&"), i, m, done = false;
    for (i = 0; i < parts.length; i++) {
      if ((m = /^story-(\d+)$/.exec(parts[i])) && STORIES[+m[1] - 1]) { pickStory(+m[1] - 1, play); done = true; }
      else if ((m = /^level-(L\d-[LS]\d)$/.exec(parts[i])) && LEVEL_IDS.indexOf(m[1]) >= 0) { setLevel(m[1]); done = true; }
      else if ((m = /^side-([LR])$/.exec(parts[i]))) { U.side = m[1]; done = true; }
      else if (parts[i] === "help") { openHelp(); }
      else if ((m = /^explore-(\d)$/.exec(parts[i])) && +m[1] <= 4) {
        setMode("explore"); soften(); U.ex.hern = +m[1]; done = true;
      }
    }
    if (done) { kick(); }
    return done;
  }

  function build() {
    var i, b, box;
    box = $("storybtns");
    for (i = 0; i < STORIES.length; i++) {
      b = document.createElement("button");
      b.type = "button"; b.className = "chip story"; b.id = "story-btn-" + (i + 1);
      b.setAttribute("data-story", i); b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<b>' + (i + 1) + "</b> ";
      b.appendChild(document.createTextNode(STORIES[i].title));
      box.appendChild(b);
    }
    box = $("levelchips");
    for (i = 0; i < LEVEL_IDS.length; i++) {
      b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.id = "level-btn-" + LEVEL_IDS[i];
      b.setAttribute("data-level", LEVEL_IDS[i]); b.setAttribute("aria-pressed", "false");
      b.textContent = LEVEL_IDS[i];
      box.appendChild(b);
    }
    box = $("stagebtns");
    for (i = 0; i < STAGES.length; i++) {
      b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.id = "stage-btn-" + i;
      b.setAttribute("data-hern", i); b.setAttribute("aria-pressed", "false");
      b.textContent = STAGES[i].name;
      box.appendChild(b);
    }
    if (!STORIES.length) { each('[data-mode="story"]', function (el) { el.disabled = true; }); }
    box = $("leveltext");
    for (i = 0; box && i < LEVELS.length; i++) {
      b = document.createElement("p");
      var strong = document.createElement("strong");
      strong.textContent = LEVELS[i].id + " and the " + LEVELS[i].root + " nerve root.";
      b.appendChild(strong);
      b.appendChild(document.createTextNode(" The pain may travel to " + LEVELS[i].path + ". " + LEVELS[i].weakness + " " + LEVELS[i].reflex));
      box.appendChild(b);
    }
  }

  function wire() {
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button, a") : null;
      if (!b) { return; }
      if (b.hasAttribute("data-mode")) { setMode(b.getAttribute("data-mode")); }
      else if (b.hasAttribute("data-view")) { U.view = b.getAttribute("data-view"); kick(); }
      else if (b.hasAttribute("data-speed")) { U.speed = +b.getAttribute("data-speed"); kick(); }
      else if (b.hasAttribute("data-labels")) { U.labels = b.getAttribute("data-labels"); kick(); }
      else if (b.hasAttribute("data-level")) { setLevel(b.getAttribute("data-level")); }
      else if (b.hasAttribute("data-side")) { U.side = b.getAttribute("data-side"); kick(); }
      else if (b.hasAttribute("data-story")) { pickStory(+b.getAttribute("data-story"), !U.reduced); }
      else if (b.hasAttribute("data-hern")) { soften(); U.ex.hern = +b.getAttribute("data-hern"); kick(); }
      else if (b.hasAttribute("data-quick")) {
        var q = QUICK[b.getAttribute("data-quick")];
        soften();
        U.ex.pose = q.pose; U.ex.flex = q.flex; U.ex.load = q.load; U.ex.quick = b.getAttribute("data-quick");
        kick();
      }
      else if (b.getAttribute("data-show") === "help") { openHelp(); }
      else if (b.hasAttribute("data-show")) {
        ev.preventDefault();
        applyLink(b.getAttribute("data-show"), !U.reduced);
        if (U.mode === "explore") { U.playing = !U.reduced; }
        $("stagecard").scrollIntoView({ behavior: U.reduced ? "auto" : "smooth", block: "start" });
      }
      else if (b.id === "playbtn") { togglePlay(); }
      else if (b.id === "nextstep") { nextStep(); }
      else if (b.id === "prevstep") { prevStep(); }
      else if (b.id === "helpbtn") { openHelp(); }
      else if (b.id === "helpclose") { closeHelp(); }
    });

    $("scrub").addEventListener("input", function () {
      U.time = +this.value; U.playing = false; U.stopAt = null; U.blend = null; kick();
    });
    $("f-flex").addEventListener("input", function () { U.ex.flex = +this.value; U.ex.quick = ""; U.blend = null; kick(); });
    $("f-load").addEventListener("input", function () { U.ex.load = +this.value; U.ex.quick = ""; U.blend = null; kick(); });

    document.addEventListener("keydown", function (ev) {
      var tag = ev.target && ev.target.tagName;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "SUMMARY" || tag === "A") { return; }
      if ($("help") && $("help").open) { return; }
      if (ev.key === " " || ev.code === "Space") { ev.preventDefault(); togglePlay(); }
      else if (ev.key === "ArrowRight" && story()) { ev.preventDefault(); nextStep(); }
      else if (ev.key === "ArrowLeft" && story()) { ev.preventDefault(); prevStep(); }
    });

    if ($("help")) {
      /* a click on the dimmed page behind the panel closes it */
      $("help").addEventListener("click", function (ev) { if (ev.target === this) { closeHelp(); } });
    }
    window.addEventListener("hashchange", function () { applyLink(location.hash, false); });
    document.addEventListener("visibilitychange", function () { last = 0; if (!document.hidden) { kick(); } });

    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onMq = function () {
        U.reduced = !!mq.matches;
        if (U.reduced) { U.blend = null; }
        kick();
      };
      if (mq.addEventListener) { mq.addEventListener("change", onMq); } else if (mq.addListener) { mq.addListener(onMq); }
      U.reduced = !!mq.matches;
      if (U.reduced) { U.playing = false; }
    }
  }

  /* The Get help now panel. It pauses the animation while it is open. */
  function openHelp() {
    var d = $("help");
    if (!d || d.open) { return; }
    U.playing = false; U.stopAt = null; kick();
    if (d.showModal) { d.showModal(); } else { d.setAttribute("open", ""); }
    $("helpclose").focus();
  }
  function closeHelp() {
    var d = $("help");
    if (!d) { return; }
    if (d.close) { d.close(); } else { d.removeAttribute("open"); }
    $("helpbtn").focus();
  }

  Scene.mount({ side: $("side"), axial: $("axial"), map: $("map") });
  build();
  wire();
  if (!applyLink(location.hash, false)) { kick(); }
  render();

  if ($("ver") && self.PINCHED_VERSION) { $("ver").textContent = "Version " + self.PINCHED_VERSION; }

  /* Offline support. The worker only handles this app's own folder. */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () { /* the app works without it */ });
    });
  }

  /* A small handle for tests and screenshots. It is not used by the page. */
  window.PinchedApp = {
    ui: U, state: S, render: render, kick: kick,
    pickStory: pickStory, gotoStep: gotoStep, setMode: setMode, setLevel: setLevel
  };
})();
