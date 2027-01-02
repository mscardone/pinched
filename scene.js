/*
 * Pinched scene: linked sagittal, axial and pain illustrations.
 *
 * This file follows the contract in docs/SCENE_BRIEF.md. It is a classic
 * script that defines window.PinchedScene with version, mount, draw and poses.
 * mount() builds every SVG element once. draw() only changes attributes, and
 * the picture depends on the state alone: no timers, no clock, no random
 * numbers, and no memory of earlier frames.
 *
 * Optional test hook: any closed <path> marked data-part="bone" is tested by
 * tests/check.html for overlap with bones that carry a different data-bone
 * name. A scene without that mark still passes; the check is then reported as
 * skipped.
 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var LEVELS = ["L1-L2", "L2-L3", "L3-L4", "L4-L5", "L5-S1"];
  var POSES = ["stand", "sit", "bend", "lift", "hinge", "walk", "supine",
               "prone", "elbows", "pressup", "backbend"];
  var TOOLS = ["none", "injection", "surgery"];
  var LABELS = ["full", "few", "none"];
  var LAB = 13.5;   /* size of the anatomy labels, in view units */
  var FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';

  var COL = {
    boneLine: "#ab8056",
    annLine: "#4c6887", nucLine: "#4f9d92",
    sacLine: "#8799a4", cord: "#f3e4a4", cordLine: "#bfa040",
    nerve: "#ffdb68", nerveLine: "#aa7017", nerveLit: "#ffd23f",
    red: "#c8402f", redDark: "#8e2417", teal: "#145C60",
    sea: "#A7CEC7", ink: "#11565b", muted: "#55625f", tear: "#34434f",
    med: "#8fc7e8", medLine: "#3f86b5", steel: "#46555a"
  };

  /* ---------- small helpers ---------- */

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function sstep(a, b, x) {
    var u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  }
  function n2(v) { return Math.round(v * 100) / 100; }
  function pt(p) { return n2(p[0]) + " " + n2(p[1]); }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k]; }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
  function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1]); }
  function dist(a, b) { return len(sub(a, b)); }
  function unit(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; }
  function along(p, d, k) { return [p[0] + d[0] * k, p[1] + d[1] * k]; }

  function E(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag), k;
    if (attrs) { for (k in attrs) { e.setAttribute(k, attrs[k]); } }
    if (parent) { parent.appendChild(e); }
    return e;
  }
  /* Set an attribute only when its value changed, to keep the DOM quiet. */
  function A(e, k, v) {
    var c = e._c || (e._c = {});
    if (c[k] !== v) { c[k] = v; e.setAttribute(k, v); }
  }
  function op(e, v) { A(e, "opacity", n2(clamp(v, 0, 1))); }
  function xf(e, x, y, rotDeg) {
    A(e, "transform", "translate(" + n2(x) + " " + n2(y) + ")" +
      (rotDeg ? " rotate(" + n2(rotDeg) + ")" : ""));
  }
  function ell(e, c, rx, ry, rotDeg) {
    xf(e, c[0], c[1], rotDeg || 0);
    A(e, "rx", n2(Math.max(0, rx)));
    A(e, "ry", n2(Math.max(0, ry)));
  }
  function line(e, a, b) {
    A(e, "x1", n2(a[0])); A(e, "y1", n2(a[1]));
    A(e, "x2", n2(b[0])); A(e, "y2", n2(b[1]));
  }

  /* Catmull-Rom curve through points, as cubic Bezier commands after pts[0]. */
  function crSegs(pts) {
    var n = pts.length, d = "", i, p0, p1, p2, p3;
    for (i = 0; i < n - 1; i++) {
      p0 = pts[i > 0 ? i - 1 : 0]; p1 = pts[i]; p2 = pts[i + 1];
      p3 = pts[i + 2 < n ? i + 2 : n - 1];
      d += "C" + n2(p1[0] + (p2[0] - p0[0]) / 6) + " " + n2(p1[1] + (p2[1] - p0[1]) / 6) + " " +
           n2(p2[0] - (p3[0] - p1[0]) / 6) + " " + n2(p2[1] - (p3[1] - p1[1]) / 6) + " " + pt(p2);
    }
    return d;
  }
  function smooth(pts) { return "M" + pt(pts[0]) + crSegs(pts); }
  function smoothClosed(pts) {
    var n = pts.length, d = "M" + pt(pts[0]), i, p0, p1, p2, p3;
    for (i = 0; i < n; i++) {
      p0 = pts[(i - 1 + n) % n]; p1 = pts[i]; p2 = pts[(i + 1) % n]; p3 = pts[(i + 2) % n];
      d += "C" + n2(p1[0] + (p2[0] - p0[0]) / 6) + " " + n2(p1[1] + (p2[1] - p0[1]) / 6) + " " +
           n2(p2[0] - (p3[0] - p1[0]) / 6) + " " + n2(p2[1] - (p3[1] - p1[1]) / 6) + " " + pt(p2);
    }
    return d + "Z";
  }
  function polyD(pts) {
    var d = "M" + pt(pts[0]), i;
    for (i = 1; i < pts.length; i++) { d += "L" + pt(pts[i]); }
    return d;
  }
  /* Sample a Catmull-Rom curve into a polyline, with cumulative lengths. */
  function sampleCurve(pts, per) {
    var out = [pts[0]], n = pts.length, i, s, t, p0, p1, p2, p3, t2, t3;
    for (i = 0; i < n - 1; i++) {
      p0 = pts[i > 0 ? i - 1 : 0]; p1 = pts[i]; p2 = pts[i + 1];
      p3 = pts[i + 2 < n ? i + 2 : n - 1];
      for (s = 1; s <= per; s++) {
        t = s / per; t2 = t * t; t3 = t2 * t;
        out.push([
          0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    return out;
  }
  function cumLen(poly) {
    var c = [0], i;
    for (i = 1; i < poly.length; i++) { c.push(c[i - 1] + dist(poly[i], poly[i - 1])); }
    return c;
  }
  function pointAt(poly, cum, d) {
    var total = cum[cum.length - 1], i = 1, k;
    d = clamp(d, 0, total);
    while (i < cum.length - 1 && cum[i] < d) { i++; }
    k = cum[i] - cum[i - 1];
    return mix(poly[i - 1], poly[i], k > 0 ? (d - cum[i - 1]) / k : 0);
  }
  /* The part of a polyline from its start up to a fraction of its length. */
  function partial(poly, cum, frac) {
    var total = cum[cum.length - 1], d = clamp(frac, 0, 1) * total, out = [poly[0]], i, k;
    for (i = 1; i < poly.length; i++) {
      if (cum[i] <= d) { out.push(poly[i]); }
      else {
        k = cum[i] - cum[i - 1];
        out.push(mix(poly[i - 1], poly[i], k > 0 ? (d - cum[i - 1]) / k : 0));
        break;
      }
    }
    if (out.length < 2) { out.push(poly[0]); }
    return out;
  }

  function label(parent, text, opts) {
    opts = opts || {};
    var e = E("text", {
      "font-family": FONT, "font-size": opts.size || LAB,
      "font-weight": opts.weight || 600, fill: opts.fill || COL.ink,
      stroke: "#fff", "stroke-width": 3.2, "stroke-linejoin": "round",
      "paint-order": "stroke", "text-anchor": opts.anchor || "start",
      "pointer-events": "none"
    }, parent);
    e.textContent = text;
    return e;
  }
  function leader(parent) {
    return E("line", { stroke: COL.teal, "stroke-width": 1.15, "stroke-linecap": "round" }, parent);
  }
  function textW(s, size) { return s.length * (size || LAB) * 0.56; }

  function reset(svg, viewBox) {
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  }
  function gradient(defs, id, x1, y1, x2, y2, stops) {
    var g = E("linearGradient", { id: id, x1: x1, y1: y1, x2: x2, y2: y2 }, defs), i;
    for (i = 0; i < stops.length; i++) {
      E("stop", { offset: stops[i][0], "stop-color": stops[i][1] }, g);
    }
  }
  function dotPattern(defs, id) {
    var p = E("pattern", { id: id, width: 5, height: 5, patternUnits: "userSpaceOnUse" }, defs);
    E("circle", { cx: 1.3, cy: 1.3, r: 0.95, fill: COL.redDark }, p);
    E("circle", { cx: 3.8, cy: 3.8, r: 0.95, fill: COL.redDark }, p);
  }

  /* Paint servers are local to each SVG so a hidden tab can never
     suppress the shading in the other two views. */
  function wash(defs, id, colors) {
    var g = E("radialGradient", { id: id, cx: "42%", cy: "35%", r: "70%" }, defs);
    colors.forEach(function (color, i) {
      E("stop", { offset: i / (colors.length - 1), "stop-color": color }, g);
    });
    return "url(#" + id + ")";
  }
  function materials(defs, suffix) {
    /* Build a trabecular lattice once. The larger cavities follow
       the axis of compression. Small scallops break up the spaces
       between them. A recess has a shadowed roof and lit lower lip. */
    var p = E("pattern", { id:"marrow"+suffix, patternUnits:"userSpaceOnUse",
      width:43, height:41, patternTransform:"rotate(9)" },defs);
    var cavities = ["","","",""], ledges = "", wisps = "";
    function fraction(n) { return n - Math.floor(n); }
    for (var j=1; j<=460; j++) {
      var x = 43*fraction(j*0.754877666), y = 41*fraction(j*0.569840291);
      var tilt = 0.45*Math.sin(x*0.39+y*0.18) + 0.34*Math.sin(31*j);
      var radius = 0.19 + 0.87*Math.pow(fraction(67.8321*j),1.62);
      var depth = radius * (1.1 + 0.86*fraction(8.143*j));
      function pore(u,v) {
        return [x + radius*u + tilt*depth*v,y + depth*v];
      }
      var a = pore(-0.94,0.2), b = pore(0.78,-0.45), c = pore(0.28,0.82);
      var roof = "M"+pt(a)+"C"+pt(pore(-0.94,-1.14))+" "+pt(pore(0.24,-1.27))+" "+pt(b);
      var lip = "C"+pt(pore(1.02,0.14))+" "+pt(pore(0.76,0.35))+" "+pt(c)+
        "Q"+pt(pore(-0.72,1.36))+" "+pt(a);
      cavities[j%4] += roof + lip + "Z";
      ledges += roof;
      wisps += "M"+pt(b)+lip;
    }
    cavities.forEach(function (d,i) {
      E("path",{d:d,fill:["#e6bd90","#d59860","#bc8451","#e1ad73"][i],
        stroke:"#dbb185","stroke-width":0.25,opacity:0.73},p);
    });
    E("path",{d:ledges,stroke:"#8d5225","stroke-width":0.32,fill:"none",opacity:0.57},p);
    E("path",{d:wisps,stroke:"#fffaf0","stroke-width":0.35,fill:"none",
      transform:"translate(0.06 0.18)",opacity:0.96},p);
    gradient(defs, "bevel"+suffix, 0, 0, 0.22, 1,
      [[0,"#fffbec"],[0.36,"#f8dfc0"],[0.76,"#d9ae84"],[1,"#aa744a"]]);
    gradient(defs, "facet"+suffix, 0, 0, 0.8, 1,
      [[0,"#717281"],[0.46,"#e6e6e7"],[0.7,"#a9acbc"],[1,"#616579"]]);
    return {
      defs: defs, suffix: suffix, count: 0,
      bevel: "url(#bevel"+suffix+")", facet: "url(#facet"+suffix+")",
      socket: wash(defs, "socket"+suffix, ["#a47247","#c79a6e","#dfb78e","#ffebcd"]),
      bone: wash(defs, "bone" + suffix, ["#fff5e5","#fff0dc","#f9e4cb","#f2d5b7","#d7ad85"]),
      wall: wash(defs, "wall" + suffix, ["#e4eff7","#abc6df","#809bbc","#536e8e"]),
      gel: wash(defs, "gel" + suffix, ["#e4f6f2","#c3e6df","#90c3bd","#669b98"]),
      fluid: wash(defs, "fluid" + suffix, ["#ebf6fa","#b1ceda","#7c9bad"]),
      nerve: wash(defs, "root" + suffix, ["#fff8ac","#ffd84a","#e89519"]),
      hot: wash(defs, "hot" + suffix, ["#ffdda0","#ff8050","#c8402f"]),
      cell: wash(defs, "cell" + suffix, ["#287b82","#c0ece6","#ffffff","#47878c"]),
      pores: "url(#marrow" + suffix + ")"
    };
  }

  function cortex(g, d, paint, name) {
    var id = "cortex" + paint.suffix + paint.count++;
    var clip = E("clipPath", { id:id }, paint.defs);
    var mask = E("path", { d:d }, clip);
    var attrs = { d:d, fill:paint.bone, stroke:"#bd946e", "stroke-width":0.52 };
    if (name) { attrs["data-part"] = "bone"; attrs["data-bone"] = name; }
    var edge = E("path", attrs, g);
    var inner = E("g", { "clip-path":"url(#"+id+")" },g);
    var layers = [mask,edge,E("path", { d:d, fill:paint.pores, "fill-opacity":0.32 },inner)];
    /* Work inwards from the true cut boundary so the soft bevel
       never increases the silhouette or bridges the disc space. */
    [[11,"#a65e30",0.085],[7.6,"#ffefd6",0.26],[5.7,"#fff3df",0.42],
     [4.3,paint.bevel,0.76],[2.2,"#9f663b",0.28],[1.3,"#fff4df",0.67]].forEach(function (pass) {
      layers.push(E("path", { d:d, fill:"none", stroke:pass[1], "stroke-opacity":pass[2],
        "stroke-width":pass[0], "stroke-linejoin":"round" },inner));
    });
    return function (path) {
      layers.forEach(function (layer) { A(layer,"d",path); });
    };
  }

  /* ---------- state ---------- */

  function num(v, d, lo, hi) {
    return (typeof v === "number" && isFinite(v)) ? clamp(v, lo, hi) : d;
  }
  function pick(v, list, d) { return list.indexOf(v) >= 0 ? v : d; }

  function normalize(s) {
    s = s || {};
    var o = {
      level: pick(s.level, LEVELS, "L5-S1"),
      side: pick(s.side, ["L", "R"], "R"),
      flex: num(s.flex, 0, -1, 1),
      load: num(s.load, 0.3, 0, 1),
      tear: num(s.tear, 0, 0, 1),
      hern: num(s.hern, 0, 0, 4),
      swell: num(s.swell, 0, 0, 1),
      pain: num(s.pain, 0, 0, 1),
      reach: num(s.reach, 0, 0, 1),
      pose: pick(s.pose, POSES, "stand"),
      cells: num(s.cells, 0, 0, 1),
      tool: pick(s.tool, TOOLS, "none"),
      toolK: num(s.toolK, 0, 0, 1),
      labels: pick(s.labels, LABELS, "full"),
      /* with reduced motion the clock is ignored, so nothing pulses or drifts */
      t: (!s.reduced && typeof s.t === "number" && isFinite(s.t)) ? s.t : 0,
      reduced: !!s.reduced
      /* canal, height, slip and zone are reserved for version 2. They are
         accepted and their defaults (0, 1, 0, "paracentral") are drawn. */
    };
    var m = s.poseMix;
    if (m && POSES.indexOf(m.from) >= 0 && POSES.indexOf(m.to) >= 0) {
      o.mixFrom = m.from; o.mixTo = m.to; o.mixK = num(m.k, 0, 0, 1);
    } else {
      o.mixFrom = o.pose; o.mixTo = o.pose; o.mixK = 0;
    }
    o.li = LEVELS.indexOf(o.level);
    o.sgn = o.side === "R" ? 1 : -1;
    return o;
  }

  /* =====================================================================
   * Side view
   * ===================================================================== */

  var U = 1.2;                      /* drawing units per model unit */
  var VERT = [
    { n: "T12", D: 50, H: 37, sp: 34 },
    { n: "L1", D: 52, H: 39, sp: 40 },
    { n: "L2", D: 54, H: 40, sp: 42 },
    { n: "L3", D: 56, H: 41, sp: 42 },
    { n: "L4", D: 57, H: 41, sp: 40 },
    { n: "L5", D: 57, H: 39, sp: 23 },
    { n: "S1", D: 55, H: 38, sp: 0 }
  ];
  /* One entry per disc, from T12-L1 down to L5-S1. h is the height, w the
     resting wedge (lordosis), F and E the flexion and extension range, all in
     degrees. The lower joints share more of the motion. */
  var JOINT = [
    { h: 10, w: 2, F: 4, E: 2 },
    { h: 11, w: 5, F: 6, E: 3 },
    { h: 12, w: 7, F: 7, E: 3 },
    { h: 13, w: 9, F: 8, E: 3 },
    { h: 14, w: 7, F: 11, E: 4 },
    { h: 14, w: 8, F: 11, E: 4 }
  ];
  var SAC_X = 4.5 * U, SAC_W = 17 * U, LAM_GAP = 2 * U;
  var SACRUM = { x: 246, y: 436, r: rad(-26) };
  (function () {
    var i, v;
    for (i = 0; i < VERT.length; i++) {
      v = VERT[i]; v.D *= U; v.H *= U; v.sp *= U;
      v.xl = v.D / 2 + SAC_X + SAC_W + LAM_GAP;
    }
    for (i = 0; i < JOINT.length; i++) { JOINT[i].h *= U; }
  })();

  function tf(v, x, y) {
    var c = Math.cos(v.r), s = Math.sin(v.r);
    return [v.x + x * c - y * s, v.y + x * s + y * c];
  }
  function jointFlex(j, flex) {
    var J = JOINT[j], a = (J.F + J.E) / 2, b = (J.F - J.E) / 2;
    return a * flex + b * flex * flex;
  }
  /* Total lumbar flexion in degrees, L1 to the sacrum. */
  function lumbarFlex(flex) {
    var s = 0, j;
    for (j = 1; j < 6; j++) { s += jointFlex(j, flex); }
    return s;
  }
  function discH(j, load) { return JOINT[j].h * (1.05 - 0.16 * load); }

  /* Position and tilt of every vertebra, built upward from a fixed sacrum.
     Each joint turns about a point in the back half of its disc, so flexion
     narrows the front of the disc and opens the back. */
  function chain(flex, load) {
    var V = [], j, lo, a, b, r, h, px, pv, c, s, ly;
    V[6] = { x: SACRUM.x, y: SACRUM.y, r: SACRUM.r };
    for (j = 5; j >= 0; j--) {
      lo = V[j + 1]; a = VERT[j]; b = VERT[j + 1];
      r = lo.r + rad(JOINT[j].w - jointFlex(j, flex));
      h = discH(j, load);
      px = 0.15 * Math.min(a.D, b.D);
      pv = tf(lo, px, -b.H / 2 - h / 2);
      c = Math.cos(r); s = Math.sin(r); ly = a.H / 2 + h / 2;
      V[j] = { x: pv[0] - (px * c - ly * s), y: pv[1] - (px * s + ly * c), r: r };
    }
    return V;
  }

  function bodyPath(D, H) {
    var a = D / 2, b = H / 2, c = 4.5, w = 6.7;
    return "M" + [-a + c, -b] + "Q" + [0,-b+1.6,a - c, -b] + "Q" + [a, -b, a, -b + c] +
      "Q" + [a - w, 0, a, b - c] + "Q" + [a, b, a - c, b] + "Q" + [0,b-1.3,-a + c, b] +
      "Q" + [-a, b, -a, b - c] + "Q" + [-a + w, 0, -a, -b + c] + "Q" + [-a, -b, -a + c, -b] + "Z";
  }
  function archPath(v) {
    var x = v.xl, L = v.sp;
    return "M"+[x+1,-5]+" C"+[x+2,-18,x+12,-20,x+16,-11]+
      " C"+[x+21,1,x+L-14,-10,x+L-5,-6]+
      " C"+[x+L+4,-2,x+L+3,20,x+L-5,17]+
      " C"+[x+L-15,12,x+18,7,x+13,20]+
      " C"+[x+9,27,x-1,24,x,15]+"Z";
  }
  function sacrumPath() {
    var p = [
      "M", -24.5, -19, "L", 24.5, -19, "Q", 27.5, -19, 27.8, -16, "L", 49, -8, "L", 57, -6,
      "Q", 65, 3, 62, 13, "Q", 71, 24, 62, 34, "Q", 66, 46, 56, 54, "L", 50, 84,
      "Q", 47, 93, 40, 90, "Q", 28, 57, 1, 43, "Q", -22, 26, -27.5, -10,
      "Q", -28, -19, -24.5, -19, "Z"
    ], d = "", i;
    for (i = 0; i < p.length; i++) {
      d += (typeof p[i] === "number") ? n2(p[i] * U) + " " : p[i];
    }
    return d;
  }

  var SIDE = null;

  /* Blend one sector of an ellipse into a taper. The outline is
     continuous at the shoulders, including before the fissure opens. */
  function nucleusPath(center, rx, ry, rotation, tip, width, growth) {
    var u = [Math.cos(rotation), Math.sin(rotation)], v = [-u[1], u[0]];
    var delta = sub(tip, center);
    var bearing = Math.atan2(dot(delta, v) / ry, dot(delta, u) / rx);
    var normal = unit([-delta[1], delta[0]]), points = [];
    for (var i = -24; i < 24; i++) {
      var a = i * Math.PI / 24, t = a + bearing;
      var p = add(along(center, u, rx * Math.cos(t)), mul(v, ry * Math.sin(t)));
      var weight = growth * Math.exp(-Math.pow(a / (0.8 - 0.38 * growth), 2));
      points.push(mix(p, along(tip, normal, width * Math.sin(5 * a)), weight));
    }
    return smoothClosed(points);
  }

  /* The fragment has a narrow attachment and an asymmetric free end.
     Scale the two outlines in the disc frame. This keeps the contact
     envelope and the resorbing outer surface in the same coordinates. */
  function fragmentLayers(parent,paint) {
    var group = E("g",null,parent);
    var neck = E("path",{fill:"#8dbeb8"},group);
    var outline = "M-0.98 -0.18 C-1.06 -0.7 -0.56 -1.04 -0.13 -1 "+
      "C0.63 -0.96 1 -0.38 1 0.1 C1 0.69 0.54 1.06 -0.04 0.98 "+
      "C-0.79 0.89 -1.02 0.41 -0.98 -0.18Z";
    var edge = E("path",{d:outline,fill:paint.gel,stroke:"#418788","stroke-width":0.14},group);
    var core = E("path",{d:outline,fill:paint.gel},group);
    return function (base, head, width, rx, ry, angle, e, q, cells) {
      var visibility = sstep(0,0.12,e);
      op(group,visibility);
      var normal = [-Math.sin(rad(angle)),Math.cos(rad(angle))];
      var top = along(base,normal,width), bottom = along(base,normal,-width);
      var bend = mix(base,head,0.28);
      A(neck,"d","M"+pt(top)+"Q"+pt(along(bend,normal,width))+" "+pt(along(head,normal,ry*0.5))+
        "L"+pt(along(head,normal,-ry*0.5))+"Q"+pt(along(bend,normal,-width))+" "+pt(bottom)+"Z");
      op(neck,(1-sstep(0.1,0.35,q))*(1-0.63*cells));
      var origin = "translate("+pt(head)+") rotate("+angle+") scale(";
      A(edge,"transform",origin+rx+" "+ry+")");
      op(edge,1-0.82*cells);
      var size = 0.98-0.31*cells;
      A(core,"transform",origin+rx*size+" "+ry*size+")");
    };
  }

  function buildSide(svg) {
    reset(svg, "0 0 400 520");
    var R = { svg: svg }, defs = E("defs", null, svg), i, j, o, g, k;
    var paint = materials(defs, "Side");
    dotPattern(defs, "pinched-dots-side");

    var cam = R.cam = E("g", null, svg);

    /* The epidural fat is visible between the endplates and dura.
       Paint it behind bone and disc so their edges mask it naturally. */
    gradient(defs,"canal-depth",0,0,1,0,[[0,"#b68965"],[0.46,"#f6dec0"],[1,"#ba936f"]]);
    R.bed = E("path",{fill:"url(#canal-depth)",opacity:0.77},cam);
    R.dura = E("path",{fill:"none",stroke:"#fff9ef","stroke-width":2.2},cam);
    gradient(defs,"rim-light",0,0,0.1,1,[[0,"#effaff"],[0.23,"#9ab1c7"],[0.58,"#fafcff"],[1,"#57718f"]]);
    var lustre = E("radialGradient",{id:"gel-light",cx:"50%",cy:"50%",r:"50%"},defs);
    [0,0.45,1].forEach(function (u) {
      E("stop",{offset:u,"stop-color":"#ffffff","stop-opacity":0.9*(1-u)},lustre);
    });
    /* discs */
    var gD = E("g", null, cam);
    R.discs = [];
    for (j = 0; j < 6; j++) {
      o = {};
      o.tint = E("linearGradient",{ id:"disc-depth-"+j, gradientUnits:"userSpaceOnUse" },defs);
      [[0,"#52647f"],[0.12,"#86a0bc"],[0.34,"#bad4ea"],[0.47,"#9ebdd9"],
       [0.8,"#7a94b0"],[1,"#485971"]].forEach(function (color) {
        E("stop",{offset:color[0],"stop-color":color[1]},o.tint);
      });
      o.ann = E("path", { fill: "url(#disc-depth-"+j+")", stroke: COL.annLine, "stroke-width": 1.1, "stroke-linejoin": "round" }, gD);
      o.rings = [];
      for (k = 0; k < 10; k++) {
        o.rings.push(E("path", { fill: k%2 ? "#698bad" : "#c6e0f7", "fill-opacity":0.045,
          stroke: k%2 ? "#677f9b" : "url(#rim-light)", "stroke-width":0.41, "stroke-opacity":0.63 },gD));
      }
      o.collar = E("ellipse",{fill:"none",stroke:"#d3f5ef","stroke-width":0.35,opacity:0.58},gD);
      o.nuc = E("ellipse", { fill: paint.gel, stroke: "#72a4a8", "stroke-width": 0.52 }, gD);
      R.discs.push(o);
    }
    /* The nucleus follows the fissure inside the affected disc. */
    g = E("g", null, cam);
    R.tears = [];
    for (k = 0; k < 3; k++) {
      R.tears.push(E("path", { fill: "none", stroke: COL.tear, "stroke-width": 1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g));
    }
    R.nucFill = E("path", { fill:paint.gel, stroke:"#76a4aa", "stroke-width":0.44 }, g);
    R.wallOver = E("path", { fill: "none", stroke: "#5d728d", "stroke-width": 0.6, "stroke-linecap": "round" }, g);

    R.sheen = [];
    for (j=0;j<6;j++) { R.sheen.push(E("ellipse",{fill:"url(#gel-light)"},cam)); }

    /* bones: arch behind, then the body */
    R.vg = []; R.gg = []; R.processes = [];
    var gV = E("g", null, cam);
    for (i = 0; i < 7; i++) {
      g = E("g", null, gV);
      if (i < 6) {
        var v = VERT[i], x = v.xl, w = v.D / 2 - 3, y = v.H / 2 - 1.6;
        var arch = E("g",null,g);
        R.processes.push(arch);
        cortex(arch, archPath(v), paint, v.n);
        /* Light falls across the lamina. The ridge fans into the
           process, with a recessed shelf just below it. */
        var ridge = E("g",{transform:"translate("+x+" 0) scale("+(v.sp/48)+" 1)"},arch);
        E("path",{d:"M8 -10 Q15 3 32 -1 T45 4 C34 -1 20 11 9 4Z",fill:"#fff9e3",opacity:0.33},ridge);
        E("path",{d:"M9 19 Q17 5 38 10 Q19 6 10 9Z",fill:"#a26940",opacity:0.28},ridge);
        for (k=0;k<6;k++) {
          var dy = k*1.48+0.42*Math.sin(k*1.3);
          E("path",{d:"M11 "+(dy-6)+" Q17 "+(dy+3)+" 30 "+dy+" T45 "+(dy+2),
            stroke:k%3 ? "#fff6db" : "#c28853",opacity:0.13,fill:"none","stroke-width":0.27},ridge);
        }
        cortex(g, bodyPath(v.D, v.H), paint, v.n);
        [-1,1].forEach(function (sign) {
          var lip = "M"+[-w,sign*y]+" q"+[w,-sign*2.5,2*w,0];
          E("path", { d:lip, stroke:"#93613f", "stroke-width":1.25, opacity:0.31, fill:"none" },g);
          E("path", { d:lip, transform:"translate(0 "+(-sign*0.78)+")",
            stroke:"#fff9e7", "stroke-width":0.4, fill:"none" },g);
        });
      } else {
        cortex(g, sacrumPath(), paint, "S1");
        for (k=0;k<2;k++) {
          E("ellipse",{rx:3.5,ry:6.7,fill:paint.socket,stroke:"#ffedce","stroke-width":0.75,
            transform:"translate("+(65+k)+" "+(8+22*k)+") rotate(-12)"},g);
        }
        for (k = 0; k < 3; k++) {
          E("ellipse", { rx: 5.5-k*0.65, ry: 8.5-k, fill: paint.socket, stroke:"#ffecd1", "stroke-width":0.8,
            transform:"translate("+(26+11*k)+" "+(16+24*k)+") rotate(-28)" }, g);
        }
      }
      R.vg.push(g);
    }

    /* nerve sac, cord, cauda equina, roots */
    R.sac = E("path", { fill: paint.fluid, stroke: COL.sacLine, "stroke-width": 1.1, "stroke-linejoin": "round" }, cam);
    R.duralEdges = [];
    for (k=0;k<2;k++) {
      R.duralEdges.push([8,5,2.4,0.9].map(function (w,n) {
        return E("path",{fill:"none",stroke:["#455674","#607899","#849eb5","#e6f4f8"][n],
          opacity:[0.13,0.25,0.6,0.92][n],"stroke-width":w},cam);
      }));
    }
    R.strands = []; R.filaments = []; R.shine = [];
    for (k = 0; k < 6; k++) {
      R.filaments.push(E("path", { fill:"none", stroke:"#916326", "stroke-width":2.42, opacity:0.51 },cam));
      R.strands.push(E("path", { fill: "none", stroke: k%2 ? "#ffdc52" : "#ffc331", "stroke-width": 1.95, "stroke-linecap": "round", opacity: 0.9 }, cam));
    }
    for (k=0;k<6;k++) {
      R.shine.push(E("path",{fill:"none",stroke:"#fff6b2","stroke-width":0.66,
        transform:"translate(-0.33 -0.2)",opacity:0.85},cam));
    }
    R.cord = E("path", { fill: COL.cord, stroke: COL.cordLine, "stroke-width": 1, "stroke-linejoin": "round" }, cam);
    R.rootUnder = []; R.rootOver = []; R.rootLight = [];
    for (i = 0; i < 6; i++) {
      R.rootUnder.push(E("path", { fill: "none", stroke: COL.nerveLine, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam));
    }
    for (i = 0; i < 6; i++) {
      R.rootOver.push(E("path", { fill: "none", stroke: COL.nerve, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam));
    }

    for (i = 0; i < 6; i++) {
      R.rootLight.push(E("path", { fill:"none", stroke:"#fff6b3", "stroke-width":1.25,
        transform:"translate(-0.58 -0.5)", "stroke-linecap":"round" },cam));
    }
    var contourLight = E("linearGradient",{id:"spine-contour",x1:0,x2:1,y1:0,y2:0},defs);
    [[0,"#b98a60",1],[0.09,"#fff6df",1],[0.3,"#f3dec0",1],[0.54,"#d1a374",1],
     [0.69,"#976038",0.83],[0.82,"#b07642",0.38],[1,"#af7342",0]].forEach(function (v) {
      E("stop",{offset:v[0],"stop-color":v[1],"stop-opacity":v[2]},contourLight);
    });
    /* Facets behind the plane of section. */
    var gG = E("g", null, cam);
    for (i = 0; i < 7; i++) {
      g = E("g", null, gG);
      v = VERT[i];
      var joint = E("g", { transform:"translate("+v.xl+" 0)" },g);
      var process = "M0 1 C-1 -16 -4 -26 3 -34 C8 -41 18 -42 20 -35 "+
        "C24 -27 13 -20 18 -11 Q20 -5 26 -3 L26 10 ";
      process += "C16 14 23 26 18 32 C12 39 1 34 1 27 Q-1 16 0 1Z";
      if (i === 6) {
        process = "M0 1 C-1 -16 -4 -26 3 -34 C8 -41 18 -42 20 -35 "+
          "C24 -27 13 -20 15 -13 Q16 -5 11 3 Q6 10 1 12Z";
        E("path",{d:process,fill:paint.bone},joint);
        E("path",{d:"M20 -35 C24 -27 13 -20 15 -13 Q16 -5 11 3",fill:"none",stroke:"#b5875c","stroke-width":0.45},joint);
      }
      E("path",{d:process,fill:"url(#spine-contour)"},joint);
      E("path",{d:process,fill:paint.pores,opacity:0.13},joint);
      E("path",{d:"M0 1 Q0 -5 -1 -14 C-4 -28 4 -39 13 -39 Q20 -39 21 -31",
        stroke:"#b58962","stroke-width":0.43,fill:"none"},joint);
      E("path",{d:"M0 -14 C-3 -30 16 -42 21 -33 Q19 -24 17 -22 C15 -33 3 -22 0 -14Z",
        fill:paint.facet,stroke:"#746257","stroke-width":0.54},joint);
      E("path",{d:"M0 -16 C0 -30 15 -40 20 -33",fill:"none",stroke:"#fbf9ff","stroke-width":0.73},joint);
      E("path",{d:"M1 -13 C3 -17 14 -30 16 -22",fill:"none",stroke:"#a66b3b","stroke-width":1.1,opacity:0.74},joint);
      E("path",{d:"M3 11 C-1 -5 0 -17 12 -22",fill:"none",stroke:"#fff5dc","stroke-width":1.15,opacity:0.82},joint);
      for (k=0;k<4 && i<6;k++) {
        E("path",{d:"M"+(3+k*2.4)+" "+(-9-k)+" q-2 9 1 18 t-1 14",
          stroke:k%2 ? "#fff9e6" : "#c68449","stroke-width":0.55,opacity:0.18,fill:"none"},joint);
      }
      R.gg.push(g);
    }

    /* irritation, the lit root and the herniated piece */
    var flare = E("radialGradient",{id:"irritation"},defs);
    [0,0.45,1].forEach(function (t) {
      E("stop",{offset:t,"stop-color":COL.red,"stop-opacity":1-t},flare);
    });
    R.halo = E("ellipse", { fill:"url(#irritation)" }, cam);
    R.haloDots = E("ellipse", { fill: "url(#pinched-dots-side)" }, cam);
    R.glow = E("path", { fill: "none", stroke: COL.red, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam);
    R.relief = E("linearGradient",{id:"root-relief",gradientUnits:"userSpaceOnUse"},defs);
    [[0,"#ffe97e",0],[0.18,"#ffdf56",0.28],[0.39,"#ffca23",1],
     [0.8,"#ffcb2e",1],[1,"#e78e17",0.12]].forEach(function (stop) {
      E("stop",{offset:stop[0],"stop-color":stop[1],"stop-opacity":stop[2]},R.relief);
    });
    R.warmth = E("linearGradient",{id:"root-heat",gradientUnits:"userSpaceOnUse"},defs);
    [[0,0],[0.2,0.28],[0.49,1],[0.67,0.96],[1,0]].forEach(function (stop) {
      E("stop",{offset:stop[0],"stop-color":"#ef4b24","stop-opacity":stop[1]},R.warmth);
    });
    R.lightFall = E("linearGradient",{id:"root-light",gradientUnits:"userSpaceOnUse"},defs);
    [[0,0],[0.36,0.8],[0.64,0.68],[1,0]].forEach(function (stop) {
      E("stop",{offset:stop[0],"stop-color":"#fff7b3","stop-opacity":stop[1]},R.lightFall);
    });
    R.litUnder = E("path", { fill: "none", stroke: "url(#root-relief)", opacity:0.62, "stroke-width": 5.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam);
    R.litOver = E("path", { fill: "none", stroke: "url(#root-relief)", "stroke-width": 4.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam);
    R.swollen = E("path", { fill: "none", stroke: "url(#root-heat)", "stroke-linecap":"round" }, cam);
    R.gloss = E("path", { fill:"none", stroke:"url(#root-light)", "stroke-width":1.6,
      transform:"translate(-0.72 -0.3)", "stroke-linecap":"round", opacity:0.49 },cam);
    R.fragment = fragmentLayers(cam,paint);
    R.cells = [];
    for (k = 0; k < 10; k++) {
      R.cells.push(E("circle", { r: 2.1, fill: paint.cell, stroke: COL.teal, "stroke-width": 0.1 }, cam));
    }
    R.pulses = [];
    for (k = 0; k < 3; k++) {
      R.pulses.push(E("circle", { r: 2.8, fill: "url(#irritation)" }, cam));
    }
    R.arrows = [E("path", { fill: "none", stroke: COL.teal, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam),
                E("path", { fill: "none", stroke: COL.teal, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, cam)];

    /* tools */
    R.needle = E("g", null, cam);
    R.medicine = E("circle", { fill: COL.med, stroke: COL.medLine, "stroke-width": 1.2, "stroke-dasharray": "0.1 3", "stroke-linecap": "round" }, R.needle);
    R.needleShaft = E("line", { stroke: COL.steel, "stroke-width": 1.5, "stroke-linecap": "round" }, R.needle);
    R.barrel = E("line", { stroke:"#789eaa", "stroke-width":4.5, "stroke-linecap":"round" }, R.needle);
    R.needleHub = E("line", { stroke: COL.teal, "stroke-width": 5, "stroke-linecap": "round" }, R.needle);
    R.surg = E("g", null, cam);
    R.surgShaft = E("line", { stroke: COL.steel, "stroke-width": 2.6, "stroke-linecap": "round" }, R.surg);
    R.glint = E("line", { stroke:"#c2d9de", "stroke-width":1, "stroke-linecap":"round" }, R.surg);
    R.surgJaw = [E("line", { stroke: COL.steel, "stroke-width": 2, "stroke-linecap": "round" }, R.surg), E("line", { stroke: COL.steel, "stroke-width": 2, "stroke-linecap": "round" }, R.surg)];
    R.surgPiece = E("ellipse", { fill: paint.gel, stroke: COL.nucLine, "stroke-width": 1 }, R.surg);

    /* labels, in screen space so that the text keeps its size when the camera moves */
    var gL = R.labels = E("g", null, svg);
    R.names = [];
    for (i = 0; i < 7; i++) {
      R.names.push(label(gL, VERT[i].n, { anchor: "middle", size: 15, weight: 700, fill: "#145C60" }));
    }
    R.front = label(gL, "Front of body", { size: 12.5, fill: COL.muted });
    A(R.front, "x", 8); A(R.front, "y", 17);
    R.back = label(gL, "Back", { size: 12.5, fill: COL.muted, anchor: "end" });
    A(R.back, "x", 392); A(R.back, "y", 17);
    function lab(text, anchor) { return { text: text, line: leader(gL), el: null, anchor: anchor }; }
    R.left = [lab("Vertebra", "end"), lab("Disc wall", "end"), lab("Soft center", "end"), lab("Disc", "end")];
    R.right = [lab("Spinous process", "start"), lab("Facet joint", "start"), lab("Nerve sac", "start"), lab("Nerve root", "start")];
    R.left.concat(R.right).forEach(function (l) { l.el = label(gL, l.text, { anchor: l.anchor }); });

    /* Cross-fade out before changing the words at a stage boundary.
       Every text node and leader is mounted once. */
    R.stage = ["Bulge","Protrusion","Extrusion","Fragment"].map(function (t) {
      return label(gL,t,{size:17,weight:700,fill:COL.teal});
    });
    R.roots = ["L2","L3","L4","L5","S1"].map(function (root) {
      return label(gL,root+" nerve root",{size:16,weight:700,fill:COL.teal});
    });
    R.pointers = [0,1].map(function () {
      var group = E("g",null,gL);
      return { group:group, rim:E("line",{stroke:"#fff","stroke-width":3.8},group),
        line:E("line",{stroke:COL.teal,"stroke-width":1.7},group),
        dot:E("circle",{r:3.6,fill:COL.teal,stroke:"#fff","stroke-width":1.4},group) };
    });
    R.fig = buildFigure(svg);
    return R;
  }

  /* Height of what sits behind the disc, measured backward from the line
     through the two back corners of the disc. Each blob is { u, v, rx, ry }. */
  function profile(blobs, u) {
    var best = 0, i, b, q, v;
    for (i = 0; i < blobs.length; i++) {
      b = blobs[i];
      if (b.ry <= 0.01) { continue; }
      q = (u - b.u) / b.ry;
      if (q > -1 && q < 1) {
        v = b.v * (1 - Math.pow(q, 6)) + b.rx * Math.sqrt(1 - q * q);
        if (v > best) { best = v; }
      }
    }
    return best;
  }

  function drawSide(R, s) {
    var V = chain(s.flex, s.load), i, j, k;
    var ja = s.li + 1;                       /* index of the affected disc */
    var h = s.hern;
    var breach = sstep(2, 2.32, h), e = sstep(2.26, 3, h), q = sstep(3, 4, h);
    /* Keep the lesion in local disc coordinates. Changing posture or
       unloading during exercise must never retract the posterior edge. */
    var fixed = sstep(0, 1, h);
    var soft = s.cells;

    for (i = 0; i < 7; i++) {
      xf(R.vg[i], V[i].x, V[i].y, deg(V[i].r));
      xf(R.gg[i], V[i].x, V[i].y, deg(V[i].r));
    }

    /* ----- discs ----- */
    var G = null;                            /* geometry of the affected disc */
    for (j = 0; j < 6; j++) {
      var up = V[j], lo = V[j + 1], a = VERT[j], b = VERT[j + 1], o = R.discs[j];
      var UA = tf(up, -a.D / 2 + 2.2, a.H / 2 - 1.2), UP = tf(up, a.D / 2 - 2.2, a.H / 2 - 1.2);
      var LA = tf(lo, -b.D / 2 + 2.2, -b.H / 2 + 1.2), LP = tf(lo, b.D / 2 - 2.2, -b.H / 2 + 1.2);
      var nrm = unit([Math.cos(up.r) + Math.cos(lo.r), Math.sin(up.r) + Math.sin(lo.r)]);
      var cau = [-nrm[1], nrm[0]];
      var MA = mid(UA, LA), MP = mid(UP, LP);
      var base = (1.2 + 2.0 * s.load) * U;
      var aA = base, aP = base;
      if (j === ja) {
        aP = lerp(base, 1.8 * U, fixed) + (2.6 * sstep(0, 1, h) + 5.45 * sstep(1, 2, h) * (1 - 0.45 * e)) * U;
      }
      line(o.tint,mid(UA,UP),mid(LA,LP));
      A(o.ann, "d", "M" + pt(UA) + "L" + pt(UP) + "Q" + pt(along(MP, nrm, 2 * aP)) + " " + pt(LP) +
        "L" + pt(LA) + "Q" + pt(along(MA, nrm, -2 * aA)) + " " + pt(UA) + "Z");
      for (k = 0; k < 10; k++) {
        var f = (k+1)/11;
        var rimA = along(MA,nrm,-aA + f*13), rimP = along(MP,nrm,aP - f*15);
        var cap = mul(cau,dist(UP,LP)*(0.59-0.20*f));
        var lip = mul(cau,dist(UA,LA)*(0.59-0.20*f));
        var ta = mix(UA,LA,0.18*f), tp = mix(UP,LP,0.18*f);
        var ba = mix(LA,UA,0.18*f), bp = mix(LP,UP,0.18*f);
        /* Each quadrant meets its neighbour tangentially. */
        var rail = 0.13 + 0.20*f;
        A(o.rings[k],"d","M"+pt(rimA)+"C"+pt(sub(rimA,lip))+" "+pt(mix(ta,tp,rail))+" "+pt(mid(ta,tp))+
          "S"+pt(sub(rimP,cap))+" "+pt(rimP)+"C"+pt(add(rimP,cap))+" "+pt(mix(bp,ba,rail))+" "+pt(mid(ba,bp))+
          "S"+pt(add(rimA,lip))+" "+pt(rimA)+"Z");
      }
      /* The soft center shifts a few percent of the disc depth: backward in
         flexion, forward in extension. */
      var shift = 0.04 * s.flex * (j === ja ? 1 - fixed : 1) + (j === ja ? 0.045 * sstep(0, 2, h) : 0);
      var nc = mix(MA, MP, 0.5 + shift);
      var depth = dist(MA, MP), hgt = (dist(UA, LA) + dist(UP, LP)) / 2;
      var nrx = 0.318 * depth, nry = 0.29 * hgt * (j === ja ? 1 - 0.12 * e : 1);
      var rot = deg((up.r + lo.r) / 2);
      ell(o.collar,nc,nrx+1.3,nry+0.53,rot);
      ell(o.nuc, nc, nrx, nry, rot);
      ell(R.sheen[j],along(along(nc,nrm,-nrx*0.26),cau,-nry*0.54),nrx*0.51,nry*0.24,rot);
      if (j === ja) {
        G = { UP: UP, LP: LP, MP: MP, MA: MA, n: nrm, c: cau, aP: aP, nc: nc, nrx: nrx, nry: nry, rot: rot, up: up, lo: lo, a: a, b: b, hP: dist(UP, LP) };
      }
    }

    /* ----- the affected disc: nucleus, tears, wall ----- */
    var apex = along(G.MP, G.n, G.aP);                 /* outermost point of the wall */
    /* The fissure reaches the outer wall before the fragment grows. */
    var wallGap = 3.7 * U * (1 - breach);
    var tipFull = along(G.MP, G.n, G.aP - wallGap);
    var grow = 0.38 * sstep(0.5, 2, h) + 0.62 * breach;
    for (j = 0; j < R.discs.length; j++) { op(R.discs[j].nuc, j === ja ? 0 : 1); }
    A(R.nucFill, "d", nucleusPath(G.nc, G.nrx, G.nry, rad(G.rot), tipFull, 2.8, grow));
    var tearStart = along(G.nc, G.n, G.nrx * 0.86);
    var tearLen = Math.max(0, dot(sub(apex, tearStart), G.n) - 1.2) * s.tear;
    for (k = 0; k < 3; k++) {
      var off = (k - 1) * 0.19 * G.hP, zig = (k === 1 ? 1 : -1) * 0.55, pts = [], m;
      for (m = 0; m <= 6; m++) {
        pts.push(add(along(tearStart, G.n, tearLen * m / 6), mul(G.c, off * (1 - 0.82 * m / 6) + ((m % 2) ? zig : -zig) * (m > 0 ? 1 : 0))));
      }
      A(R.tears[k], "d", polyD(pts));
      op(R.tears[k], sstep(0, 0.06, s.tear) * (1 - 0.9 * sstep(1,2,h)));
    }
    A(R.wallOver, "d", "M" + pt(G.UP) + "Q" + pt(along(G.MP, G.n, 2 * G.aP)) + " " + pt(G.LP));

    /* ----- disc material beyond the wall ----- */
    var W = along(G.MP, G.n, G.aP - 0.6);
    var neckR = 3.0 * U * e * (1 - 0.45 * q);
    var headC = add(along(W, G.n, 2.4 * U * e), mul(G.c, (5.5 * e + 13 * q) * U));
    var headRx = 3.9 * U * e * (1 - 0.1 * q), headRy = 7.2 * U * e * (1 - 0.12 * q);
    R.fragment(along(W,G.n,-e*2.3),headC,neckR,headRx,headRy,G.rot,e,q,soft);

    /* ----- what the piece pushes on ----- */
    var pres = sstep(0, 0.15, e);
    var blobs = [
      { u: 0, v: 0, rx: G.aP, ry: G.hP / 2 + 3 * U },
      { u: 0, v: G.aP - 0.6, rx: neckR, ry: neckR + 2 * pres },
      { u: (5.5 * e + 13 * q) * U, v: G.aP - 0.6 + 2.4 * U * e, rx: headRx, ry: headRy + 2 * pres }
    ];
    function pushed(p, margin) {
      var rel = sub(p, G.MP), u = dot(rel, G.c), v = dot(rel, G.n);
      var boundary = profile(blobs, u);
      if (!boundary) { return p; }
      var want = boundary + margin * sstep(0, 2, boundary);
      return want > v ? along(p, G.n, (want - v) * sstep(0, 1, boundary)) : p;
    }

    /* ----- nerve sac ----- */
    var ant = [], post = [], ys, y, st;
    for (i = 0; i < 7; i++) {
      var vv = VERT[i], xa = vv.D / 2 + SAC_X;
      ys = i === 0 ? [-vv.H / 2 - 30, -vv.H / 2 - 15, -vv.H / 2, -vv.H / 4, 0, vv.H / 4, vv.H / 2]
                   : [-vv.H / 2, -vv.H / 4, 0, vv.H / 4, vv.H / 2];
      for (k = 0; k < ys.length; k++) {
        y = ys[k];
        ant.push(pushed(tf(V[i], xa, y), 0.9));
        post.push(tf(V[i], xa + SAC_W, y));
      }
      if (i === ja) {
        ant.push(pushed(mid(ant[ant.length-1],tf(G.lo,G.b.D/2+SAC_X,-G.b.H/2)),0.8));
        post.push(mid(post[post.length - 1],tf(G.lo, G.b.D/2 + SAC_X + SAC_W, -G.b.H/2)));
      }
      if (i === 6) {
        ant.push(tf(V[i], 33.5 * U, 28 * U)); post.push(tf(V[i], 47 * U, 28 * U));
        ant.push(tf(V[i], 40.5 * U, 43 * U)); post.push(tf(V[i], 42.5 * U, 43 * U));
      }
    }
    for (k = 1; k < ant.length-1; k++) {
      ant[k] = pushed(mix(ant[k],mid(ant[k-1],ant[k+1]),0.46),0.8);
    }
    var lining = V.map(function (bone, n) {
      return tf(bone,VERT[n].D/2-5,0);
    });
    lining.unshift(tf(V[0],VERT[0].D/2-5,-VERT[0].H/2));
    var dura = ant.slice(2,-2);
    A(R.bed,"d",smoothClosed(lining.concat(dura.slice().reverse())));
    A(R.dura,"d",smooth(dura));
    [smooth(ant),smooth(post)].forEach(function (path,index) {
      R.duralEdges[index].forEach(function (edge) { A(edge,"d",path); });
    });
    var revPost = post.slice().reverse();
    A(R.sac, "d", "M" + pt(ant[0]) + crSegs(ant) + "L" + pt(revPost[0]) + crSegs(revPost) + "Z");

    /* The spinal cord ends near L1-L2. Below it, separate strands run down. */
    var cl = [], cr = [], hw = [0.24, 0.24, 0.24, 0.24, 0.24, 0.24, 0.24, 0.24, 0.24, 0.22, 0.17, 0.10];
    for (st = 0; st < 12; st++) {
      cl.push(mix(ant[st], post[st], 0.5 - hw[st]));
      cr.push(mix(ant[st], post[st], 0.5 + hw[st]));
    }
    var tip = mid(mid(ant[11], post[11]), mid(ant[12], post[12]));
    A(R.cord, "d", "M" + pt(cl[0]) + crSegs(cl) + "L" + pt(tip) + "L" + pt(cr[11]) + crSegs(cr.slice().reverse()) + "Z");
    for (k = 0; k < 6; k++) {
      var ofs = (k - 2.5) / 2.5 * 0.36, sp = [mix(tip, mid(ant[11], post[11]), 0.3)];
      for (st = 12; st < ant.length; st++) {
        sp.push(mix(ant[st], post[st], 0.5 + (ofs + 0.155 * Math.sin(st * 0.45 + k * 1.7)) * sstep(11, 14, st)));
      }
      var strand = smooth(sp.map(function (p,index) {
        return index && index<sp.length-1 ? mix(p,mid(sp[index-1],sp[index+1]),0.46) : p;
      }));
      A(R.shine[k],"d",strand);
      A(R.filaments[k],"d",strand);
      A(R.strands[k], "d", strand);
    }

    /* ----- nerve roots: each leaves under the pedicle of its own vertebra ----- */
    var affRoot = null, affCum = null;
    /* Round the transitions into and out of contact over a short length
       of root. Keep the centreline outside the compressing material. */
    function drape(points) {
      var curve = points.slice();
      for (var step = 0; step < 14; step++) {
        var next = curve.slice();
        for (var j = 1; j < curve.length-1; j++) {
          next[j] = pushed(mix(curve[j],mid(curve[j-1],curve[j+1]),0.8),2.65);
        }
        curve = next;
      }
      return curve;
    }
    for (i = 1; i <= 6; i++) {
      var ru = V[i - 1], rl = V[i], au = VERT[i - 1], al = VERT[i], hh = discH(i - 1, s.load);
      var p1 = mid(tf(ru, au.D / 2 + SAC_X + 0.5, au.H / 2 + hh / 2), tf(rl, al.D / 2 + SAC_X + 0.5, -al.H / 2 - hh / 2));
      var rp = [
        tf(ru, au.D / 2 + SAC_X + 0.44 * SAC_W, -au.H * 0.42),
        tf(ru, au.D / 2 + SAC_X + 0.23 * SAC_W, au.H * 0.16),
        p1,
        tf(rl, al.D / 2 + SAC_X, -al.H * 0.25),
        tf(rl, al.D / 2 + SAC_X + 0.8, al.H * 0.03),
        tf(rl, al.D / 2 - 1.5, al.H * 0.17),
        tf(rl, al.D / 2 - 8, al.H * 0.3)
      ];
      if (i === 6) {
        rp[4] = tf(rl,32,2); rp[5] = tf(rl,29,9); rp[6] = tf(rl,26,16);
      }
      if (i - 1 === ja) {
        affRoot = drape(sampleCurve(rp,6));
        affCum = cumLen(affRoot);
      }
      var dRoot = smooth(rp);
      A(R.rootUnder[i - 1], "d", dRoot);
      A(R.rootOver[i - 1], "d", dRoot);
      A(R.rootLight[i - 1],"d",dRoot);
      var strength = i-1 === ja ? 0 : 1-fixed;
      op(R.rootUnder[i-1],strength); op(R.rootOver[i-1],strength); op(R.rootLight[i-1],strength);
    }

    /* ----- the lit root, swelling, pain ----- */
    var contactIdx = 12;                               /* the root point at disc level */
    var Cn = affRoot[contactIdx], Cdir = unit(sub(affRoot[contactIdx + 2], affRoot[contactIdx - 2]));
    var rootRot = deg(Math.atan2(Cdir[1], Cdir[0]));
    var dLit = smooth(affRoot.filter(function (p,index) { return index%2===0; }));
    line(R.relief,affRoot[0],affRoot[affRoot.length-1]);
    line(R.lightFall,affRoot[0],affRoot[affRoot.length-1]);
    A(R.gloss,"d",dLit); A(R.litUnder, "d", dLit); A(R.litOver, "d", dLit);
    var painOn = sstep(0, 0.06, s.pain);
    var beat = s.reduced ? 1 : 0.8 + 0.2 * Math.sin(s.t * 5.2);
    A(R.glow, "d", polyD(affRoot.slice(contactIdx - 3)));
    op(R.glow, painOn * (0.09 + 0.22 * s.pain) * beat);
    var sw = s.swell, swOn = sstep(0, 0.08, sw);
    ell(R.halo, Cn, (11 + 9 * sw) * U, (4 + 5.5 * sw) * U, rootRot);
    A(R.halo, "fill-opacity", n2(0.20 + 0.53 * sw));
    op(R.halo, swOn);
    ell(R.haloDots, Cn, (11 + 9 * sw) * U, (4 + 5.5 * sw) * U, rootRot);
    op(R.haloDots, swOn * 0.08);
    line(R.warmth,affRoot[contactIdx-3],affRoot[contactIdx+10]);
    A(R.swollen, "d", smooth(affRoot.slice(contactIdx-3, contactIdx+11)));
    A(R.swollen, "stroke-width", 4.9 + sw * 1.2);
    op(R.swollen, swOn * (0.62 + sw * 0.48));
    var total = affCum[affCum.length - 1], startD = affCum[contactIdx - 2];
    for (k = 0; k < 3; k++) {
      var ph = s.t * 0.55 + k / 3; ph -= Math.floor(ph);
      var pp = pointAt(affRoot, affCum, lerp(startD, total, ph));
      A(R.pulses[k], "cx", n2(pp[0])); A(R.pulses[k], "cy", n2(pp[1]));
      op(R.pulses[k], s.reduced ? 0 : painOn * (0.25 + 0.48 * s.pain) * Math.sin(Math.PI * ph));
    }

    /* ----- immune cells gather around the piece ----- */
    var pieceC = mix(apex, headC, e), pieceR = lerp(3.5 * U, (headRx + headRy) / 2, e) + 3.2;
    for (k = 0; k < 10; k++) {
      var wob = s.reduced ? 0 : 0.28 * Math.sin(s.t * 1.1 + k * 2.1);
      var ang = k * 2 * Math.PI / 10 + 0.3 + wob;
      var rr = pieceR * (1 - 0.18 * soft) * (k % 2 ? 1 : 1.18);
      var cp = add(pieceC, add(mul(G.n, Math.cos(ang) * rr * 0.72), mul(G.c, Math.sin(ang) * rr)));
      A(R.cells[k], "cx", n2(cp[0])); A(R.cells[k], "cy", n2(cp[1]));
      op(R.cells[k], clamp(soft * 10 - k * 0.8, 0, 1));
    }

    /* ----- soft arrows show the weight on the disc ----- */
    var av = VERT[ja], aV = V[ja];
    for (k = 0; k < 2; k++) {
      var ax = (k ? 1 : -1) * 0.29 * av.D, y1 = av.H / 2 - 6, y0 = y1 - (8 + 20 * s.load);
      A(R.arrows[k], "d", "M" + pt(tf(aV, ax, y0)) + "L" + pt(tf(aV, ax, y1)) +
        "M" + pt(tf(aV, ax - 4.5, y1 - 5.5)) + "L" + pt(tf(aV, ax, y1)) + "L" + pt(tf(aV, ax + 4.5, y1 - 5.5)));
      op(R.arrows[k], 0.58 * sstep(0.3, 1, s.load));
    }

    /* ----- tools ----- */
    var lowV = V[ja + 1], lowD = VERT[ja + 1];
    var entry = tf(lowV, lowD.xl + 95, -lowD.H / 2 + 26);
    var epi = tf(lowV, lowD.D / 2 + SAC_X + SAC_W + 1, -lowD.H / 2 - 3);
    var outDir = unit(sub(entry, epi));
    var inj = s.tool === "injection" ? 1 : 0, cut = s.tool === "surgery" ? 1 : 0;
    var adv = sstep(0, 0.35, s.toolK) * (1 - sstep(0.82, 1, s.toolK));
    var nTip = mix(entry, epi, adv);
    line(R.needleShaft, nTip, along(nTip, outDir, 92));
    line(R.barrel, along(nTip, outDir, 67), along(nTip, outDir, 92));
    line(R.needleHub, along(nTip, outDir, 92), along(nTip, outDir, 104));
    var med = sstep(0.35, 0.8, s.toolK), medOn = sstep(0.35, 0.5, s.toolK) * (1 - sstep(0.88, 1, s.toolK));
    var mc = mix(epi, Cn, 0.6);
    A(R.medicine, "cx", n2(mc[0])); A(R.medicine, "cy", n2(mc[1]));
    A(R.medicine, "r", n2((4 + 13 * med) * U));
    A(R.medicine, "fill-opacity", n2(0.5 * medOn));
    A(R.medicine, "stroke-opacity", n2(medOn));
    var needleOn = inj * sstep(0, 0.06, s.toolK) * (1 - sstep(0.94, 1, s.toolK));
    op(R.needle, needleOn);

    var target = mix(apex, headC, e);
    var goIn = sstep(0, 0.4, s.toolK) * (1 - sstep(0.55, 1, s.toolK));
    var sTip = mix(entry, target, goIn), sOut = unit(sub(entry, target)), sIn = mul(sOut, -1);
    var jaw = rad(4 + 24 * (1 - sstep(0.36, 0.5, s.toolK)));
    line(R.glint, along(sTip, sOut, 7), along(sTip, sOut, 131));
    line(R.surgShaft, along(sTip, sOut, 3), along(sTip, sOut, 135));
    for (k = 0; k < 2; k++) {
      var ja2 = (k ? 1 : -1) * jaw, cj = Math.cos(ja2), sj = Math.sin(ja2);
      line(R.surgJaw[k], along(sTip, sOut, 3), add(along(sTip, sOut, 3), mul([sIn[0] * cj - sIn[1] * sj, sIn[0] * sj + sIn[1] * cj], 8.5)));
    }
    ell(R.surgPiece, along(sTip, sIn, 3), 3.4, 2.6, deg(Math.atan2(sOut[1], sOut[0])));
    op(R.surgPiece, sstep(0.48, 0.58, s.toolK));
    var surgOn = cut * sstep(0, 0.06, s.toolK) * (1 - sstep(0.93, 1, s.toolK));
    op(R.surg, surgOn);

    /* ----- camera: ease toward the chosen level as the herniation appears ----- */
    var zk = sstep(0, 1, h), Z = 1 + 1.56 * zk;
    /* Level the resting endplate for the close-up. Use a fixed angle
       per level so the full range of motion remains visible. */
    var angle = rad([-10,-6,1,8,15][s.li]) * zk;
    var ca = Z*Math.cos(angle), sa = Z*Math.sin(angle);
    var F = G.MP, center = mix(F,[190,316],zk);
    var tx = center[0] - ca*F[0] + sa*F[1], ty = center[1] - sa*F[0] - ca*F[1];
    A(R.cam,"transform","matrix("+[ca,sa,-sa,ca,tx,ty]+")");
    function scr(p) { return [tx+ca*p[0]-sa*p[1], ty+sa*p[0]+ca*p[1]]; }

    /* Fade an isolated spinous tip at the crop boundary when its
       attachment has already left the close-up. */
    for (i=0;i<R.processes.length;i++) {
      var attachment = scr(tf(V[i],VERT[i].xl,0));
      op(R.processes[i], sstep(-32,4,attachment[1]));
    }

    /* ----- labels ----- */
    var full = s.labels === "full" ? 1 : 0, few = s.labels === "few" ? 1 : 0, any = full || few;
    var upV = V[ja], upD = VERT[ja];
    var Lset = [
      { l: R.left[0], a: scr(tf(upV, -upD.D / 2 + 7, -upD.H / 4)), on: full },
      { l: R.left[1], a: scr(mix(G.MA, G.MP, 0.07)), on: full },
      { l: R.left[2], a: scr(G.nc), on: full },
      { l: R.left[3], a: scr(mix(G.MA, G.MP, 0.1)), on: few }
    ];
    var Rset = [
      { l: R.right[0], a: scr(tf(upV, upD.xl + upD.sp * 0.55, upD.H * 0.18)), on: full },
      { l: R.right[1], a: scr(tf(lowV, lowD.xl + 3, -lowD.H / 2 - 5)), on: full },
      { l: R.right[2], a: scr(mix(ant[10 + 5 * ja], post[10 + 5 * ja], 0.72)), on: full },
      { l: R.right[3], a: scr(affRoot[affRoot.length - 11]), on: any }
    ];
    var boxes = layoutColumn(Lset, -1).concat(layoutColumn(Rset, 1));

    /* a label fades while a tool passes over it, and returns when the tool leaves */
    var tools = [[scr(nTip), scr(along(nTip, outDir, 104)), needleOn],
                 [scr(along(sTip, sOut, 3)), scr(along(sTip, sOut, 135)), surgOn]];
    Lset.concat(Rset).forEach(function (it) {
      if (!it.on || !it.box) { return; }
      var keep = 1, j, m, pt, dx, dy, dist;
      for (j = 0; j < tools.length; j++) {
        if (tools[j][2] <= 0) { continue; }
        dist = 1e9;
        for (m = 0; m <= 28; m++) {
          pt = mix(tools[j][0], tools[j][1], m / 28);
          dx = Math.max(it.box[0] - pt[0], 0, pt[0] - it.box[2]);
          dy = Math.max(it.box[1] - pt[1], 0, pt[1] - it.box[3]);
          dist = Math.min(dist, Math.sqrt(dx * dx + dy * dy));
        }
        keep = Math.min(keep, 1 - tools[j][2] * (1 - sstep(3, 14, dist)));
      }
      keep *= 1 - sstep(0,0.5,h);
      op(it.l.el, keep); op(it.l.line, 0.85 * keep);
    });

    var focus = any * sstep(0.5,1,h) * (1 - Math.max(surgOn,needleOn));
    var lesion = scr(mix(along(apex,G.n,-2),headC,e));
    var nerve = scr(mix(affRoot[17],affRoot[23],e));
    var yStage = clamp(lesion[1]-30,170,290), yRoot = clamp(nerve[1]+3,yStage+45,414);
    function pointer(index, end, x, y, visibility) {
      var mark = R.pointers[index], start = [x-5,y-5];
      line(mark.rim,start,end); line(mark.line,start,end);
      A(mark.dot,"cx",n2(end[0])); A(mark.dot,"cy",n2(end[1]));
      op(mark.group,visibility);
      boxes.push([x-3,y-15,398,y+6]);
    }
    var phase = Math.abs(h-Math.round(h));
    pointer(0,lesion,290,yStage,focus*(1-sstep(0.34,0.5,phase)));
    pointer(1,nerve,277,yRoot,focus);
    R.stage.forEach(function (el,i) {
      A(el,"x",290); A(el,"y",n2(yStage));
      var distance = Math.abs(h-i-1);
      op(el,focus*(1-sstep(0.34,0.5,distance)));
    });
    R.roots.forEach(function (el,i) {
      A(el,"x",277); A(el,"y",n2(yRoot));
      op(el,i===s.li ? focus : 0);
    });

    /* vertebra names fade out where a label comes close, so text never overlaps */
    for (i = 0; i < 7; i++) {
      var np = scr(i === 6 ? tf(V[6], 1, 3) : [V[i].x, V[i].y]);
      A(R.names[i],"font-size",15+11*zk);
      A(R.names[i], "x", n2(np[0])); A(R.names[i], "y", n2(np[1] + 4.5));
      var inPanel = (1 - sstep(105, 124, np[0])) * sstep(382, 396, np[1]);
      var nw = textW(VERT[i].n, 15+11*zk) / 2 + 2, clear = 1;
      for (k = 0; k < boxes.length; k++) {
        var gapX = Math.max(boxes[k][0] - (np[0] + nw), (np[0] - nw) - boxes[k][2]);
        var gapY = Math.max(boxes[k][1] - (np[1] + 12), (np[1] - 12) - boxes[k][3]);
        clear *= lerp(1,sstep(1,9,Math.max(gapX,gapY)),k < boxes.length-2 ? 1-sstep(0.5,0.6,h) : sstep(0.4,0.5,h));
      }
      op(R.names[i], (full + few*(1-zk)) * clear * sstep(0, 12, np[0] - 12) * sstep(0, 12, 388 - np[0]) *
        sstep(0, 10, np[1] - 32 + 15*zk) * sstep(0, 10, 512 - np[1]) * (1 - inPanel));
    }
    op(R.front, any * (1-zk)); op(R.back, any * (1-zk));

    drawFigure(R.fig, s);
  }

  /* Place one column of labels beside the anatomy. The order is fixed and the
     rows are pushed apart, so the labels can never overlap one another. */
  function layoutColumn(items, dir) {
    var act = [], boxes = [], i, x, y, prev, edge, it, w, tx, minX;
    for (i = 0; i < items.length; i++) {
      if (items[i].on) { act.push(items[i]); }
      else {
        op(items[i].l.el, 0); op(items[i].l.line, 0);
        A(items[i].l.el, "x", 0); A(items[i].l.el, "y", 0);
        line(items[i].l.line, [0, 0], [0, 0]);
      }
    }
    if (!act.length) { return boxes; }
    edge = act[0].a[0];
    for (i = 1; i < act.length; i++) {
      edge = dir < 0 ? Math.min(edge, act[i].a[0]) : Math.max(edge, act[i].a[0]);
    }
    edge += dir * 24;
    prev = -1e9;
    for (i = 0; i < act.length; i++) {
      y = Math.max(act[i].a[1] + 4, prev + 18, 38);
      act[i].y = y; prev = y;
    }
    prev = 1e9;
    for (i = act.length - 1; i >= 0; i--) {
      y = Math.min(act[i].y, prev - 18, dir < 0 ? 394 : 506);   /* the left column stays above the figure panel */
      act[i].y = y; prev = y;
    }
    for (i = 0; i < act.length; i++) {
      it = act[i]; w = textW(it.l.text, LAB) + 4;
      if (dir < 0) {
        minX = w + 4;
        tx = Math.max(edge, minX);
        x = tx + 3;
      } else {
        tx = Math.min(edge, 396 - w);
        x = tx - 3;
      }
      A(it.l.el, "x", n2(tx)); A(it.l.el, "y", n2(it.y));
      line(it.l.line, [x, it.y - 4], it.a);
      op(it.l.el, 1); op(it.l.line, 0.85);
      it.box = dir < 0 ? [tx - w, it.y - 11, tx, it.y + 4] : [tx, it.y - 11, tx + w, it.y + 4];
      boxes.push(it.box);
    }
    return boxes;
  }

  /* =====================================================================
   * The small whole-body figure. It faces left, like the spine.
   * Angles are in degrees: 0 points up and 90 points toward the front.
   * ===================================================================== */

  var FIG = { x: 8, y: 404, w: 118, h: 110, G: 100, TH: 24, SH: 24, PEL: 7, LUM: 11, THO: 15, NK: 6, HD: 7, UA: 14.5, FA: 13.5, FT: 7 };

  function fdir(d) { var r = rad(d); return [-Math.sin(r), -Math.cos(r)]; }
  function fstep(p, d, l) { var v = fdir(d); return [p[0] + v[0] * l, p[1] + v[1] * l]; }
  function fang(v) { return deg(Math.atan2(-v[0], -v[1])); }

  function trunkPts(hx, hy, P, th, Lf) {
    var p = [hx, hy], pts = [p], k;
    p = fstep(p, P, FIG.PEL); pts.push(p);
    for (k = 0; k < 3; k++) { p = fstep(p, P + Lf * (k + 0.5) / 3, FIG.LUM / 3); pts.push(p); }
    for (k = 0; k < 2; k++) { p = fstep(p, P + Lf + th * (k + 0.5) / 2, FIG.THO / 2); pts.push(p); }
    return { pts: pts, S: p, dir: P + Lf + th };
  }

  /* One pose as a set of joint angles, given the lumbar bend of the spine. */
  function poseQ(name, Lf, t, reduced) {
    var F = FIG, G = F.G;
    var q = { hx: 64, hy: G - 50, P: 0, th: 0, h1: 0, k1: 0, h2: 0, k2: 0, ft: -90, nk: 0, s1: 0, e1: 0, s2: 0, e2: 0 };
    var plant = true, arm = "hang", ua1 = 174, ua2 = 174, el = 14, sw, cw, ph;
    switch (name) {
      case "backbend": q.hx = 60; q.P = -3; q.th = -6; q.h1 = q.h2 = -3; q.nk = -8; arm = "abs"; ua1 = ua2 = 208; el = 62; break;
      case "bend": q.hx = 74; q.P = 38; q.th = 6; q.h1 = q.h2 = 38; q.k1 = q.k2 = 4; q.nk = -12; ua1 = ua2 = 180; el = 6; break;
      case "lift": q.hx = 80; q.P = 34; q.th = 10; q.h1 = q.h2 = 86; q.k1 = q.k2 = 84; q.nk = -22; ua1 = ua2 = 180; el = 4; break;
      case "hinge": q.hx = 84; q.P = 58; q.h1 = q.h2 = 82; q.k1 = q.k2 = 38; q.nk = -28; ua1 = ua2 = 180; el = 4; break;
      case "sit": q.hx = 72; q.hy = G - 26.4; q.P = -2; q.th = 4; q.h1 = q.h2 = 88; q.k1 = q.k2 = 90; plant = false; arm = "abs"; ua1 = ua2 = 158; el = 50; break;
      case "walk":
        ph = reduced ? 0.19 : t * 0.85;
        sw = Math.sin(2 * Math.PI * ph); cw = Math.cos(2 * Math.PI * ph);
        q.P = 3; q.h1 = 3 + 22 * sw; q.h2 = 3 - 22 * sw;
        q.k1 = 6 + 30 * Math.pow(0.5 + 0.5 * cw, 2); q.k2 = 6 + 30 * Math.pow(0.5 - 0.5 * cw, 2);
        arm = "abs"; ua1 = 180 + 18 * sw; ua2 = 180 - 18 * sw; el = 18;
        break;
      case "supine": q.hx = 56; q.hy = G - 7; q.P = -90; q.ft = -90; plant = false; arm = "side"; break;
      case "prone": q.hx = 60; q.hy = G - 7; q.P = 90; q.ft = 0; q.nk = -4; plant = false; arm = "side"; break;
      case "elbows": q.hx = 60; q.hy = G - 7; q.P = 88; q.h1 = q.h2 = -2; q.th = -20; q.ft = 0; q.nk = -18; plant = false; arm = "elbows"; break;
      case "pressup": q.hx = 60; q.hy = G - 7; q.P = 68; q.h1 = q.h2 = -22; q.th = -42; q.ft = 0; q.nk = -14; plant = false; arm = "hands"; break;
      default: break;
    }
    if (plant) {
      var d1 = -F.TH * Math.cos(rad(q.P + 180 - q.h1)) - F.SH * Math.cos(rad(q.P + 180 - q.h1 + q.k1));
      var d2 = -F.TH * Math.cos(rad(q.P + 180 - q.h2)) - F.SH * Math.cos(rad(q.P + 180 - q.h2 + q.k2));
      q.hy = G - 2.4 - Math.max(d1, d2);
      if (name !== "walk") { q.ft = -90 - (q.P - q.h1 + q.k1); }
    }
    var T = trunkPts(q.hx, q.hy, q.P, q.th, Lf), Td = T.dir, hgt, al, v, dd, beta, gam, base;
    if (arm === "hang" || arm === "abs") {
      q.s1 = Td + 180 - ua1; q.s2 = Td + 180 - ua2; q.e1 = q.e2 = el;
    } else if (arm === "side") {
      q.s1 = q.s2 = 0; q.e1 = q.e2 = 0;
    } else if (arm === "elbows") {
      hgt = (G - 2.5) - T.S[1];
      al = deg(Math.acos(clamp(hgt / F.UA, 0, 1)));
      q.s1 = q.s2 = Td + al; q.e1 = q.e2 = 90 - al;
    } else {
      v = sub([T.S[0] - 6, G - 2.5], T.S); dd = len(v); base = fang(v);
      if (dd >= F.UA + F.FA - 0.01) { beta = 0; gam = 0; }
      else {
        beta = deg(Math.acos(clamp((F.UA * F.UA + dd * dd - F.FA * F.FA) / (2 * F.UA * dd), -1, 1)));
        gam = 180 - deg(Math.acos(clamp((F.UA * F.UA + F.FA * F.FA - dd * dd) / (2 * F.UA * F.FA), -1, 1)));
      }
      q.s1 = q.s2 = Td + 180 - (base + beta); q.e1 = q.e2 = gam;
    }
    return q;
  }

  function buildFigure(svg) {
    var F = FIG, g = E("g", { transform: "translate(" + F.x + " " + F.y + ")" }, svg), R = {};
    var haze = E("radialGradient",{id:"pose-light",r:"51%"},E("defs",null,g));
    [[0,1],[0.52,0.98],[1,0]].forEach(function (v) {
      E("stop",{offset:v[0],"stop-color":"white","stop-opacity":v[1]},haze);
    });
    R.haze = E("ellipse",{rx:62,ry:80,cy:55,fill:"url(#pose-light)"},g);
    R.mat = E("line", { x1: 6, y1: F.G + 2.6, x2: F.w - 6, y2: F.G + 2.6, stroke: COL.sea, "stroke-width": 3.2, "stroke-linecap": "round" }, g);
    R.floor = E("line", { x1: 5, y1: F.G, x2: F.w - 5, y2: F.G, stroke: "#9aa8a5", "stroke-width": 1.2, "stroke-linecap": "round" }, g);
    R.stool = E("path", { fill: "#e9eeec", stroke: "#9aa8a5", "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
    g = R.body = E("g", null, g);
    var far = { fill: "none", stroke: COL.sea, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" };
    R.leg2 = E("path", far, g); R.arm2 = E("path", far, g);
    R.trunk = E("path", { fill: "#80b7b5" }, g);
    R.neck = E("path", { fill: "none", stroke: "#80b7b5", "stroke-width": 5, "stroke-linecap": "round" }, g);

    R.low = E("path", { fill: "none", stroke: "#e6f6f0", "stroke-dasharray":"2 1", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    R.head = E("path", { fill:"#80b7b5", d:"M-5 -1 C-7 -9 7 -10 6 -1 C6 2 2 3 3 7 L-2 7 Q-2 5 -5 6 L-5 3 L-7 2 Z" }, g);
    R.leg1 = E("path", { fill: "#80b7b5" }, g);
    R.box = E("rect", { width: 15, height: 12, rx: 2, fill: "#e9eeec", stroke: "#7c8a87", "stroke-width": 1.2 }, g);
    R.arm1u = E("path", { fill: "none", stroke: "#ffffff", "stroke-opacity":0.12, "stroke-width": 6.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    R.arm1 = E("path", { fill: "none", stroke: "#80b7b5", "stroke-width": 4.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    R.spotlight = E("circle",{r:8,fill:"url(#irritation)"},g);
    return R;
  }

  function drawFigure(R, s) {
    var F = FIG, Lf = lumbarFlex(s.flex), k = s.mixK;
    var qa = poseQ(s.mixFrom, Lf, s.t, s.reduced), qb = poseQ(s.mixTo, Lf, s.t, s.reduced), q = {}, key;
    for (key in qa) { q[key] = lerp(qa[key], qb[key], k); }
    function wgt(names) {
      var w = 0;
      if (names.indexOf(s.mixFrom) >= 0) { w += 1 - k; }
      if (names.indexOf(s.mixTo) >= 0) { w += k; }
      return clamp(w, 0, 1);
    }
    var T = trunkPts(q.hx, q.hy, q.P, q.th, Lf), H = T.pts[0], S = T.S, Td = T.dir;
    var neck = fstep(S, Td + q.nk, F.NK), head = fstep(neck, Td + q.nk, F.HD - 1.5);
    function contour(points, widths) {
      var left = [], right = [];
      points.forEach(function (p, i) {
        var dir = unit(sub(points[Math.min(i+1,points.length-1)], points[Math.max(0,i-1)]));
        var normal = [-dir[1],dir[0]];
        left.push(along(p,normal,widths[i]));
        right.push(along(p,normal,-widths[i]));
      });
      return smoothClosed(left.concat(right.reverse()));
    }
    A(R.trunk, "d", contour(T.pts,[6,5.7,5.3,5.8,6.3,7.3,5.8]));
    A(R.neck, "d", polyD([S, neck]));
    A(R.spotlight,"cx",T.pts[1][0]+4); A(R.spotlight,"cy",T.pts[1][1]);
    op(R.spotlight,Math.max(s.pain,s.swell));
    A(R.low, "d", smooth(T.pts.slice(1, 5).map(function (p, i) {
      return fstep(p, q.P + Lf * i/3 - 90, 3.5);
    })));
    xf(R.head, head[0], head[1], -Td - q.nk);
    /* During a transition to the mat, the bent chain can be longer
       vertically than either endpoint. Keep the lowest point grounded. */
    var bottom = Math.max(H[1]+6, S[1]+6, head[1]+6);
    function leg(hip, kn, dx) {
      var td = q.P + 180 - hip, sd = td + kn, K = fstep([H[0] + dx, H[1]], td, F.TH), An = fstep(K, sd, F.SH);
      var toe = fstep(An, sd + q.ft, F.FT);
      bottom = Math.max(bottom, K[1]+3, An[1]+2.4, toe[1]+1.6);
      if (dx) { return polyD([[H[0]+dx,H[1]],K,An,toe]); }
      return contour([H,mix(H,K,0.33),K,mix(K,An,0.35),mix(K,An,0.83),An,toe],
        [6.3,5.1,3.3,3.9,2.1,2.3,1.4]);
    }
    function arm(sh, el, dx) {
      var ua = Td + 180 - sh, El = fstep([S[0] + dx, S[1]], ua, F.UA), Ha = fstep(El, ua - el, F.FA);
      bottom = Math.max(bottom, El[1]+2.3, Ha[1]+2.3);
      return { d: polyD([[S[0] + dx, S[1]], El, Ha]), hand: Ha };
    }
    A(R.leg2, "d", leg(q.h2, q.k2, 1.6));
    A(R.leg1, "d", leg(q.h1, q.k1, 0));
    var a1 = arm(q.s1, q.e1, 0), a2 = arm(q.s2, q.e2, 1.6);
    var offset = (-40+16*sstep(0.15,1,s.flex)) * wgt(["stand"]) - 26*wgt(["walk","backbend"]);
    xf(R.body, offset, Math.min(0, F.G - bottom), 0);
    A(R.haze,"cx",F.w/2 + offset);
    op(R.floor,1-wgt(["stand","walk","backbend"]));
    A(R.arm2, "d", a2.d); A(R.arm1, "d", a1.d); A(R.arm1u, "d", a1.d);
    A(R.box, "x", n2(a1.hand[0] - 7.5)); A(R.box, "y", n2(a1.hand[1] - 1));
    op(R.box, wgt(["lift", "hinge"]));
    A(R.stool, "d", "M" + pt([H[0] - 9, H[1] + 4.5]) + "L" + pt([H[0] + 11, H[1] + 4.5]) + "L" + pt([H[0] + 9, F.G]) + "L" + pt([H[0] - 7, F.G]) + "Z");
    op(R.stool, wgt(["sit"]));
    op(R.mat, wgt(["supine", "prone", "elbows", "pressup"]));
  }

  /* =====================================================================
   * View from above: a cut through the affected disc. The front of the body
   * is at the top and the patient's right is on the right of the picture.
   * ===================================================================== */

  var AX = { cx: 200, cy: 150, A: 94, B: 66, N: 72 };
  var AX_CONC = [0.12, 0.11, 0.09, 0.06, 0.02];      /* the back edge is flatter lower down */
  var AX_DOTS = [12, 14, 12, 9, 7];                  /* fewer strands remain in the sac lower down */

  function axBase(phi, li) {
    var c = Math.cos(phi), s = Math.sin(phi);
    var r = 1 / Math.sqrt(c * c / (AX.A * AX.A) + s * s / (AX.B * AX.B));
    var d = Math.atan2(Math.sin(phi - Math.PI / 2), Math.cos(phi - Math.PI / 2));
    return r * (1 - AX_CONC[li] * Math.exp(-(d * d) / 0.38));
  }
  function axBroad(phi) {
    var d = Math.atan2(Math.sin(phi - Math.PI / 2), Math.cos(phi - Math.PI / 2));
    return 0.45 + 0.55 * Math.exp(-(d * d) / 1.3);
  }
  function axFocal(phi, phiH) {
    var d = Math.atan2(Math.sin(phi - phiH), Math.cos(phi - phiH));
    return Math.exp(-(d * d) / 0.045);
  }
  function axGeom(li) {
    var my = AX.cy + axBase(Math.PI / 2, li);       /* back edge of the disc on the midline */
    var sacCy = my + 5 + 22;
    return { my: my, sacCy: sacCy, fy: sacCy + 12 };
  }

  /* how the artwork group is enlarged inside the 400 by 400 frame */
  var AX_S = 1.25, AX_DX = -50, AX_DY = -72.5;
  function axView(x, y) { return [x * AX_S + AX_DX, y * AX_S + AX_DY]; }

  var AXI = null;

  function buildAxial(svg) {
    reset(svg, "0 0 400 400");
    var R = { svg: svg }, defs = E("defs", null, svg), k, g;
    var paint = R.paint = materials(defs, "Axial");
    dotPattern(defs, "pinched-dots-axial");

    /* The artwork is drawn at its own scale and enlarged as one group, so that
       the disc fills the frame. Labels stay outside the group at full size. */
    var art = R.art = E("g", { transform: "matrix(" + [AX_S, 0, 0, AX_S, AX_DX, AX_DY] + ")" }, svg);
    var canal = wash(defs,"canal-axial",["#af815c","#d7aa85","#eed2ac","#fff3dd"]);
    R.canal = E("path", { fill:canal },art);
    R.facets = [];
    for (k=0;k<2;k++) {
      var face = E("g",null,art);
      E("path",{d:"M42 -6 Q58 -20 74 -6 C82 6 77 30 62 32 Q42 26 42 -6Z",fill:paint.facet},face);
      E("path",{d:"M57 -8 Q75 9 61 31",stroke:"#fff",fill:"none","stroke-width":1.5},face);
      R.facets.push(face);
    }
    R.arch = cortex(art, "", paint);
    R.sap = [cortex(art, "", paint), cortex(art, "", paint)];
    R.window = E("rect", { width: 22, height: 26, rx: 6, fill: "#fbf7ea", stroke: COL.boneLine, "stroke-width": 1, "stroke-dasharray": "2.5 2" }, art);
    R.discShade = E("path",{fill:"#70482b",opacity:0.16,transform:"translate(0 3)"},art);
    R.disc = E("path", { fill: paint.wall, stroke: COL.annLine, "stroke-width": 1.4, "stroke-linejoin": "round" }, art);
    R.rings = [];
    for (k = 0; k < 5; k++) {
      R.rings.push(E("path", { fill: paint.wall, stroke: "#d5e6f5", "stroke-width": 0.85, opacity: 0.61 }, art));
    }
    R.fibers = [];
    for (k=0;k<5;k++) {
      R.fibers.push(E("path",{fill:"none",stroke:"#f1faff","stroke-width":1.1,opacity:0.32},art));
    }
    R.tears = [];
    for (k = 0; k < 3; k++) {
      R.tears.push(E("path", { fill: "none", stroke: COL.tear, "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, art));
    }
    R.nuc = E("path", { fill: paint.gel, stroke: COL.nucLine, "stroke-width":1.3 }, art);
    R.wallOver = E("path", { fill: "none", stroke: COL.annLine, "stroke-width": 1.2, "stroke-linejoin": "round" }, art);
    R.sac = E("path", { fill: paint.fluid, stroke: COL.sacLine, "stroke-width": 1.3, "stroke-linejoin": "round" }, art);
    R.membrane = E("path",{fill:"none",stroke:"#fffff9","stroke-width":0.93,opacity:0.88},art);
    R.conus = E("ellipse", { fill: COL.cord, stroke: COL.cordLine, "stroke-width": 1 }, art);
    R.dots = [];
    for (k = 0; k < 14; k++) {
      R.dots.push(E("circle", { r: 2.55, fill: paint.nerve, stroke: "#b38a46", "stroke-width": 0.53 }, art));
    }
    R.medicine = E("circle", { fill: COL.med, stroke: COL.medLine, "stroke-width": 1.3, "stroke-dasharray": "0.1 3.2", "stroke-linecap": "round" }, art);
    var blush = E("radialGradient",{id:"axial-blush"},defs);
    [0,0.42,1].forEach(function (t) {
      E("stop",{offset:t,"stop-color":COL.red,"stop-opacity":1-t*t},blush);
    });
    R.halo = E("circle",{fill:"url(#axial-blush)"},art);
    R.haloDots = E("circle", { fill: "url(#pinched-dots-axial)" }, art);
    R.ring = E("circle", { fill: "none", stroke: COL.red, "stroke-width": 2.2 }, art);
    R.root = [E("ellipse", { fill: COL.nerve, stroke: COL.nerveLine, "stroke-width": 1.4 }, art),
              E("ellipse", { fill: COL.nerve, stroke: COL.nerveLine, "stroke-width": 1.4 }, art)];
    R.bundles = [];
    for (k=0;k<2;k++) {
      var bundle = E("g",null,art);
      for (var strand=0;strand<8;strand++) {
        var theta = strand*2*Math.PI/7, radius = strand===7 ? 0 : 0.55;
        E("circle",{cx:radius*Math.cos(theta),cy:radius*Math.sin(theta),r:strand===7?0.25:0.17,
          fill:"#ffe67f",stroke:"#bb7831","stroke-width":0.055,opacity:0.79},bundle);
      }
      R.bundles.push(bundle);
    }
    R.fragment = fragmentLayers(art,paint);
    R.cells = [];
    for (k = 0; k < 10; k++) {
      R.cells.push(E("circle", { r: 2.6, fill: paint.cell, stroke: COL.teal, "stroke-width": 0.2 }, art));
    }
    R.needle = E("g", null, art);
    R.needleShaft = E("line", { stroke: COL.steel, "stroke-width": 1.7, "stroke-linecap": "round" }, R.needle);
    R.barrel = E("line", { stroke:"#789eaa", "stroke-width":4.5, "stroke-linecap":"round" }, R.needle);
    R.needleHub = E("line", { stroke: COL.teal, "stroke-width": 6, "stroke-linecap": "round" }, R.needle);
    R.surg = E("g", null, art);
    R.surgShaft = E("line", { stroke: COL.steel, "stroke-width": 3, "stroke-linecap": "round" }, R.surg);
    R.glint = E("line", { stroke:"#c2d9de", "stroke-width":1, "stroke-linecap":"round" }, R.surg);
    R.surgJaw = [E("line", { stroke: COL.steel, "stroke-width": 2.2, "stroke-linecap": "round" }, R.surg), E("line", { stroke: COL.steel, "stroke-width": 2.2, "stroke-linecap": "round" }, R.surg)];
    R.surgPiece = E("ellipse", { fill: paint.gel, stroke: COL.nucLine, "stroke-width": 1 }, R.surg);

    g = R.labels = E("g", null, svg);
    R.oFront = label(g, "Front", { anchor: "middle", size: 13, fill: COL.muted }); A(R.oFront, "x", 200); A(R.oFront, "y", 15);
    R.oBack = label(g, "Back", { anchor: "middle", size: 13, fill: COL.muted }); A(R.oBack, "x", 200); A(R.oBack, "y", 394);
    R.oRight = label(g, "Right", { anchor: "end", size: 14, weight: 700, fill: COL.teal }); A(R.oRight, "x", 393); A(R.oRight, "y", 112);
    R.oLeft = label(g, "Left", { anchor: "start", size: 14, weight: 700, fill: COL.teal }); A(R.oLeft, "x", 7); A(R.oLeft, "y", 112);
    R.lab = {};
    ["Disc wall", "Soft center", "Nerve root", "Nerve sac", "Facet joint", "Lamina"].forEach(function (t) {
      R.lab[t] = { line: leader(g), el: label(g, t) };
    });
    return R;
  }

  function drawAxial(R, s) {
    var li = s.li, sg = s.sgn, h = s.hern, i, k, phi;
    var breach = sstep(2, 2.32, h), e = sstep(2.26, 3, h), q = sstep(3, 4, h), soft = s.cells;
    var C = [AX.cx, AX.cy], geo = axGeom(li);
    var phiH = Math.PI / 2 - sg * rad(19), uh = [Math.cos(phiH), Math.sin(phiH)];
    var phiD = Math.PI / 2 - sg * rad(30), d = [Math.cos(phiD), Math.sin(phiD)], pp = [-d[1], d[0]];
    var grow = 1 + 0.025 * (s.load - 0.3) * (1 - sstep(0, 1, h));
    var bb = 3.5 * sstep(0, 1, h), pf = 9.5 * sstep(1, 2, h) * (1 - 0.4 * e);
    function rOut(ph) { return axBase(ph, li) * grow + bb * axBroad(ph) + pf * axFocal(ph, phiH); }

    /* ----- static parts that depend on the level ----- */
    var sy = geo.sacCy, my = geo.my;
    A(R.canal, "d", "M" + [118, my - 26] + "Q" + [104, sy + 8] + " " + [150, sy + 22] + "Q" + [200, sy + 48] + " " + [250, sy + 22] + "Q" + [296, sy + 8] + " " + [282, my - 26] + "Z");
    /* lamina and spinous process, with the two inferior articular processes */
    R.arch("M" + [248, sy - 10] + "Q" + [258, sy - 14] + " " + [262, sy - 2] + "Q" + [268, sy + 16] + " " + [258, sy + 30] + "L" + [232, sy + 52] + "L" + [212, sy + 64] + "L" + [207, sy + 112] + "Q" + [200, sy + 122] + " " + [193, sy + 112] + "L" + [188, sy + 64] + "L" + [168, sy + 52] + "L" + [142, sy + 30] + "Q" + [132, sy + 16] + " " + [138, sy - 2] + "Q" + [142, sy - 14] + " " + [152, sy - 10] + "Q" + [158, sy + 14] + " " + [172, sy + 24] + "Q" + [200, sy + 42] + " " + [228, sy + 24] + "Q" + [242, sy + 14] + " " + [248, sy - 10] + "Z");
    /* superior articular processes, which cup the joint from the outer side */
    for (k = 0; k < 2; k++) {
      var sx = k ? 1 : -1;
      A(R.facets[k],"transform","translate(200 "+sy+") scale("+sx+" 1)");
      R.sap[k]("M" + [200 + sx * 62, sy - 8] + "Q" + [200 + sx * 78, sy - 12] + " " + [200 + sx * 87, sy + 2] + "Q" + [200 + sx * 92, sy + 22] + " " + [200 + sx * 76, sy + 32] + "Q" + [200 + sx * 66, sy + 34] + " " + [200 + sx * 67, sy + 24] + "Q" + [200 + sx * 72, sy + 6] + " " + [200 + sx * 62, sy - 8] + "Z");
    }

    /* ----- disc wall and rings ----- */
    var out = [], rk = [[], [], [], [], []], sc = [0.92, 0.84, 0.76, 0.68, 0.6], wk = [0.9, 0.72, 0.52, 0.32, 0.14];
    for (i = 0; i < AX.N; i++) {
      phi = i * 2 * Math.PI / AX.N;
      var cph = Math.cos(phi), sph = Math.sin(phi);
      var rb = axBase(phi, li) * grow + bb * axBroad(phi), fo = pf * axFocal(phi, phiH);
      out.push([C[0] + (rb + fo) * cph, C[1] + (rb + fo) * sph]);
      for (k = 0; k < 5; k++) {
        rk[k].push([C[0] + (rb * sc[k] + fo * wk[k]) * cph, C[1] + (rb * sc[k] + fo * wk[k]) * sph]);
      }
    }
    var dOut = smoothClosed(out);
    A(R.discShade,"d",dOut);
    A(R.disc, "d", dOut); A(R.wallOver, "d", dOut);
    for (k = 0; k < 5; k++) {
      A(R.rings[k], "d", smoothClosed(rk[k]));
      var outer = k ? rk[k-1] : out;
      A(R.fibers[k],"d",smoothClosed(rk[k].map(function (p,n) { return mix(p,outer[n],0.43); })));
    }

    /* ----- soft center and fissures ----- */
    var nc = add([C[0], C[1] + 5 + 2.5 * s.flex * (1 - sstep(0, 1, h))], mul(uh, 5 * sstep(0, 2, h)));
    var nrx = 44 * (1 - 0.08 * e), nry = 25 * (1 - 0.08 * e);

    var rApex = rOut(phiH), Xa = along(C, uh, rApex), X0 = along(C, uh, axBase(phiH, li) * grow);
    var tipFull = along(C, uh, rApex - 10 * (1 - breach));
    A(R.nuc, "d", nucleusPath(nc, nrx, nry, 0, tipFull, 9, 0.69*sstep(0.5,2,h)+0.31*breach));
    for (k = 0; k < 3; k++) {
      var tphi = phiH + (k - 1) * rad(12), tu = [Math.cos(tphi), Math.sin(tphi)], tn = [-tu[1], tu[0]];
      var t0 = along(nc, unit(sub(along(C, tu, rOut(tphi)), nc)), 21);
      var tEnd = along(C, tu, rOut(tphi) - 2.2), tl = dist(t0, tEnd) * s.tear, tdir = unit(sub(tEnd, t0)), pts = [], m;
      for (m = 0; m <= 8; m++) {
        pts.push(add(along(t0, tdir, tl * m / 8), mul(tn, (m % 2 ? 1.1 : -1.1) * (m > 0 && m < 8 ? 1 : 0) * (k === 1 ? 1 : -1))));
      }
      A(R.tears[k], "d", polyD(pts));
      op(R.tears[k], sstep(0, 0.06, s.tear) * (1 - 0.9 * sstep(1,2,h)));
    }

    /* ----- the herniated piece ----- */
    var neckC = along(Xa, d, -0.5), neckR = 4.6 * e * (1 - 0.62 * q);
    var headC = along(Xa, d, 7.5 * e + 5.5 * q);
    var headRx = 6.2 * e * (1 - 0.06 * q), headRy = 10.5 * e * (1 - 0.1 * q);
    var rotD = deg(Math.atan2(d[1], d[0]));
    R.fragment(along(neckC,d,-e*2.6),headC,neckR,headRx,headRy,rotD,e,q,soft);

    /* ----- pushing: first out of the disc wall, then behind the piece ----- */
    var pres = sstep(0, 0.15, e);
    var blobs = [
      { u: 0, v: dot(sub(neckC, X0), d), rx: neckR, ry: neckR + 2 * pres },
      { u: dot(sub(headC, X0), pp), v: dot(sub(headC, X0), d), rx: headRx, ry: headRy + 2 * pres }
    ];
    function pushed(p, margin) {
      var rel = sub(p, C), r = len(rel), ph = Math.atan2(rel[1], rel[0]);
      var need = rOut(ph) + margin, u, v, want;
      if (need > r) { p = along(C, unit(rel), need); }
      rel = sub(p, X0); u = dot(rel, pp); v = dot(rel, d);
      want = profile(blobs, u);
      if (want > 0 && want + margin > v) { p = along(p, d, want + margin - v); }
      return p;
    }

    /* ----- nerve sac and the strands inside it ----- */
    var sacPts = [];
    for (i = 0; i < 40; i++) {
      phi = i * 2 * Math.PI / 40;
      sacPts.push(pushed([200 + 29 * Math.cos(phi), sy + 22 * Math.sin(phi)], 1.6));
    }
    A(R.sac, "d", smoothClosed(sacPts));
    A(R.membrane,"d",smoothClosed(sacPts.map(function(p){return mix(p,[200,sy],0.066);})));
    var nDots = AX_DOTS[li];
    for (k = 0; k < 14; k++) {
      var ga = k * 2.39996 + 0.6, gr = Math.sqrt((k + 0.6) / nDots) * 0.78;
      if (li === 0) { gr = 0.5 + 0.36 * gr; }              /* leave room for the tip of the cord */
      var dp = pushed([200 + 29 * gr * Math.cos(ga), sy + 22 * gr * Math.sin(ga)], 4);
      A(R.dots[k], "cx", n2(dp[0])); A(R.dots[k], "cy", n2(dp[1]));
      op(R.dots[k], k < nDots ? 1 : 0);
    }
    ell(R.conus, pushed([200, sy], 9), 8, 6.5, 0);
    op(R.conus, li === 0 ? 1 : 0);

    /* ----- the two nerve roots that pass down to the next opening ----- */
    /* Gently mobilize the traversing root away from the working
       channel before the forceps arrive. The disc stage is app-owned. */
    var retract = s.tool === "surgery" ? sstep(0,0.26,s.toolK) * (1-sstep(0.77,1,s.toolK)) : 0;
    var rootR = 6.2, nowAff = null;
    for (k = 0; k < 2; k++) {
      var sk = k ? 1 : -1, ph2 = Math.PI / 2 - sk * rad(19), u2 = [Math.cos(ph2), Math.sin(ph2)];
      var rest = along(C, u2, axBase(ph2, li) + 13.2), now = rest, squash = 0, rr = rootR;
      if (sk === sg) {
        now = pushed(rest, rootR + 0.6);
        squash = clamp(dist(now, rest) / 9, 0, 1);
        rr = rootR * (1 + 0.28 * s.swell);
        now = along(now, [sg,0], 12 * retract);
        nowAff = now;
      }
      ell(R.root[k], now, rr * (1 - 0.28 * squash), rr * (1 + 0.12 * squash), rotD);
      A(R.root[k], "fill", R.paint.nerve);
      A(R.bundles[k],"transform","translate("+pt(now)+") rotate("+rotD+") scale("+
        [rr*(1-0.28*squash),rr*(1+0.12*squash)]+")");
    }
    var swOn = sstep(0, 0.08, s.swell), painOn = sstep(0, 0.06, s.pain);
    A(R.halo, "cx", n2(nowAff[0])); A(R.halo, "cy", n2(nowAff[1])); A(R.halo, "r", n2(rootR + 3 + 9 * s.swell));
    A(R.halo, "fill-opacity", n2(0.34 + 0.64 * s.swell)); op(R.halo, swOn);
    A(R.haloDots, "cx", n2(nowAff[0])); A(R.haloDots, "cy", n2(nowAff[1])); A(R.haloDots, "r", n2(rootR + 3 + 9 * s.swell));
    op(R.haloDots, swOn * (0.08 + 0.15 * s.swell));
    var wave = s.t * 0.9; wave -= Math.floor(wave);
    A(R.ring, "cx", n2(nowAff[0])); A(R.ring, "cy", n2(nowAff[1]));
    A(R.ring, "r", n2(s.reduced ? rootR + 4 : rootR + 2 + 12 * wave));
    op(R.ring, painOn * (0.3 + 0.7 * s.pain) * (s.reduced ? 0.7 : Math.sin(Math.PI * wave)));

    /* ----- immune cells ----- */
    var pieceC = mix(Xa, headC, e), pieceR = lerp(6, (headRx + headRy) / 2, e) + 4.5;
    for (k = 0; k < 10; k++) {
      var wob = s.reduced ? 0 : 0.28 * Math.sin(s.t * 1.1 + k * 2.1), ang = k * 2 * Math.PI / 10 + 0.3 + wob;
      var cr = pieceR * (1 - 0.18 * soft) * (k % 2 ? 1 : 1.18);
      var cp = add(pieceC, add(mul(d, Math.cos(ang) * cr * 0.8), mul(pp, Math.sin(ang) * cr)));
      A(R.cells[k], "cx", n2(cp[0])); A(R.cells[k], "cy", n2(cp[1]));
      op(R.cells[k], clamp(soft * 10 - k * 0.8, 0, 1));
    }

    /* ----- tools ----- */
    var inj = s.tool === "injection" ? 1 : 0, cut = s.tool === "surgery" ? 1 : 0;
    var nTarget = [nowAff[0] + sg * 13, nowAff[1] - 1], nOut = [sg * 0.985, 0.17];
    var nStart = along(nTarget, nOut, 150), nTip = mix(nStart, nTarget, sstep(0, 0.35, s.toolK) * (1 - sstep(0.82, 1, s.toolK)));
    line(R.needleShaft, nTip, along(nTip, nOut, 88));
    line(R.barrel, along(nTip, nOut, 67), along(nTip, nOut, 92));
    line(R.needleHub, along(nTip, nOut, 88), along(nTip, nOut, 101));
    op(R.needle, inj * sstep(0, 0.06, s.toolK) * (1 - sstep(0.94, 1, s.toolK)));
    var med = sstep(0.35, 0.8, s.toolK), medOn = sstep(0.35, 0.5, s.toolK) * (1 - sstep(0.88, 1, s.toolK));
    A(R.medicine, "cx", n2(lerp(nTarget[0], nowAff[0], 0.6))); A(R.medicine, "cy", n2(lerp(nTarget[1], nowAff[1], 0.6)));
    A(R.medicine, "r", n2(6 + 20 * med));
    A(R.medicine, "fill-opacity", 0.5);
    op(R.medicine, inj * medOn);

    var target = mix(Xa, headC, e), sEntry = [target[0] + sg * 4, 408];
    var goIn = sstep(0, 0.4, s.toolK) * (1 - sstep(0.55, 1, s.toolK));
    var sTip = mix(sEntry, target, goIn), sOut = unit(sub(sEntry, target)), sIn = mul(sOut, -1);
    var jaw = rad(4 + 24 * (1 - sstep(0.36, 0.5, s.toolK)));
    line(R.glint, along(sTip, sOut, 7), along(sTip, sOut, 131));
    line(R.surgShaft, along(sTip, sOut, 4), along(sTip, sOut, 200));
    for (k = 0; k < 2; k++) {
      var j2 = (k ? 1 : -1) * jaw, cj = Math.cos(j2), sj = Math.sin(j2);
      line(R.surgJaw[k], along(sTip, sOut, 4), add(along(sTip, sOut, 4), mul([sIn[0] * cj - sIn[1] * sj, sIn[0] * sj + sIn[1] * cj], 11)));
    }
    ell(R.surgPiece, along(sTip, sIn, 4), 4.4, 3.4, deg(Math.atan2(sOut[1], sOut[0])));
    op(R.surgPiece, sstep(0.48, 0.58, s.toolK));
    op(R.surg, cut * sstep(0, 0.06, s.toolK) * (1 - sstep(0.93, 1, s.toolK)));
    A(R.window, "x", n2(target[0] + sg * 6 - 11)); A(R.window, "y", n2(sy + 22));
    op(R.window, cut * sstep(0, 0.12, s.toolK) * (1 - sstep(0.9, 1, s.toolK)));

    /* ----- labels ----- */
    var full = s.labels === "full" ? 1 : 0, few = s.labels === "few" ? 1 : 0;
    function put(name, x, y, anchor, ax, ay, on) {
      var L = R.lab[name];
      A(L.el, "x", n2(x)); A(L.el, "y", n2(y)); A(L.el, "text-anchor", anchor);
      if (ax === null) { op(L.line, 0); }
      else {
        line(L.line, [x + (anchor === "start" ? -3 : anchor === "end" ? 3 : 0), y - 4], [ax, ay]);
        op(L.line, on ? 0.85 : 0);
      }
      op(L.el, on ? 1 : 0);
    }
    /* Label positions are in view units. Leader ends follow the enlarged artwork. */
    var away = -sg, aAway = away > 0 ? "start" : "end", aNear = sg > 0 ? "start" : "end";
    var vRoot = axView(nowAff[0], nowAff[1]), v;
    v = axView(200 + away * 74, AX.cy - 38);
    put("Disc wall", 200 + away * 120, 46, aAway, v[0], v[1], full || few);
    v = axView(200 + away * 4, AX.cy);
    put("Soft center", v[0], v[1] - 3, "middle", null, null, full);
    v = axView(nowAff[0] + sg * 7, nowAff[1] - 3);
    put("Nerve root", vRoot[0] + sg * 42, vRoot[1] - 24, aNear, v[0], v[1], full || few);
    v = axView(200 + away * 24, sy - 2);
    put("Nerve sac", 200 + away * 124, axView(0, sy - 22)[1], aAway, v[0], v[1], full);
    v = axView(200 + away * 70, sy + 20);
    put("Facet joint", 200 + away * 120, axView(0, sy + 44)[1], aAway, v[0], v[1], full);
    v = axView(200 + away * 40, sy + 40);
    put("Lamina", 200 + away * 94, axView(0, sy + 72)[1], aAway, v[0], v[1], full);
  }

  /* =====================================================================
   * Pain map: the body from the waist down, front and back side by side.
   * All path points are written for the patient's right leg in the front
   * figure. The back figure and the left leg are mirror images.
   * ===================================================================== */

  var MAP_HALF = [[39,31],[25,33],[23,54],[16,82],[12,111],[13,144],
    [17,181],[22,218],[23,243],[21,260],[17,291],[18,315],[24,348],
    [28,384],[26,400],[20,418],[21,426],[31,430],[44,428],[47,422],
    [44,404],[43,389],[46,359],[51,316],[50,295],[47,268],[49,245],
    [48,225],[52,192],[54,151],[55,132]];
  var MAP_SPOT = [49, 51];
  /* Each segment: view ("F" or "B"), points, stroke width, and the part of
     `reach` over which it grows. */
  var MAP_PATHS = [
    [ { v: "B", w: 12, r: [0, 0.3], p: [[49, 51], [38, 56], [27, 62], [19, 68]] },
      { v: "F", w: 13, r: [0.3, 1], p: [[19, 70], [29, 88], [38, 108], [42, 132], [42, 160]] } ],
    [ { v: "B", w: 12, r: [0, 0.18], p: [[49, 51], [37, 58], [26, 66], [18, 74]] },
      { v: "F", w: 14, r: [0.18, 1], p: [[18, 76], [27, 100], [34, 140], [38, 190], [40, 246]] } ],
    [ { v: "B", w: 12, r: [0, 0.14], p: [[49, 52], [37, 62], [26, 72], [17, 82]] },
      { v: "F", w: 12, r: [0.14, 1], p: [[17, 84], [25, 115], [32, 165], [37, 220], [42, 256], [46, 300], [46, 350], [44, 390]] } ],
    [ { v: "B", w: 12, r: [0, 0.85], p: [[49, 52], [38, 72], [27, 100], [22, 140], [23, 195], [26, 245], [25, 300], [29, 350], [31, 388]] },
      { v: "F", w: 11, r: [0.12, 1], p: [[19, 100], [21, 150], [24, 200], [27, 246], [28, 290], [32, 340], [37, 388], [41, 408], [45, 424]] } ],
    [ { v: "B", w: 14, r: [0, 0.95], p: [[49, 52], [41, 75], [37, 100], [36, 150], [37, 205], [37, 255], [36, 305], [37, 355], [35, 392], [31, 410], [28, 422]] },
      { v: "F", w: 7, r: [0.86, 1], p: [[29, 400], [27, 412], [27, 424]] } ]
  ];
  var MAP_POLY = null;

  function mapX(x, view, sg) {
    if (view === "F") { return sg > 0 ? x : 110 - x; }
    return sg > 0 ? 220 - x : 110 + x;
  }

  var MAPV = null;

  function buildMap(svg) {
    reset(svg, "0 0 220 460");
    var R = { svg: svg }, defs = E("defs", null, svg), i, k, g, pts = [], dF, dB;
    dotPattern(defs, "pinched-dots-map");
    for (i = 0; i < MAP_HALF.length; i++) { pts.push(MAP_HALF[i]); }
    for (i = MAP_HALF.length - 2; i >= 0; i--) { pts.push([110 - MAP_HALF[i][0], MAP_HALF[i][1]]); }
    pts.push([55, 30.5]);
    dF = smoothClosed(pts);
    dB = smoothClosed(pts.map(function (p) { return [p[0] + 110, p[1]]; }));
    E("path", { d: dF }, E("clipPath", { id: "pinched-clip-f" }, defs));
    E("path", { d: dB }, E("clipPath", { id: "pinched-clip-b" }, defs));
    gradient(defs,"map-skin",0,0,1,0,[[0,"#9bbdbb"],[0.2,"#e4f0ea"],[0.4,"#c1d8d3"],[0.5,"#99bab6"],[0.62,"#dae9e3"],[0.78,"#eff6f2"],[1,"#99bab6"]]);
    var skin = { fill: "url(#map-skin)", stroke: "#628d89", "stroke-width": 1.4, "stroke-linejoin": "round" };
    var mark = { fill: "none", stroke: "#9aaaa7", "stroke-width": 1.1, "stroke-linecap": "round" };
    E("path", Object.assign({ d: dF }, skin), svg);
    E("path", Object.assign({ d: dB }, skin), svg);
    /* Soft local volume across the knee, thigh and calf. Feather
       every highlight into the continuous skin tone at the edges. */
    var light = E("radialGradient",{id:"pinched-light",cx:"50%",cy:"50%",r:"50%"},defs);
    var shade = E("radialGradient",{id:"pinched-shade",cx:"50%",cy:"50%",r:"50%"},defs);
    [light,shade].forEach(function (g) {
      [0,1].forEach(function (t) {
        E("stop",{offset:t,"stop-color":g===light?"#fffef4":"#386e70","stop-opacity":1-t},g);
      });
    });
    /* Landmark contours are mirrored about each figure's own midline. */
    [55,165].forEach(function (x) {
      [-1,1].forEach(function (side) {
        var g = E("g",{ transform:"translate("+x+" 0) scale("+side+" 1)" },svg);
        var volume = E("g",{"clip-path":x===55?"url(#pinched-clip-f)":"url(#pinched-clip-b)"},svg);
        function model(dx,y,rx,ry,dark) {
          E("ellipse",{cx:x+side*dx,cy:y,rx:rx,ry:ry,opacity:dark?0.31:0.67,
            fill:dark?"url(#pinched-shade)":"url(#pinched-light)"},volume);
        }
        model(21,129,18,99,false);
        model(8,177,9,65,true);
        model(19,249,15,22,x===165);
        model(27,301,12,65,false);
        model(14,329,7,54,true);
        model(21,393,9,21,false);
        if (x===165) {
          model(21,126,22,15,true);
          model(18,104,26,29,false);
        } else {
          model(18,231,15,11,true);
          model(18,258,12,10,true);
        }
        E("path",Object.assign({d:x===55 ?
          "M0 128 Q10 97 37 87 M9 145 Q20 180 14 214 M10 240 Q18 231 28 240 Q26 261 16 256 M19 269 Q27 302 20 361 M11 414 Q15 406 14 393" :
          "M0 79 Q11 57 31 65 M0 127 C11 139 35 132 40 116 M19 139 Q29 174 17 212 M9 249 Q17 254 30 248 M19 266 C7 296 15 310 20 315 Q38 304 29 268 M13 394 Q18 401 26 395"},mark),g);
        E("path",{d:"M10 140 Q14 194 8 223 Q23 180 10 140 M13 275 Q23 316 14 362 Q30 306 13 275",
          fill:"#fff",opacity:0.17},g);
        for (var toe=0;toe<4;toe++) {
          var tx=16+5*toe;
          E("path",Object.assign({d:"M"+tx+" 428 l1 -5",opacity:x===55?0.8:0.3},mark),g);
        }
      });
    });
    E("path",Object.assign({ d:"M165 34 C165 78 165 88 165 129 M53 61 q2 5 4 0" },mark),svg);

    R.layers = { F: E("g", { "clip-path": "url(#pinched-clip-f)" }, svg), B: E("g", { "clip-path": "url(#pinched-clip-b)" }, svg) };
    R.spot = E("ellipse", { rx: 10, ry: 7.5, fill: COL.red }, R.layers.B);
    R.spotDots = E("ellipse", { rx: 10, ry: 7.5, fill: "url(#pinched-dots-map)" }, R.layers.B);
    R.seg = [];
    for (k = 0; k < 2; k++) {
      R.seg.push({
        base: { F: E("path", { fill: "none", stroke: COL.red, "stroke-linecap": "round", "stroke-linejoin": "round" }, R.layers.F),
                B: E("path", { fill: "none", stroke: COL.red, "stroke-linecap": "round", "stroke-linejoin": "round" }, R.layers.B) },
        dots: { F: E("path", { fill: "none", stroke: "url(#pinched-dots-map)", "stroke-linecap": "round", "stroke-linejoin": "round" }, R.layers.F),
                B: E("path", { fill: "none", stroke: "url(#pinched-dots-map)", "stroke-linecap": "round", "stroke-linejoin": "round" }, R.layers.B) }
      });
    }
    R.pulses = [];
    for (k = 0; k < 4; k++) {
      R.pulses.push(E("circle", { r: 2.6, fill: "#fff3cb", stroke: COL.red, "stroke-width": 1.2 }, svg));
    }
    g = E("g", null, svg);
    function fixed(text, x, y, anchor, size, weight) {
      var e = label(g, text, { anchor: anchor, size: size || 13, weight: weight || 600, fill: COL.muted });
      A(e, "x", x); A(e, "y", y);
    }
    fixed("Front", 55, 18, "middle", 13, 700); fixed("Back", 165, 18, "middle", 13, 700);
    fixed("Right", 33, 449, "middle"); fixed("Left", 78, 449, "middle");
    fixed("Left", 142, 449, "middle"); fixed("Right", 187, 449, "middle");

    if (!MAP_POLY) {
      MAP_POLY = MAP_PATHS.map(function (segs) {
        return segs.map(function (sg) {
          var poly = sampleCurve(sg.p, 8);
          return { poly: poly, cum: cumLen(poly) };
        });
      });
    }
    return R;
  }

  function drawMap(R, s) {
    var segs = MAP_PATHS[s.li], polys = MAP_POLY[s.li], sg = s.sgn, k, i, v, other;
    var painOn = sstep(0, 0.06, s.pain);
    var sx = mapX(MAP_SPOT[0], "B", sg);
    var grow = 0.85 + 0.25 * s.pain;
    A(R.spot, "cx", n2(sx)); A(R.spot, "cy", MAP_SPOT[1]);
    A(R.spot, "rx", n2(10 * grow)); A(R.spot, "ry", n2(7.5 * grow));
    A(R.spotDots, "cx", n2(sx)); A(R.spotDots, "cy", MAP_SPOT[1]);
    A(R.spotDots, "rx", n2(10 * grow)); A(R.spotDots, "ry", n2(7.5 * grow));
    op(R.spot, painOn * (0.25 + 0.4 * s.pain));
    op(R.spotDots, painOn * (0.45 + 0.5 * s.pain));

    for (k = 0; k < 2; k++) {
      var sd = segs[k], P = polys[k];
      var frac = clamp((s.reach - sd.r[0]) / (sd.r[1] - sd.r[0]), 0, 1);
      var part = partial(P.poly, P.cum, frac), pts = [];
      for (i = 0; i < part.length; i++) { pts.push([mapX(part[i][0], sd.v, sg), part[i][1]]); }
      var dd = polyD(pts), shown = painOn * sstep(0, 0.05, frac);
      v = sd.v; other = v === "F" ? "B" : "F";
      A(R.seg[k].base[v], "d", dd); A(R.seg[k].dots[v], "d", dd);
      A(R.seg[k].base[v], "stroke-width", sd.w); A(R.seg[k].dots[v], "stroke-width", sd.w);
      op(R.seg[k].base[v], shown * (0.26 + 0.53 * s.pain));
      op(R.seg[k].dots[v], shown * (0.45 + 0.5 * s.pain));
      op(R.seg[k].base[other], 0); op(R.seg[k].dots[other], 0);

      /* two pulses travel down each segment, from the back toward the foot */
      for (i = 0; i < 2; i++) {
        var c = R.pulses[k * 2 + i];
        var ph = s.t * 0.42 + i / 2; ph -= Math.floor(ph);
        var at = s.reach * ph;                                   /* position in units of reach */
        var loc = (at - sd.r[0]) / (sd.r[1] - sd.r[0]);
        var vis = (loc > 0 && loc < 1) ? sstep(0, 0.1, loc) * sstep(0, 0.1, 1 - loc) : 0;
        var pp = pointAt(P.poly, P.cum, clamp(loc, 0, 1) * P.cum[P.cum.length - 1]);
        A(c, "cx", n2(mapX(pp[0], sd.v, sg))); A(c, "cy", n2(pp[1]));
        op(c, s.reduced ? 0 : painOn * (0.35 + 0.65 * s.pain) * Math.sin(Math.PI * ph) * vis);
      }
    }
  }

  /* =====================================================================
   * Public object
   * ===================================================================== */

  window.PinchedScene = {
    version: "1.0.0",
    poses: POSES.slice(),
    mount: function (els) {
      els = els || {};
      SIDE = els.side ? buildSide(els.side) : null;
      AXI = els.axial ? buildAxial(els.axial) : null;
      MAPV = els.map ? buildMap(els.map) : null;
    },
    draw: function (state) {
      var s = normalize(state);
      if (SIDE) { drawSide(SIDE, s); }
      if (AXI) { drawAxial(AXI, s); }
      if (MAPV) { drawMap(MAPV, s); }
    }
  };
})();
