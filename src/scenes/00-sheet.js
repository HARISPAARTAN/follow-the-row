// Scene 0, the first screen, three screens long:
//   1 a vast spreadsheet lying in the dark like a landscape, one amber row just lifted, the text area calm.
//     On load it draws itself like a page loading, in three quick passes: the grid lines, then the cells'
//     content, then the light.
//   2 the row lifts out of the sheet in one piece.
//   3 the camera looks along the row to the far end of the sheet: there the cells rise out of the plane into
//     towers, one skyline with the city behind them, and the row stretches forward into a line of light on
//     the street that leads in.
//
// What each part of the scene does here:
//   group 0  the grid lines: lit (home) and dim (alt); the loading sweep runs over them from near to far
//   group 1  the amber row: lifted (home) and just leaving the sheet (alt); turned to point the way by its matrix
//   group 2  dust in the air
//   group 3  the cells' content, header marks and row numbers: lit (home) and dim (alt), the second pass
//   group 4  the towers at the far end: standing (home) and lying flat in their cells (alt)
//   group 6  the same for the blocks on the sheet's last rows, which already begin to lift on the second screen
//   group 5  the street's edge lines: lit (home) and dim (alt), lighting up from the row forward
//   solids   an invisible pane under the floor, so the hovering row's mirror image does not show through
//   lights   the soft amber pool under the row, the line of light along the street and, on the first two
//            screens, a low teal haze on the horizon to the right
SHOW.scenes.push({
  id: 'sheet', order: 0,
  leave: 'burst',
  touch: 1,
  mood: { top: '#02060a', bottom: '#061219', horizon: '#14404c', cool: '#cfe6ff' },
  city: 0.55,

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var n = 0;
    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function put(x, y, z, k, s, g) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
      alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
      kind[n] = k; kindAlt[n] = k; size[n] = s; group[n] = g; delay[n] = 0;
      return n++;
    }

    // ---------------- the story in u
    // rests at 0.0, 0.42 and 0.72
    function lift(u) { return sm((u - 0.1) / 0.27); }              // the row lifts, done by 0.37
    function turn(u) { return sm((u - 0.48) / 0.2) * Math.PI / 2; } // and turns to point the way, done by 0.68
    function rise(u) { return sm((u - 0.47) / 0.21); }             // the towers rise, done by 0.68
    function street(u) { return sm((u - 0.55) / 0.15); }           // the street lights up, done by 0.70

    // ---------------- the sheet's layout (metres; x right, z towards the viewer)
    // Column 0 holds the row numbers, row 0 the column letters; the sheet's corner is at the near left.
    var NC = 22, NR = 66, CW = 6, RH = 2.2;
    var colX = [-64, -61];
    for (var c = 2; c <= NC; c++) colX.push(-61 + (c - 1) * CW);
    var Z0 = 36;
    function rowZ(r) { return Z0 - r * RH; }
    var RA = 24, CA0 = 6, CA1 = 13;                  // the amber row and its columns
    var nCells = CA1 - CA0 + 1;
    var rowX0 = colX[CA0], rowX1 = colX[CA1 + 1];
    var rowZ0 = rowZ(RA), rowZ1 = rowZ(RA + 1);
    var rcx = (rowX0 + rowX1) / 2, rcz = (rowZ0 + rowZ1) / 2;
    var LIFT = 3.4;
    var PRE = 0.42;                                  // on the first screen the row already hovers just above the sheet
    // once turned, the row lies along x = rcx and its head points down the street, towards -z
    var HEADZ = rcz - (rowX1 - rcx) - 0.5;
    var SX0 = colX[9], SX1 = colX[11];               // the street: two columns wide, centred on the turned row
    var STREET_END = -116;

    // Where the camera spends its time: lines get more points there and fewer far away or very close,
    // where the blur turns them into soft discs anyway.
    var CAM = [[-42, 32, 1], [-40, 8, 1.1], [-24, 25, 1.2], [-14, 22, 1.6]];
    function need(x, z) {
      var d = 1e9;
      for (var i = 0; i < CAM.length; i++) {
        var dx = x - CAM[i][0], dz = z - CAM[i][1];
        d = Math.min(d, Math.sqrt(dx * dx + dz * dz) * CAM[i][2]);
      }
      var w = d < 22 ? 0.45 + 0.55 * d / 22 : 22 / d;
      return Math.max(0.1, w) * edge(x, z);
    }
    // the sheet fades out towards its far rim, so it seems to run on beyond the haze
    function edge(x, z) {
      var r = Math.sqrt(x * x + z * z);
      return r > 116 ? 0 : r < 92 ? 1 : 1 - (r - 92) / 24;
    }
    // and it grows quieter with distance from the first view, so the amber row stands out against it
    function quiet(x, z) {
      var dx = x - CAM[0][0], dz = z - CAM[0][1], d = Math.sqrt(dx * dx + dz * dz);
      var f = d < 55 ? 0 : d > 150 ? 1 : (d - 55) / 95;
      return edge(x, z) * (1 - 0.6 * f);
    }
    // the loading sweep runs from the near edge of the sheet to the far one
    function sweep(x, z) { return cl((Z0 - z) / 150 + (x + 64) / 900); }

    // ---------------- the amber row: nine cells as shallow boxes, lifted (home) or just leaving the sheet (alt)
    // Its points are larger than the sheet's, so it glows brighter than its neighbours from the first picture.
    function rowPt(x, y, z, s, cell) {
      var i = put(x, y + LIFT, z, 2, s * 1.15, 1);
      if (i < 0) return;
      alt[i * 3 + 1] = y + 0.06 + PRE;
      // the cells lift one after another, starting at the head
      delay[i] = (nCells - 1 - cell) / (nCells - 1);
    }
    function rowLine(x0, y0, z0, x1, y1, z1, dens, s, cell) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var i = 0; i < m; i++) { var t = (i + R()) / m; rowPt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, s, cell); }
    }
    var TH = 0.6, inset = 0.14;
    for (var ci = 0; ci < nCells; ci++) {
      var ax = colX[CA0 + ci] + inset, bx = colX[CA0 + ci + 1] - inset, az = rowZ0 - inset, bz = rowZ1 + inset;
      for (var lv = 0; lv < 2; lv++) {
        var yy = lv * TH, s0 = lv ? 1.05 : 0.55;
        rowLine(ax, yy, az, bx, yy, az, 50, s0, ci); rowLine(ax, yy, bz, bx, yy, bz, 50, s0, ci);
        rowLine(ax, yy, az, ax, yy, bz, 50, s0, ci); rowLine(bx, yy, az, bx, yy, bz, 50, s0, ci);
      }
      rowLine(ax, 0, az, ax, TH, az, 40, 0.7, ci); rowLine(bx, 0, az, bx, TH, az, 40, 0.7, ci);
      rowLine(ax, 0, bz, ax, TH, bz, 40, 0.7, ci); rowLine(bx, 0, bz, bx, TH, bz, 40, 0.7, ci);
      // the value on top of the cell, right aligned
      var vl = (bx - ax) * (0.3 + 0.45 * R()), vx1 = bx - 0.3;
      rowLine(vx1 - vl, TH + 0.02, rcz - 0.07, vx1, TH + 0.02, rcz - 0.07, 110, 1.25, ci);
      rowLine(vx1 - vl, TH + 0.02, rcz + 0.07, vx1, TH + 0.02, rcz + 0.07, 110, 1.25, ci);
      // a faint glowing top and a glowing front
      var nface = Math.round(420 * Q), fi;
      for (fi = 0; fi < nface; fi++) rowPt(ax + R() * (bx - ax), TH, az - R() * (az - bz), 0.3, ci);
      for (fi = 0; fi < nface * 0.6; fi++) rowPt(ax + R() * (bx - ax), R() * TH, bz, 0.32, ci);
    }

    // ---------------- the towers at the far end of the sheet: blocks of cells on both sides of the street
    // Each stands on two columns by three rows of cells, with a row of cells left between blocks as a cross
    // street. Standing (home) they are outlines of light with their floors marked; lying (alt) every point is
    // pressed flat into its own cell, so on the first screens the far end is just more of the sheet.
    var PAIRS = [[1, 2], [3, 4], [5, 6], [7, 8], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20]];
    var RGROUPS = [[44, 46], [48, 50], [52, 54], [56, 58], [60, 62]];
    var towers = [];
    var pi, gi;
    for (pi = 0; pi < PAIRS.length; pi++) {
      for (gi = 0; gi < RGROUPS.length; gi++) {
        var tx0 = colX[PAIRS[pi][0]] + 0.8, tx1 = colX[PAIRS[pi][1] + 1] - 0.8;
        var tz0 = rowZ(RGROUPS[gi][0]) - 0.6, tz1 = rowZ(RGROUPS[gi][1] + 1) + 0.6;
        var txc = (tx0 + tx1) / 2, tzc = (tz0 + tz1) / 2;
        // the farthest corner decides how tall a tower may be, so it stays inside the scene's reach
        var fx = Math.max(Math.abs(tx0), Math.abs(tx1)), fz = Math.max(Math.abs(tz0), Math.abs(tz1));
        var room = 117 * 117 - fx * fx - fz * fz;
        if (room < 100) continue;
        var hMax = Math.min(46, Math.sqrt(room) - 1);
        // taller along the street and towards the far end, so the street reads as an avenue into the city
        var byStreet = 1 - cl((Math.min(Math.abs(tx0 - SX1), Math.abs(tx1 - SX0)) - 1) / 40);
        var far = cl((-tzc - 55) / 50);
        var h = 9 + 16 * R() + 14 * byStreet + 9 * far;
        h = Math.min(h, hMax);
        if (h < 8) continue;
        // which order they rise in: from the row's head along the street, and outwards from it
        var order = cl((HEADZ - tzc) / 80 * 0.7 + Math.abs(txc - rcx) / 75 * 0.3);
        // the blocks on the last rows of the sheet are the first to stir: they belong to group 6
        towers.push({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, h: h, order: order, edge: gi >= 3 });
      }
    }
    // the line length of each tower decides its share of the points
    var FH = 3.2;
    function towerLen(t) {
      var w = t.x1 - t.x0, d = t.z0 - t.z1, per = 2 * (w + d);
      return 4 * t.h * 1.6 + per * Math.floor(t.h / FH) * 0.45 + per * 1.2;
    }
    var tLenSum = 0, ti;
    for (ti = 0; ti < towers.length; ti++) tLenSum += towerLen(towers[ti]);
    var TOWER_PTS = Math.round(66000 * Q);
    function towerPt(t, x, y, z, k, s) {
      var i = put(x, y, z, k, s, t.edge ? 6 : 4);
      if (i < 0) return;
      // lying flat: the point sits in the sheet, a little scattered inside the tower's own cells
      alt[i * 3] = x + (R() - 0.5) * 0.5;
      alt[i * 3 + 1] = 0.05;
      alt[i * 3 + 2] = z + (R() - 0.5) * 0.5;
      kindAlt[i] = 1;
      delay[i] = t.edge ? R() * 0.05 : cl(t.order * 0.85 + R() * 0.03);
    }
    function towerLine(t, x0, y0, z0, x1, y1, z1, m, k, s) {
      for (var i = 0; i < m; i++) {
        var u = (i + R()) / m;
        towerPt(t, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, k, s);
      }
    }
    for (ti = 0; ti < towers.length; ti++) {
      var T = towers[ti], perPt = TOWER_PTS / Math.max(1, tLenSum);
      var cx = [T.x0, T.x1, T.x1, T.x0], cz = [T.z0, T.z0, T.z1, T.z1];
      var q;
      // the four upright edges, brightest
      for (q = 0; q < 4; q++) towerLine(T, cx[q], 0, cz[q], cx[q], T.h, cz[q], Math.round(T.h * 1.6 * perPt), 0, 0.85);
      // the roof's outline
      for (q = 0; q < 4; q++) {
        var q2 = (q + 1) % 4, L = Math.abs(cx[q2] - cx[q]) + Math.abs(cz[q2] - cz[q]);
        towerLine(T, cx[q], T.h, cz[q], cx[q2], T.h, cz[q2], Math.round(L * 1.2 * perPt), 0, 0.75);
      }
      // the floors, as faint lines around the tower; now and then a floor of lit panes
      for (var fl = 1; fl * FH < T.h - 1; fl++) {
        var lit = R() < 0.18;
        for (q = 0; q < 4; q++) {
          var qn = (q + 1) % 4, Lf = Math.abs(cx[qn] - cx[q]) + Math.abs(cz[qn] - cz[q]);
          towerLine(T, cx[q], fl * FH, cz[q], cx[qn], fl * FH, cz[qn], Math.round(Lf * 0.45 * perPt * (lit ? 1.8 : 1)), lit ? 0 : 1, lit ? 0.6 : 0.45);
        }
      }
    }
    // the tower the page names "city": the tallest one on the street
    var cityT = null;
    for (ti = 0; ti < towers.length; ti++) {
      var tt = towers[ti];
      var onStreet = Math.abs(tt.x0 - SX1) < 2 || Math.abs(tt.x1 - SX0) < 2;
      if (onStreet && (!cityT || tt.h > cityT.h)) cityT = tt;
    }
    if (!cityT && towers.length) cityT = towers[0];

    // ---------------- the street's edges: two dashed lines of cool light from the row's head to the end of the sheet
    function streetPt(x, z, s) {
      var i = put(x, 0.07, z, 3, s, 5);
      if (i < 0) return;
      kindAlt[i] = 1;
      delay[i] = cl((HEADZ - z) / (HEADZ - STREET_END)) * 0.9;
    }
    var SL = Math.round(2600 * Q);
    for (var sl = 0; sl < SL; sl++) {
      var zz = HEADZ - 2 - R() * (HEADZ - 2 - STREET_END);
      if ((zz % 4 + 4) % 4 > 2.4) continue;                  // dashes
      streetPt(SX0 + 0.9 + (R() - 0.5) * 0.08, zz, 0.6);
      streetPt(SX1 - 0.9 + (R() - 0.5) * 0.08, zz, 0.6);
    }

    // ---------------- dust in the air above the sheet, thinner right in front of the first view
    var nDust = Math.round(24000 * Q);
    for (var di = 0; di < nDust && n < N; di++) {
      var dx = -90 + R() * 160, dz = -95 + R() * 150, dy = 0.4 + Math.pow(R(), 1.8) * 22;
      var ccx = dx - CAM[0][0], ccz = dz - CAM[0][1];
      if (ccx * ccx + ccz * ccz < 900 && R() < 0.75) continue;
      var bright = R() < 0.05;
      put(dx, dy, dz, bright ? 0 : 1, bright ? 0.55 : 0.4 + 0.5 * R(), 2);
    }

    // ---------------- the header strip, the row numbers and the values in the cells (the second pass)
    function contentPt(x, y, z, k, s) {
      var i = put(x, y, z, k, s, 3);
      if (i < 0) return;
      kindAlt[i] = 1;
      delay[i] = cl(sweep(x, z) * 0.9 + R() * 0.04);
    }
    function dash(x0, x1, z, k, s, dens, thick) {
      // a short dash made of digit-sized blocks, so that up close it reads as a number
      var L = x1 - x0, w = need((x0 + x1) / 2, z), ed = quiet((x0 + x1) / 2, z);
      if (ed <= 0) return;
      var cnt = Math.round(L * dens * Q * w) + 1;
      for (var i = 0; i < cnt; i++) {
        var x = x0 + L * R();
        if ((x - x0) % 0.3 > 0.24 && L > 0.5) x -= 0.08;
        contentPt(x, 0.06, z + (R() - 0.5) * thick, k, s * (0.4 + 0.6 * ed));
      }
    }
    function inTower(x, z) {
      for (var i = 0; i < towers.length; i++) {
        var t = towers[i];
        if (x > t.x0 - 0.8 && x < t.x1 + 0.8 && z < t.z0 + 0.6 && z > t.z1 - 0.6) return true;
      }
      return false;
    }
    var r, cc;
    for (r = 0; r < NR; r++) {
      var zc = rowZ(r) - RH / 2;
      for (cc = 0; cc < NC; cc++) {
        var cx0 = colX[cc], cx1 = colX[cc + 1], cw = cx1 - cx0;
        if (r === RA && cc >= CA0 && cc <= CA1) continue;      // the amber row brings its own cells
        if (r === 0 && cc === 0) continue;                     // the corner stays empty
        if (edge(cx0 + cw / 2, zc) <= 0) continue;
        if (inTower(cx0 + cw / 2, zc)) continue;               // the towers bring their own
        if (r === 0 || cc === 0) {
          // header strip and row numbers: a faint fill and a mark like a letter or a number
          var nf = Math.round((r === 0 ? 90 : 50) * Q * need(cx0 + cw / 2, zc)) + 2;
          for (var f = 0; f < nf; f++) contentPt(cx0 + R() * cw, 0.05, zc + (R() - 0.5) * RH * 0.9, 0, 0.34);
          if (r === 0) dash(cx0 + cw / 2 - 0.3, cx0 + cw / 2 + 0.3, zc, 3, 0.75, 120, 0.34);
          else { var nl = 0.25 + 0.15 * String(r).length; dash(cx1 - 0.25 - nl, cx1 - 0.25, zc, 3, 0.65, 110, 0.3); }
          continue;
        }
        if (R() < 0.22) continue;                              // an empty cell
        var textCol = cc <= 2;
        var len = textCol ? cw * (0.3 + 0.5 * R()) : cw * (0.15 + 0.55 * Math.pow(R(), 1.4));
        var x0 = textCol ? cx0 + 0.3 : cx1 - 0.3 - len;
        dash(x0, x0 + len, zc, 0, 0.85, 36, 0.34);
      }
    }

    // ---------------- grid lines take every point that is left, in two passes so the budget is met exactly
    // (the first loading pass)
    var STEP = 0.5;
    function eachLine(fn) {
      var rr, k;
      for (rr = 0; rr <= NR; rr++) fn(colX[0], rowZ(rr), colX[NC], rowZ(rr), rr <= 1 ? 1 : 0);
      for (k = 0; k <= NC; k++) fn(colX[k], rowZ(0), colX[k], rowZ(NR), k <= 1 ? 1 : 0);
    }
    var total = 0;
    eachLine(function (x0, z0, x1, z1, strong) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)), m = Math.ceil(L / STEP);
      for (var i = 0; i < m; i++) { var u = (i + 0.5) / m; total += need(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u) * (strong ? 1.6 : 1); }
    });
    var perUnit = (N - n) / Math.max(1, total);
    eachLine(function (x0, z0, x1, z1, strong) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)), m = Math.ceil(L / STEP);
      for (var i = 0; i < m; i++) {
        var u = (i + 0.5) / m, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
        var e = need(x, z) * (strong ? 1.6 : 1) * perUnit, cnt = Math.floor(e) + (R() < e - Math.floor(e) ? 1 : 0);
        var ed = quiet(x, z);
        for (var j = 0; j < cnt; j++) {
          var t = (i + R()) / m;
          var px = x0 + (x1 - x0) * t + (R() - 0.5) * 0.03, pz = z0 + (z1 - z0) * t + (R() - 0.5) * 0.03;
          var id = put(px, 0.05, pz, 0, (strong ? 0.8 : 0.52) * (0.35 + 0.65 * ed), 0);
          if (id < 0) continue;
          kindAlt[id] = 1;
          delay[id] = cl(sweep(px, pz) * 0.9 + R() * 0.03);
        }
      }
    });
    // rounding can leave a few points over: they become faint dust
    while (n < N) put(-80 + R() * 160, 0.5 + R() * 15, -90 + R() * 130, 1, 0.4, 2);

    // ---------------- light: a soft amber pool on the sheet under the row; tight while the row lies low, wide and
    // faint once it hovers high, so it reads as light falling on the sheet and not as a second row
    var lights = new THREE.Group();
    var poolMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uK: { value: 10 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uAmt; uniform float uK; varying vec2 vUv;',
        'void main() {',
        '  vec2 d = (vUv - 0.5) * 2.0;',
        '  float g = exp(-d.x * d.x * 2.6 - d.y * d.y * uK);',
        '  gl_FragColor = vec4(vec3(0.89, 0.40, 0.045) * g * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var pool = new THREE.Mesh(new THREE.PlaneGeometry(rowX1 - rowX0 + 10, 10).rotateX(-Math.PI / 2), poolMat);
    pool.matrixAutoUpdate = false;
    lights.add(pool);

    // the row's light running on along the street: a thin bright line with a soft spill, growing from the row's
    // head towards the city, with a slow pulse travelling forward
    var SLEN = HEADZ - STREET_END;
    var lineMat = new THREE.ShaderMaterial({
      uniforms: { uGrow: { value: 0 }, uTime: { value: 0 }, uAmt: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uGrow; uniform float uTime; uniform float uAmt; varying vec2 vUv;',
        'void main() {',
        '  float along = vUv.y;',                                  // 0 at the row's head, 1 at the end of the street
        '  float a = 1.0 - smoothstep(uGrow - 0.06, uGrow, along);',
        '  float x = (vUv.x - 0.5) * 2.0;',
        '  float core = exp(-x * x * 260.0);',
        '  float spill = exp(-x * x * 14.0) * 0.22;',
        '  float pulse = 0.75 + 0.25 * sin(along * 26.0 - uTime * 1.6);',
        '  float fade = 1.0 - 0.55 * along;',
        '  vec3 amber = vec3(0.89, 0.40, 0.045);',
        '  gl_FragColor = vec4(amber * (core * 2.4 + spill) * pulse * fade * a * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    // laid flat, the plane's uv.y runs from the row's head (0) to the far end (1)
    var lineGeo = new THREE.PlaneGeometry(8, SLEN).rotateX(-Math.PI / 2);
    var line = new THREE.Mesh(lineGeo, lineMat);
    line.position.set(rcx, 0.08, HEADZ - SLEN / 2);
    lights.add(line);

    // ---------------- the horizon haze on the right: on the first two screens the camera looks past the near
    // towers of the city on the right, which stand dark against a black sky, so the skyline seemed to stop half
    // way and the row's glow lay on black like brown smog. A low wall of teal haze in the mood's horizon colour
    // stands just outside the scene's reach on that side (a ring 118 m out, brightest at the floor, gone by
    // about 70 m up) and lifts those towers into the same hazy teal skyline as the far ones on the left. It
    // fades out while the towers of the sheet rise, so the third screen is as before.
    var HAZE_R = 118;
    var hazeMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uAmt; varying vec3 vP;',
        'void main() {',
        '  float side = smoothstep(0.2, 0.6, vP.x / ' + HAZE_R.toFixed(1) + ');',     // only on the right
        '  float low = exp(-max(vP.y, 0.0) / 24.0) * (1.0 - smoothstep(40.0, 70.0, vP.y));',
        '  gl_FragColor = vec4(vec3(0.007, 0.051, 0.072) * 0.8 * side * low * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var hazeGeo = new THREE.CylinderGeometry(HAZE_R, HAZE_R, 72, 96, 1, true).translate(0, 36, 0);
    var haze = new THREE.Mesh(hazeGeo, hazeMat);
    haze.renderOrder = 2.5;
    lights.add(haze);

    // ---------------- solids: an invisible pane just under the wet floor, as large as the sheet. It draws no
    // colour, only depth, so the floor and the sheet look as before, but the mirror image of the hovering row
    // no longer shows through the sheet as a second row lying in it.
    var solids = new THREE.Group();
    var paneMat = new THREE.MeshBasicMaterial({ colorWrite: false });
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(colX[NC] - colX[0] + 8, rowZ(0) - rowZ(NR) + 8).rotateX(-Math.PI / 2), paneMat);
    pane.position.set((colX[0] + colX[NC]) / 2, -0.06, (rowZ(0) + rowZ(NR)) / 2);
    solids.add(pane);

    // ---------------- the row's matrix, worked out from u
    var M = new THREE.Matrix4(), Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4();
    // each cell's crossing takes most of the range, so the row rises in one piece
    var SOFT = 0.6;
    function rowMatrix(u, time) {
      Mt.makeTranslation(rcx, lift(u) * 0.14 * Math.sin(time * 0.9), rcz);
      Mr.makeRotationY(turn(u));
      M.multiplyMatrices(Mt, Mr);
      Mt.makeTranslation(-rcx, 0, -rcz);
      M.multiply(Mt);
      return M;
    }
    // where a point of a given cell is, worked out the same way as the points are moved on the graphics card
    var tv = new THREE.Vector3();
    var focusOut = [0, 0, 0];
    function rowPoint(u, time, lx, ly, lz, cell, out) {
      var v = lift(u), st = ((nCells - 1 - cell) / (nCells - 1)) * (1 - SOFT);
      var c = Math.min(1, Math.max(0, (v - st) / SOFT));
      var y = ly + 0.06 + PRE + (LIFT - 0.06 - PRE) * (1 - (1 - c) * (1 - c));
      tv.set(lx, y, lz).applyMatrix4(rowMatrix(u, time));
      out[0] = tv.x; out[1] = tv.y; out[2] = tv.z;
      return out;
    }

    // ---------------- loading: the page draws itself in three quick passes, measured from the first frame
    var t0 = -1;
    function passes(time, reducedMotion) {
      if (t0 < 0) t0 = time;
      var el = reducedMotion ? 99 : time - t0;
      return el;
    }

    // an upright phone sees the near sheet larger and closer, so its first picture gets a gentler blur
    var tall = ctx.aspect < 1;
    var cityTop = cityT ? [(cityT.x0 + cityT.x1) / 2, cityT.h, (cityT.z0 + cityT.z1) / 2] : [10, 30, -80];
    return {
      camera: [
        { u: 0.0, pos: [-42, 5.6, 32], look: [-17.2, 5.07, -23.7], tall: [-1, 18, -36], fov: 40, blur: tall ? 6 : 12 },
        { u: 0.42, pos: [-40, 6.4, 8], look: [-11.9, 2.6, -23.2], tall: [-8, 3.5, -24], fov: 42, blur: 15 },
        { u: 0.72, pos: [-18, 13, 25], look: [0, 4.5, -80], tall: [-6, 9, -80], fov: 46, blur: 7 }
      ],
      row: function (u, time, out) { return rowPoint(u, time, rowX1 + 0.5, 0.25, rcz, nCells - 1, out); },
      anchors: {
        row: function (u, time, out) { return rowPoint(u, time, rcx, 0.5, rcz, 4, out); },
        city: function (u, time, out) {
          var k = rise(u);
          out[0] = cityTop[0]; out[1] = 0.05 + (cityTop[1] - 0.05) * k; out[2] = cityTop[2];
          return out;
        }
      },
      lights: lights,
      solids: solids,
      update: function (u, time, api) {
        var el = passes(time, api.reducedMotion);
        // the three loading passes: grid lines, then the cells' content, then the light
        var pGrid = 0.12 + 0.88 * sm(el / 0.9), pText = sm((el - 0.55) / 0.9), pLight = sm((el - 1.2) / 1.0);
        api.setBlend(0, pGrid, 0.16);
        api.setFormed(0, 1);
        api.setBlend(3, pText, 0.16);
        api.setFormed(3, 1);
        api.setFormed(1, 0.25 + 0.75 * pLight);
        api.setFormed(2, 0.12);
        api.setBlend(1, lift(u), SOFT);
        api.setGroup(1, rowMatrix(u, time));
        // the towers: lying in the sheet until the third screen, then rising one after another
        var rs = rise(u);
        api.setBlend(4, rs, 0.3);
        api.setFormed(4, 0.6 + 0.4 * sm(rs * 3));
        // the last rows stir early: by the second screen they stand a third of the way up
        var re = Math.max(rs, 0.15 * sm((u - 0.15) / 0.25));
        api.setBlend(6, re, 0.6);
        api.setFormed(6, 0.7 + 0.3 * sm(re * 3));
        // the street's edges light up from the row forward, together with the line of light
        var st = street(u);
        api.setBlend(5, st, 0.2);
        api.setFormed(5, 1);
        lineMat.uniforms.uGrow.value = st * 1.06;
        lineMat.uniforms.uTime.value = time;
        lineMat.uniforms.uAmt.value = api.presence;
        // the haze on the right: there on the first two screens, gone before the towers stand
        hazeMat.uniforms.uAmt.value = (1 - sm((u - 0.45) / 0.15)) * api.presence;
        // the pool under the row follows it as it lifts and turns
        pool.matrix.copy(M);
        Mt.makeTranslation(rcx, 0.07, rcz);
        pool.matrix.multiply(Mt);
        pool.matrixWorldNeedsUpdate = true;
        // bright under the row from the first picture; quieter once the row has turned, so it does not read as a
        // second row lying on the sheet
        var lv = lift(u), tv2 = turn(u) / (Math.PI / 2);
        poolMat.uniforms.uK.value = 14 - 10 * lv;
        poolMat.uniforms.uAmt.value = (0.34 - 0.14 * lv - 0.1 * tv2) * api.presence * pLight;
        // the focus: the row, and on the third screen a point down the street among the towers
        var fo = rowPoint(u, time, rcx, 0.3, rcz, 4, focusOut);
        var sf = sm((u - 0.55) / 0.15);
        api.setFocus(fo[0] + (rcx + 4 - fo[0]) * sf, fo[1] + (6 - fo[1]) * sf, fo[2] + (-62 - fo[2]) * sf);
      },
      dispose: function () {
        pool.geometry.dispose(); poolMat.dispose(); pane.geometry.dispose(); paneMat.dispose();
        lineGeo.dispose(); lineMat.dispose(); hazeGeo.dispose(); hazeMat.dispose();
      }
    };
  }
});
