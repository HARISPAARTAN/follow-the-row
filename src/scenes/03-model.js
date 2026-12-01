// Scene 3, "The model": a data pipeline as a graph of light. Three raw source tables stand at the left back
// (dim and a little rough), three staging tables in the middle and two wide final tables ("marts") at the right
// front, the brightest and crispest. Curved joins run from a row of one table to a row of the next, and pulses
// of light travel along them in the direction of flow. The amber row leaves the first source table, crosses a
// staging table along one of its rows and runs on to the front mart, leaving its stretch of line lit amber.
// On the way it passes three test gates: each lights up white-hot with an amber core as the row goes through,
// and a thin ring of light widens once around it. A dim second light that followed the row is stopped at the
// second gate, drops off the line and falls into a small tray on a post beside it. At the mart the header turns white-hot,
// the rows fill from top to bottom and a soft column of light rises.
// Beside the mart stands a tall narrow sheet of text lines, a definition file. A bar of light reads down it
// line by line, and after each block of lines a new table gathers next to it, hinge first, until four tables
// stand in a row joined by thin lines. The row runs on from the mart and ends as one amber line in the first.
//
// What each part of the scene does here:
//   pos / kind      every shape at home; the main line amber, the gates lit, the mart filled
//   alt / kindAlt   the same places unlit (main line cool, gates dim) and the mart's rows still empty
//   delay           along the main line: how far along it lies; on a gate: round the ring from the bottom;
//                   in the mart: row by row from the top
//   group           0 tables, joins and stands, 1 the main line and the staging row it crosses,
//                   2 the three gates, 3 the register's tables (their second place is loose dust nearby),
//                   4 the lines of the definition file, 5 the mart's header and rows, 6 the rejected light, 7 dust
//   setBlend        group 1 follows the row; 2 lights each gate as the row passes; 5 fills the mart;
//                   4 lights the file's lines as the bar reads them; 3 gathers the tables one after another
//   setGroup        the rejected light is moved along its way
//   camera          a view of the graph from the source, a view down the line through the second gate, the
//                   mart, and the register beside it
//   row / anchors   the amber row; source, gate1, gate2, gate3, mart and schema for the page's labels
//   solids          dark backings behind every table, the register's growing out from their hinges
//   lights          pulses along the joins, the widening rings and the gates' cores, the barrier in the
//                   second gate, the column of light over the mart, the reading bar on the file and the
//                   sweep that runs across each new table
SHOW.scenes.push({
  id: 'model', order: 3,
  leave: 'fall',
  touch: 1,
  mood: { top: '#07090f', bottom: '#020305', horizon: '#2c3343', cool: '#cdd7ee' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var QS = Math.min(1, Q * 1.35);          // shapes keep a larger share of the points on low detail
    var n = 0;
    var PI = Math.PI, DEG = PI / 180;
    var G_STATIC = 0, G_PATH = 1, G_GATE = 2, G_REG = 3, G_GATE2 = 4, G_MART = 5, G_REJ = 6, G_DUST = 7;

    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function put(hx, hy, hz, ax, ay, az, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz;
      alt[i3] = ax; alt[i3 + 1] = ay; alt[i3 + 2] = az;
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    function put1(x, y, z, k, s, g) { return put(x, y, z, x, y, z, k, k, s, g, 0); }

    // ---------------------------------------------------------------- the tables
    // A table is a slab standing on two legs and leaning back a little. Table coordinates: u along the width
    // from the left edge, v up from the bottom edge, w out of the face towards its viewer.
    function table(x, z, W, H, base, yaw, lean, rows, cols, tier) {
      return {
        x: x, z: z, W: W, H: H, base: base, rows: rows, cols: cols, tier: tier, HB: tier === 2 ? 1.15 : 1.0, yaw: yaw,
        cy: Math.cos(yaw), sy: Math.sin(yaw), cl: Math.cos(lean * DEG), sl: Math.sin(lean * DEG)
      };
    }
    function TW(t, u, v, w, out, o) {
      var lx = u - t.W / 2;
      var ly = v * t.cl + w * t.sl;
      var lz = -v * t.sl + w * t.cl;
      out[o] = t.x + lx * t.cy + lz * t.sy;
      out[o + 1] = t.base + ly;
      out[o + 2] = t.z - lx * t.sy + lz * t.cy;
      return out;
    }
    function rowH(t) { return (t.H - t.HB - 0.4) / t.rows; }
    function rowV(t, i) { return t.H - t.HB - 0.2 - (i + 0.5) * rowH(t); }

    // sources at the left back, staging in the middle, the marts at the right front
    var S1 = table(-50, -16, 10, 7.2, 1.8, -0.2, 8, 5, 4, 0);
    var S2 = table(-43, -34, 10, 7.2, 1.8, -0.2, 8, 5, 4, 0);
    var ST2 = table(-19, -9, 11, 8, 1.6, -0.08, 7, 6, 5, 1);
    var M1 = table(29, 5, 18, 8.4, 1.4, -0.6, 6, 6, 6, 2);
    var TABLES = [S1, S2, ST2, M1];

    // the joins: [from, its row, to, its row, main]
    var MAIN_S1 = 1, MAIN_ST2 = 2, MAIN_M1 = 0;
    var EDGES = [
      [S2, 1, ST2, 0], [S1, 3, ST2, 4], [S1, MAIN_S1, ST2, MAIN_ST2, 1],
      [ST2, 4, M1, 3], [ST2, MAIN_ST2, M1, MAIN_M1, 1]
    ];

    // ---------------------------------------------------------------- curves
    // A join leaves its table sideways from the right edge and enters the next one from the left edge.
    var CS = 700;
    function makeCurve(a, ra, b, rb) {
      var P0 = TW(a, a.W + 0.3, rowV(a, ra), 0, [0, 0, 0], 0);
      var P3 = TW(b, -0.3, rowV(b, rb), 0, [0, 0, 0], 0);
      var dx = P3[0] - P0[0], dy = P3[1] - P0[1], dz = P3[2] - P0[2];
      var L0 = Math.sqrt(dx * dx + dy * dy + dz * dz), k = 0.42 * L0;
      var P1 = [P0[0] + a.cy * k, P0[1], P0[2] - a.sy * k];
      var P2 = [P3[0] - b.cy * k, P3[1], P3[2] + b.sy * k];
      var c = { x: new Float32Array(CS + 1), y: new Float32Array(CS + 1), z: new Float32Array(CS + 1), s: new Float32Array(CS + 1), L: 0 };
      for (var i = 0; i <= CS; i++) {
        var t = i / CS, q = 1 - t;
        var w0 = q * q * q, w1 = 3 * q * q * t, w2 = 3 * q * t * t, w3 = t * t * t;
        c.x[i] = w0 * P0[0] + w1 * P1[0] + w2 * P2[0] + w3 * P3[0];
        c.y[i] = w0 * P0[1] + w1 * P1[1] + w2 * P2[1] + w3 * P3[1];
        c.z[i] = w0 * P0[2] + w1 * P1[2] + w2 * P2[2] + w3 * P3[2];
        if (i > 0) {
          var ex = c.x[i] - c.x[i - 1], ey = c.y[i] - c.y[i - 1], ez = c.z[i] - c.z[i - 1];
          c.s[i] = c.s[i - 1] + Math.sqrt(ex * ex + ey * ey + ez * ez);
        }
      }
      c.L = c.s[CS];
      return c;
    }
    // a point on a sampled line by its distance from the start
    function lineAt(c, s, out, o) {
      var cnt = c.s.length - 1;
      if (s <= 0) { out[o] = c.x[0]; out[o + 1] = c.y[0]; out[o + 2] = c.z[0]; return out; }
      if (s >= c.s[cnt]) { out[o] = c.x[cnt]; out[o + 1] = c.y[cnt]; out[o + 2] = c.z[cnt]; return out; }
      var lo = 0, hi = cnt;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (c.s[mid] <= s) lo = mid; else hi = mid; }
      var f = (s - c.s[lo]) / Math.max(1e-6, c.s[hi] - c.s[lo]);
      out[o] = c.x[lo] + (c.x[hi] - c.x[lo]) * f;
      out[o + 1] = c.y[lo] + (c.y[hi] - c.y[lo]) * f;
      out[o + 2] = c.z[lo] + (c.z[hi] - c.z[lo]) * f;
      return out;
    }
    var curves = [];
    for (var ei = 0; ei < EDGES.length; ei++) curves.push(makeCurve(EDGES[ei][0], EDGES[ei][1], EDGES[ei][2], EDGES[ei][3]));
    var I_MAIN1 = 2, I_MAIN2 = 4, C_MAIN1 = curves[I_MAIN1], C_MAIN2 = curves[I_MAIN2];

    // ---------------------------------------------------------------- the row's way
    // From the middle of the source table's row, out of its right edge, along the first main join, across a
    // staging table along one row, along the second main join through two gates, into the mart's first row.
    var FACE_W = 0.16, START_U = 2.0, END_U = 4.6;
    var px = [], py = [], pz = [];
    var V3 = [0, 0, 0];
    function pushFace(t, u0, u1, v) {
      var m = Math.max(2, Math.round(Math.abs(u1 - u0) / 0.08));
      for (var i = 0; i <= m; i++) { TW(t, u0 + (u1 - u0) * i / m, v, FACE_W, V3, 0); px.push(V3[0]); py.push(V3[1]); pz.push(V3[2]); }
    }
    function pushCurve(c) { for (var i = 1; i < CS; i++) { px.push(c.x[i]); py.push(c.y[i]); pz.push(c.z[i]); } }
    pushFace(S1, START_U, S1.W + 0.3, rowV(S1, MAIN_S1));
    var segA0 = px.length - 1;
    pushCurve(C_MAIN1);
    var segB0 = px.length;
    pushFace(ST2, -0.3, ST2.W + 0.3, rowV(ST2, MAIN_ST2));
    var segC0 = px.length - 1;
    pushCurve(C_MAIN2);
    var segD0 = px.length;
    pushFace(M1, -0.3, END_U, rowV(M1, MAIN_M1));
    var MP = { x: new Float32Array(px), y: new Float32Array(py), z: new Float32Array(pz), s: new Float32Array(px.length), L: 0 };
    for (var pi = 1; pi < px.length; pi++) {
      var qx = MP.x[pi] - MP.x[pi - 1], qy = MP.y[pi] - MP.y[pi - 1], qz = MP.z[pi] - MP.z[pi - 1];
      MP.s[pi] = MP.s[pi - 1] + Math.sqrt(qx * qx + qy * qy + qz * qz);
    }
    MP.L = MP.s[px.length - 1];
    var sMain1a = MP.s[segA0], sMain1b = MP.s[segB0], sMain2a = MP.s[segC0], sMain2b = MP.s[segD0];
    var sG1 = sMain1a + 0.52 * (sMain1b - sMain1a);
    var sG2 = sMain2a + 0.36 * (sMain2b - sMain2a);
    var sG3 = sMain2a + 0.72 * (sMain2b - sMain2a);
    var sPort = sMain2b;
    var sStart = 2.2;
    var PATH_D = 0.9;                                // the main line's share of its group's blend; the rest is the register's row line

    // the row's distance along its way for a given u: it slows down as it passes through each gate
    var KU = [0, 0.15, 0.241, 0.255, 0.269, 0.3355, 0.3495, 0.364, 0.4456, 0.461, 0.477, 0.539, 0.59, 1];
    var KS = [sStart, sStart, sG1 - 1.4, sG1, sG1 + 1.4, sG2 - 1.4, sG2, sG2 + 1.4, sG3 - 1.4, sG3, sG3 + 1.4, sPort, MP.L, MP.L];
    var KM = new Float64Array(KU.length);
    (function slopes() {
      var nk = KU.length, d = new Float64Array(nk - 1), i;
      for (i = 0; i < nk - 1; i++) d[i] = (KS[i + 1] - KS[i]) / (KU[i + 1] - KU[i]);
      KM[0] = d[0]; KM[nk - 1] = d[nk - 2];
      for (i = 1; i < nk - 1; i++) KM[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
      for (i = 0; i < nk - 1; i++) {
        if (d[i] === 0) { KM[i] = 0; KM[i + 1] = 0; continue; }
        var a = KM[i] / d[i], b = KM[i + 1] / d[i], h = a * a + b * b;
        if (h > 9) { var tt = 3 / Math.sqrt(h); KM[i] = tt * a * d[i]; KM[i + 1] = tt * b * d[i]; }
      }
    })();
    function sOf(u) {
      if (u <= KU[0]) return KS[0];
      var i = 0;
      while (i < KU.length - 2 && u > KU[i + 1]) i++;
      var h = KU[i + 1] - KU[i], t = clamp01((u - KU[i]) / h), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * KS[i] + (t3 - 2 * t2 + t) * h * KM[i] + (-2 * t3 + 3 * t2) * KS[i + 1] + (t3 - t2) * h * KM[i + 1];
    }
    function uOfS(s) {
      var lo = 0.12, hi = 0.8;
      for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (sOf(mid) < s) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    }

    // ---------------------------------------------------------------- the gates
    function frameAt(s) {
      var C = lineAt(MP, s, [0, 0, 0], 0), A = lineAt(MP, s - 0.6, [0, 0, 0], 0), B = lineAt(MP, s + 0.6, [0, 0, 0], 0);
      var tx = B[0] - A[0], tz = B[2] - A[2], tl = Math.sqrt(tx * tx + tz * tz) || 1;
      tx /= tl; tz /= tl;
      return { c: C, t: [tx, 0, tz], side: [-tz, 0, tx] };
    }
    var GATES = [frameAt(sG1), frameAt(sG2), frameAt(sG3)];
    var GATE_S = [sG1, sG2, sG3];
    var GATE_U = [uOfS(sG1), uOfS(sG2), uOfS(sG3)];
    var RING = 2.2, CORE = 1.85;

    // the tray stands on the floor right under the second gate, a little before it; the bad row is caught there.
    // a is its half length along the line, b its half width across it, h the height of its low walls
    var G2 = GATES[1];
    var BIN = { x: G2.c[0] - G2.t[0] * 2.0, z: G2.c[2] - G2.t[2] * 2.0, y: 0.4, a: 1.2, b: 1.9, h: 0.38 };
    var sStop = sG2 - 0.45;                          // where the bad row is stopped
    var S_REJ0 = 0.6;                                // where it waits behind the row on the source table
    var U_RJ0 = 0.2, uHit = 0.515, U_PUSH = 0.005, U_FALL = 0.02;
    var uLand = uHit + U_PUSH + U_FALL;
    var REJ_R = 0.12;                                // the bad row's radius, about half the row's light
    var HEAP_Y = -(0.06 + REJ_R) + 0.03;             // the tray's floor, seen from the bad row's centre once it has landed

    // ---------------------------------------------------------------- drawing helpers
    var T3 = [0, 0, 0], A3 = [0, 0, 0];
    function tLine(t, u0, v0, u1, v1, w, dens, k, s, g, jit, broken) {
      var L = Math.sqrt((u1 - u0) * (u1 - u0) + (v1 - v0) * (v1 - v0));
      var m = Math.max(2, Math.round(L * dens * QS));
      for (var i = 0; i < m; i++) {
        var tt = (i + R()) / m;
        if (broken && Math.sin(tt * L * 1.7 + u0 * 3.1 + v0 * 5.3) > 0.82) continue;
        TW(t, u0 + (u1 - u0) * tt + (R() - 0.5) * jit, v0 + (v1 - v0) * tt + (R() - 0.5) * jit, w + (R() - 0.5) * jit, T3, 0);
        put1(T3[0], T3[1], T3[2], k, s, g);
      }
    }
    function wLine(ax, ay, az, bx, by, bz, dens, k, s, g) {
      var L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
      var m = Math.max(2, Math.round(L * dens * QS));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        put1(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, k, s, g);
      }
    }
    // a value in a cell: two thin strokes made of digit-sized blocks, so that up close it reads as a number
    function dashPts(len, dens, fn) {
      var m = Math.round(len * dens * QS) + 3;
      for (var i = 0; i < m; i++) {
        var du = len * R();
        if (du % 0.27 > 0.215 && len > 0.4) continue;
        fn(du, (R() < 0.5 ? -0.06 : 0.06) + (R() - 0.5) * 0.045);
      }
    }

    // ---------------------------------------------------------------- the tables' points
    var TIER = [
      { k: 0, s: 0.5, dens: 75, jit: 0.07, face: 120, dash: 120, hk: 0, broken: true },     // sources: dim, rough
      { k: 0, s: 0.68, dens: 105, jit: 0.015, face: 150, dash: 150, hk: 0, broken: false },  // staging
      { k: 0, s: 0.95, dens: 140, jit: 0.006, face: 170, dash: 170, hk: 3, broken: false }    // marts: crisp
    ];
    function drawTable(t) {
      var P = TIER[t.tier], W = t.W, H = t.H, HB = t.HB, r, c, i;
      var isM1 = t === M1, isST2 = t === ST2, isS1 = t === S1;
      // outline, and a second inner outline on the marts
      tLine(t, 0, 0, W, 0, 0, P.dens, P.k, P.s, G_STATIC, P.jit, P.broken);
      tLine(t, 0, H, W, H, 0, P.dens, P.k, P.s * 1.1, G_STATIC, P.jit, P.broken);
      tLine(t, 0, 0, 0, H, 0, P.dens, P.k, P.s, G_STATIC, P.jit, P.broken);
      tLine(t, W, 0, W, H, 0, P.dens, P.k, P.s, G_STATIC, P.jit, P.broken);
      if (t.tier === 2) {
        var e = 0.16;
        tLine(t, e, e, W - e, e, 0, 60, 0, 0.42, G_STATIC, 0, false);
        tLine(t, e, H - e, W - e, H - e, 0, 60, 0, 0.42, G_STATIC, 0, false);
        tLine(t, e, e, e, H - e, 0, 60, 0, 0.42, G_STATIC, 0, false);
        tLine(t, W - e, e, W - e, H - e, 0, 60, 0, 0.42, G_STATIC, 0, false);
      }
      // the header strip: a line under it, a lit fill and a label per column
      tLine(t, 0, H - HB, W, H - HB, 0, P.dens * 0.8, P.k, P.s * 0.9, G_STATIC, P.jit, false);
      var cw = (W - 0.4) / t.cols;
      var nf = Math.round((t.tier === 0 ? 70 : t.tier === 1 ? 110 : isM1 ? 0 : 160) * W * QS);
      for (i = 0; i < nf; i++) {
        TW(t, R() * W, H - HB + R() * HB, 0, T3, 0);
        put1(T3[0], T3[1], T3[2], t.tier === 2 ? 0 : 1, t.tier === 0 ? 0.34 : 0.3, G_STATIC);
      }
      for (c = 0; c < t.cols; c++) {
        var lab = 0.5 + 0.6 * R(), lu0 = 0.2 + c * cw + cw / 2 - lab / 2, lv = H - HB / 2;
        dashPts(lab, P.dash, function (du, dv) {
          TW(t, lu0 + du, lv + dv, 0.02, T3, 0);
          if (isM1) put(T3[0], T3[1], T3[2], T3[0], T3[1], T3[2], 3, 0, 1.15, G_MART, 0.02 + 0.02 * R());
          else put1(T3[0], T3[1], T3[2], 0, P.s * 1.35, G_STATIC);
        });
      }
      // faint separators between the rows and the columns
      if (t.tier > 0) {
        for (r = 1; r < t.rows; r++) {
          var vv = rowV(t, r) + rowH(t) / 2;
          tLine(t, 0.1, vv, W - 0.1, vv, -0.02, 22, 1, 0.5, G_STATIC, 0, false);
        }
        for (c = 1; c < t.cols; c++) tLine(t, 0.2 + c * cw, 0.15, 0.2 + c * cw, H - HB - 0.1, -0.02, 14, 1, 0.45, G_STATIC, 0, false);
      }
      // the values: a dash in each cell, left aligned in the first column, right aligned for numbers
      for (r = 0; r < t.rows; r++) {
        var v0 = rowV(t, r);
        var crooked = t.tier === 0 ? (R() - 0.5) * 0.25 : 0;
        for (c = 0; c < t.cols; c++) {
          var len, x0;
          if (t.tier === 0 && R() < 0.14) continue;                    // a raw export has holes
          if (c === 0) { len = 0.8 + 0.9 * R(); x0 = 0.45; }
          else { len = 0.35 + (cw - 0.9) * Math.pow(R(), 1.2); x0 = 0.2 + (c + 1) * cw - 0.35 - len; }
          var vr = v0 + crooked * (c % 2 ? 1 : -1);
          (function (r, c, len, x0, vr) {
            var mainRow = (isS1 && r === MAIN_S1) || (isST2 && r === MAIN_ST2);
            dashPts(len, P.dash, function (du, dv) {
              var uu = x0 + du;
              TW(t, uu + (t.tier === 0 ? (R() - 0.5) * 0.05 : 0), vr + dv, 0.02, T3, 0);
              if (isS1 && mainRow) {
                // the row arrived here from the scene before: its cells are amber from the start
                put(T3[0], T3[1], T3[2], T3[0], T3[1], T3[2], 2, 0, 0.8, G_PATH, 0);
              } else if (isST2 && mainRow) {
                // the staging row the row runs across turns amber behind it
                var sp = MP.s[segB0] + (uu + 0.3);
                put(T3[0], T3[1], T3[2], T3[0], T3[1], T3[2], 2, 0, 0.85, G_PATH, PATH_D * clamp01(sp / MP.L));
              } else if (isM1) {
                // the mart's rows are empty until the row arrives: their values wait squeezed at the left
                TW(t, 0.4 + (uu - 0.4) * 0.07, vr + dv, 0.02, A3, 0);
                var dl = 0.06 + 0.8 * (r / (t.rows - 1)) + 0.1 * (uu / W);
                put(T3[0], T3[1], T3[2], A3[0], A3[1], A3[2], 0, 1, 1.05, G_MART, dl);
              } else {
                put1(T3[0], T3[1], T3[2], t.tier === 0 && R() < 0.4 ? 1 : 0, P.s * (t.tier === 0 ? 1.15 : 1.25), G_STATIC);
              }
            });
          })(r, c, len, x0, vr);
        }
      }
      // a faint face
      var nface = Math.round(P.face * W * H * 0.12 * QS);
      for (i = 0; i < nface; i++) { TW(t, R() * W, R() * (H - HB), -0.03, T3, 0); put1(T3[0], T3[1], T3[2], 1, 0.22, G_STATIC); }
      // the legs it stands on
      for (var lg = 0; lg < 2; lg++) {
        var lu = lg ? W - 1.4 : 1.4;
        TW(t, lu, 0, -0.25, T3, 0);
        wLine(T3[0], 0.03, T3[2] + 0.15, T3[0], T3[1], T3[2], 55, 0, 0.5, G_STATIC);
        wLine(T3[0] - 0.5 * t.cy, 0.04, T3[2] + 0.5 * t.sy + 0.15, T3[0] + 0.5 * t.cy, 0.04, T3[2] - 0.5 * t.sy + 0.15, 40, 0, 0.45, G_STATIC);
      }
    }
    for (var ti = 0; ti < TABLES.length; ti++) drawTable(TABLES[ti]);

    // ---------------------------------------------------------------- the joins' points
    var P3 = [0, 0, 0];
    for (ei = 0; ei < EDGES.length; ei++) {
      var e = EDGES[ei], cv = curves[ei], main = !!e[4];
      if (main) continue;
      var fromSrc = e[0].tier === 0;
      var mE = Math.round(cv.L * 70 * QS);
      for (var j = 0; j < mE; j++) {
        lineAt(cv, (j + R()) / mE * cv.L, P3, 0);
        put1(P3[0] + (R() - 0.5) * 0.03, P3[1] + (R() - 0.5) * 0.03, P3[2] + (R() - 0.5) * 0.03, 0, fromSrc ? 0.42 : 0.52, G_STATIC);
      }
    }
    // the main line: denser and brighter, cool ahead of the row and amber behind it
    function mainLine(s0, s1) {
      var m = Math.round((s1 - s0) * 150 * QS);
      for (var i = 0; i < m; i++) {
        var s = s0 + (i + R()) / m * (s1 - s0);
        lineAt(MP, s, P3, 0);
        var jx = (R() - 0.5) * 0.04, jy = (R() - 0.5) * 0.04;
        put(P3[0] + jx, P3[1] + jy, P3[2], P3[0] + jx, P3[1] + jy, P3[2], 2, 0, 0.78, G_PATH, PATH_D * clamp01(s / MP.L));
      }
    }
    mainLine(sMain1a, sMain1b);
    mainLine(sMain2a, sMain2b);
    // ports: a small bright knot where a join meets a table
    function knot(x, y, z, k, s) { for (var i = 0; i < Math.round(60 * QS) + 6; i++) put1(x + (R() - 0.5) * 0.14, y + (R() - 0.5) * 0.14, z + (R() - 0.5) * 0.14, k, s, G_STATIC); }
    for (ei = 0; ei < EDGES.length; ei++) {
      var cvk = curves[ei];
      knot(cvk.x[0], cvk.y[0], cvk.z[0], 0, 0.7);
      knot(cvk.x[CS], cvk.y[CS], cvk.z[CS], 0, 0.7);
    }

    // ---------------------------------------------------------------- the gates' points
    function ringPt(G, r, a, out) {
      var ca = Math.cos(a), sa = Math.sin(a);
      out[0] = G.c[0] + G.side[0] * r * ca;
      out[1] = G.c[1] + r * sa;
      out[2] = G.c[2] + G.side[2] * r * ca;
      return out;
    }
    function gateDelay(a) {
      // the light runs round the ring from the bottom, up both sides
      var d = a + PI / 2; d = Math.atan2(Math.sin(d), Math.cos(d));
      return 0.88 * Math.abs(d) / PI;
    }
    // the first and third gates share one group, each in its own half of the blend; the second has its own,
    // so that it can dim for the bad row
    var GS13 = 0.22 / 2;
    function gDel(i, a) { return i === 1 ? gateDelay(a) : clamp01(((i === 0 ? 0 : 1) + 0.78 * gateDelay(a)) / 2 / (1 - GS13)); }
    for (var gi = 0; gi < 3; gi++) {
      var G = GATES[gi], gg = gi === 1 ? G_GATE2 : G_GATE, m, a, q;
      m = Math.round(2 * PI * RING * 230 * QS);
      for (q = 0; q < m; q++) {
        a = (q + R()) / m * 2 * PI;
        ringPt(G, RING + (R() - 0.5) * 0.05, a, P3);
        put(P3[0], P3[1], P3[2], P3[0], P3[1], P3[2], 3, 1, 1.05, gg, gDel(gi, a));
      }
      // the stand: two thin uprights from the ring to the floor and a base plate
      var bx = G.c[0], bz = G.c[2], yb = G.c[1] - RING - 0.3;
      for (var sd = -1; sd <= 1; sd += 2) {
        var ox = G.side[0] * 0.28 * sd, oz = G.side[2] * 0.28 * sd;
        wLine(bx + ox, 0.04, bz + oz, bx + ox, yb + 0.25, bz + oz, 70, 0, 0.55, G_STATIC);
      }
      var tx = G.t[0], tz = G.t[2], sx = G.side[0], sz = G.side[2];
      var cA = [bx - tx * 0.6 - sx * 1.1, bz - tz * 0.6 - sz * 1.1], cB = [bx + tx * 0.6 - sx * 1.1, bz + tz * 0.6 - sz * 1.1];
      var cC = [bx + tx * 0.6 + sx * 1.1, bz + tz * 0.6 + sz * 1.1], cD = [bx - tx * 0.6 + sx * 1.1, bz - tz * 0.6 + sz * 1.1];
      wLine(cA[0], 0.05, cA[1], cB[0], 0.05, cB[1], 60, 0, 0.55, G_STATIC);
      wLine(cB[0], 0.05, cB[1], cC[0], 0.05, cC[1], 60, 0, 0.55, G_STATIC);
      wLine(cC[0], 0.05, cC[1], cD[0], 0.05, cD[1], 60, 0, 0.55, G_STATIC);
      wLine(cD[0], 0.05, cD[1], cA[0], 0.05, cA[1], 60, 0, 0.55, G_STATIC);
      // a short neck joining the stand to the ring
      wLine(bx, yb + 0.25, bz, bx, G.c[1] - RING, bz, 80, 0, 0.6, G_STATIC);
    }

    // ---------------------------------------------------------------- the bad row
    // A small, dim cool ball of light built around its own centre and moved by its group's matrix; its second
    // place is a low heap on the tray's floor below that centre, which it becomes once it has fallen in. Most of
    // its points are dim, a few cool white, so it reads as a quiet grey-blue light and not as a second row.
    (function badRow() {
      var m = Math.round(420 * QS) + 80, i;
      for (i = 0; i < m; i++) {
        var u1 = R() * 2 - 1, th = R() * 2 * PI, rr = REJ_R * Math.pow(R(), 0.35), sq = Math.sqrt(1 - u1 * u1);
        var hx = Math.cos(th) * sq * rr, hy = u1 * rr, hz = Math.sin(th) * sq * rr;
        // the heap: a mound about 1.3 m across and 0.4 m high, highest in the middle
        var hr = 0.65 * Math.sqrt(R()), ha = R() * 2 * PI;
        var ay = HEAP_Y + 0.4 * Math.pow(1 - hr / 0.65, 1.2) * Math.sqrt(R());
        // on its way only a few of its points are cool white; in the heap a few more, so the heap reads
        var k = R() < 0.15 ? 0 : 1, ka = R() < 0.45 ? 0 : 1;
        put(hx, hy, hz, Math.cos(ha) * hr, ay, Math.sin(ha) * hr * 0.8, k, ka, ka ? 0.8 : 0.5, G_REJ, R());
      }
    })();

    // ---------------------------------------------------------------- the tray under the second gate
    (function tray() {
      var tx = G2.t[0], tz = G2.t[2], sx = G2.side[0], sz = G2.side[2];
      function corner(i, j) { var a = i ? BIN.a : -BIN.a, b = j ? BIN.b : -BIN.b; return [BIN.x + tx * a + sx * b, BIN.z + tz * a + sz * b]; }
      var ring = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      var ys = [BIN.y, BIN.y + BIN.h];
      // its edges are thin and quiet: the top rim a little clearer than the bottom, so the heap is the brightest
      // thing in it
      for (var lv = 0; lv < 2; lv++) {
        for (var k = 0; k < 4; k++) {
          var p = ring[k], q = ring[(k + 1) % 4];
          wLine(p[0], ys[lv], p[1], q[0], ys[lv], q[1], lv ? 70 : 45, lv ? 0 : 1, lv ? 0.5 : 0.6, G_STATIC);
        }
      }
      for (k = 0; k < 4; k++) {
        wLine(ring[k][0], BIN.y, ring[k][1], ring[k][0], BIN.y + BIN.h, ring[k][1], 60, 0, 0.45, G_STATIC);
        // short legs down to the floor
        wLine(ring[k][0], 0.04, ring[k][1], ring[k][0], BIN.y, ring[k][1], 50, 1, 0.5, G_STATIC);
      }
      // faint walls and floor, so that it reads as a tray and not as a frame
      var nw = Math.round(700 * QS);
      for (var w = 0; w < nw; w++) {
        var side = (R() * 4) | 0, t = R(), pA = ring[side], pB = ring[(side + 1) % 4];
        put1(pA[0] + (pB[0] - pA[0]) * t, BIN.y + R() * BIN.h, pA[1] + (pB[1] - pA[1]) * t, 1, 0.35, G_STATIC);
      }
      for (w = 0; w < Math.round(500 * QS); w++) {
        var fa = (R() * 2 - 1) * BIN.a, fb = (R() * 2 - 1) * BIN.b;
        put1(BIN.x + tx * fa + sx * fb, BIN.y + 0.02, BIN.z + tz * fa + sz * fb, 1, 0.3, G_STATIC);
      }
    })();

    // ---------------------------------------------------------------- a column of motes over the mart
    var MC = TW(M1, M1.W / 2, M1.H, 0, [0, 0, 0], 0);
    var COL_H = 12;
    (function columnMotes() {
      var m = Math.round(2600 * QS);
      for (var i = 0; i < m; i++) {
        var h = Math.pow(R(), 1.5), y = MC[1] + 0.6 + h * COL_H;
        var rad = (0.6 + 2.2 * h) * Math.sqrt(R()), a = R() * 2 * PI;
        var hx = MC[0] + Math.cos(a) * rad, hz = MC[2] + Math.sin(a) * rad * 0.7;
        // the motes rise out of the header when the mart is reached, the higher ones later
        put(hx, y, hz, MC[0] + (R() - 0.5) * M1.W * 0.7, MC[1] - 0.2, MC[2] + (R() - 0.5) * 0.4, R() < 0.12 ? 3 : 0, 1,
          0.35 + 0.4 * R() * (1 - h), G_MART, 0.12 + 0.86 * h);
      }
    })();

    // ---------------------------------------------------------------- the register: tables made from a file
    // A screen with a short definition file stands to the right of the mart, turned towards the way the camera
    // comes; four tables stand in a row that leads from its right edge back into the depth. Each block of the
    // file describes one table, which gathers as soon as its block has been read.
    var YAW_R = -0.227, RA = [Math.cos(YAW_R), -Math.sin(YAW_R)], RN = [Math.sin(YAW_R), Math.cos(YAW_R)];
    var SHX = 36, SHZ = 26;
    var SH = table(SHX, SHZ, 7, 10, 0.6, YAW_R, 0, 0, 0, 3);
    // where the camera stands for this picture: in front of the screen and a little to its left
    var C4 = [SHX + RN[0] * 30 - RA[0] * 7, 8.5, SHZ + RN[1] * 30 - RA[1] * 7];
    var NCOL = [4, 3, 4, 3];
    var RT = [];
    (function rowOfTables() {
      var ang = Math.atan2(RA[1], RA[0]) - 0.4, ex = Math.cos(ang), ez = Math.sin(ang);
      var edx = SHX + RA[0] * SH.W / 2, edz = SHZ + RA[1] * SH.W / 2;
      for (var k = 0; k < 4; k++) {
        var d = 1.4 + k * 6.0, cx = edx + ex * d + RA[0] * 2.3, cz = edz + ez * d + RA[1] * 2.3;
        // each table turns to face the camera
        RT.push(table(cx, cz, 4.6, 4.8, 1.2, Math.atan2(C4[0] - cx, C4[2] - cz), 4, 3, NCOL[k], 2));
      }
    })();
    var R1 = RT[0], ROW_R1 = 1;

    // the story of this picture, in u: the marker reads one block after another from U_M0 to U_M1, a table
    // gathers when its block is read, and the row runs from the mart into the first table from U_L0 to U_L1
    var U_M0 = 0.635, U_M1 = 0.735, UB = (U_M1 - U_M0) / 4, UD = 0.016, U_L0 = 0.69, U_L1 = 0.765;
    var V0 = 0.62, VS = 0.16, SOFT_R = 0.03;
    var UT = [];
    for (var bk = 0; bk < 4; bk++) UT.push(U_M0 + (bk + 0.75) * UB);
    function regDelay(ut, soft) { return clamp01((ut - V0) / VS / (1 - soft)); }

    // the row's way on: out of the mart's first row, round to the first table and along one of its rows
    px = []; py = []; pz = [];
    pushFace(M1, END_U, M1.W + 0.3, rowV(M1, MAIN_M1));
    var C_LINK = makeCurve(M1, MAIN_M1, R1, ROW_R1);
    pushCurve(C_LINK);
    var rpR1 = px.length;
    pushFace(R1, -0.3, R1.W - 0.5, rowV(R1, ROW_R1));
    var RP = { x: new Float32Array(px), y: new Float32Array(py), z: new Float32Array(pz), s: new Float32Array(px.length), L: 0 };
    for (pi = 1; pi < px.length; pi++) {
      var qx2 = RP.x[pi] - RP.x[pi - 1], qy2 = RP.y[pi] - RP.y[pi - 1], qz2 = RP.z[pi] - RP.z[pi - 1];
      RP.s[pi] = RP.s[pi - 1] + Math.sqrt(qx2 * qx2 + qy2 * qy2 + qz2 * qz2);
    }
    RP.L = RP.s[px.length - 1];
    var sR1 = RP.s[rpR1];
    function linkS(u) { return sm((u - U_L0) / (U_L1 - U_L0)) * RP.L; }

    // the second place of a register point: loose dust around the register, out of sight of the earlier views
    var C3P = [-22, 8.5, 4];                         // the camera for the picture of the caught bad row
    function regDust(out) {
      for (var tries = 0; tries < 40; tries++) {
        var x = 14 + R() * 62, y = 0.4 + Math.pow(R(), 1.4) * 22, z = 17 + R() * 48;
        var dx = x - C4[0], dy = y - C4[1], dz = z - C4[2];
        if (dx * dx + dy * dy + dz * dz < 100) continue;
        if (x * x + z * z > 105 * 105) continue;
        out[0] = x; out[1] = y; out[2] = z;
        return out;
      }
      out[0] = 60; out[1] = 1; out[2] = 40;
      return out;
    }
    function regPut(x, y, z, k, s, d) { regDust(A3); return put(x, y, z, A3[0], A3[1], A3[2], k, 1, s, G_REG, d); }

    // the screen's stand: two short legs under it
    (function screenLegs() {
      for (var lg = 0; lg < 2; lg++) {
        TW(SH, lg ? SH.W - 0.8 : 0.8, 0, -0.2, T3, 0);
        wLine(T3[0], 0.03, T3[2], T3[0], T3[1], T3[2], 60, 0, 0.5, G_STATIC);
      }
    })();

    // the register's tables, gathered hinge first: a point crosses when the sweep reaches its place
    function rLine(t, k, u0, v0, u1, v1, w, dens, kk, s) {
      var L = Math.sqrt((u1 - u0) * (u1 - u0) + (v1 - v0) * (v1 - v0)), m = Math.max(2, Math.round(L * dens * QS));
      for (var i = 0; i < m; i++) {
        var tt = (i + R()) / m, uu = u0 + (u1 - u0) * tt;
        TW(t, uu, v0 + (v1 - v0) * tt, w, T3, 0);
        regPut(T3[0], T3[1], T3[2], kk, s, regDelay(UT[k] + clamp01(uu / t.W) * UD, SOFT_R));
      }
    }
    function drawReg(t, k) {
      var W = t.W, H = t.H, HB = t.HB, cw = (W - 0.4) / t.cols, r, c;
      rLine(t, k, 0, 0, W, 0, 0, 110, 0, 0.9);
      rLine(t, k, 0, H, W, H, 0, 110, 0, 1.0);
      rLine(t, k, 0, 0, 0, H, 0, 110, 0, 0.9);
      rLine(t, k, W, 0, W, H, 0, 110, 0, 0.9);
      rLine(t, k, 0, H - HB, W, H - HB, 0, 90, 0, 0.75);
      for (r = 1; r < t.rows; r++) { var vv = rowV(t, r) + rowH(t) / 2; rLine(t, k, 0.1, vv, W - 0.1, vv, -0.02, 22, 1, 0.5); }
      for (c = 1; c < t.cols; c++) rLine(t, k, 0.2 + c * cw, 0.15, 0.2 + c * cw, H - HB - 0.1, -0.02, 16, 1, 0.45);
      // the column names in the header, one per indented line of its block
      for (c = 0; c < t.cols; c++) {
        (function (c) {
          var lab = Math.min(cw - 0.25, 0.4 + 0.4 * R()), lu0 = 0.2 + c * cw + cw / 2 - lab / 2;
          dashPts(lab, 170, function (du, dv) {
            var uu = lu0 + du;
            TW(t, uu, H - HB / 2 + dv, 0.02, T3, 0);
            regPut(T3[0], T3[1], T3[2], 3, 0.95, regDelay(UT[k] + clamp01(uu / W) * UD, SOFT_R));
          });
        })(c);
      }
      // a few values in the cells; the first table's row line is left for the row
      for (r = 0; r < t.rows; r++) {
        if (k === 0 && r === ROW_R1) continue;
        for (c = 0; c < t.cols; c++) {
          if (R() < 0.3) continue;
          (function (r, c) {
            var len = 0.25 + (cw - 0.6) * R(), x0 = 0.2 + c * cw + 0.15;
            dashPts(len, 150, function (du, dv) {
              var uu = x0 + du;
              TW(t, uu, rowV(t, r) + dv, 0.02, T3, 0);
              regPut(T3[0], T3[1], T3[2], 0, 0.85, regDelay(UT[k] + clamp01(uu / W) * UD, SOFT_R));
            });
          })(r, c);
        }
      }
      var nface = Math.round(110 * W * H * 0.12 * QS);
      for (var i = 0; i < nface; i++) {
        var fu = R() * W;
        TW(t, fu, R() * (H - HB), -0.03, T3, 0);
        regPut(T3[0], T3[1], T3[2], 1, 0.22, regDelay(UT[k] + (fu / W) * UD, SOFT_R));
      }
      for (var lg = 0; lg < 2; lg++) {
        var lu = lg ? W - 1.0 : 1.0;
        TW(t, lu, 0, -0.2, T3, 0);
        var m = Math.round(t.base * 55 * QS) + 3, dl = regDelay(UT[k] + (lu / W) * UD, SOFT_R), ty = T3[1];
        for (var q = 0; q < m; q++) regPut(T3[0], 0.03 + (ty - 0.03) * (q + R()) / m, T3[2], 0, 0.5, dl);
      }
    }
    for (rk = 0; rk < 4; rk++) drawReg(RT[rk], rk);

    // the row's line in the first table: it belongs to the main line's group, lights amber behind the row and
    // turns cool again with the rest of the line before the scene leaves
    (function rowLine() {
      var cw = (R1.W - 0.4) / R1.cols, span = RP.L - sR1;
      for (var c = 0; c < R1.cols; c++) {
        var len = cw - 0.35, x0 = 0.2 + c * cw + 0.15;
        dashPts(len, 230, function (du, dv) {
          var uu = x0 + du;
          TW(R1, uu, rowV(R1, ROW_R1) + dv, 0.03, T3, 0);
          var d = PATH_D + (1 - PATH_D) * 0.95 * clamp01((uu + 0.3) / span);
          put(T3[0], T3[1], T3[2], T3[0], T3[1], T3[2], 2, 1, 1.0, G_PATH, d);
        });
      }
    })();

    // thin joins: from the mart to the first table, and between neighbouring tables
    function regJoin(cv, dens, s, ut) {
      var m = Math.round(cv.L * dens * QS), d = regDelay(ut, SOFT_R);
      for (var j = 0; j < m; j++) {
        lineAt(cv, (j + R()) / m * cv.L, P3, 0);
        regPut(P3[0] + (R() - 0.5) * 0.03, P3[1] + (R() - 0.5) * 0.03, P3[2] + (R() - 0.5) * 0.03, 0, s, d);
      }
      for (var e2 = 0; e2 < 2; e2++) {
        var ix = e2 ? CS : 0;
        for (var q = 0; q < Math.round(50 * QS) + 6; q++) regPut(cv.x[ix] + (R() - 0.5) * 0.14, cv.y[ix] + (R() - 0.5) * 0.14, cv.z[ix] + (R() - 0.5) * 0.14, 0, 0.7, d);
      }
    }
    regJoin(C_LINK, 80, 0.55, U_L0 - 0.008);
    for (rk = 0; rk < 3; rk++) regJoin(makeCurve(RT[rk], rk % 2 ? 0 : 2, RT[rk + 1], rk % 2 ? 2 : 1), 70, 0.5, UT[rk + 1] + UD + 0.002);

    // ---------------------------------------------------------------- the hero view's place, kept clear of dust
    var HERO = [0, 0, 0], HLOOK = [0, 0, 0], HTALL = [0, 0, 0];
    (function heroView() {
      var tx = G2.t[0], tz = G2.t[2], sx = G2.side[0], sz = G2.side[2];
      var G3 = GATES[2].c;
      HERO[0] = G2.c[0] - tx * 13 + sx * 2; HERO[1] = G2.c[1] + 1.6; HERO[2] = G2.c[2] - tz * 13 + sz * 2;
      HLOOK[0] = G2.c[0] + (G3[0] - G2.c[0]) * 0.3 - sx * 2.5; HLOOK[1] = G2.c[1] - 1.3;
      HLOOK[2] = G2.c[2] + (G3[2] - G2.c[2]) * 0.3 - sz * 2.5;
      HTALL[0] = G2.c[0] + (G3[0] - G2.c[0]) * 0.12 - sx * 0.6; HTALL[1] = G2.c[1] - 3.4; HTALL[2] = G2.c[2] + (G3[2] - G2.c[2]) * 0.12 - sz * 0.6;
    })();

    // ---------------------------------------------------------------- dust, loose in the air, wide and thin
    while (n < N) {
      var dx = -90 + R() * 180, dz = -68 + R() * 128, dy = 0.3 + Math.pow(R(), 1.7) * 28;
      var hx2 = dx - HERO[0], hy2 = dy - HERO[1], hz2 = dz - HERO[2];
      if (hx2 * hx2 + hy2 * hy2 + hz2 * hz2 < 30 && R() < 0.9) continue;
      hx2 = dx - C4[0]; hy2 = dy - C4[1]; hz2 = dz - C4[2];
      if (hx2 * hx2 + hy2 * hy2 + hz2 * hz2 < 64 && R() < 0.9) continue;
      hx2 = dx - C3P[0]; hy2 = dy - C3P[1]; hz2 = dz - C3P[2];
      if (hx2 * hx2 + hy2 * hy2 + hz2 * hz2 < 40 && R() < 0.9) continue;
      var br = R() < 0.04;
      put1(dx, dy, dz, br ? 0 : 1, br ? 0.5 : 0.35 + 0.5 * R(), G_DUST);
    }

    // ---------------------------------------------------------------- solids: dark backings behind the tables
    var solids = new THREE.Group();
    // the bin stays see-through, so the rejects inside it can be seen
    (function cores() {
      var vs = [];
      var C8 = [];
      for (var c = 0; c < 8; c++) C8.push([0, 0, 0]);
      function quad(a, b, cc, d) { vs.push(a[0], a[1], a[2], b[0], b[1], b[2], cc[0], cc[1], cc[2], a[0], a[1], a[2], cc[0], cc[1], cc[2], d[0], d[1], d[2]); }
      var ALL = TABLES.concat([SH]);
      for (var i = 0; i < ALL.length; i++) {
        var t = ALL[i], e = t === SH ? 0.05 : 0.25, w0 = -0.5, w1 = t === SH ? -0.02 : -0.2;
        TW(t, -e, -e, w0, C8[0], 0); TW(t, t.W + e, -e, w0, C8[1], 0); TW(t, t.W + e, t.H + e, w0, C8[2], 0); TW(t, -e, t.H + e, w0, C8[3], 0);
        TW(t, -e, -e, w1, C8[4], 0); TW(t, t.W + e, -e, w1, C8[5], 0); TW(t, t.W + e, t.H + e, w1, C8[6], 0); TW(t, -e, t.H + e, w1, C8[7], 0);
        quad(C8[4], C8[5], C8[6], C8[7]); quad(C8[1], C8[0], C8[3], C8[2]);
        quad(C8[0], C8[4], C8[7], C8[3]); quad(C8[5], C8[1], C8[2], C8[6]);
        quad(C8[3], C8[7], C8[6], C8[2]); quad(C8[0], C8[1], C8[5], C8[4]);
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
      g.computeVertexNormals();
      solids.add(new THREE.Mesh(g, ctx.core));
    })();
    var regCores = [], regA = [], regB = [], SK = new THREE.Matrix4();
    (function registerCores() {
      var C8 = [], k, c;
      for (c = 0; c < 8; c++) C8.push([0, 0, 0]);
      for (k = 0; k < 4; k++) {
        var t = RT[k], e = 0.2, w0 = -0.45, w1 = -0.2, vs = [];
        var quad = function (a, b, cc, d) { vs.push(a[0], a[1], a[2], b[0], b[1], b[2], cc[0], cc[1], cc[2], a[0], a[1], a[2], cc[0], cc[1], cc[2], d[0], d[1], d[2]); };
        TW(t, -e, -e, w0, C8[0], 0); TW(t, t.W + e, -e, w0, C8[1], 0); TW(t, t.W + e, t.H + e, w0, C8[2], 0); TW(t, -e, t.H + e, w0, C8[3], 0);
        TW(t, -e, -e, w1, C8[4], 0); TW(t, t.W + e, -e, w1, C8[5], 0); TW(t, t.W + e, t.H + e, w1, C8[6], 0); TW(t, -e, t.H + e, w1, C8[7], 0);
        quad(C8[4], C8[5], C8[6], C8[7]); quad(C8[1], C8[0], C8[3], C8[2]);
        quad(C8[0], C8[4], C8[7], C8[3]); quad(C8[5], C8[1], C8[2], C8[6]);
        quad(C8[3], C8[7], C8[6], C8[2]); quad(C8[0], C8[1], C8[5], C8[4]);
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
        g.computeVertexNormals();
        var mesh = new THREE.Mesh(g, ctx.core);
        mesh.matrixAutoUpdate = false;
        mesh.visible = false;
        // the core grows sideways from the table's left edge: into the table's frame, scaled, and back
        var hinge = TW(t, -e, 0, 0, [0, 0, 0], 0);
        var A = new THREE.Matrix4().makeTranslation(hinge[0], 0, hinge[2]).multiply(new THREE.Matrix4().makeRotationY(t.yaw));
        var B = new THREE.Matrix4().makeRotationY(-t.yaw).multiply(new THREE.Matrix4().makeTranslation(-hinge[0], 0, -hinge[2]));
        regA.push(A); regB.push(B); regCores.push(mesh);
        solids.add(mesh);
      }
    })();

    // ---------------------------------------------------------------- lights
    var lights = new THREE.Group();
    var COOL = new THREE.Color('#cdd7ee');
    var END = ['  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');

    // pulses running along every join in the direction of flow; amber on the row's own stretch behind it
    var pulseMat, pulseGeo;
    (function pulses() {
      var ppos = [], pT = [], pS = [], pSeed = [];
      for (var i = 0; i < EDGES.length; i++) {
        var c = curves[i], main = !!EDGES[i][4], m = Math.round(c.L / 0.06), seed = R();
        var sBase = main ? (i === I_MAIN1 ? sMain1a : sMain2a) : -1;
        for (var j = 0; j <= m; j++) {
          var s = j / m * c.L;
          lineAt(c, s, P3, 0);
          ppos.push(P3[0], P3[1], P3[2]); pT.push(s); pS.push(main ? sBase + s : -1); pSeed.push(seed);
        }
      }
      pulseGeo = new THREE.BufferGeometry();
      pulseGeo.setAttribute('position', new THREE.Float32BufferAttribute(ppos, 3));
      pulseGeo.setAttribute('aT', new THREE.Float32BufferAttribute(pT, 1));
      pulseGeo.setAttribute('aS', new THREE.Float32BufferAttribute(pS, 1));
      pulseGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(pSeed, 1));
      pulseMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uRowS: { value: 0 }, uPx: { value: 1 }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: [
          'uniform float uTime; uniform float uAmt; uniform float uRowS; uniform float uPx;',
          'attribute float aT; attribute float aS; attribute float aSeed;',
          'varying float vA; varying float vAmb;',
          'void main() {',
          // one pulse every 8 m, running at 4.5 m/s: a bright head with a short tail behind it
          '  float g = fract((uTime * 4.5 - aT) / 8.0 + aSeed);',
          '  float p = exp(-g * 15.0);',
          '  vAmb = (aS >= 0.0 && aS < uRowS) ? 1.0 : 0.0;',
          '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  float d = max(0.5, -mv.z);',
          '  gl_Position = projectionMatrix * mv;',
          '  vA = p * uAmt * (aS >= 0.0 ? 1.8 : 1.3);',
          '  gl_PointSize = uPx * (1.5 + 5.0 * p) * clamp(pow(28.0 / d, 0.8), 0.6, 3.0);',
          '  if (vA < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }',
          '}'].join('\n'),
        fragmentShader: [
          'uniform vec3 uCool; varying float vA; varying float vAmb;',
          'void main() {',
          '  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;',
          '  vec3 col = mix(mix(uCool, vec3(1.0), 0.5) * 1.6, vec3(0.89, 0.40, 0.045) * 2.2, vAmb);',
          '  gl_FragColor = vec4(col * exp(-r2 * 4.0) * vA, 1.0);',
          END].join('\n')
      });
      var pts = new THREE.Points(pulseGeo, pulseMat);
      pts.frustumCulled = false;
      lights.add(pts);
    })();

    // the gates: a soft halo along each lit ring and one ripple that widens once; in the second gate the arm
    // that closes in front of the bad row, and the ripple where it strikes. Each plane fades towards its rim
    // and when it is seen from the side, so that it never shows as a sheet of light.
    var gateMats = [], gateGeo = new THREE.PlaneGeometry(1, 1), GQ = 13;
    (function gateLights() {
      var M = new THREE.Matrix4(), vS = new THREE.Vector3(), vU = new THREE.Vector3(0, 1, 0), vN = new THREE.Vector3();
      for (var i = 0; i < 3; i++) {
        var G = GATES[i];
        var mat = new THREE.ShaderMaterial({
          uniforms: { uR: { value: 0 }, uA: { value: 0 }, uCore: { value: 0 }, uWall: { value: 0 }, uRip: { value: 0 }, uRipA: { value: 0 },
            uSize: { value: GQ }, uRing: { value: RING }, uCool: { value: COOL } },
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          vertexShader: [
            'varying vec2 vUv; varying float vF;',
            'void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);',
            '  vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));',
            '  gl_Position = projectionMatrix * mv; }'].join('\n'),
          fragmentShader: [
            'uniform float uR; uniform float uA; uniform float uCore; uniform float uWall; uniform float uRip; uniform float uRipA;',
            'uniform float uSize; uniform float uRing; uniform vec3 uCool; varying vec2 vUv; varying float vF;',
            'void main() {',
            '  vec2 p = (vUv - 0.5) * uSize; float r = length(p);',
            '  float w = 0.06 + 0.012 * uR, x = (r - uR) / w;',
            '  vec3 col = mix(uCool, vec3(1.0), 0.6) * exp(-x * x) * uA * 0.7;',
            '  float xg = (r - uRing) / 0.35;',
            '  col += mix(uCool, vec3(1.0), 0.4) * exp(-xg * xg) * 0.1 * uCore;',
            '  float inside = 1.0 - smoothstep(uRing - 0.5, uRing - 0.2, r);',
            '  float xr = (r - uRip) / 0.18;',
            '  col += mix(uCool, vec3(1.0), 0.3) * inside * uWall * (0.03 + 0.8 * exp(-xr * xr) * uRipA);',
            '  col *= (1.0 - smoothstep(uSize * 0.34, uSize * 0.48, r)) * smoothstep(0.12, 0.45, vF);',
            '  gl_FragColor = vec4(col, 1.0);',
            END].join('\n')
        });
        var mesh = new THREE.Mesh(gateGeo, mat);
        vS.set(G.side[0], 0, G.side[2]); vN.crossVectors(vS, vU);
        M.makeBasis(vS, vU, vN);
        M.scale(new THREE.Vector3(GQ, GQ, 1));
        M.setPosition(G.c[0], G.c[1], G.c[2]);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(M);
        mesh.frustumCulled = false;
        lights.add(mesh);
        gateMats.push(mat);
      }
    })();

    // the bar of the second gate: a rod of light that slides across the ring, in the way of the bad row. It runs
    // on the slant, from the ring's upper left to its lower right, so that it never hides behind the line that
    // passes through the ring's middle, and it reads as a closed gate from every side.
    var armMat, armGeo, armMesh, ARM_A = new THREE.Matrix4(), ARM_S = new THREE.Matrix4(), ARM_L = 2 * (RING - 0.1);
    (function gateArm() {
      armGeo = new THREE.CylinderGeometry(0.1, 0.1, 1, 12, 1, true).translate(0, 0.5, 0);
      armMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: ['uniform float uAmt; uniform vec3 uCool;',
          'void main() { gl_FragColor = vec4(mix(uCool, vec3(1.0), 0.5) * 1.6 * uAmt, 1.0);', END].join('\n')
      });
      // the rod's own length axis (its y) runs on the slant in the ring's plane, from upper left to lower right
      var c45 = Math.SQRT1_2;
      var vY = new THREE.Vector3(G2.side[0] * c45, -c45, G2.side[2] * c45);
      var vX = new THREE.Vector3(G2.side[0] * c45, c45, G2.side[2] * c45), vZ = new THREE.Vector3().crossVectors(vX, vY);
      ARM_A.makeBasis(vX, vY, vZ);
      ARM_A.setPosition(G2.c[0] - vY.x * ARM_L / 2, G2.c[1] - vY.y * ARM_L / 2, G2.c[2] - vY.z * ARM_L / 2);
      armMesh = new THREE.Mesh(armGeo, armMat);
      armMesh.matrixAutoUpdate = false;
      armMesh.frustumCulled = false;
      armMesh.visible = false;
      lights.add(armMesh);
    })();

    // the bad row's own glow: one soft sprite that goes with it, grey-blue and much fainter than the row's
    var rejMat, rejGeo, rejPts;
    (function badGlow() {
      rejGeo = new THREE.BufferGeometry();
      rejGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
      rejMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uPx: { value: 1 }, uSize: { value: 600 }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: ['uniform float uPx; uniform float uSize;',
          'void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  gl_PointSize = uPx * clamp(uSize / max(0.5, -mv.z), 4.0, 60.0);',
          '  gl_Position = projectionMatrix * mv; }'].join('\n'),
        fragmentShader: ['uniform float uAmt; uniform vec3 uCool;',
          'void main() { vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;',
          // a muted blue-grey: the cool tint pulled towards grey
          '  vec3 tint = mix(uCool, vec3(dot(uCool, vec3(0.33))), 0.35) * vec3(0.78, 0.86, 1.0);',
          '  gl_FragColor = vec4(tint * (exp(-r2 * 7.0) * 0.8 + exp(-r2 * 2.5) * 0.2) * uAmt, 1.0);', END].join('\n')
      });
      rejPts = new THREE.Points(rejGeo, rejMat);
      rejPts.frustumCulled = false;
      lights.add(rejPts);
    })();

    // The view down the line through the second gate looks straight at the towers on the right side of the city,
    // where a cross street between them leaves a tall strip of bright sky right above the gate. A soft dark veil,
    // the colour of the towers' faces, stands at the edge of the scene in front of that gap while this view is on
    // stage, so the towers read as one dark wall behind the gate. It darkens only what lies behind it (sky and
    // towers): it is drawn before every point and light, and its mirror copy under the floor draws nothing.
    // The floor runs on through the gap far behind the towers and would still show there as a pale strip just
    // under the horizon, so a narrower, invisible block in the veil's lower middle keeps the floor from being
    // drawn behind it (it writes only depth), while the veil is fully there. The veil and the block start 2.4 m up, where the
    // view meets the floor about as far away as the towers' feet, so the nearer floor still shows as usual.
    var veilMat, veilGeo, veilMesh, blockMat, blockMesh, VEIL = { x: 112, z: -11.9, w: 17, y0: 2.4, y1: 36, soft: 3.0, hb0: 2.4, hb1: 9 };
    (function veil() {
      var cu = ctx.core.uniforms;
      veilGeo = new THREE.PlaneGeometry(1, 1);
      veilMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uWH: { value: new THREE.Vector2(VEIL.w, VEIL.y1 - VEIL.y0) }, uSoft: { value: VEIL.soft },
          uZen: cu.uZen, uMid: cu.uMid, uHor: cu.uHor, uCore: cu.uCore, uVig: cu.uVig, uScreen: cu.uScreen },
        transparent: true, depthWrite: false, depthTest: true, blending: THREE.NormalBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: [
          'uniform float uAmt; uniform vec2 uWH; uniform float uSoft; uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uCore;',
          'uniform float uVig; uniform vec2 uScreen; varying vec2 vUv; varying vec3 vW;',
          'vec3 skyCol(vec3 d) { float y = d.y; vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.2, y)); c = mix(c, uZen, smoothstep(0.16, 0.7, y)); return c + uHor * 0.85 * exp(-abs(y) * 20.0); }',
          'void main() {',
          // the mirror copy lies under the floor: it draws nothing
          '  if (vW.y < 0.0) discard;',
          '  vec2 m = min(vUv, 1.0 - vUv) * uWH;',
          // soft at its sides and top; its lower edge is sharp and lies on the line of the towers' feet, so the
          // nearer floor below it is left as it is
          '  float a = smoothstep(0.0, uSoft, m.x) * (vUv.y < 0.5 ? 1.0 : smoothstep(0.0, uSoft, m.y)) * uAmt;',
          '  if (a < 0.002) discard;',
          // a far tower's face: dark glass and a little of the low haze in front of it
          '  vec3 v = normalize(vW - cameraPosition);',
          '  vec3 col = uCore * 0.2 + skyCol(normalize(vec3(v.x, v.y * 0.3, v.z))) * 0.07;',
          '  vec2 q = gl_FragCoord.xy / uScreen - 0.5;',
          '  col *= 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92)));',
          '  gl_FragColor = vec4(col, a);',
          END].join('\n')
      });
      var mesh = veilMesh = new THREE.Mesh(veilGeo, veilMat);
      // upright, facing back towards the scene (along -x)
      mesh.rotation.y = -PI / 2;
      mesh.scale.set(VEIL.w, VEIL.y1 - VEIL.y0, 1);
      mesh.position.set(VEIL.x, (VEIL.y0 + VEIL.y1) / 2, VEIL.z);
      mesh.renderOrder = 0.2;
      mesh.frustumCulled = false;
      lights.add(mesh);
      // the block that keeps the far floor from showing through the gap: no colour, only depth
      blockMat = new THREE.ShaderMaterial({
        colorWrite: false, depthWrite: true, side: THREE.DoubleSide,
        vertexShader: 'varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'varying float vY; void main() { if (vY < 0.0) discard; gl_FragColor = vec4(0.0); }'
      });
      blockMesh = new THREE.Mesh(veilGeo, blockMat);
      blockMesh.rotation.y = -PI / 2;
      blockMesh.scale.set(VEIL.w - 2 * VEIL.soft, VEIL.hb1 - VEIL.hb0, 1);
      blockMesh.position.set(VEIL.x, (VEIL.hb0 + VEIL.hb1) / 2, VEIL.z);
      blockMesh.renderOrder = 0.25;
      blockMesh.frustumCulled = false;
      blockMesh.visible = false;
      lights.add(blockMesh);
    })();

    // the front mart's header: one even strip of light, soft at its edges, that comes on when the row arrives
    var headMat, headGeo;
    (function headerStrip() {
      var c0 = TW(M1, 0.05, M1.H - M1.HB + 0.05, 0.01, [0, 0, 0], 0), c1 = TW(M1, M1.W - 0.05, M1.H - M1.HB + 0.05, 0.01, [0, 0, 0], 0);
      var c2 = TW(M1, M1.W - 0.05, M1.H - 0.05, 0.01, [0, 0, 0], 0), c3 = TW(M1, 0.05, M1.H - 0.05, 0.01, [0, 0, 0], 0);
      headGeo = new THREE.BufferGeometry();
      headGeo.setAttribute('position', new THREE.Float32BufferAttribute([].concat(c0, c1, c2, c0, c2, c3), 3));
      headGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      headMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uW: { value: M1.W }, uHB: { value: M1.HB }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform float uAmt; uniform float uW; uniform float uHB; uniform vec3 uCool; varying vec2 vUv;',
          'void main() {',
          '  vec2 m = min(vUv, 1.0 - vUv) * vec2(uW, uHB);',
          '  float edge = smoothstep(0.0, 0.12, m.x) * smoothstep(0.0, 0.12, m.y);',
          '  vec3 col = mix(uCool, vec3(1.0), 0.75) * edge * uAmt * 1.1;',
          '  gl_FragColor = vec4(col, 1.0);',
          END].join('\n')
      });
      var mesh = new THREE.Mesh(headGeo, headMat);
      mesh.frustumCulled = false;
      lights.add(mesh);
    })();

    // In the picture of the register the mart and its column of motes stand at the upper left and would outshine
    // the definition file. A soft dark shade stands upright just in front of the mart, as wide as the table and
    // as high as the column, while that picture is on stage. It is drawn after the points and before the other
    // lights, so it takes about half the mart's light away; its mirror copy under the floor draws nothing.
    var shadeMat, shadeGeo, shadeMesh;
    (function martShade() {
      var mg = 1.2, nx = M1.sy, nz = M1.cy, ax = M1.cy, az = -M1.sy, fw = 1.3;
      var cx = M1.x + nx * fw, cz = M1.z + nz * fw, hw = M1.W / 2 + mg;
      var y0 = 0.05, y1 = MC[1] + 0.6 + COL_H + 1.0;
      shadeGeo = new THREE.BufferGeometry();
      shadeGeo.setAttribute('position', new THREE.Float32BufferAttribute([
        cx - ax * hw, y0, cz - az * hw, cx + ax * hw, y0, cz + az * hw, cx + ax * hw, y1, cz + az * hw,
        cx - ax * hw, y0, cz - az * hw, cx + ax * hw, y1, cz + az * hw, cx - ax * hw, y1, cz - az * hw], 3));
      shadeGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      shadeMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uWH: { value: new THREE.Vector2(hw * 2, y1 - y0) }, uSoft: { value: mg } },
        transparent: true, depthWrite: false, depthTest: true, blending: THREE.NormalBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; varying float vY; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: [
          'uniform float uAmt; uniform vec2 uWH; uniform float uSoft; varying vec2 vUv; varying float vY;',
          'void main() {',
          // the mirror copy lies under the floor: it draws nothing
          '  if (vY < 0.0) discard;',
          // soft at its sides and top, straight at the floor
          '  vec2 m = min(vUv, 1.0 - vUv) * uWH;',
          '  float a = smoothstep(0.0, uSoft, m.x) * (vUv.y < 0.5 ? 1.0 : smoothstep(0.0, uSoft * 2.0, m.y)) * uAmt;',
          '  if (a < 0.002) discard;',
          '  gl_FragColor = vec4(0.0, 0.0, 0.0, a);',
          END].join('\n')
      });
      shadeMesh = new THREE.Mesh(shadeGeo, shadeMat);
      shadeMesh.renderOrder = 3.5;
      shadeMesh.frustumCulled = false;
      shadeMesh.visible = false;
      lights.add(shadeMesh);
    })();

    // the definition file on a screen: invented lines drawn once on a canvas. A marker of light runs down it
    // block by block; the lines it has read are bright, the rest wait dim.
    var scrMat, scrGeo, scrTex, BLK_T = [], BLK_B = [];
    (function screen() {
      var CW = 700, CH = 1000, MONO = '"Cascadia Mono", Consolas, "Courier New", monospace';
      var cv = document.createElement('canvas');
      cv.width = CW; cv.height = CH;
      var g = cv.getContext('2d');
      g.clearRect(0, 0, CW, CH);
      g.font = '500 26px ' + MONO; g.fillStyle = 'rgba(196,208,236,0.7)';
      g.fillText('register.toml', 48, 64);
      g.font = '600 22px ' + MONO;
      var tg = 'example', tw = g.measureText(tg).width + 30, tx = CW - 48 - tw, ty = 38;
      g.beginPath();
      g.moveTo(tx + 18, ty); g.arcTo(tx + tw, ty, tx + tw, ty + 36, 18); g.arcTo(tx + tw, ty + 36, tx, ty + 36, 18);
      g.arcTo(tx, ty + 36, tx, ty, 18); g.arcTo(tx, ty, tx + tw, ty, 18); g.closePath();
      g.strokeStyle = 'rgba(200,214,245,0.75)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(214,224,250,0.95)'; g.fillText(tg, tx + 15, ty + 26);
      g.fillStyle = 'rgba(200,214,245,0.18)'; g.fillRect(48, 92, CW - 96, 2);
      var BLOCKS = [
        ['[table.entries]', ['column', '"title"'], ['type', '"text"'], ['required', 'true']],
        ['[table.owners]', ['column', '"team"'], ['type', '"text"']],
        ['[table.checks]', ['column', '"due_date"'], ['type', '"date"'], ['required', 'false']],
        ['[table.history]', ['column', '"changed"'], ['type', '"date"']]
      ];
      var y = 158, PITCH = 50;
      for (var b = 0; b < BLOCKS.length; b++) {
        var B = BLOCKS[b];
        BLK_T.push(y - 38);
        g.font = '700 32px ' + MONO; g.fillStyle = '#eef2ff'; g.fillText(B[0], 64, y);
        y += PITCH;
        for (var l = 1; l < B.length; l++) {
          var x = 64;
          g.font = '500 30px ' + MONO;
          g.fillStyle = '#c3cde8'; g.fillText(B[l][0], x, y); x += g.measureText(B[l][0]).width;
          g.fillStyle = 'rgba(150,166,204,0.85)'; g.fillText(' = ', x, y); x += g.measureText(' = ').width;
          g.fillStyle = B[l][1].charAt(0) === '"' ? '#9fc2ff' : '#bdb4ff'; g.fillText(B[l][1], x, y);
          y += PITCH;
        }
        BLK_B.push(y - PITCH + 16);
        y += 22;
      }
      scrTex = new THREE.CanvasTexture(cv);
      scrTex.colorSpace = THREE.SRGBColorSpace;
      scrTex.anisotropy = 8;
      var cu = ctx.core.uniforms;
      scrMat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: scrTex }, uBandT: { value: 0 }, uBandB: { value: 0 }, uRead: { value: 0 }, uMark: { value: 0 }, uCool: { value: COOL },
          uFocus: cu.uFocus, uBlurK: cu.uBlurK, uPresence: cu.uPresence, uVig: cu.uVig, uScreen: cu.uScreen },
        clipping: true, side: THREE.DoubleSide,
        vertexShader: [
          '#include <clipping_planes_pars_vertex>',
          'varying vec2 vUv; varying vec3 vW;',
          'void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w;',
          '  #include <clipping_planes_vertex>',
          '  gl_Position = projectionMatrix * mvPosition; }'].join('\n'),
        fragmentShader: [
          'uniform sampler2D uMap; uniform float uBandT; uniform float uBandB; uniform float uRead; uniform float uMark; uniform vec3 uCool;',
          'uniform float uFocus; uniform float uBlurK; uniform float uPresence; uniform float uVig; uniform vec2 uScreen;',
          'varying vec2 vUv; varying vec3 vW;',
          '#include <clipping_planes_pars_fragment>',
          'float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }',
          'void main() {',
          '  #include <clipping_planes_fragment>',
          '  vec2 fc = floor(gl_FragCoord.xy);',
          '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
          '  if (dith > uPresence) discard;',
          '  float dist = length(vW - cameraPosition);',
          '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
          '  float bias = clamp(log2(max(coc, 1.0)) * 1.2, 0.0, 4.0);',
          '  float py = (1.0 - vUv.y) * 1000.0, px = vUv.x * 700.0;',
          '  vec3 bg = mix(vec3(0.018, 0.026, 0.050), vec3(0.007, 0.010, 0.022), 1.0 - vUv.y);',
          '  float ed = min(min(vUv.x, 1.0 - vUv.x) * 1.43, min(vUv.y, 1.0 - vUv.y));',
          '  bg += uCool * (smoothstep(0.005, 0.0, ed) * 0.45 + smoothstep(0.035, 0.0, ed) * 0.03);',
          '  float band = smoothstep(uBandT - 10.0, uBandT + 4.0, py) * (1.0 - smoothstep(uBandB - 4.0, uBandB + 10.0, py)) * uMark;',
          '  bg += uCool * 0.07 * band;',
          '  vec4 t = texture2D(uMap, vUv, bias);',
          '  float a = (py < 100.0 || py < uRead) ? 1.0 : 0.33;',
          '  a *= 1.0 + 0.35 * band;',
          '  vec3 c = bg * (1.0 - t.a) + t.rgb * t.a * a;',
          '  c += mix(uCool, vec3(1.0), 0.6) * band * step(10.0, px) * step(px, 20.0) * 2.4;',
          '  gl_FragColor = vec4(c * mix(0.45, 1.0, uPresence) * vignette(), 1.0);',
          END].join('\n')
      });
      var c0 = TW(SH, 0, 0, 0.02, [0, 0, 0], 0), c1 = TW(SH, SH.W, 0, 0.02, [0, 0, 0], 0);
      var c2 = TW(SH, SH.W, SH.H, 0.02, [0, 0, 0], 0), c3 = TW(SH, 0, SH.H, 0.02, [0, 0, 0], 0);
      scrGeo = new THREE.BufferGeometry();
      scrGeo.setAttribute('position', new THREE.Float32BufferAttribute([].concat(c0, c1, c2, c0, c2, c3), 3));
      scrGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      scrGeo.computeVertexNormals();
      solids.add(new THREE.Mesh(scrGeo, scrMat));
    })();

    // the sweep: as a table gathers, a line of light runs across its face from the hinge, leaving a faint glass
    var swMat, swGeo, swK = new THREE.Vector4();
    (function sweep() {
      var ps = [], uvs = [], ids = [], k, c = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (k = 0; k < 4; k++) {
        var t = RT[k];
        TW(t, 0, 0, 0.05, c[0], 0); TW(t, t.W, 0, 0.05, c[1], 0); TW(t, t.W, t.H, 0.05, c[2], 0); TW(t, 0, t.H, 0.05, c[3], 0);
        ps.push(c[0][0], c[0][1], c[0][2], c[1][0], c[1][1], c[1][2], c[2][0], c[2][1], c[2][2]);
        ps.push(c[0][0], c[0][1], c[0][2], c[2][0], c[2][1], c[2][2], c[3][0], c[3][1], c[3][2]);
        uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        for (var q = 0; q < 6; q++) ids.push(k);
      }
      swGeo = new THREE.BufferGeometry();
      swGeo.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      swGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      swGeo.setAttribute('aI', new THREE.Float32BufferAttribute(ids, 1));
      swMat = new THREE.ShaderMaterial({
        uniforms: { uK: { value: swK }, uAmt: { value: 0 }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          'uniform vec4 uK; attribute float aI; varying vec2 vUv; varying float vK;',
          'void main() { vUv = uv; vK = aI < 0.5 ? uK.x : aI < 1.5 ? uK.y : aI < 2.5 ? uK.z : uK.w;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'].join('\n'),
        fragmentShader: [
          'uniform float uAmt; uniform vec3 uCool; varying vec2 vUv; varying float vK;',
          'void main() {',
          '  float d = (vUv.x - vK) / 0.018;',
          '  float on = step(0.001, vK) * (1.0 - smoothstep(0.9, 1.0, vK));',
          '  float front = exp(-d * d) * on * (0.7 + 0.3 * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y));',
          '  float glass = step(vUv.x, vK) * 0.035;',
          '  vec3 col = mix(uCool, vec3(1.0), 0.6) * (front * 0.8 + glass) * uAmt;',
          '  gl_FragColor = vec4(col, 1.0);',
          END].join('\n')
      });
      var mesh = new THREE.Mesh(swGeo, swMat);
      mesh.frustumCulled = false;
      lights.add(mesh);
    })();

    // the column of light over the mart, with bands drifting upwards
    var beamMat, beamGeo;
    (function beam() {
      beamGeo = new THREE.CylinderGeometry(4.2, 3.2, COL_H, 48, 1, true).translate(0, COL_H / 2, 0);
      beamMat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 0 }, uTime: { value: 0 }, uRise: { value: 0 }, uH: { value: COL_H }, uCool: { value: COOL } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          'varying vec3 vW; varying vec3 vN; varying float vY;',
          'void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vY = position.y;',
          '  gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n'),
        fragmentShader: [
          'uniform float uAmt; uniform float uTime; uniform float uRise; uniform float uH; uniform vec3 uCool;',
          'varying vec3 vW; varying vec3 vN; varying float vY;',
          'void main() {',
          '  vec3 v = normalize(vW - cameraPosition);',
          '  float f = clamp(abs(dot(normalize(vN), v)), 0.0, 1.0);',
          '  float h = clamp(vY / uH, 0.0, 1.0);',
          '  float top = 1.0 - smoothstep(uRise - 0.3, uRise, h);',
          '  float fade = pow(1.0 - h, 2.2) * smoothstep(0.0, 0.06, h);',
          '  float bands = 0.78 + 0.22 * sin(vY * 0.55 - uTime * 1.1);',
          '  vec3 col = mix(uCool, vec3(1.0), 0.35) * pow(f, 1.6) * fade * top * bands * uAmt * 0.5;',
          '  gl_FragColor = vec4(col, 1.0);',
          END].join('\n')
      });
      var mesh = new THREE.Mesh(beamGeo, beamMat);
      mesh.position.set(MC[0], MC[1] + 0.2, MC[2]);
      mesh.scale.set(1, 1, 0.75);
      mesh.frustumCulled = false;
      lights.add(mesh);
    })();

    // ---------------------------------------------------------------- the story, worked out from u
    var RJ = new THREE.Matrix4();
    var rejOut = [0, 0, 0], tmpA = [0, 0, 0];
    function rowAt(u, out) { return u > U_L0 ? lineAt(RP, linkS(u), out, 0) : lineAt(MP, sOf(u), out, 0); }
    function gateLit(i, u) { return sm((u - GATE_U[i] + 0.004) / 0.021); }
    // the second gate dims while the bad row comes up to it and is thrown out, then lights again
    function gate2Dim(u) { return sm((u - uHit + 0.026) / 0.01) * (1 - sm((u - uHit - 0.02) / 0.015)); }
    function armClose(u) { return sm((u - uHit + 0.014) / 0.008); }
    // where the bad row is: waiting behind the row on the source table, then along the line, stopped at the
    // second gate, pushed back a little, and dropped into the tray under it
    function rejAt(u, out) {
      if (u <= uHit) {
        var x = clamp01((u - U_RJ0) / (uHit - U_RJ0));
        return lineAt(MP, S_REJ0 + (sStop - S_REJ0) * Math.pow(x, 1.15), out, 0);
      }
      var k = u - uHit;
      if (k < U_PUSH) return lineAt(MP, sStop - 0.6 * Math.sin(k / U_PUSH * PI * 0.5), out, 0);
      lineAt(MP, sStop - 0.6, tmpA, 0);
      var t = clamp01((k - U_PUSH) / U_FALL), th = sm(t);
      out[0] = tmpA[0] + (BIN.x - tmpA[0]) * th;
      out[2] = tmpA[2] + (BIN.z - tmpA[2]) * th;
      out[1] = tmpA[1] + (BIN.y + 0.06 + REJ_R - tmpA[1]) * t * t;          // falling, faster and faster
      return out;
    }

    var focusOut = [0, 0, 0];
    // the focus for that picture lies between the second gate and the mart, nearer the gate, so both stay sharp
    var F3 = [G2.c[0] + (MC[0] - G2.c[0]) * 0.3, 4, G2.c[2] + (MC[2] - G2.c[2]) * 0.3];
    var REG_L = [SHX, 5.5, SHZ];
    var rest1 = { u: 0.15, pos: [-46, 22, 48], look: [-49, 3, -14], tall: [-44, -2, -15], fov: 44, blur: 6 };
    var rest2 = { u: 0.36, pos: HERO.slice(), look: HLOOK.slice(), tall: HTALL.slice(), fov: 36, blur: 10 };
    // upright, the look point sits further towards the mart, so the whole table stands inside a 360 px window
    // and the gate that catches the bad row stays at the left edge
    var rest3 = { u: 0.57, pos: C3P.slice(), look: [4, 4, -10], tall: [15.5, 1, -4.5], fov: 48, blur: 9 };
    var rest4 = { u: 0.77, pos: C4, look: REG_L, tall: [SHX + RA[0] * 6, 3.5, SHZ + RA[1] * 6], fov: 40, blur: 10 };

    return {
      camera: [rest1, rest2, rest3, rest4],
      row: function (u, time, out) { return rowAt(u, out); },
      anchors: {
        source: TW(S1, S1.W / 2, S1.H + 1.0, 0, [0, 0, 0], 0),
        gate1: [GATES[0].c[0], GATES[0].c[1] + RING * 0.5, GATES[0].c[2]],
        gate2: [GATES[1].c[0], GATES[1].c[1] + RING * 0.5, GATES[1].c[2]],
        gate3: [GATES[2].c[0], GATES[2].c[1] + RING * 0.5, GATES[2].c[2]],
        mart: TW(M1, M1.W / 2, M1.H + 1.2, 0, [0, 0, 0], 0),
        schema: TW(SH, SH.W / 2, SH.H + 1.0, 0, [0, 0, 0], 0)
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        // the lights give way as soon as the shapes start to crumble
        var pres = api.presence * (1 - sm((u - 0.8) / 0.05));
        for (var g = 0; g < 7; g++) api.setFormed(g, 1);
        api.setFormed(G_DUST, 0.15);
        var px1 = Math.max(0.5, (window.innerHeight || 900) / 900) * Math.min(window.devicePixelRatio || 1, 2);

        // the main line turns amber up to the row, and so does the row's line in the first register table;
        // all of it turns cool again just before the scene leaves
        var sRow = sOf(u), soft = 0.006, dT = PATH_D * sRow / MP.L;
        if (u > U_L0) dT = Math.max(dT, PATH_D + (1 - PATH_D) * 0.95 * clamp01((linkS(u) - sR1) / (RP.L - sR1)));
        var cool = 1 - sm((u - 0.775) / 0.025);
        api.setBlend(G_PATH, (dT * (1 - soft) + soft * 0.5) * cool, soft);

        // the gates light up as the row passes; the second dims for the bad row
        var lit0 = gateLit(0, u), lit2 = gateLit(2, u), lit1 = gateLit(1, u) * (1 - 0.85 * gate2Dim(u));
        api.setBlend(G_GATE, (lit0 + lit2) / 2, GS13);
        api.setBlend(G_GATE2, lit1, 0.22);
        for (var i = 0; i < 3; i++) {
          var m = gateMats[i].uniforms, e = (u - GATE_U[i]) / 0.055;
          m.uR.value = RING + 0.15 + Math.max(0, e) * 3.8;
          m.uA.value = (e > 0 && e < 1 ? Math.pow(1 - e, 1.6) * sm(e / 0.08) : 0) * pres;
          m.uCore.value = (i === 0 ? lit0 : i === 1 ? lit1 : lit2) * pres;
        }
        // the arm closes across the second gate before the bad row arrives; a ripple where it strikes
        // and it stays closed until the picture of the register takes over
        var gm = gateMats[1].uniforms, kH = u - uHit, ac = armClose(u);
        var armA = ac * (1 - sm((u - 0.66) / 0.04)) * pres;
        gm.uWall.value = armA;
        gm.uRip.value = 0.15 + Math.max(0, kH) / 0.016 * 2.2;
        gm.uRipA.value = kH > 0 ? Math.pow(clamp01(1 - kH / 0.016), 1.3) : 0;
        armMat.uniforms.uAmt.value = armA;
        ARM_S.makeScale(1, Math.max(0.001, ac) * ARM_L, 1);
        armMesh.matrix.copy(ARM_A).multiply(ARM_S);
        armMesh.matrixWorldNeedsUpdate = true;
        armMesh.visible = armA > 0.003;

        // the bad row: a small dim grey-blue light until it lies in the tray, then a small dim heap with a faint
        // glow over it
        rejAt(u, rejOut);
        RJ.makeTranslation(rejOut[0], rejOut[1], rejOut[2]);
        api.setGroup(G_REJ, RJ);
        api.setBlend(G_REJ, 1 - sm((u - uLand) / 0.012), 0.3);
        var landed = sm((u - uLand) / 0.015);
        rejPts.position.set(rejOut[0], rejOut[1] + HEAP_Y * 0.6 * landed, rejOut[2]);
        rejMat.uniforms.uAmt.value = (0.2 + 0.06 * landed) * pres;
        rejMat.uniforms.uSize.value = 600 + 900 * landed;
        rejMat.uniforms.uPx.value = px1;

        // the veil over the gap in the towers, only while the view through the second gate is on stage
        var veilA = sm((u - 0.27) / 0.04) * (1 - sm((u - 0.42) / 0.05)) * pres;
        veilMat.uniforms.uAmt.value = veilA;
        veilMesh.visible = veilA > 0.002;
        // the engine draws every light without depth; this one block needs it, and only while the veil is whole
        blockMat.depthWrite = true;
        blockMesh.visible = veilA > 0.97;

        // the mart fills from the top when the row arrives; the column rises
        var fill = sm((u - 0.517) / 0.045);
        api.setBlend(G_MART, fill, 0.12);
        var rise = sm((u - 0.528) / 0.055);
        beamMat.uniforms.uAmt.value = rise * (1 - sm((u - 0.63) / 0.05)) * pres;
        // in the picture of the register the mart and its motes give way to the file: about half their light
        var dimM = sm((u - 0.64) / 0.1);
        headMat.uniforms.uAmt.value = fill * pres * (1 - 0.5 * dimM);
        shadeMat.uniforms.uAmt.value = 0.5 * dimM * pres;
        shadeMesh.visible = dimM * pres > 0.004;
        beamMat.uniforms.uRise.value = 0.15 + 1.0 * rise;
        beamMat.uniforms.uTime.value = time;

        // the register: the marker reads the file block by block; each table gathers when its block is read
        var bf = (u - U_M0) / UB, bi = Math.min(3, Math.max(0, Math.floor(bf))), fr = bf - bi;
        var sl = bi < 3 ? sm((fr - 0.8) / 0.2) : 0, bn = Math.min(3, bi + 1), su = scrMat.uniforms;
        su.uBandT.value = BLK_T[bi] + (BLK_T[bn] - BLK_T[bi]) * sl;
        su.uBandB.value = BLK_B[bi] + (BLK_B[bn] - BLK_B[bi]) * sl;
        su.uRead.value = bf < 0 ? 0 : bf >= 4 ? 2000 : BLK_T[bi] + (BLK_B[bi] - BLK_T[bi]) * clamp01(fr / 0.6);
        su.uMark.value = sm((u - U_M0 + 0.008) / 0.008) * (1 - sm((u - U_M1 - 0.004) / 0.012));
        api.setBlend(G_REG, (u - V0) / VS, SOFT_R);
        for (var rk2 = 0; rk2 < 4; rk2++) {
          var kt = clamp01((u - UT[rk2]) / UD);
          if (rk2 === 0) swK.x = kt; else if (rk2 === 1) swK.y = kt; else if (rk2 === 2) swK.z = kt; else swK.w = kt;
          var cm = regCores[rk2];
          cm.visible = kt > 0.002;
          SK.makeScale(Math.max(0.002, kt), 1, 1);
          cm.matrix.copy(regA[rk2]).multiply(SK).multiply(regB[rk2]);
          cm.matrixWorldNeedsUpdate = true;
        }
        swMat.uniforms.uAmt.value = pres;

        pulseMat.uniforms.uTime.value = time;
        pulseMat.uniforms.uAmt.value = pres;
        pulseMat.uniforms.uRowS.value = sRow * (cool > 0.5 ? 1 : 0);
        pulseMat.uniforms.uPx.value = px1;

        // sharp where the story is: the row and a little ahead of it while it runs, then the gate with the
        // tray and the mart together, then the register
        var f = lineAt(MP, Math.min(MP.L, sRow + (u > 0.27 && u < 0.45 ? 3 : 0)), focusOut, 0);
        if (u > 0.45) { var k2 = sm((u - 0.45) / 0.06); f[0] += (F3[0] - f[0]) * k2; f[1] += (F3[1] - f[1]) * k2; f[2] += (F3[2] - f[2]) * k2; }
        if (u > 0.6) { var k3 = sm((u - 0.6) / 0.06); f[0] += (REG_L[0] - f[0]) * k3; f[1] += (4.5 - f[1]) * k3; f[2] += (REG_L[2] - f[2]) * k3; }
        api.setFocus(f[0], f[1], f[2]);
      },
      dispose: function () {
        pulseGeo.dispose(); pulseMat.dispose();
        gateGeo.dispose(); for (var i = 0; i < gateMats.length; i++) gateMats[i].dispose();
        armGeo.dispose(); armMat.dispose(); rejGeo.dispose(); rejMat.dispose(); veilGeo.dispose(); veilMat.dispose(); blockMat.dispose();
        beamGeo.dispose(); beamMat.dispose();
        headGeo.dispose(); headMat.dispose(); shadeGeo.dispose(); shadeMat.dispose();
        scrMat.dispose(); scrTex.dispose(); swGeo.dispose(); swMat.dispose();
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      }
    };
  }
});
