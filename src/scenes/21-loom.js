// Scene "The thread", four screens in one square of the night city, looking back on the journey:
//   1 a loom of light: from a beam high above, one thread for each column of the cloth hangs down to a bar near
//     the floor, slack and tangled. The amber shuttle lies on the lower bar at the right; a comb and a beater
//     lie on the floor, and the plan of a city lies faintly on the square in front of the loom
//   2 the comb passes down through the threads and they hang straight. The threads part into two sheets, the
//     shuttle shoots through the tunnel between them trailing its amber thread, the beater presses the new rows
//     into the cloth, the sheets change places and the shuttle comes back: a clean table grows row by row
//   3 more passes: a day of demand and a chart of bars stand in the weave
//   4 two plain passes close the cloth, the threads below it are cut, the shuttle lies down on the lower bar.
//     The plan lying on the square rises and becomes the cloth's own grid: warp and weft are streets, and on
//     them lies the plan of the city of the last scene, in its own layout: the nine districts with wide streets
//     round them, one lit block in each, the tallest tower as the brightest block, and the amber route from the
//     tower down to the cloth's bottom edge, where an amber thread runs on to the row like the street it will
//     ride in on. Table, day of demand and bars stay faint under it.
//   Then the cloth comes off the beam, sinks and leans back, and its points sweep on as one sheet into the city.
//
// What each part of the scene does here:
//   lights   the warp threads, each one a thin ribbon: tangled below the comb, straight above it, parted into
//            the two sheets below the woven edge and woven above it, where over and under draw the pattern; the
//            weft rows of the cloth; the amber thread in the open sheets, along the cloth's right edge and from
//            there to the shuttle; the comb and the beater as bars of light
//   group 0  the loom's frame and its footprint on the floor
//   group 1  the threads as points: tangled (second place), straight once the comb has passed (home); drawn up
//            into the cloth when the threads below it are cut
//   group 2  loose fibres among the threads that are pressed into the table, row by row
//   group 3  the same for the day of demand
//   group 4  the same for the bars
//   group 5  the plan of the city, densest along its streets: lying faintly on the square or hidden in the lower
//            bar (second place), and standing in the cloth (home)
//   group 6  the shuttle's body, carried along with the row; amber until the light leaves, then cool
//   group 7  dust
//   solids   a pane behind the woven cloth (it grows with the cloth), and dark cores in the beam, the posts and
//            the lower bar
SHOW.scenes.push({
  id: 'loom', order: 11,
  leave: 'fold',
  foldLie: 1,                               // the leaving sheet tips back and lies flat on the street
  touch: 0.6,
  // the towers of the avenue stay far back behind the loom
  city: 0.35,
  // a deep blue-green night over the square; the cool light is a pale ice blue
  mood: { top: '#03090d', bottom: '#071419', horizon: '#1a4552', cool: '#d6efff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var low = ctx.quality === 'low';
    var n = 0;
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = cl(v); return v * v * (3 - 2 * v); }
    function sm5(v) { v = cl(v); return v * v * v * (v * (v * 6 - 15) + 10); }
    function sstep(a, b, x) { return sm((x - a) / (b - a)); }

    // ---------------- the loom, in metres: origin on the floor under the middle of the cloth
    var NW = 240;                    // warp threads, one for each column of the cloth
    var XW = 16;                     // half the width of the warp
    var YT = 36.6, YL = 3.0;         // the warp runs from under the beam down to the lower bar
    var Y0 = 36.0;                   // the top of the cloth
    var PITCH = 0.24;                // one weft row every 24 cm
    var NP = 110;                    // weft rows of the finished cloth
    var YB = Y0 - NP * PITCH;        // the bottom of the finished cloth
    var HS = 2.6, SHED = 0.7;        // the open sheets: widest 2.6 m below the woven edge, 0.7 m to each side
    var XE = XW + 1.5;               // where the shuttle waits, just outside the warp
    var BEAM_Y = 37.3, POST_X = 24.5, TOP_Y = 40.4;
    var REST = [11.6, YL + 0.55, 0]; // the shuttle lying on the lower bar, inside the right post, before the weaving
    var SEL_X = XW + 0.12;           // the amber thread's line along the cloth's right edge
    var PLAN_Z = 9.0;                // where the plan on the square begins, in front of the loom

    // ---------------- the passes of the shuttle: how many weft rows each one lays, and when it runs (in u)
    // the table: six passes of five rows; the day of demand: three of 13 or 14; the bars: three of ten; the hem:
    // two. Every pass takes about the same share of the scroll, so the shuttle runs at one speed all through.
    var ROWS = [5, 5, 5, 5, 5, 5, 13, 13, 14, 10, 10, 10, 5, 5];
    var NPASS = ROWS.length;
    var J0 = new Float64Array(NPASS + 1);
    for (var q0 = 0; q0 < NPASS; q0++) J0[q0 + 1] = J0[q0] + ROWS[q0];
    var PA = new Float64Array(NPASS), PB = new Float64Array(NPASS);
    function band(k0, nb, a, b) { for (var q = 0; q < nb; q++) { PA[k0 + q] = a + (b - a) * q / nb; PB[k0 + q] = a + (b - a) * (q + 1) / nb; } }
    // the sixth pass of the table is half way across at the second rest (u 0.36)
    band(0, 6, 0.225, 0.3764);
    // the day of demand and the bars end well before the third rest, so the row's trail has come to rest there
    band(6, 3, 0.39, 0.4655);
    band(9, 3, 0.475, 0.5505);
    // the hem after the third rest
    band(12, 2, 0.58, 0.625);
    var BANDS = [{ k0: 0, nb: 6 }, { k0: 6, nb: 3 }, { k0: 9, nb: 3 }];
    var U_END = 0.625;               // the last pass is done
    var U_RISE0 = 0.645, U_RISE1 = 0.72;  // the plan rises from the square into the cloth
    var U_CITY0 = 0.672, U_CITY1 = 0.745; // the cloth's streets and squares light up
    var U_OFF0 = 0.78, U_OFF1 = 0.84;     // the cloth comes off the beam
    var U_COOL0 = 0.80, U_COOL1 = 0.83;   // amber turns cool, except the row

    // ---------------- the pattern of the cloth: for a place across (0 left .. 1 right) and a weft row j (from the
    // top), 0 plain weave, 1 the weft lies over the warp (bright), 2 its brightest edge, 3 the amber thread on the
    // surface, 4 the amber thread thin, -1 not cloth. The same rule is written for the graphics card below.
    var HB = [0.38, 0.55, 0.47, 0.70, 0.62, 0.84, 0.72, 0.93, 0.80];
    function hcurve(x) {
      var s1 = sm((x - 0.22) / 0.12), s2 = sm((x - 0.86) / 0.12), e = (x - 0.78) / 0.075, d = (x - 0.58) / 0.08;
      return 0.28 + 0.30 * s1 + 0.32 * Math.exp(-e * e) - 0.32 * s2 - 0.05 * Math.exp(-d * d);
    }
    function frac(v) { return v - Math.floor(v); }
    function pat(cx, j) {
      if (j < 0 || j >= NP) return -1;
      if (j < 30) {
        // the table: a line on top of every row, a value in every cell, the first row amber
        var r = Math.floor(j / 5), q = j - 5 * r;
        if (q === 0 || j === 29) return 2;
        var col = Math.min(5, Math.floor(cx * 6)), lx = cx * 6 - col;
        var len = 0.22 + 0.5 * frac((r * 7 + col * 13) * 0.618034);
        var dash = col === 0 ? (lx > 0.12 && lx < 0.12 + len) : (lx < 0.86 && lx > 0.86 - len);
        if (r === 0) { if (q >= 1 && q <= 3 && dash) return 3; return q === 2 ? 4 : 0; }
        return (q >= 2 && q <= 3 && dash) ? 1 : 0;
      }
      if (j < 70) {
        // a day of demand as a filled curve, with a base line
        var rr = j - 30;
        if (rr === 38) return 1;
        if (rr < 2 || rr > 37) return 0;
        var cy = 1 - (rr - 1.5) / 36, h = hcurve(cx);
        if (cy < h) return cy > h - 0.06 ? 2 : 1;
        return 0;
      }
      if (j < 100) {
        // nine bars, the last one amber, with a base line
        var rb = j - 70;
        if (rb === 28) return 1;
        if (rb < 2 || rb > 27) return 0;
        var cb = 1 - (rb - 1.5) / 26, slot = Math.min(8, Math.floor(cx * 9)), bx = cx * 9 - slot;
        if (bx > 0.2 && bx < 0.8 && cb < HB[slot]) { if (slot === 8) return 3; return cb > HB[slot] - 0.07 ? 2 : 1; }
        return 0;
      }
      return j === NP - 1 ? 2 : 0;
    }
    var PAT_GLSL = [
      'float hcurve(float x) {',
      '  float s1 = smoothstep(0.22, 0.34, x), s2 = smoothstep(0.86, 0.98, x);',
      '  float e = (x - 0.78) / 0.075, d = (x - 0.58) / 0.08;',
      '  return 0.28 + 0.30 * s1 + 0.32 * exp(-e * e) - 0.32 * s2 - 0.05 * exp(-d * d);',
      '}',
      'float barH(float s) {',
      '  if (s < 0.5) return ' + HB[0] + '; if (s < 1.5) return ' + HB[1] + '; if (s < 2.5) return ' + HB[2] + ';',
      '  if (s < 3.5) return ' + HB[3] + '; if (s < 4.5) return ' + HB[4] + '; if (s < 5.5) return ' + HB[5] + ';',
      '  if (s < 6.5) return ' + HB[6] + '; if (s < 7.5) return ' + HB[7] + '; return ' + HB[8] + ';',
      '}',
      'float pat(float cx, float j) {',
      '  if (j < 0.0 || j >= NP) return -1.0;',
      '  if (j < 30.0) {',
      '    float r = floor(j / 5.0), q = j - 5.0 * r;',
      '    if (q < 0.5 || j > 28.5) return 2.0;',
      '    float col = min(5.0, floor(cx * 6.0)), lx = cx * 6.0 - col;',
      '    float len = 0.22 + 0.5 * fract((r * 7.0 + col * 13.0) * 0.618034);',
      '    bool dash = col < 0.5 ? (lx > 0.12 && lx < 0.12 + len) : (lx < 0.86 && lx > 0.86 - len);',
      '    if (r < 0.5) { if (q > 0.5 && q < 3.5 && dash) return 3.0; return abs(q - 2.0) < 0.5 ? 4.0 : 0.0; }',
      '    return (q > 1.5 && q < 3.5 && dash) ? 1.0 : 0.0;',
      '  }',
      '  if (j < 70.0) {',
      '    float rr = j - 30.0;',
      '    if (abs(rr - 38.0) < 0.5) return 1.0;',
      '    if (rr < 1.5 || rr > 37.5) return 0.0;',
      '    float cy = 1.0 - (rr - 1.5) / 36.0, h = hcurve(cx);',
      '    if (cy < h) return cy > h - 0.06 ? 2.0 : 1.0;',
      '    return 0.0;',
      '  }',
      '  if (j < 100.0) {',
      '    float rb = j - 70.0;',
      '    if (abs(rb - 28.0) < 0.5) return 1.0;',
      '    if (rb < 1.5 || rb > 27.5) return 0.0;',
      '    float cb = 1.0 - (rb - 1.5) / 26.0, slot = min(8.0, floor(cx * 9.0)), bx = cx * 9.0 - slot, hb = barH(slot);',
      '    if (bx > 0.2 && bx < 0.8 && cb < hb) { if (slot > 7.5) return 3.0; return cb > hb - 0.07 ? 2.0 : 1.0; }',
      '    return 0.0;',
      '  }',
      '  return j > NP - 1.5 ? 2.0 : 0.0;',
      '}'].join('\n');

    // ---------------- the plan of the city in the cloth, drawn as the city of the last scene (10-wall.js) is laid
    // out in its last picture: its nine districts' ground plates, the landmark of each district as a lit block,
    // the tallest tower as the brightest block, and the amber route from the avenue's mouth through the districts
    // to the tower's foot. The numbers are the wall's own places in metres (x right, z towards the viewer),
    // worked out from its last view: a ring of districts round the tower on a wide screen, two columns on an
    // upright one. The cloth is the map seen from the front: the city's far side at the top, its near side
    // (where the avenue comes in) at the bottom.
    var TALL = (ctx.aspect > 0.2 ? ctx.aspect : 1.6) < 1;
    var CITY = TALL ? {
      plates: [[-28.9, -25.3, -2.4, -5.3], [-32.9, -41, -0.5, -19.2], [-30.3, -57.2, -7.6, -35.2], [-37, -78.9, -4.7, -56.5],
        [-40.8, -104.7, -8.2, -80], [8.2, -104.7, 40.8, -80], [8.8, -78.9, 33, -56.5], [3.8, -57.2, 33.8, -35.2], [2.9, -39.5, 31.5, -19.2]],
      marks: [[-15.2, -14], [-16.1, -27.9], [-18.1, -43.9], [-20.2, -65.2], [-23.2, -88.7], [23.2, -88.7], [20.2, -65.2], [18.1, -43.9], [16.6, -27.9]],
      markW: 8.4, markD: 5.8,
      tower: [0, -94, 7],
      route: [[-8, 64], [-8, -10], [-30, -10], [-30, -28], [-22, -28], [-22, -26], [-34, -26], [-34, -58], [-6, -58], [-6, -42],
        [-12, -42], [-12, -46], [-4, -46], [-4, -60], [-26, -60], [-26, -84], [34, -84], [34, -60], [20, -60], [20, -58], [24, -58],
        [24, -40], [2, -40], [2, -24], [16, -24], [16, -22], [0, -22], [0, -90.5]]
    } : {
      plates: [[-6.5, 23, 24.5, 59.2], [19.9, 15.1, 51.8, 51.1], [50.3, -16.3, 69.6, 10.3], [44.7, -51.3, 87.3, -21.7],
        [17.5, -55.3, 48.2, -19.8], [-48.8, -55.3, -18.6, -19.8], [-73.9, -51.3, -52.4, -21.7], [-79.7, -21, -30.3, 8.3], [-17.6, 5.5, 17.4, 37.1]],
      marks: [[6.2, 47.7], [37, 39.6], [58.1, -1.2], [63.7, -40.9], [32.4, -31.3], [-33, -31.3], [-64, -35.9], [-37.9, -7.1], [9.8, 11.2]],
      markW: 11.2, markD: 7.5,
      tower: [0, -20, 12],
      route: [[6, 70], [6, 54], [32, 54], [32, 48], [34, 48], [34, 46], [36, 46], [34, 46], [34, 50], [12, 50], [12, 52], [-18, 52],
        [-18, 4], [56, 4], [56, 8], [70, 8], [70, -34], [64, -34], [64, -22], [32, -22], [32, -24], [10, -24], [10, -28], [-18, -28],
        [-18, -24], [-60, -24], [-60, -32], [-44, -32], [-44, 0], [4, 0], [4, 16], [10, 16], [10, 18], [16, 18], [16, -10], [0, -10], [0, -14]]
    };
    // the city's extent (its plates) fills rows 5 to 101 of the cloth and at most 30 m of its width
    var cbx0 = 1e9, cbx1 = -1e9, cbz0 = 1e9, cbz1 = -1e9;
    for (var pl0 = 0; pl0 < 9; pl0++) {
      var PLr = CITY.plates[pl0];
      cbx0 = Math.min(cbx0, PLr[0]); cbz0 = Math.min(cbz0, PLr[1]); cbx1 = Math.max(cbx1, PLr[2]); cbz1 = Math.max(cbz1, PLr[3]);
    }
    var KZ = 96 * PITCH / (cbz1 - cbz0), KX = Math.min(KZ * 1.1, 30 / (cbx1 - cbx0)), CXM = (cbx0 + cbx1) / 2;
    // a place of the city as a thread (0 .. NW-1, left to right) and a weft row (0 .. NP-1, top to bottom)
    function cityI(x) { return ((x - CXM) * KX + XW) / (2 * XW) * (NW - 1); }
    function cityJ(z) { return 5 + (z - cbz0) * KZ / PITCH; }
    // where the route leaves the cloth at its bottom edge: the avenue's mouth, where the row will wait
    var EXIT_X = (CITY.route[0][0] - CXM) * KX;
    var REST_END = [EXIT_X, YL + 0.55, 0];   // the shuttle lying on the lower bar under it, after the weaving

    // the plan as one value for every thread and weft row: 0 plain cloth, 1 a street of the cloth's grid (every
    // twentieth thread, every tenth row), 2 a wide street round a district, 3 inside a lit block, 4 a lit
    // block's edge, 5 inside the tallest tower's block, 6 its edge, 7 the amber route. The higher value wins.
    var PLAN = new Uint8Array(NW * NP);
    function mark(i, j, v) {
      if (i < 0 || j < 0 || i >= NW || j >= NP) return;
      var a = j * NW + i;
      if (PLAN[a] < v) PLAN[a] = v;
    }
    function markRect(i0, j0, i1, j1, v) {
      for (var jj = Math.max(0, Math.round(j0)); jj <= Math.min(NP - 1, Math.round(j1)); jj++)
        for (var ii = Math.max(0, Math.round(i0)); ii <= Math.min(NW - 1, Math.round(i1)); ii++) mark(ii, jj, v);
    }
    // a block with an edge one thread and one row wide
    function markBlock(i0, j0, i1, j1, vIn, vEdge) {
      markRect(i0, j0, i1, j1, vIn);
      markRect(i0, j0, i1, j0, vEdge); markRect(i0, j1, i1, j1, vEdge);
      markRect(i0, j0, i0, j1, vEdge); markRect(i1, j0, i1, j1, vEdge);
    }
    var pi0, pj0;
    // the cloth's own grid of streets
    for (pj0 = 0; pj0 < NP; pj0++) for (pi0 = 0; pi0 < NW; pi0++) {
      if (pi0 % 20 < 2 || pi0 >= NW - 2 || pj0 % 10 === 0 || pj0 === NP - 1) mark(pi0, pj0, 1);
    }
    // the districts' plates: wide streets round them, three threads and two rows wide
    for (pl0 = 0; pl0 < 9; pl0++) {
      var pr0 = CITY.plates[pl0];
      var ia = cityI(pr0[0]), ib = cityI(pr0[2]), ja = cityJ(pr0[1]), jb = cityJ(pr0[3]);
      markRect(ia - 1, ja - 0.5, ib + 1, ja + 0.5, 2); markRect(ia - 1, jb - 0.5, ib + 1, jb + 0.5, 2);
      markRect(ia - 1, ja, ia + 1, jb, 2); markRect(ib - 1, ja, ib + 1, jb, 2);
    }
    // one lit block in each district, where its landmark stands
    for (pl0 = 0; pl0 < 9; pl0++) {
      var mk = CITY.marks[pl0];
      var mi = cityI(mk[0]), mj = cityJ(mk[1]);
      var hw = Math.max(6, CITY.markW / 2 * KX / (2 * XW) * (NW - 1)), hd = Math.max(2.5, CITY.markD / 2 * KZ / PITCH);
      markBlock(mi - hw, mj - hd, mi + hw, mj + hd, 3, 4);
    }
    // the tallest tower: the brightest block
    var twI = cityI(CITY.tower[0]), twJ = cityJ(CITY.tower[1]);
    var twW = Math.max(7, CITY.tower[2] / 2 * KX / (2 * XW) * (NW - 1)), twD = Math.max(4, CITY.tower[2] / 2 * KZ / PITCH);
    markBlock(twI - twW, twJ - twD, twI + twW, twJ + twD, 5, 6);
    // the route: two threads wide where it runs up the cloth, one row where it runs across; from the bottom edge
    for (var rt0 = 1; rt0 < CITY.route.length; rt0++) {
      var ra = CITY.route[rt0 - 1], rb = CITY.route[rt0];
      var i0r = cityI(ra[0]), j0r = Math.min(NP - 1, cityJ(ra[1])), i1r = cityI(rb[0]), j1r = Math.min(NP - 1, cityJ(rb[1]));
      var stp = Math.max(1, Math.ceil(Math.max(Math.abs(i1r - i0r), Math.abs(j1r - j0r)) * 3));
      for (var st0 = 0; st0 <= stp; st0++) {
        var ri = i0r + (i1r - i0r) * st0 / stp, rj = j0r + (j1r - j0r) * st0 / stp;
        mark(Math.round(ri), Math.round(rj), 7); mark(Math.round(ri) + 1, Math.round(rj), 7);
      }
    }

    // ---------------- the slack threads: how far a thread at a place along it (s 0 top .. 1 bottom, height y)
    // strays from its straight line. The same rule is written for the graphics card below.
    function tangle(i, y, s, r1, r2, r3, out) {
      var env = Math.pow(Math.max(Math.sin(Math.PI * s), 0), 0.6);
      var n1 = Math.sin(i * 0.21 + y * 0.09 + 2.0 * Math.sin(i * 0.057 + y * 0.031 + 1.7));
      var kn = Math.sin(i * 0.083 + 1.3) * Math.sin(y * 0.12 + i * 0.02 + 0.4);
      var knot = sstep(0.35, 0.8, kn);
      var tx = (r1 - 0.5) * 1.3 * Math.sin(y * (0.16 + 0.22 * r2) + r3 * 40) + 1.1 * n1 + knot * 1.4 * Math.sin(y * 0.8 + i * 0.9 + r1 * 3);
      var tz = (0.5 + 1.4 * r2) * Math.sin(Math.PI * s) + knot * 0.6 * Math.cos(y * 0.7 + i * 0.5);
      out[0] = tx * env; out[1] = tz * env;
      return out;
    }
    var TANGLE_GLSL = [
      'vec2 tangle(float i, float y, float s, vec3 r) {',
      '  float env = pow(max(sin(3.14159265 * s), 0.0), 0.6);',
      '  float n1 = sin(i * 0.21 + y * 0.09 + 2.0 * sin(i * 0.057 + y * 0.031 + 1.7));',
      '  float kn = sin(i * 0.083 + 1.3) * sin(y * 0.12 + i * 0.02 + 0.4);',
      '  float knot = smoothstep(0.35, 0.8, kn);',
      '  float tx = (r.x - 0.5) * 1.3 * sin(y * (0.16 + 0.22 * r.y) + r.z * 40.0) + 1.1 * n1 + knot * 1.4 * sin(y * 0.8 + i * 0.9 + r.x * 3.0);',
      '  float tz = (0.5 + 1.4 * r.y) * sin(3.14159265 * s) + knot * 0.6 * cos(y * 0.7 + i * 0.5);',
      '  return vec2(tx, tz) * env;',
      '}'].join('\n');

    // ---------------- the story in u
    var S = { k: -1, t: 0, done: 0, push: 0, fell: Y0, shed: 0, shx: 0, shy: 0, barY: 0, barA: 1,
      trA: 0, trB: 0, trY: 0, trAmt: 0, tieAmt: 0, tie0x: 0, tie0y: 0 };
    function shedSign(k) { return k % 2 === 0 ? 1 : -1; }
    // where everything of the weaving is at u
    function state(u) {
      var k = -1, t = 0, done = 0, q;
      for (q = 0; q < NPASS; q++) {
        if (u >= PB[q]) done = q + 1;
        else { if (u > PA[q]) { k = q; t = (u - PA[q]) / (PB[q] - PA[q]); } break; }
      }
      S.k = k; S.t = t; S.done = done;
      var prev = done > 0 ? shedSign(done - 1) : 0;
      if (k >= 0) {
        // a pass: the sheets change places, the shuttle shoots across, the beater presses the rows in and falls back
        S.shed = prev + (shedSign(k) - prev) * sm(t / 0.14);
        var f = sm((t - 0.6) / 0.12), p = sm((t - 0.62) / 0.12), rb = sm((t - 0.76) / 0.18);
        var fell0 = Y0 - J0[k] * PITCH, strip = ROWS[k] * PITCH;
        S.push = p;
        S.fell = fell0 - strip * p;
        var rest0 = fell0 - 2.35, press = fell0 - strip - 0.1, rest1 = fell0 - strip - 2.35;
        S.barY = t < 0.74 ? rest0 + (press - rest0) * f : press + (rest1 - press) * rb;
        S.barA = t < 0.74 ? 1 - f : rb;
        var dir = k % 2 === 0 ? -1 : 1;              // even passes run from right to left
        var e = sm5((t - 0.14) / 0.44);
        S.shx = -dir * XE + 2 * dir * XE * e;
        S.shy = S.fell - 2.0;
        var edge = -dir * (XW + 0.3), head = Math.max(-XW - 0.3, Math.min(XW + 0.3, S.shx));
        S.trA = Math.min(edge, head); S.trB = Math.max(edge, head);
        S.trY = Math.max(fell0 - 2.0, S.barY + 0.15);
        S.trAmt = sm((t - 0.14) / 0.03) * (1 - sm((t - 0.66) / 0.08));
      } else {
        S.shed = prev; S.push = 0;
        S.fell = Y0 - J0[done] * PITCH;
        S.barY = S.fell - 2.35; S.barA = 1;
        S.shx = (done % 2 === 0 ? 1 : -1) * XE; S.shy = S.fell - 2.0;
        S.trAmt = 0; S.trA = 0; S.trB = 0; S.trY = S.fell - 2.0;
      }
      // before the weaving: the shuttle rises from the lower bar to the top of the right edge
      if (done === 0 && k < 0) {
        var a = sm((u - 0.21) / 0.015);
        S.shx = REST[0] + (XE - REST[0]) * a;
        S.shy = REST[1] + (Y0 - 2.0 - REST[1]) * a;
      }
      // after the weaving: the sheets close, the threads below the cloth are cut, the shuttle lies down again on
      // the lower bar, under the place where the city's route leaves the cloth
      S.tie0x = SEL_X; S.tie0y = S.fell + 0.05;
      if (done === NPASS) {
        S.shed *= 1 - sm((u - U_END) / 0.008);
        var d = sm((u - U_END - 0.006) / 0.025);
        S.shx = XE + (REST_END[0] - XE) * d;
        S.shy = S.fell - 2.0 + (REST_END[1] - S.fell + 2.0) * d;
        // as the plan lights up, the amber thread to the shuttle starts where the route leaves the cloth
        var ex = sm((u - U_CITY0) / (U_CITY1 - U_CITY0));
        S.tie0x = SEL_X + (EXIT_X - SEL_X) * ex; S.tie0y = S.fell + 0.05;
        S.tieAmt = 1;
        return S;
      }
      // the amber thread from the cloth's edge to the shuttle while the shuttle is near the right edge
      S.tieAmt = (done > 0 ? 1 : 0) * sm((S.shx - (XW - 2.5)) / 3);
      return S;
    }
    function fringe(u) { return sm((u - U_END - 0.002) / 0.025); }
    function combY(u) {
      // the comb's height while it passes through the threads, high above them before, under the floor after
      if (u < 0.175) return 45;
      if (u > 0.21) return -10;
      return 36.3 + (3.6 - 36.3) * sm((u - 0.175) / 0.035);
    }
    // the threads below the woven edge grow quiet once the weaving starts, so the cloth leads
    function looseAmt(u) { return 1 - 0.8 * sm((u - 0.2) / 0.04); }

    // ---------------- writing points
    var P3 = [0, 0, 0], A3 = [0, 0, 0], T2 = [0, 0];
    function put(home, al, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = home[0]; pos[i3 + 1] = home[1]; pos[i3 + 2] = home[2];
      alt[i3] = al[0]; alt[i3 + 1] = al[1]; alt[i3 + 2] = al[2];
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    function line(ax, ay, az, bx, by, bz, dens, s, k, g) {
      var L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var q = 0; q < m; q++) {
        var t = (q + R()) / m;
        P3[0] = ax + (bx - ax) * t; P3[1] = ay + (by - ay) * t; P3[2] = az + (bz - az) * t;
        put(P3, P3, k, k, s, g, 0);
      }
    }
    // a box's twelve edges
    function boxEdges(x0, y0, z0, x1, y1, z1, dens, s, k, g) {
      // the edges at the back are quieter than those in front
      line(x0, y0, z0, x1, y0, z0, dens * 0.6, s, 1, g); line(x0, y1, z0, x1, y1, z0, dens * 0.6, s, 1, g);
      line(x0, y0, z1, x1, y0, z1, dens, s, k, g); line(x0, y1, z1, x1, y1, z1, dens, s, k, g);
      line(x0, y0, z0, x0, y1, z0, dens * 0.6, s, 1, g); line(x1, y0, z0, x1, y1, z0, dens * 0.6, s, 1, g);
      line(x0, y0, z1, x0, y1, z1, dens, s, k, g); line(x1, y0, z1, x1, y1, z1, dens * 0.6, s, 1, g);
      line(x0, y0, z0, x0, y0, z1, dens * 0.5, s, 1, g); line(x1, y0, z0, x1, y0, z1, dens * 0.5, s, 1, g);
      line(x0, y1, z0, x0, y1, z1, dens * 0.5, s, 1, g); line(x1, y1, z0, x1, y1, z1, dens * 0.5, s, 1, g);
    }
    // a bar lying along x: lines along its length round its circumference, and rings at its ends
    function rod(x0, x1, y, z, rad, nl, dens, s, k, g) {
      for (var a = 0; a < nl; a++) {
        var th = 2 * Math.PI * a / nl;
        line(x0, y + rad * Math.cos(th), z + rad * Math.sin(th), x1, y + rad * Math.cos(th), z + rad * Math.sin(th), dens, s, a % 2 ? 1 : k, g);
      }
      var mr = Math.round(60 * Q) + 8;
      for (var e = 0; e < 2; e++) for (var q = 0; q < mr; q++) {
        var t2 = 2 * Math.PI * (q + R()) / mr;
        P3[0] = e ? x1 : x0; P3[1] = y + rad * Math.cos(t2); P3[2] = z + rad * Math.sin(t2);
        put(P3, P3, 3, 3, 0.7, g, 0);
      }
    }

    // ---------------- group 0: the frame of the loom
    var i, j, q;
    for (var side = -1; side <= 1; side += 2) {
      var px = side * POST_X;
      // the post, its foot and a brace
      boxEdges(px - 0.4, 0, -0.4, px + 0.4, TOP_Y + 0.8, 0.4, 55, 0.62, 0, 0);
      boxEdges(px - 0.45, 0, -5.5, px + 0.45, 0.6, 5.5, 50, 0.6, 0, 0);
      line(px, 0.6, 4.6, px, 9, 0.4, 50, 0.6, 1, 0);
      line(px, 0.6, -4.6, px, 9, -0.4, 50, 0.6, 1, 0);
    }
    // the top bar over the posts, the beam the warp hangs from, the lower bar it is tied to
    boxEdges(-POST_X - 1.2, TOP_Y, -0.45, POST_X + 1.2, TOP_Y + 0.8, 0.45, 45, 0.6, 0, 0);
    rod(-POST_X + 0.4, POST_X - 0.4, BEAM_Y, 0, 0.6, 8, 40, 0.65, 0, 0);
    rod(-POST_X + 0.4, POST_X - 0.4, YL, 0, 0.32, 6, 40, 0.6, 0, 0);
    // the cords from the top bar to the beam's ends
    line(-20, TOP_Y, 0, -20, BEAM_Y + 0.6, 0, 70, 0.6, 0, 0);
    line(20, TOP_Y, 0, 20, BEAM_Y + 0.6, 0, 70, 0.6, 0, 0);
    // the loom's footprint on the floor
    line(-POST_X, 0.05, 6, POST_X, 0.05, 6, 30, 0.6, 1, 0);
    line(-POST_X, 0.05, -6, POST_X, 0.05, -6, 30, 0.6, 1, 0);

    // ---------------- group 1: the threads as points, one line of points along each thread
    var thR = new Float32Array(NW * 3);
    for (i = 0; i < NW; i++) { thR[i * 3] = R(); thR[i * 3 + 1] = R(); thR[i * 3 + 2] = R(); }
    var perThread = Math.max(24, Math.round(200 * Q));
    for (i = 0; i < NW; i++) {
      var xi = -XW + 2 * XW * i / (NW - 1);
      var r1 = thR[i * 3], r2 = thR[i * 3 + 1], r3 = thR[i * 3 + 2];
      var bright = r2 > 0.93;
      for (q = 0; q < perThread; q++) {
        var s = (q + R()) / perThread, y = YT + (YL - YT) * s;
        tangle(i, y, s, r1, r2, r3, T2);
        P3[0] = xi; P3[1] = y; P3[2] = 0;
        A3[0] = xi + T2[0]; A3[1] = y; A3[2] = T2[1];
        put(P3, A3, 1, bright ? 3 : 0, bright ? 0.6 : 0.5, 1, s);
      }
    }

    // ---------------- groups 2 to 4: loose fibres that are pressed into the bands' patterns, one pass at a time
    var fibreCount = [12000, 20000, 14000];
    for (var b = 0; b < 3; b++) {
      var B = BANDS[b], ja = J0[B.k0], jb = J0[B.k0 + B.nb], want = Math.round(fibreCount[b] * Q), got = 0, tries = 0;
      while (got < want && tries < want * 40) {
        tries++;
        var cx = R(), jj = ja + Math.floor(R() * (jb - ja)), pc = pat(cx, jj);
        if (pc <= 0) continue;
        if (pc === 4 && R() < 0.7) continue;
        if (pc === 1 && R() < 0.35) continue;
        var hx = -XW + 2 * XW * cx, hy = Y0 - (jj + 0.5) * PITCH + (R() - 0.5) * 0.08;
        // a little spread in depth, so that the pattern can sink into the pane behind the cloth bit by bit
        P3[0] = hx; P3[1] = hy; P3[2] = 0.02 + 0.18 * R();
        A3[0] = hx + (R() - 0.5) * 1.6; A3[1] = hy - 1.7 - R() * 5.5; A3[2] = (R() - 0.5) * 1.5;
        var pass = 0;
        while (pass < B.nb - 1 && jj >= J0[B.k0 + pass + 1]) pass++;
        // the amber parts of the pattern are carried by the threads; their fibres are white
        var kk = pc === 2 ? (R() < 0.4 ? 3 : 0) : pc >= 3 ? 3 : (R() < 0.6 ? 0 : 1);
        put(P3, A3, kk, 1, pc === 2 ? 0.75 : 0.55, 2 + b, pass / (B.nb - 1));
        got++;
      }
    }

    // ---------------- group 5: the plan of the city. Home: in the cloth. Second place: lying on the square in
    // front of the loom, as if the cloth had been laid down there, its bottom edge nearest the loom
    function planPt(x, y, k, s) {
      P3[0] = x; P3[1] = y; P3[2] = 0.1;
      A3[0] = x; A3[1] = 0.06; A3[2] = PLAN_Z + (y - YB);
      // the plan on the square stays faint: more than half of its points wait hidden inside the lower bar
      // instead and rise from there into the cloth
      if (R() < 0.6) { A3[1] = YL + (R() - 0.5) * 0.24; A3[2] = (R() - 0.5) * 0.24; }
      // it rises like a sheet lifted by its edge: the edge nearest the loom first, the far edge last
      put(P3, A3, k, 1, s, 5, (y - YB) / (Y0 - YB));
    }
    function planLine(x0, y0, x1, y1, dens, k, s) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var q2 = 0; q2 < m; q2++) {
        var t = (q2 + R()) / m;
        planPt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, k, s);
      }
    }
    // the whole plan in points, cell by cell (a cell is one thread and one weft row): the streets, the lit
    // blocks and the route densest, so that the plan still reads when the cloth lies flat on the street
    var PER = [0, 5, 10, 8, 13, 12, 18, 15];                 // points per cell for each value of the plan
    var DX = 2 * XW / (NW - 1);
    for (pj0 = 0; pj0 < NP; pj0++) for (pi0 = 0; pi0 < NW; pi0++) {
      var pv = PLAN[pj0 * NW + pi0];
      if (!pv) continue;
      var want0 = PER[pv] * Q, mc = Math.floor(want0) + (R() < want0 - Math.floor(want0) ? 1 : 0);
      for (q = 0; q < mc; q++) {
        var ppx = -XW + DX * (pi0 + R() - 0.5), ppy = Y0 - (pj0 + R()) * PITCH;
        // a street of the grid is quiet, a district's edge cool white, the blocks white-hot, the route amber
        var pk = pv === 1 ? (R() < 0.3 ? 0 : 1) : pv === 2 ? 0 : pv === 3 ? (R() < 0.5 ? 3 : 0) : pv === 7 ? 2 : 3;
        planPt(ppx, ppy, pk, pv === 1 ? 0.42 : pv >= 5 ? 0.55 : 0.5);
      }
    }
    // the street along the right edge, where the amber thread runs
    planLine(SEL_X, Y0 - 0.6, SEL_X, YB, 50, 1, 0.5);

    // ---------------- group 6: the shuttle, built at the origin: a pointed spindle along x with its bobbin
    var mS = Math.round(1300 * Q) + 200;
    for (q = 0; q < mS; q++) {
      var ts = R() * 2 - 1, hs = 0.24 * Math.pow(Math.max(0, 1 - ts * ts), 0.75), pick = R();
      if (pick < 0.4) { P3[0] = 1.35 * ts; P3[1] = (R() < 0.5 ? -1 : 1) * hs; P3[2] = 0; }
      else if (pick < 0.75) { P3[0] = 1.35 * ts; P3[1] = 0; P3[2] = (R() < 0.5 ? -1 : 1) * hs * 0.8; }
      else { var tb = R() * 2 - 1; P3[0] = 0.55 * tb; P3[1] = (R() < 0.5 ? -1 : 1) * 0.09 * Math.sqrt(1 - tb * tb); P3[2] = 0.05; }
      var tip = Math.abs(ts) > 0.9 && pick < 0.75;
      // the shuttle is the row's own body: amber at home, cool at its second place (the same place)
      put(P3, P3, 2, 0, tip ? 0.55 : 0.42, 6, 0);
    }

    // ---------------- group 7: dust, wide and thin; and whatever is left over
    while (n < N) {
      var dx = -84 + R() * 168, dz = -70 + R() * 122, dy = 0.3 + Math.pow(R(), 1.6) * 44;
      // a little more of it near the loom, drifting among the threads
      if (R() < 0.2) { dx = (R() - 0.5) * 44; dz = (R() - 0.5) * 16; dy = 0.5 + R() * 36; }
      P3[0] = dx; P3[1] = dy; P3[2] = dz;
      var br = R() < 0.03;
      put(P3, P3, br ? 0 : 1, br ? 0 : 1, br ? 0.5 : 0.3 + 0.45 * R(), 7, 0);
    }

    // ---------------- solids: the pane behind the woven cloth, and the cores of the beam, posts and lower bar
    var core = ctx.core;
    var solids = new THREE.Group();
    var backUni = {}, key;
    for (key in core.uniforms) backUni[key] = core.uniforms[key];
    backUni.uCore = { value: new THREE.Color() };
    var backMat = new THREE.ShaderMaterial({
      uniforms: backUni, vertexShader: core.vertexShader, fragmentShader: core.fragmentShader, side: THREE.DoubleSide
    });
    var backing = new THREE.Mesh(new THREE.BoxGeometry(2 * XW + 0.5, 1, 0.12), backMat);
    backing.onBeforeRender = function () {
      if (backUni.uMid) backUni.uCore.value.copy(backUni.uMid.value).multiplyScalar(0.9);
    };
    backing.position.set(0, Y0, -0.45);
    backing.matrixAutoUpdate = false;
    backing.updateMatrix();
    solids.add(backing);
    var beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2 * POST_X - 0.9, 16, 1), core);
    beamCore.rotation.z = Math.PI / 2; beamCore.position.set(0, BEAM_Y, 0);
    solids.add(beamCore);
    var barCore = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2 * POST_X - 0.9, 12, 1), core);
    barCore.rotation.z = Math.PI / 2; barCore.position.set(0, YL, 0);
    solids.add(barCore);
    var postGeo = new THREE.BoxGeometry(0.7, TOP_Y + 0.7, 0.7);
    for (side = -1; side <= 1; side += 2) {
      var post = new THREE.Mesh(postGeo, core);
      post.position.set(side * POST_X, (TOP_Y + 0.7) / 2, 0);
      solids.add(post);
    }

    // ---------------- lights: the threads, the comb and the beater
    var lights = new THREE.Group();
    var cool = new THREE.Color('#d6efff');
    var CONST_GLSL = [
      'const float XW = ' + XW.toFixed(3) + ', YT = ' + YT.toFixed(3) + ', YL = ' + YL.toFixed(3) + ', Y0 = ' + Y0.toFixed(3) + ';',
      'const float PITCH = ' + PITCH.toFixed(4) + ', HS = ' + HS.toFixed(3) + ', SHED = ' + SHED.toFixed(3) + ', NW = ' + NW.toFixed(1) + ', NP = ' + NP.toFixed(1) + ';',
      'const vec3 AMBER = vec3(0.89, 0.40, 0.045);'
    ].join('\n');
    // a ribbon that always faces the eye: never thinner than about a pixel, wider and dimmer out of focus, so a
    // thread carries the same light at any distance and blurs like the points do
    var RIBBON_GLSL = [
      'uniform float uFocus; uniform float uBlurK;',
      'vec3 ribbon(vec3 p, vec3 tan, float side, float width, out float k) {',
      '  vec4 w = modelMatrix * vec4(p, 1.0);',
      '  vec3 t = normalize(mat3(modelMatrix) * tan);',
      '  vec3 toEye = cameraPosition - w.xyz;',
      '  float d = length(toEye);',
      '  vec3 sd = normalize(cross(t, toEye / d));',
      '  float coc = min(uBlurK * abs(uFocus / d - 1.0), 14.0);',
      '  float wd = max(width, d * 0.00085 * (1.0 + 0.55 * coc));',
      '  k = width / wd;',
      '  return w.xyz + sd * side * wd;',
      '}'].join('\n');
    // the plan for the graphics card: the same values as PLAN, one texel for every thread and weft row
    var planTexData = new Uint8Array(NW * NP * 4);
    for (q = 0; q < NW * NP; q++) { planTexData[q * 4] = PLAN[q] * 32; planTexData[q * 4 + 3] = 255; }
    var planTex = new THREE.DataTexture(planTexData, NW, NP, THREE.RGBAFormat, THREE.UnsignedByteType);
    planTex.magFilter = THREE.NearestFilter; planTex.minFilter = THREE.NearestFilter;
    planTex.generateMipmaps = false; planTex.flipY = false;
    planTex.needsUpdate = true;
    // the plan's colour at a thread i and weft row j, and how strongly the woven pattern under it is dimmed
    var CITY_GLSL = [
      'uniform sampler2D uPlan; uniform float uWarm;',
      'float planAt(float i, float j) {',
      '  return floor(texture2D(uPlan, vec2((i + 0.5) / NW, (clamp(j, 0.0, NP - 1.0) + 0.5) / NP)).r * 255.0 / 32.0 + 0.5);',
      '}',
      'vec3 planCol(float pl, vec3 ice, vec3 hot) {',
      '  vec3 amb = mix(ice * 1.05, AMBER * 1.6, uWarm);',
      '  if (pl > 6.5) return amb * 0.85;',                     // the route
      '  if (pl > 5.5) return hot * 0.75;',                     // the tallest tower's edge
      '  if (pl > 4.5) return hot * 0.55;',                     // inside it
      '  if (pl > 3.5) return hot * 0.5;',                      // a lit block's edge
      '  if (pl > 2.5) return mix(ice, hot, 0.5) * 0.42;',      // inside a lit block
      '  if (pl > 1.5) return mix(ice, hot, 0.35) * 0.3;',      // a wide street round a district
      '  if (pl > 0.5) return ice * 0.2;',                      // a street of the grid
      '  return vec3(0.0);',
      '}'].join('\n');
    var cu = core.uniforms;

    // the warp: one ribbon per thread from the beam to the lower bar. position holds (thread, place along it 0..1,
    // side of the ribbon); aR three random numbers of the thread
    var NS = low ? 56 : 76;
    var wv = new Float32Array(NW * (NS + 1) * 2 * 3), wr = new Float32Array(NW * (NS + 1) * 2 * 3), widx = [];
    var o = 0;
    for (i = 0; i < NW; i++) {
      for (j = 0; j <= NS; j++) {
        for (var sd2 = -1; sd2 <= 1; sd2 += 2) {
          wv[o] = i; wv[o + 1] = j / NS; wv[o + 2] = sd2;
          wr[o] = thR[i * 3]; wr[o + 1] = thR[i * 3 + 1]; wr[o + 2] = thR[i * 3 + 2];
          o += 3;
        }
      }
      var b0 = i * (NS + 1) * 2;
      for (j = 0; j < NS; j++) { var a0 = b0 + j * 2; widx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    }
    var warpGeo = new THREE.BufferGeometry();
    warpGeo.setAttribute('position', new THREE.BufferAttribute(wv, 3));
    warpGeo.setAttribute('aR', new THREE.BufferAttribute(wr, 3));
    warpGeo.setIndex(widx);
    var warpMat = new THREE.ShaderMaterial({
      uniforms: {
        uFell: { value: Y0 }, uShed: { value: 0 }, uComb: { value: 45 }, uTime: { value: 0 }, uFringe: { value: 0 },
        uAmt: { value: 1 }, uCool: { value: cool }, uFocus: cu.uFocus, uBlurK: cu.uBlurK, uLoose: { value: 1 },
        uCity: { value: 0 }, uPlan: { value: planTex }, uWarm: { value: 1 }
      },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        CONST_GLSL, TANGLE_GLSL, RIBBON_GLSL,
        'uniform float uFell; uniform float uShed; uniform float uComb; uniform float uTime; uniform float uFringe; uniform float uLoose;',
        'attribute vec3 aR;',
        'varying float vSide; varying float vI; varying float vY; varying float vK; varying vec3 vR; varying float vFade;',
        // where a thread is at a place along it
        'vec3 warpAt(float i, float s, vec3 r) {',
        '  float x = -XW + 2.0 * XW * i / (NW - 1.0);',
        '  float y = mix(YT, YL, s);',
        '  float z = 0.0;',
        // below the woven edge the threads part into two sheets: every second one forward, the others back
        '  if (y < uFell) {',
        '    float par = mod(i, 2.0) < 0.5 ? 1.0 : -1.0;',
        '    float dd = uFell - y;',
        '    float sh = dd < HS ? dd / HS : clamp((y - YL) / max(uFell - HS - YL, 0.5), 0.0, 1.0);',
        '    z += par * uShed * SHED * sh;',
        '  }',
        // below the comb the threads hang slack: they bow, cross their neighbours, knot in places and sway a little
        '  float k = smoothstep(0.0, 4.0, uComb - y);',
        '  if (k > 0.0) {',
        '    vec2 t = tangle(i, y, s, r);',
        '    t.x += 0.1 * s * sin(uTime * 0.55 + r.x * 6.28 + y * 0.05);',
        '    t.y += 0.1 * s * sin(uTime * 0.42 + r.y * 6.28 + y * 0.04);',
        '    x += t.x * k; z += t.y * k;',
        '  }',
        // after the cloth is cut from the lower bar, its fringe hangs loose and sways
        '  if (uFringe > 0.0 && y < uFell) {',
        '    float dd = min(uFell - y, 4.5);',
        '    float sw = uFringe * dd * dd / 9.0;',
        '    x += sw * 0.16 * sin(uTime * 0.7 + r.y * 6.28 + i * 0.3);',
        '    z += sw * (0.12 + 0.12 * sin(uTime * 0.5 + r.x * 6.28));',
        '  }',
        '  return vec3(x, y, z);',
        '}',
        'void main() {',
        '  float i = position.x, s = position.y, side = position.z;',
        '  vec3 p = warpAt(i, s, aR);',
        '  vec3 p2 = warpAt(i, min(s + 0.006, 1.0), aR), p1 = warpAt(i, max(s - 0.006, 0.0), aR);',
        '  vec3 tan = p2 - p1; if (dot(tan, tan) < 1e-8) tan = vec3(0.0, -1.0, 0.0);',
        '  float k;',
        '  vec3 w = ribbon(p, tan, side, 0.02, k);',
        '  vSide = side; vI = i; vY = p.y; vK = k; vR = aR;',
        '  float dd = uFell - p.y;',
        '  float lf = 1.3 + 2.2 * aR.x;',
        '  vFade = 1.0 - uFringe * smoothstep(lf, lf + 0.9, dd);',
        '  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        CONST_GLSL, PAT_GLSL, CITY_GLSL,
        'uniform float uFell; uniform float uTime; uniform float uAmt; uniform vec3 uCool; uniform float uLoose; uniform float uCity;',
        'varying float vSide; varying float vI; varying float vY; varying float vK; varying vec3 vR; varying float vFade;',
        'void main() {',
        '  if (vFade < 0.003) discard;',
        '  vec3 ice = uCool * vec3(0.5, 0.74, 1.12);',
        '  vec3 hot = mix(uCool, vec3(1.0), 0.6) * 2.4;',
        '  float prof = exp(-vSide * vSide * 2.2);',
        '  vec3 c;',
        '  float jf = (Y0 - vY) / PITCH;',
        '  if (vY > uFell + 0.002 && jf >= 0.0) {',
        // woven: the thread shows where it passes over the weft, and hides under the pattern's floats
        '    float j = floor(jf), cx = vI / (NW - 1.0);',
        '    float pc = pat(cx, j);',
        '    float over = mod(vI + j, 2.0);',
        '    float m = clamp(1.6 - fwidth(jf) * 1.6, 0.0, 1.0);',
        '    float plain = mix(0.16, over > 0.5 ? 0.28 : 0.05, m);',
        '    float b = pc < 0.5 ? plain : 0.05;',
        '    c = ice * b;',
        // the table's column lines are warp threads lying on top
        '    float cb = abs(cx * 6.0 - floor(cx * 6.0 + 0.5)) * (NW - 1.0) / 6.0;',
        '    if (j < 29.5 && cb < 0.9) c = hot * 0.32;',
        // the plan of the city: the woven pattern steps back to about a third, the streets, the lit blocks
        // and the route light up
        '    if (uCity > 0.0) {',
        '      c *= 1.0 - 0.65 * uCity;',
        '      c += planCol(planAt(floor(vI + 0.5), j), ice, hot) * uCity;',
        '    }',
        // the cloth glows a little at its woven edge
        '    c += ice * 0.5 * exp(-pow((vY - uFell) / 0.35, 2.0));',
        '  } else {',
        // loose: a bright string, some brighter than others, with a slow glint running down it; once the
        // weaving starts the loose part grows quiet, except just under the woven edge
        '    float b = 0.42 + 0.4 * vR.x;',
        '    float nearF = exp(-max(uFell - vY, 0.0) / 2.2) * step(vY, Y0 - 0.01);',
        '    b *= mix(uLoose, 1.0, nearF * (1.0 - step(0.99, uLoose)));',
        '    if (vR.y > 0.93) b *= 1.7;',
        '    float g = mod(vY * 0.5 + uTime * (0.6 + 0.6 * vR.z) + vR.y * 37.0, 16.0);',
        '    float glint = exp(-pow((g - 8.0) / 0.35, 2.0)) * step(0.55, vR.z) * uLoose;',
        '    c = ice * b + mix(uCool, vec3(1.0), 0.5) * glint * 1.6;',
        '  }',
        '  gl_FragColor = vec4(c * prof * vK * vFade * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var warp = new THREE.Mesh(warpGeo, warpMat);
    warp.frustumCulled = false;
    warp.matrixAutoUpdate = false;
    lights.add(warp);

    // the weft: one ribbon per row of the cloth (type 0), the amber thread in the open sheets (type 1), along the
    // cloth's right edge (type 2) and from there to the shuttle (type 3). aP: type, row, place along 0..1, side
    var wp = [], widx2 = [];
    function strip(type, row, segs) {
      var base = wp.length / 4;
      for (var s2 = 0; s2 <= segs; s2++) {
        wp.push(type, row, s2 / segs, -1, type, row, s2 / segs, 1);
      }
      for (s2 = 0; s2 < segs; s2++) { var a1 = base + s2 * 2; widx2.push(a1, a1 + 1, a1 + 2, a1 + 1, a1 + 3, a1 + 2); }
    }
    for (j = 0; j < NP; j++) strip(0, j, 24);
    strip(1, 0, 32);
    strip(2, 0, 40);
    strip(3, 0, 16);
    var weftGeo = new THREE.BufferGeometry();
    var wpos = new Float32Array(wp.length / 4 * 3);
    weftGeo.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
    weftGeo.setAttribute('aP', new THREE.Float32BufferAttribute(wp, 4));
    weftGeo.setIndex(widx2);
    var weftMat = new THREE.ShaderMaterial({
      uniforms: {
        uFell: { value: Y0 }, uAmt: { value: 1 }, uCool: { value: cool }, uFocus: cu.uFocus, uBlurK: cu.uBlurK,
        uTrail: { value: new THREE.Vector4(0, 0, 0, 0) }, uTrailAmt: { value: 0 },
        uTie0: { value: new THREE.Vector3() }, uTie1: { value: new THREE.Vector3() }, uTieAmt: { value: 0 },
        uCity: { value: 0 }, uWarm: { value: 1 }, uPlan: { value: planTex }
      },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        CONST_GLSL, RIBBON_GLSL,
        'uniform vec4 uTrail; uniform vec3 uTie0; uniform vec3 uTie1;',
        'attribute vec4 aP;',
        'varying float vSide; varying float vT; varying vec3 vP; varying float vK; varying float vType; varying float vRow;',
        'void main() {',
        '  float type = aP.x, t = aP.z, side = aP.w;',
        '  vec3 p; vec3 tan = vec3(1.0, 0.0, 0.0); float wdt = 0.022;',
        '  if (type < 0.5) { p = vec3(-XW - 0.06 + (2.0 * XW + 0.12) * t, Y0 - (aP.y + 0.5) * PITCH, 0.03); }',
        '  else if (type < 1.5) { p = vec3(-XW - 0.6 + (2.0 * XW + 1.2) * t, uTrail.z, 0.0); wdt = 0.045; }',
        '  else if (type < 2.5) { p = vec3(' + SEL_X.toFixed(3) + ', Y0 - 0.6 - (NP * PITCH - 0.6) * t, 0.04); tan = vec3(0.0, 1.0, 0.0); wdt = 0.06; }',
        '  else {',
        '    p = mix(uTie0, uTie1, t); p.y -= 0.35 * 4.0 * t * (1.0 - t);',
        '    tan = uTie1 - uTie0 + vec3(0.0, -0.35 * 4.0 * (1.0 - 2.0 * t), 0.0); if (dot(tan, tan) < 1e-6) tan = vec3(0.0, 1.0, 0.0);',
        '    wdt = 0.055;',
        '  }',
        '  float k;',
        '  vec3 w = ribbon(p, tan, side, wdt, k);',
        '  vSide = side; vT = t; vP = p; vK = k; vType = type; vRow = aP.y;',
        '  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        CONST_GLSL, PAT_GLSL, CITY_GLSL,
        'uniform float uFell; uniform float uAmt; uniform vec3 uCool; uniform vec4 uTrail; uniform float uTrailAmt; uniform float uTieAmt;',
        'uniform float uCity;',
        'varying float vSide; varying float vT; varying vec3 vP; varying float vK; varying float vType; varying float vRow;',
        'void main() {',
        '  vec3 ice = uCool * vec3(0.5, 0.74, 1.12);',
        '  vec3 hot = mix(uCool, vec3(1.0), 0.6) * 2.4;',
        // amber, or its cool twin of the same brightness once the light leaves
        '  vec3 amb = mix(ice * 1.05, AMBER * 1.6, uWarm);',
        '  float prof = exp(-vSide * vSide * 2.2);',
        '  vec3 c = vec3(0.0);',
        '  if (vType < 0.5) {',
        // a row of the cloth, there once the woven edge has passed it
        '    float a = smoothstep(uFell - 0.04, uFell + 0.06, vP.y);',
        '    if (a < 0.002) discard;',
        '    float cx = clamp((vP.x + XW) / (2.0 * XW), 0.0, 1.0);',
        '    float pc = pat(cx, vRow);',
        '    float cw = cx * (NW - 1.0);',
        '    float over = mod(floor(cw + 0.5) + vRow, 2.0);',
        '    float m = clamp(1.6 - fwidth(cw) * 1.6, 0.0, 1.0);',
        '    if (pc < 0.5) c = ice * mix(0.18, over < 0.5 ? 0.32 : 0.05, m);',
        '    else if (pc < 1.5) c = mix(ice, uCool, 0.6) * 1.0;',
        '    else if (pc < 2.5) c = hot * 0.62;',
        '    else if (pc < 3.5) c = amb * 0.95;',
        '    else c = amb * 0.42;',
        // the plan of the city: the woven pattern steps back to about a third, the streets, the lit blocks
        // and the route light up
        // (the amber parts of the pattern step back further, so the route is the one amber line on it)
        '    if (uCity > 0.0) {',
        '      c *= 1.0 - (pc > 2.5 ? 0.88 : 0.65) * uCity;',
        '      c += planCol(planAt(floor(cw + 0.5), vRow), ice, hot) * uCity;',
        '    }',
        '    c += mix(uCool, vec3(1.0), 0.5) * 1.1 * exp(-pow((vP.y - uFell) / 0.3, 2.0));',
        '    c *= a;',
        '  } else if (vType < 1.5) {',
        // the amber thread trailing the shuttle through the open sheets
        '    float inside = smoothstep(uTrail.x - 0.05, uTrail.x + 0.05, vP.x) * (1.0 - smoothstep(uTrail.y - 0.05, uTrail.y + 0.05, vP.x));',
        '    c = amb * 1.15 * inside * uTrailAmt;',
        '  } else if (vType < 2.5) {',
        // the amber thread down the cloth's right edge, as far as the cloth is woven
        '    float a = smoothstep(uFell - 0.05, uFell + 0.08, vP.y);',
        '    c = amb * (1.0 + 0.9 * uCity) * a;',
        '  } else {',
        '    c = amb * (1.0 + 0.9 * uCity) * uTieAmt;',
        '  }',
        '  if (dot(c, c) < 1e-7) discard;',
        '  gl_FragColor = vec4(c * prof * vK * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var weft = new THREE.Mesh(weftGeo, weftMat);
    weft.frustumCulled = false;
    weft.matrixAutoUpdate = false;
    lights.add(weft);

    // the comb and the beater: straight bars of light, each segment a ribbon. aA and aB are its two ends,
    // position holds (place along 0..1, side, brightness)
    function barMesh(segs, width) {
      var ns = segs.length / 7, va = new Float32Array(ns * 4 * 3), vb = new Float32Array(ns * 4 * 3), vp = new Float32Array(ns * 4 * 3), ix = [];
      for (var s3 = 0; s3 < ns; s3++) {
        for (var c3 = 0; c3 < 4; c3++) {
          var v3 = (s3 * 4 + c3) * 3;
          va[v3] = segs[s3 * 7]; va[v3 + 1] = segs[s3 * 7 + 1]; va[v3 + 2] = segs[s3 * 7 + 2];
          vb[v3] = segs[s3 * 7 + 3]; vb[v3 + 1] = segs[s3 * 7 + 4]; vb[v3 + 2] = segs[s3 * 7 + 5];
          vp[v3] = c3 >> 1; vp[v3 + 1] = (c3 & 1) ? 1 : -1; vp[v3 + 2] = segs[s3 * 7 + 6];
        }
        var e0 = s3 * 4;
        ix.push(e0, e0 + 1, e0 + 2, e0 + 1, e0 + 3, e0 + 2);
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(vp, 3));
      geo.setAttribute('aA', new THREE.BufferAttribute(va, 3));
      geo.setAttribute('aB', new THREE.BufferAttribute(vb, 3));
      geo.setIndex(ix);
      var mat = new THREE.ShaderMaterial({
        uniforms: { uAmt: { value: 1 }, uCool: { value: cool }, uFocus: cu.uFocus, uBlurK: cu.uBlurK },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          RIBBON_GLSL,
          'attribute vec3 aA; attribute vec3 aB;',
          'varying float vSide; varying float vK; varying float vB;',
          'void main() {',
          '  vec3 p = mix(aA, aB, position.x);',
          '  float k;',
          '  vec3 w = ribbon(p, aB - aA, position.y, ' + width.toFixed(3) + ', k);',
          '  vSide = position.y; vK = k; vB = position.z;',
          '  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);',
          '}'].join('\n'),
        fragmentShader: [
          'uniform float uAmt; uniform vec3 uCool;',
          'varying float vSide; varying float vK; varying float vB;',
          'void main() {',
          '  vec3 c = mix(uCool * vec3(0.5, 0.74, 1.12), mix(uCool, vec3(1.0), 0.6) * 2.4, vB) * (0.35 + 0.65 * vB);',
          '  gl_FragColor = vec4(c * exp(-vSide * vSide * 2.2) * vK * uAmt, 1.0);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'].join('\n')
      });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      return mesh;
    }
    var BEAT_X = XW + 1.8;
    // the beater, built lying along x at the origin: two rails and the dents between them
    var bs = [-BEAT_X, 0, 0, BEAT_X, 0, 0, 0.7, -BEAT_X, -0.32, 0, BEAT_X, -0.32, 0, 0.35];
    for (i = 0; i <= 72; i++) { var dxi = -XW + 2 * XW * i / 72; bs.push(dxi, 0, 0, dxi, -0.32, 0, 0.12); }
    for (side = -1; side <= 1; side += 2) bs.push(side * BEAT_X, 0.1, 0, side * BEAT_X, -0.42, 0, 0.6);
    var beater = barMesh(bs, 0.035);
    lights.add(beater);
    // the comb, built at the origin: a bar in front of the warp and teeth through it
    var cs = [-BEAT_X, 0, 1.25, BEAT_X, 0, 1.25, 0.8, -BEAT_X, 0.18, 1.25, BEAT_X, 0.18, 1.25, 0.35];
    for (i = 0; i <= 80; i++) { var tx2 = -XW - 0.2 + (2 * XW + 0.4) * i / 80; cs.push(tx2, 0, 1.25, tx2, 0, -1.25, i % 8 === 0 ? 0.5 : 0.15); }
    var comb = barMesh(cs, 0.03);
    lights.add(comb);

    // ---------------- the camera and what is sharp
    var RESTS = [0.15, 0.36, 0.57, 0.77];
    var FOC = [[6, 18, 0], [-1, 31, 0], [0, 22, 0], [0, 22, 0]];
    var F3 = [0, 0, 0];
    function focusAt(u) {
      var a = 0;
      while (a < RESTS.length - 2 && u > RESTS[a + 1]) a++;
      var f = sm((u - RESTS[a]) / (RESTS[a + 1] - RESTS[a]));
      for (var c = 0; c < 3; c++) F3[c] = FOC[a][c] + (FOC[a + 1][c] - FOC[a][c]) * f;
      return F3;
    }

    // matrices, made once and reused every frame
    var Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Ms = new THREE.Matrix4();
    var ML = new THREE.Matrix4(), MLq = new THREE.Matrix4();
    var M1 = new THREE.Matrix4(), M6 = new THREE.Matrix4(), MB = new THREE.Matrix4(), MF = new THREE.Matrix4();

    // the cloth coming off the beam: it sinks and leans back about its bottom edge
    function offBeam(u, out) {
      var s = sm((u - U_OFF0) / (U_OFF1 - U_OFF0));
      if (s <= 0) return out.identity();
      Mt.makeTranslation(0, YB - 6.5 * s, -2 * s);
      Mr.makeRotationX(-0.46 * s);
      out.multiplyMatrices(Mt, Mr);
      Mt.makeTranslation(0, -YB, 0);
      return out.multiply(Mt);
    }

    function rowAt(u, time, out) {
      state(u);
      out[0] = S.shx; out[1] = S.shy; out[2] = 0;
      return out;
    }

    return {
      camera: [
        { u: 0.15, pos: [2, 12, 66], look: [-15.5, 19.5, 0], tall: [0, 13, 0], fov: 42, blur: 7 },
        { u: 0.36, pos: [23, 27, 35], look: [-3.5, 31.5, 0], tall: [-2, 24, 0], fov: 42, blur: 9 },
        { u: 0.57, pos: [-17, 15, 55], look: [-12.5, 22, 0], tall: [0, 15, 0], fov: 42, blur: 7 },
        { u: 0.77, pos: [8, 15, 90], look: [-10, 22.5, 0], tall: [0, 14, 0], fov: 40, blur: 5 }
      ],
      row: rowAt,
      anchors: {
        threads: [7, 15, 1.5],
        shuttle: function (u, time, out) { return rowAt(u, time, out); },
        // on the empty weave between the table and the low left part of the day of demand
        // (an upright view has no empty strip wide enough there: its point sits just above the first bar, so the
        // words stand on the filled part of the curve, under its line)
        cloth: TALL ? [-13.5, 15.8, 0.1] : [-13.5, 24.4, 0.1],
        // right of the cloth, below the beam
        edge: [SEL_X, Y0 - 3.5, 0.1]
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var pr = api.presence;
        state(u);
        var fr = fringe(u);
        var city = sm((u - U_CITY0) / (U_CITY1 - U_CITY0));
        var warm = 1 - sm((u - U_COOL0) / (U_COOL1 - U_COOL0));
        warpMat.uniforms.uFell.value = S.fell;
        warpMat.uniforms.uShed.value = S.shed;
        warpMat.uniforms.uComb.value = combY(u);
        warpMat.uniforms.uTime.value = time;
        warpMat.uniforms.uFringe.value = fr;
        warpMat.uniforms.uAmt.value = pr;
        warpMat.uniforms.uLoose.value = looseAmt(u);
        warpMat.uniforms.uCity.value = city;
        warpMat.uniforms.uWarm.value = warm;
        weftMat.uniforms.uFell.value = S.fell;
        weftMat.uniforms.uAmt.value = pr;
        weftMat.uniforms.uTrail.value.set(S.trA, S.trB, S.trY, 0);
        weftMat.uniforms.uTrailAmt.value = S.trAmt;
        weftMat.uniforms.uTie0.value.set(S.tie0x, S.tie0y, 0.04);
        weftMat.uniforms.uTie1.value.set(S.shx, S.shy, 0);
        weftMat.uniforms.uTieAmt.value = S.tieAmt;
        weftMat.uniforms.uCity.value = city;
        weftMat.uniforms.uWarm.value = warm;

        // the cloth and everything woven into it come off the beam together
        offBeam(u, ML);
        warp.matrix.copy(ML); warp.matrixWorldNeedsUpdate = true;
        weft.matrix.copy(ML); weft.matrixWorldNeedsUpdate = true;

        // the pane behind the cloth grows with it
        var hgt = Y0 + 0.35 - S.fell;
        backing.visible = hgt > 0.05;
        Mt.makeTranslation(0, (Y0 + 0.35 + S.fell) / 2, -0.45);
        Ms.makeScale(1, Math.max(0.01, hgt), 1);
        MB.multiplyMatrices(ML, Mt).multiply(Ms);
        backing.matrix.copy(MB); backing.matrixWorldNeedsUpdate = true;

        // the beater: on the floor, rising into the loom, swinging up after every pass, back to the floor
        var onFloor = 1 - sm((u - 0.21) / 0.015) + sm((u - U_END - 0.002) / 0.03);
        var lift = Math.sin(Math.PI * cl(onFloor)) * 3;
        var by = S.barY + (0.3 - S.barY) * onFloor + lift;
        var bz = 4.5 * onFloor;
        var ang = 0.42 * S.barA * (1 - onFloor) - (Math.PI / 2) * onFloor;
        Mt.makeTranslation(0, by, bz); Mr.makeRotationX(ang);
        beater.matrix.multiplyMatrices(Mt, Mr); beater.matrixWorldNeedsUpdate = true;
        beater.material.uniforms.uAmt.value = pr * (1 - 0.5 * cl(onFloor));

        // the comb: on the floor, up to the top, down through the threads, on the floor again
        var cy, cz;
        if (u < 0.155) { cy = 0.25; cz = 7.0; }
        else if (u < 0.175) { var c1 = sm((u - 0.155) / 0.02); cy = 0.25 + (36.3 - 0.25) * c1; cz = 7.0 * (1 - sm((u - 0.163) / 0.01)); }
        else if (u < 0.21) { cy = combY(u); cz = 0; }
        else { var c2 = sm((u - 0.21) / 0.016); cy = 3.6 + (0.25 - 3.6) * c2; cz = 7.0 * c2; }
        comb.matrix.makeTranslation(0, cy, cz); comb.matrixWorldNeedsUpdate = true;
        comb.material.uniforms.uAmt.value = pr * (cy < 1 ? 0.5 : 1);

        // the threads as points: straightened as the comb passes, drawn up into the cloth when they are cut
        var cyv = combY(u);
        api.setBlend(1, cl((YT - cyv) / (YT - YL)), 0.14);
        var squash = 1 - (1 - (Y0 - YB) / (Y0 - YL)) * fr;
        Mt.makeTranslation(0, Y0, 0); Ms.makeScale(1, squash, 1);
        M1.multiplyMatrices(Mt, Ms); Mt.makeTranslation(0, -Y0, 0); M1.multiply(Mt);
        MLq.multiplyMatrices(ML, M1);
        api.setGroup(1, MLq);
        api.setFormed(1, 1);

        // loose fibres: wide dust until their band begins, then pressed into the pattern one pass at a time.
        // Once the plan lights up they move back towards the pane behind the cloth, and about two in three sink
        // behind it, so the table, the day of demand and the bars stay as a faint pattern under the plan
        var sink = u > U_CITY0 - 0.004 ? 0.39 + 0.15 * city : 0;
        Mt.makeTranslation(0, 0, -sink);
        MF.multiplyMatrices(ML, Mt);
        for (var b2 = 0; b2 < 3; b2++) {
          var Bd = BANDS[b2];
          var dn = Math.min(Bd.nb, Math.max(0, S.done - Bd.k0));
          var vb = dn;
          if (S.k >= Bd.k0 && S.k < Bd.k0 + Bd.nb) vb += S.push;
          var start = PA[Bd.k0];
          api.setFormed(2 + b2, 0.2 + 0.8 * sm((u - start + 0.03) / 0.03));
          api.setBlend(2 + b2, vb / Bd.nb, 1 / Bd.nb);
          api.setGroup(2 + b2, MF);
        }

        // the plan rises from the square into the cloth
        api.setBlend(5, sm((u - U_RISE0) / (U_RISE1 - U_RISE0)), 0.3);
        api.setGroup(5, ML);
        api.setFormed(5, 1);

        // the shuttle's body goes with the row, amber until the light leaves
        M6.makeTranslation(S.shx, S.shy, 0);
        api.setGroup(6, M6);
        api.setBlend(6, warm, 0.15);
        api.setFormed(6, 1);

        api.setFormed(0, 1);
        api.setFormed(7, 0.15);

        // sharp where the story is
        var f3 = focusAt(u);
        api.setFocus(f3[0], f3[1], f3[2]);
      },
      dispose: function () {
        warpGeo.dispose(); warpMat.dispose(); weftGeo.dispose(); weftMat.dispose(); backMat.dispose(); planTex.dispose();
        beater.geometry.dispose(); beater.material.dispose(); comb.geometry.dispose(); comb.material.dispose();
        solids.traverse(function (o2) { if (o2.geometry) o2.geometry.dispose(); });
      }
    };
  }
});
