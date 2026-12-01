// Scene 1, "The mess", five screens in one square of the city:
//   1 a table in disorder: crooked, shifted, doubled and empty cells, a few far out of place, the whole mess
//     standing turned and deep
//   2 a wave of order sweeps across it from left to right; behind it every cell is straight and the header
//     glows white-hot, and the cells that do not belong turn amber and drop out
//   3 the clean table, the rejects landing in a glass tray at its front right
//   4 the table thins to dust; to the right twelve weekly workbooks stand in a fan, and one after the other they
//     slide into one larger report, the merged ones as a thin stack behind it. A tick of light runs over the
//     report as each arrives, and a clean frame closes around it: checked. The amber row is one line of the report
//   5 the table gathers again and tilts back, and a small explorer rises out of its cells: three filter chips, a
//     histogram and a scatter; one chip is switched and the bars regroup. The row comes to rest on one point of
//     the scatter
//   Before the scene leaves, every amber light but the row's own goes out.
//
// What each part of the scene does here:
//   group 0  the table: clean (home) and in disorder (alt); thinned to dust and turned back by the group's matrix
//   group 1  the rejects: in the tray (home) and in the mess (alt)
//   group 2  the tray's outline
//   group 3  dust
//   group 4  the workbooks: in the report or on the stack behind it (home) and in the fan (alt), each crossing at
//            its own delay
//   group 5  the report's row line (quiet points) and its frame (hidden behind the report's pane until it closes)
//   group 6  the explorer's frame, axes, chips and scatter: in the chart (home) and in the turned table's cells (alt)
//   group 7  the histogram's bars: after the filter (home) and before it (alt); grown upwards by the group's matrix
//   Groups 4 to 7 wait as wide, loose, dim dust until their screen comes.
//   solids   a backing behind the table and a pane behind the report, both tinted like the lower sky, and the
//            tray's walls
//   lights   the wave front, the tick of light over the report, the glow of the switched chip, and the amber of the
//            row's cells, of the rejects and of the report's row line
SHOW.scenes.push({
  id: 'cleanup', order: 1,
  leave: 'stream',
  touch: 1,
  // the towers stay a little quieter here, behind a table of fine lines
  city: 0.5,
  // a quiet, slightly greyed slate blue: between the teal sheet before it and the ultramarine scenes after it
  mood: { top: '#05070a', bottom: '#0c0f14', horizon: '#2a323e', cool: '#dfe5ee' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var n = 0;
    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    // ---------------- the story in u
    // screen rests at 0.14, 0.30, 0.46, 0.62, 0.78
    function wave(u) { return sm((u - 0.18) / 0.26); }            // the wave of order, done by 0.44
    var TILT = 50 * Math.PI / 180;                                 // how far the table turns back for the explorer
    function tilt(u) { return sm((u - 0.655) / 0.05); }

    // ---------------- the table, standing on the floor and leaning back a little
    var COLS = 9, ROWS = 14, CW = 3.3, RH = 1.25;
    var W = COLS * CW, H = ROWS * RH;
    var X0 = -6, Y0 = 2.2, ZP = -8, LEAN = 10 * Math.PI / 180;
    var cosL = Math.cos(LEAN), sinL = Math.sin(LEAN);
    var ROW = 5;                                     // the amber row
    var INSET = 0.13;
    // table coordinates (u along the row from the left edge, v up from the bottom edge, w out of the
    // table towards the viewer) to scene metres, at a given lean
    function T2Wl(u, v, w, lean, out, o) {
      var c = Math.cos(lean), s = Math.sin(lean);
      out[o] = X0 + u;
      out[o + 1] = Y0 + v * c + w * s;
      out[o + 2] = ZP - v * s + w * c;
    }
    function T2W(u, v, w, out, o) {
      out[o] = X0 + u;
      out[o + 1] = Y0 + v * cosL + w * sinL;
      out[o + 2] = ZP - v * sinL + w * cosL;
    }
    var CENTRE = [0, 0, 0], CENTRE_T = [0, 0, 0];
    T2W(W / 2, H / 2, 0, CENTRE, 0);
    T2Wl(W / 2, H / 2, 0, LEAN + TILT, CENTRE_T, 0);

    // ---------------- the tray for the rejects, in front of the table and to its right, where the wave ends
    var TRAY = { x: 29.5, z: 3, w: 5.0, d: 2.8, h: 1.5 };

    // ---------------- the wave: when it reaches a cell (by column, a little by row)
    var SOFT = 0.14;
    var ROWLAG = 0.6;
    function cellDelay(c, r) { return Math.min(1, Math.max(0, (c + 0.5 + ROWLAG * r / (ROWS - 1)) / (COLS + ROWLAG))); }

    // ---------------- every cell's disorder
    var cells = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var far = R() < 0.07;
        var cell = {
          r: r, c: c, uc: (c + 0.5) * CW, vc: H - (r + 0.5) * RH,
          phi: (R() - 0.5) * (far ? 1.2 : 0.42), psi: (R() - 0.5) * (far ? 1.4 : 0.36), chi: (R() - 0.5) * 0.3,
          s: 0.8 + 0.4 * R(),
          du: (R() - 0.5) * 0.9, dv: (R() - 0.5) * 0.6, dw: 0.1 + R() * 3.4,
          ghost: R() < 0.26, empty: R() < 0.1 && r > 0, dim: R() < 0.38,
          delay: cellDelay(c, r) + (R() - 0.5) * 0.02
        };
        if (far && r !== ROW) {
          cell.du += (R() - 0.5) * 9; cell.dv += (R() - 0.5) * 6; cell.dw += 3 + R() * 6;
        }
        if (r === ROW) {
          // the amber row is crooked but still reads as one row: small turns and shifts, always in front of the
          // backing, and only one of its cells is doubled
          cell.phi *= 0.45; cell.psi *= 0.35; cell.chi *= 0.4;
          cell.du *= 0.5; cell.dv = (c % 2 ? 0.22 : -0.18) + (R() - 0.5) * 0.2; cell.dw = 0.35 + R() * 0.7;
          cell.ghost = c === 3; cell.empty = false;
        }
        cells.push(cell);
      }
    }
    // a cell's point in the mess: scaled, turned in the table, tilted out of it and shifted; the whole mess stands
    // turned about the table's right edge, its left side further forward, so the wave crosses into depth (and the
    // whole mess stays in front of the table's backing)
    var MYAW = 16 * Math.PI / 180, cMY = Math.cos(MYAW), sMY = Math.sin(MYAW), MX = X0 + COLS * 3.3;
    function mess(cell, lu, lv, ghost, out, o) {
      var phi = cell.phi + (ghost ? 0.07 : 0), s = cell.s;
      var x = s * (lu * Math.cos(phi) - lv * Math.sin(phi)), y = s * (lu * Math.sin(phi) + lv * Math.cos(phi));
      var cp = Math.cos(cell.psi), sp = Math.sin(cell.psi);
      var x2 = x * cp, w2 = -x * sp;
      var cc = Math.cos(cell.chi), sc = Math.sin(cell.chi);
      var y3 = y * cc - w2 * sc, w3 = y * sc + w2 * cc;
      var gu = ghost ? 0.38 : 0, gv = ghost ? -0.26 : 0, gw = ghost ? 0.45 : 0;
      T2W(cell.uc + cell.du + x2 + gu, cell.vc + cell.dv + y3 + gv, cell.dw + w3 + gw, out, o);
      var ex = out[o] - MX, ez = out[o + 2] - ZP;
      out[o] = MX + ex * cMY + ez * sMY;
      out[o + 2] = ZP - ex * sMY + ez * cMY;
    }

    // ---------------- writing points
    var H3 = [0, 0, 0], A3 = [0, 0, 0];
    function put(home, mixed, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = home[0]; pos[i3 + 1] = home[1]; pos[i3 + 2] = home[2];
      alt[i3] = mixed[0]; alt[i3 + 1] = mixed[1]; alt[i3 + 2] = mixed[2];
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    // a point of a table cell: straight at home, in disorder in the mess. The row's own cells are quiet points;
    // their amber is a light drawn over them, which can go out before the scene leaves
    function cellPoint(cell, lu, lv, s, ghost, messCell, mlu, mlv) {
      T2W(cell.uc + lu, cell.vc + lv, 0, H3, 0);
      mess(messCell || cell, messCell ? mlu : lu, messCell ? mlv : lv, ghost, A3, 0);
      var header = cell.r === 0, amber = cell.r === ROW;
      var k = amber ? 1 : header ? 3 : 0;
      var ka = amber ? 1 : cell.dim ? 1 : 0;
      put(H3, A3, k, ka, s * (header ? 1.1 : 1), 0, cell.delay);
    }

    var hw = CW / 2 - INSET, hh = RH / 2 - INSET;
    // the outline of every cell: rather many points, so the edges read
    var frameLen = COLS * ROWS * 2 * (2 * hw + 2 * hh);
    var budgetFrames = Math.round(104000 * Q);
    var dens = budgetFrames / frameLen;
    function edgeRun(cell, ax, ay, bx, by, s) {
      var L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), m = Math.max(3, Math.round(L * dens));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m, lu = ax + (bx - ax) * t, lv = ay + (by - ay) * t;
        cellPoint(cell, lu, lv, s, cell.ghost && R() < 0.38);
      }
    }
    var ci, cell, i, j;
    for (ci = 0; ci < cells.length; ci++) {
      cell = cells[ci];
      var sF = cell.r === ROW ? 0.85 : 0.72;
      edgeRun(cell, -hw, -hh, hw, -hh, sF); edgeRun(cell, -hw, hh, hw, hh, sF);
      edgeRun(cell, -hw, -hh, -hw, hh, sF); edgeRun(cell, hw, -hh, hw, hh, sF);
    }
    // the values: a dash in each cell, right aligned for numbers, left aligned in the first column;
    // the dashes of an empty cell sit in its neighbour while the table is a mess
    for (ci = 0; ci < cells.length; ci++) {
      cell = cells[ci];
      var len, x0;
      if (cell.r === 0) { len = 0.9; x0 = -len / 2; }
      else if (cell.c === 0) { len = 0.8 + 1.2 * R(); x0 = -hw + 0.3; }
      else { len = 0.5 + 1.6 * Math.pow(R(), 1.3); x0 = hw - 0.3 - len; }
      cell.vx0 = x0; cell.vlen = len;
      var nb = cell.empty ? cells[Math.min(cells.length - 1, ci + 1)] : null;
      var m = Math.round(len * 140 * Q) + 4;
      for (i = 0; i < m; i++) {
        var lu = x0 + len * R(), lv = (R() < 0.5 ? -0.06 : 0.06) + (R() - 0.5) * 0.05;
        if ((lu - x0) % 0.26 > 0.21) continue;
        cellPoint(cell, lu, lv, cell.r === ROW ? 1.2 : 1.1, cell.ghost && R() < 0.3, nb, lu - 0.2, lv + 0.24);
      }
    }
    // a faint face on every cell; the header's is brighter, a lit strip
    for (ci = 0; ci < cells.length; ci++) {
      cell = cells[ci];
      var nf = Math.round((cell.r === 0 ? 800 : 130) * Q);
      for (i = 0; i < nf; i++) cellPoint(cell, (R() - 0.5) * 2 * hw, (R() - 0.5) * 2 * hh, cell.r === 0 ? 0.3 : 0.2, false);
    }

    // ---------------- the rejects: twelve cells that do not belong (doubles and broken ones)
    var rejects = [];
    var spots = [[1, 3], [1, 10], [2, 6], [3, 1], [3, 12], [4, 8], [5, 4], [6, 2], [6, 11], [7, 7], [7, 13], [8, 5]];
    for (i = 0; i < spots.length; i++) {
      var base = cells[spots[i][1] * COLS + spots[i][0]];
      rejects.push({
        c: spots[i][0], r: spots[i][1],
        uc: base.uc + 0.55, vc: base.vc - 0.32, broken: i % 3 === 1,
        phi: (R() - 0.5) * 0.6, psi: (R() - 0.5) * 0.5, chi: (R() - 0.5) * 0.4, s: 0.95 + 0.15 * R(),
        du: 0, dv: 0, dw: 0.8 + R() * 1.2,
        delay: cellDelay(spots[i][0], spots[i][1]) + 0.01,
        layer: Math.floor(i / 2), yaw: (R() - 0.5) * 0.18, dx: (R() - 0.5) * 0.25, dz: (i % 2 ? 0.62 : -0.62) + (R() - 0.5) * 0.16
      });
    }
    // home of a reject point: lying flat in the tray, in two stacks side by side, one layer above the other
    function trayHome(rj, lu, lv, out) {
      var cy = Math.cos(rj.yaw), sy = Math.sin(rj.yaw);
      out[0] = TRAY.x + rj.dx + lu * cy - lv * sy * 0.62;
      out[1] = 0.28 + rj.layer * 0.19;
      out[2] = TRAY.z + rj.dz + lu * sy + lv * cy * 0.62;
    }
    function rejectPoint(rj, lu, lv, s) {
      trayHome(rj, lu, lv, H3);
      mess(rj, lu, lv, false, A3, 0);
      // quiet points; their amber in the tray is a light drawn over them
      var ka = R() < 0.5 ? 0 : 1;
      put(H3, A3, ka, ka, s, 1, rj.delay);
    }
    for (i = 0; i < rejects.length; i++) {
      var rj = rejects[i];
      var mR = Math.round(2 * (2 * hw + 2 * hh) * dens * 1.1);
      for (j = 0; j < mR; j++) {
        // walk round the outline; a broken one has gaps
        var t = R() * 2 * (2 * hw + 2 * hh), lu2, lv2;
        if (t < 2 * hw) { lu2 = -hw + t; lv2 = -hh; }
        else if (t < 4 * hw) { lu2 = -hw + t - 2 * hw; lv2 = hh; }
        else if (t < 4 * hw + 2 * hh) { lu2 = -hw; lv2 = -hh + t - 4 * hw; }
        else { lu2 = hw; lv2 = -hh + t - 4 * hw - 2 * hh; }
        if (rj.broken && Math.sin(t * 2.3 + i) > 0.35) continue;
        rejectPoint(rj, lu2, lv2, 0.72);
      }
      var lenR = 0.6 + 1.4 * R();
      rj.lenR = lenR;
      for (j = 0; j < Math.round(lenR * 140 * Q) + 4; j++) rejectPoint(rj, hw - 0.3 - lenR * R(), (R() - 0.5) * 0.14, 0.95);
    }

    // ---------------- the tray's outline (static)
    var S3 = [0, 0, 0];
    function staticLine(ax, ay, az, bx, by, bz, d, s, k) {
      var L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
      var m = Math.max(2, Math.round(L * d * Q));
      for (var q = 0; q < m; q++) {
        var t = (q + R()) / m;
        S3[0] = ax + (bx - ax) * t; S3[1] = ay + (by - ay) * t; S3[2] = az + (bz - az) * t;
        put(S3, S3, k, k, s, 2, 0);
      }
    }
    (function trayOutline() {
      var x0 = TRAY.x - TRAY.w / 2, x1 = TRAY.x + TRAY.w / 2, z0 = TRAY.z - TRAY.d / 2, z1 = TRAY.z + TRAY.d / 2, h = TRAY.h;
      var ys = [0.04, h];
      for (var a = 0; a < 2; a++) {
        var y = ys[a];
        staticLine(x0, y, z0, x1, y, z0, 80, 0.9, 0); staticLine(x0, y, z1, x1, y, z1, 80, 0.9, 0);
        staticLine(x0, y, z0, x0, y, z1, 80, 0.9, 0); staticLine(x1, y, z0, x1, y, z1, 80, 0.9, 0);
      }
      staticLine(x0, 0, z0, x0, h, z0, 80, 0.8, 0); staticLine(x1, 0, z0, x1, h, z0, 80, 0.8, 0);
      staticLine(x0, 0, z1, x0, h, z1, 80, 0.8, 0); staticLine(x1, 0, z1, x1, h, z1, 80, 0.8, 0);
      // faint walls
      var nw = Math.round(2600 * Q);
      for (var q = 0; q < nw; q++) {
        var side = R(), yy = R() * h;
        if (side < 0.35) { S3[0] = x0 + R() * TRAY.w; S3[2] = z1; }
        else if (side < 0.7) { S3[0] = x0 + R() * TRAY.w; S3[2] = z0; }
        else if (side < 0.85) { S3[0] = x0; S3[2] = z0 + R() * TRAY.d; }
        else { S3[0] = x1; S3[2] = z0 + R() * TRAY.d; }
        S3[1] = yy;
        put(S3, S3, 1, 1, 0.5, 2, 0);
      }
    })();

    // ---------------- screen 4: twelve workbooks in a fan around one report
    // The report stands upright to the right of the tray, turned towards the front right. Report-local
    // coordinates: x across, y up from the floor, z out of its face.
    var RX = 47, RZ = -3, RYAW = 30 * Math.PI / 180;
    var RCY = 5.7, RHW = 3.2, RHH = 4.3;                 // centre height, half width, half height of the report
    var cyR = Math.cos(RYAW), syR = Math.sin(RYAW);
    function RL(x, y, z, out, o) {
      out[o] = RX + x * cyR + z * syR;
      out[o + 1] = y;
      out[o + 2] = RZ - x * syR + z * cyR;
    }
    // the report's lines, from the top: one of them is the amber row
    var LINES = [0.72, 0.48, 0.24, 0.0, -0.24, -0.48, -0.72], ROWLINE = 4;
    var NWB = 12, CWH = 1.15, CHH = 1.55;             // half width and half height of a workbook
    var fan = [];
    for (i = 0; i < NWB; i++) {
      var phi = Math.PI * (1 - (i + 0.5) / NWB);
      fan.push({
        i: i, x: 9.4 * Math.cos(phi), y: RCY + 7.4 * Math.sin(phi), z: -1.4 + 0.25 * Math.sin(i * 1.7),
        roll: phi - Math.PI / 2, d: i / (NWB - 1), lens: [0.5 + R(), 0.6 + R(), 0.4 + R(), 0.7 + R(), 0.4 + R() * 0.9, 0.5 + R()]
      });
    }
    // a point given in a workbook's own normalised coordinates (nx, ny in -1..1, ny above 1 is the tab), placed
    // in the workbook (alt) and at the same normalised place in the report (home)
    var B3 = [0, 0, 0];
    function bookPoint(wb, nx, ny, back, k, ka, s) {
      var cx = nx * CWH, cy = ny * CHH, cr = Math.cos(wb.roll), sr = Math.sin(wb.roll);
      RL(wb.x + cx * cr - cy * sr, wb.y + cx * sr + cy * cr, wb.z - back * 0.12, A3, 0);
      RL(nx * RHW, RCY + ny * RHH, -back * 0.3, B3, 0);
      put(B3, A3, k, ka, s, 4, Math.min(1, wb.d + R() * 0.004));
    }
    // The merged weeks stay visible as a thin stack: three sheets just behind the report, each a hand's width
    // further up, right and back than the one before. Of each sheet only what shows beside the report is drawn,
    // dim: its top edge right of the report's tab and its right edge. Every workbook adds points to one of the
    // three sheets as it arrives; in the fan the same points lie on the workbook's own top or right edge.
    var NSTACK = 3, STEP = 0.22, TABR = -0.28;
    function stackPoint(wb, top, f) {
      var L = wb.i % NSTACK, o = STEP * (L + 1), nx, ny, hx, hy;
      if (top) { nx = TABR + 0.03 + f * (1 - TABR - 0.03); ny = 1; hx = TABR * RHW + 0.08 + f * ((1 - TABR) * RHW - 0.08 + o); hy = RCY + RHH + o; }
      else { nx = 1; ny = f * 2 - 1; hx = RHW + o; hy = RCY - RHH + o + f * 2 * RHH; }
      var cx = nx * CWH, cy = ny * CHH, cr = Math.cos(wb.roll), sr = Math.sin(wb.roll);
      RL(wb.x + cx * cr - cy * sr, wb.y + cx * sr + cy * cr, wb.z, A3, 0);
      RL(hx, hy, -0.07 * (L + 1), B3, 0);
      put(B3, A3, 1, 0, 0.8, 4, Math.min(1, wb.d + R() * 0.004));
    }
    var perWb = Math.round(1900 * Q), perStack = Math.round(500 * Q);
    for (i = 0; i < NWB; i++) {
      var wb = fan[i];
      // its share of a sheet in the stack: the top edge is a third of the length that shows, the right edge two
      for (j = 0; j < perStack; j++) stackPoint(wb, R() < 0.33, R());
      for (j = 0; j < perWb; j++) {
        var pick = R(), nx, ny;
        if (pick < 0.46) {
          // the outline, both faces (the back one sparse)
          var per = R() * 4;
          if (per < 1) { nx = per * 2 - 1; ny = -1; } else if (per < 2) { nx = 1; ny = (per - 1) * 2 - 1; }
          else if (per < 3) { nx = 1 - (per - 2) * 2; ny = 1; } else { nx = -1; ny = 1 - (per - 3) * 2; }
          var back = R() < 0.22 ? 1 : 0;
          bookPoint(wb, nx, ny, back, 0, back ? 1 : 0, back ? 0.5 : 0.75);
        } else if (pick < 0.58) {
          // the tab on the top edge, at the left
          var tp = R() * 3;
          if (tp < 1) { nx = -1 + tp * 0.72; ny = 1.26; } else if (tp < 2) { nx = -1; ny = 1 + (tp - 1) * 0.26; }
          else { nx = -0.28; ny = 1 + (tp - 2) * 0.26; }
          bookPoint(wb, nx, ny, 0, 0, 0, 0.75);
        } else if (pick < 0.93) {
          // a value dash on one of the lines (not on the row's line, that one is the report's own)
          var li = Math.floor(R() * 6); if (li >= ROWLINE) li++;
          var ln = wb.lens[li >= ROWLINE ? li - 1 : li];
          nx = -0.82 + R() * ln; if (((nx + 0.82) * 4) % 1 > 0.8) nx -= 0.06;
          ny = LINES[li] + (R() - 0.5) * 0.03;
          bookPoint(wb, nx, ny, 0, 0, 0, 0.95);
        } else {
          bookPoint(wb, (R() - 0.5) * 2, (R() - 0.5) * 2, 0, 1, 1, 0.3);
        }
      }
    }
    // group 5: the report's row line, quiet points under an amber light that comes on when the row arrives, and
    // the frame that closes around the report
    var nLine = Math.round(1200 * Q);
    for (j = 0; j < nLine; j++) {
      var lx = -0.86 + R() * 1.72;
      if (((lx + 0.86) * 3.2) % 1 > 0.88) continue;                 // small gaps between the columns
      RL(lx * RHW, RCY + LINES[ROWLINE] * RHH + (R() - 0.5) * 0.06, 0.04, B3, 0);
      put(B3, B3, 1, 1, 0.9, 5, 0);
    }
    // the frame stands a little outside the stack's sheets (the pane behind the report keeps its own size)
    var FM = 0.9, FX = RHW + FM, FY0 = RCY - RHH - FM, FY1 = RCY + RHH * 1.26 + FM;
    var nFrame = Math.round(3600 * Q), fper = 2 * (2 * FX) + 2 * (FY1 - FY0);
    for (j = 0; j < nFrame; j++) {
      // walk round the frame clockwise from its top left corner; the frame closes in that order
      var fp = R() * fper, fx, fy;
      if (fp < 2 * FX) { fx = -FX + fp; fy = FY1; }
      else if (fp < 2 * FX + (FY1 - FY0)) { fx = FX; fy = FY1 - (fp - 2 * FX); }
      else if (fp < 4 * FX + (FY1 - FY0)) { fx = FX - (fp - 2 * FX - (FY1 - FY0)); fy = FY0; }
      else { fx = -FX; fy = FY0 + (fp - 4 * FX - (FY1 - FY0)); }
      RL(fx, fy, 0.12, B3, 0);
      // until it closes, the frame waits a little smaller, behind the report's pane, where it cannot be seen
      RL(fx * 0.75, (FY0 + FY1) / 2 + (fy - (FY0 + FY1) / 2) * 0.75, -0.75, A3, 0);
      put(B3, A3, 3, 1, 0.8, 5, 0.26 + 0.74 * fp / fper);
    }

    // ---------------- screen 5: the explorer above the turned-back table
    // Chart-local coordinates: a across (-11..11), b up from the chart's bottom edge (0..11); the chart leans back
    // a little and stands above the far half of the table.
    var CX = X0 + W / 2, PB = 13.2, PZ = -17.5, PLEAN = 8 * Math.PI / 180;
    var cP = Math.cos(PLEAN), sP = Math.sin(PLEAN);
    var PW = 11, PH = 11;
    function CL(a, b, out, o) { out[o] = CX + a; out[o + 1] = PB + b * cP; out[o + 2] = PZ - b * sP; }
    var TLEAN = LEAN + TILT;
    // a point of the chart: at home in the chart, its second place on a random value of a cell of the turned table
    function chartPoint(a, b, k, s, d, inRow) {
      CL(a, b, H3, 0);
      var cl2 = inRow ? cells[ROW * COLS + COLS - 1] : cells[COLS + Math.floor(R() * (cells.length - COLS))];
      if (!inRow && cl2.r === ROW) cl2 = cells[cl2.c];
      var lu = R() < 0.7 ? cl2.vx0 + R() * cl2.vlen : (R() - 0.5) * 2 * hw, lv = (R() - 0.5) * 0.2;
      T2Wl(cl2.uc + lu, cl2.vc + lv, 0.05, TLEAN, A3, 0);
      put(H3, A3, k, inRow ? 1 : 0, s, 6, d);
    }
    function chartLine(a0, b0, a1, b1, dens2, k, s, d0, d1) {
      var L = Math.sqrt((a1 - a0) * (a1 - a0) + (b1 - b0) * (b1 - b0)), m = Math.max(2, Math.round(L * dens2 * Q));
      for (var q = 0; q < m; q++) { var t = (q + R()) / m; chartPoint(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, k, s, d0 + (d1 - d0) * t); }
    }
    // the frame of the explorer and the line under its chips
    chartLine(-PW, 0, PW, 0, 70, 0, 0.7, 0, 0.1); chartLine(PW, 0, PW, PH, 70, 0, 0.7, 0.1, 0.2);
    chartLine(PW, PH, -PW, PH, 70, 0, 0.7, 0.2, 0.3); chartLine(-PW, PH, -PW, 0, 70, 0, 0.7, 0.3, 0.4);
    chartLine(-PW + 0.6, 8.9, PW - 0.6, 8.9, 26, 1, 0.5, 0.3, 0.4);
    // three filter chips: rounded outlines with a short mark inside
    var CHIP_A = [-8.2, -3.8, 0.6], CHIP_HW = 2.0, CHIP_HH = 0.55, CHIP_B = 9.95;
    for (i = 0; i < 3; i++) {
      var ca = CHIP_A[i], rr = 0.4;
      chartLine(ca - CHIP_HW + rr, CHIP_B - CHIP_HH, ca + CHIP_HW - rr, CHIP_B - CHIP_HH, 90, 0, 0.75, 0.4, 0.45);
      chartLine(ca - CHIP_HW + rr, CHIP_B + CHIP_HH, ca + CHIP_HW - rr, CHIP_B + CHIP_HH, 90, 0, 0.75, 0.4, 0.45);
      for (j = 0; j < Math.round(120 * Q) + 6; j++) {
        // the rounded ends
        var ang = R() * Math.PI - Math.PI / 2, side2 = R() < 0.5 ? -1 : 1;
        chartPoint(ca + side2 * (CHIP_HW - rr + Math.cos(ang) * rr), CHIP_B + Math.sin(ang) * CHIP_HH, 0, 0.75, 0.45);
      }
      chartLine(ca - 1.1, CHIP_B, ca + 0.6, CHIP_B, 60, 0, 0.9, 0.45, 0.5);
    }
    // the histogram's axes (the bars are group 7) and the scatter's axes
    var HA0 = -10.2, HA1 = -0.8, SA0 = 0.8, SA1 = 10.2, B0 = 1.0, B1 = 8.2;
    chartLine(HA0, B0, HA1, B0, 80, 0, 0.75, 0.4, 0.5); chartLine(HA0, B0, HA0, B1, 50, 1, 0.6, 0.4, 0.5);
    chartLine(SA0, B0, SA1, B0, 80, 0, 0.75, 0.5, 0.6); chartLine(SA0, B0, SA0, B1, 80, 0, 0.75, 0.5, 0.6);
    // the scatter: small round dots along a rising trend; the row is one white-hot dot in it, where the row's
    // own light comes to rest
    var ROWDOT = [7.9, 6.6];
    var nDots = 120, perDot = Math.max(6, Math.round(30 * Q));
    for (i = 0; i < nDots; i++) {
      var sx = R(), sy = cl(0.12 + 0.7 * sx + (R() - 0.5) * 0.36 + (R() - 0.5) * 0.2);
      var da = SA0 + 0.5 + sx * (SA1 - SA0 - 1), db = B0 + 0.4 + sy * (B1 - B0 - 0.8);
      if (Math.abs(da - ROWDOT[0]) < 0.6 && Math.abs(db - ROWDOT[1]) < 0.6) continue;
      var dimDot = R() < 0.3;
      for (j = 0; j < perDot; j++) {
        var ra = Math.sqrt(R()) * 0.13, an = R() * 6.283;
        chartPoint(da + Math.cos(ra) * 0 + ra * Math.cos(an), db + ra * Math.sin(an), dimDot ? 1 : 0, 0.9, 0.55 + 0.45 * sx);
      }
    }
    for (j = 0; j < Math.round(260 * Q) + 20; j++) {
      var ra2 = Math.sqrt(R()) * 0.22, an2 = R() * 6.283;
      chartPoint(ROWDOT[0] + ra2 * Math.cos(an2), ROWDOT[1] + ra2 * Math.sin(an2), 3, 0.9, 0.85, true);
    }
    // group 7: the histogram's bars, before the filter (alt) and after it (home); the bar of the row's group is
    // white-hot after the filter
    var NB = 8, BW = 0.9, BGAP = (HA1 - HA0 - 0.6 - NB * BW) / (NB - 1);
    var HBEFORE = [2.4, 3.8, 5.4, 6.7, 5.6, 4.0, 2.6, 1.4], HAFTER = [1.2, 1.9, 3.1, 4.6, 6.9, 6.1, 3.8, 2.2], HOT = 4;
    var perBar = Math.round(1500 * Q);
    for (i = 0; i < NB; i++) {
      var ba = HA0 + 0.3 + i * (BW + BGAP), hb = HBEFORE[i], ha = HAFTER[i];
      for (j = 0; j < perBar; j++) {
        // the same place on the bar's outline (or face) for both heights
        var bp = R(), ea, ef, top = false;
        if (bp < 0.36) { ea = 0; ef = R(); } else if (bp < 0.72) { ea = BW; ef = R(); }
        else if (bp < 0.86) { ea = R() * BW; ef = 1; top = true; } else { ea = R() * BW; ef = R(); }
        var face = bp >= 0.86;
        CL(ba + ea, B0 + ef * ha, H3, 0);
        CL(ba + ea, B0 + ef * hb, A3, 0);
        var kk = face ? 1 : 0;
        put(H3, A3, i === HOT && !face ? 3 : kk, kk, face ? 0.35 : (top ? 0.9 : 0.75), 7, i / (NB - 1));
      }
    }

    // ---------------- dust, loose in the air, wide and thin; and whatever is left over
    while (n < N) {
      var dx = -85 + R() * 170, dz = -70 + R() * 130, dy = 0.3 + Math.pow(R(), 1.7) * 28;
      S3[0] = dx; S3[1] = dy; S3[2] = dz;
      var br = R() < 0.04;
      put(S3, S3, br ? 0 : 1, br ? 0 : 1, br ? 0.5 : 0.35 + 0.5 * R(), 3, 0);
    }

    // ---------------- solids: the tinted backing (it turns back with the table) and the tray's walls
    var core = ctx.core;
    var solids = new THREE.Group();
    // The backing uses the dark core's shader and shares all its live values except its colour, which follows
    // the lower sky, so the backing sits in the air like a pane of the mood rather than a black rectangle.
    // It lies a metre inside the outer cells, so the cells' outlines stand free at its rim.
    var backUni = {}, key;
    for (key in core.uniforms) backUni[key] = core.uniforms[key];
    backUni.uCore = { value: new THREE.Color() };
    var backMat = new THREE.ShaderMaterial({
      uniforms: backUni, vertexShader: core.vertexShader, fragmentShader: core.fragmentShader, side: THREE.DoubleSide
    });
    var backing = new THREE.Mesh(new THREE.BoxGeometry(W - 2, H - 2, 0.3), backMat);
    // the colour is taken just before drawing, when the sky of this frame is known
    backing.onBeforeRender = function () {
      if (backUni.uMid) backUni.uCore.value.copy(backUni.uMid.value).multiplyScalar(0.92);
    };
    // the backing hangs from a pivot on the table's bottom edge, so it turns back with the table
    var pivot = new THREE.Group();
    pivot.position.set(0, Y0, ZP);
    T2W(W / 2, H / 2, -0.45, S3, 0);
    backing.position.set(S3[0], S3[1] - Y0, S3[2] - ZP);
    backing.rotation.x = -LEAN;
    pivot.add(backing);
    solids.add(pivot);
    // the report stands on a pane of the same kind, a little inside its frame; it grows in with the report
    var slab = new THREE.Mesh(new THREE.BoxGeometry(2 * RHW + 0.5, RHH * 2.26 + 0.5, 0.2), backMat);
    RL(0, (FY0 + FY1) / 2, -0.4, S3, 0);
    slab.position.set(S3[0], S3[1], S3[2]);
    slab.rotation.y = RYAW;
    slab.onBeforeRender = backing.onBeforeRender;
    solids.add(slab);
    var trayMesh;
    (function trayWalls() {
      // the bottom, the back and the far side wall in one piece, slightly inside the outline; the front and the
      // near side stay open like glass, so the rejects can be seen landing and stacking
      var x0 = TRAY.x - TRAY.w / 2 + 0.05, x1 = TRAY.x + TRAY.w / 2 - 0.05, z0 = TRAY.z - TRAY.d / 2 + 0.05, z1 = TRAY.z + TRAY.d / 2 - 0.05;
      var y0 = 0.02, y1 = TRAY.h - 0.05;
      var v = [
        x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1,
        x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0,
        x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0
      ];
      var idx = [];
      for (var f = 0; f < 3; f++) idx.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3);
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      trayMesh = new THREE.Mesh(g, core);
      solids.add(trayMesh);
    })();

    // ---------------- lights
    var lights = new THREE.Group();
    var VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    // the wave front, a thin bright line with a soft glow around it
    var frontGeo = new THREE.BufferGeometry();
    var frontPos = new Float32Array(12);
    frontGeo.setAttribute('position', new THREE.BufferAttribute(frontPos, 3));
    frontGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    frontGeo.setIndex([0, 1, 2, 0, 2, 3]);
    frontGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(CENTRE[0], CENTRE[1], CENTRE[2]), 40);
    var frontMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: VS,
      fragmentShader: [
        'uniform float uAmt; varying vec2 vUv;',
        'void main() {',
        '  float x = vUv.x - 0.5;',
        '  float ends = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);',
        '  float core = exp(-x * x * 9000.0), glow = exp(-x * x * 60.0);',
        '  vec3 c = vec3(0.85, 0.92, 1.0) * (core * 2.4 + glow * 0.16);',
        '  gl_FragColor = vec4(c * ends * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var front = new THREE.Mesh(frontGeo, frontMat);
    front.frustumCulled = false;
    lights.add(front);
    // the tick: a band of light that runs down over the report each time a workbook arrives
    var tickMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uPh: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: VS,
      fragmentShader: [
        'uniform float uAmt; uniform float uPh; varying vec2 vUv;',
        'void main() {',
        '  float y = vUv.y - (1.0 - uPh);',
        '  float band = exp(-y * y * 900.0) * 0.9 + exp(-y * y * 60.0) * 0.07;',
        '  float side = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);',
        '  gl_FragColor = vec4(vec3(0.82, 0.9, 1.0) * band * side * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var tick = new THREE.Mesh(new THREE.PlaneGeometry(2 * RHW + 0.3, 2 * RHH + 0.3), tickMat);
    RL(0, RCY, 0.08, S3, 0);
    tick.position.set(S3[0], S3[1], S3[2]);
    tick.rotation.y = RYAW;
    lights.add(tick);
    // the glow of the switched filter chip: it moves from the first chip to the second
    var chipMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uSel: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: VS,
      fragmentShader: [
        'uniform float uAmt; uniform float uSel; varying vec2 vUv;',
        // the plane spans the three chips; each chip is a rounded box of light
        'float chip(vec2 p, float cx) {',
        '  vec2 q = abs(p - vec2(cx, 0.5)) - vec2(0.105, 0.12);',
        '  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;',
        '  return 1.0 - smoothstep(-0.05, 0.08, d);',
        '}',
        'void main() {',
        '  vec2 p = vec2(vUv.x, vUv.y);',
        '  float g = chip(p, 0.1667) * (1.0 - uSel) + chip(p, 0.5) * uSel;',
        '  gl_FragColor = vec4(vec3(0.78, 0.88, 1.0) * g * 0.34 * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var chipW = (CHIP_A[2] - CHIP_A[0]) * 1.5, chipGlow = new THREE.Mesh(new THREE.PlaneGeometry(chipW, 1.5), chipMat);
    CL((CHIP_A[0] + CHIP_A[2]) / 2, CHIP_B, S3, 0);
    chipGlow.position.set(S3[0], S3[1], S3[2] + 0.05);
    chipGlow.rotation.x = -PLEAN;
    lights.add(chipGlow);
    // The amber of the story's things is light, not points, so that it can go out before the scene leaves and
    // only the row itself flies on amber: one quad for each of the row's nine cells (following them from the mess
    // into the clean table), one for each of the twelve rejects (lit once they are picked out, lying in the tray),
    // and one for the row's line in the report. Each quad draws a rounded outline, a faint face and the cell's
    // value as a dashed bar.
    var NRC = COLS, NQ = NRC + rejects.length + 1, MQ = 0.35;
    var qPos = new Float32Array(NQ * 12), qUv = new Float32Array(NQ * 8), qSize = new Float32Array(NQ * 12);
    var qShape = new Float32Array(NQ * 16), qAmt = new Float32Array(NQ * 4), qIdx = [];
    function quadShape(q, w, h, outline, d0, d1, period, gap) {
      for (var e = 0; e < 4; e++) {
        var vi = q * 4 + e;
        qUv[vi * 2] = e === 1 || e === 2 ? 1 : 0; qUv[vi * 2 + 1] = e >= 2 ? 1 : 0;
        qSize[vi * 3] = w; qSize[vi * 3 + 1] = h; qSize[vi * 3 + 2] = outline;
        qShape[vi * 4] = d0; qShape[vi * 4 + 1] = d1; qShape[vi * 4 + 2] = period; qShape[vi * 4 + 3] = gap;
      }
      qIdx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
    }
    for (i = 0; i < NRC; i++) {
      var rc = cells[ROW * COLS + i];
      quadShape(i, 2 * (hw + MQ), 2 * (hh + MQ), 1, rc.vx0, rc.vx0 + rc.vlen, 0.26, 0.19);
    }
    for (i = 0; i < rejects.length; i++) {
      quadShape(NRC + i, 2 * (hw + MQ), 2 * (hh + MQ), 1, hw - 0.3 - rejects[i].lenR, hw - 0.3, 0.26, 0.19);
    }
    var QL = NQ - 1, LHW = 0.86 * RHW;
    quadShape(QL, 2 * (LHW + MQ), 2 * MQ, 0, -LHW, LHW, RHW / 3.2, 0.12);
    var ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(qPos, 3));
    ambGeo.setAttribute('uv', new THREE.BufferAttribute(qUv, 2));
    ambGeo.setAttribute('aSize', new THREE.BufferAttribute(qSize, 3));
    ambGeo.setAttribute('aShape', new THREE.BufferAttribute(qShape, 4));
    ambGeo.setAttribute('aAmt', new THREE.BufferAttribute(qAmt, 1));
    ambGeo.setIndex(qIdx);
    ambGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(20, 8, -6), 80);
    var ambMat = new THREE.ShaderMaterial({
      uniforms: { uMQ: { value: MQ } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'attribute vec3 aSize; attribute vec4 aShape; attribute float aAmt;',
        'varying vec2 vUv; varying vec3 vSize; varying vec4 vShape; varying float vAmt;',
        'void main() {',
        '  vUv = uv; vSize = aSize; vShape = aShape; vAmt = aAmt;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uMQ;',
        'varying vec2 vUv; varying vec3 vSize; varying vec4 vShape; varying float vAmt;',
        'void main() {',
        '  if (vAmt < 0.002) discard;',
        '  vec2 p = (vUv - 0.5) * vSize.xy;',
        '  vec2 he = vSize.xy * 0.5 - uMQ;',
        '  vec2 q = abs(p) - he + 0.1;',
        '  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;',
        '  float edge = (exp(-d * d / 0.0016) * 1.15 + exp(-abs(d) / 0.18) * 0.16 + (d < 0.0 ? 0.07 : 0.0)) * vSize.z;',
        '  float inX = smoothstep(vShape.x - 0.03, vShape.x + 0.03, p.x) * (1.0 - smoothstep(vShape.y - 0.03, vShape.y + 0.03, p.x));',
        '  float ph = fract((p.x - vShape.x) / vShape.z);',
        '  float bar = inX * (1.0 - step(1.0 - vShape.w, ph)) * exp(-p.y * p.y / 0.006);',
        '  float halo = inX * exp(-p.y * p.y / 0.08) * 0.12;',
        '  vec3 amber = vec3(0.89, 0.40, 0.045);',
        '  gl_FragColor = vec4(amber * (edge + bar * 1.1 + halo) * vAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var amb = new THREE.Mesh(ambGeo, ambMat);
    amb.frustumCulled = false;
    lights.add(amb);
    // a point carried from its second place to its home as the graphics card does it, then through a group's matrix
    var BA = [0, 0, 0], BH = [0, 0, 0];
    function blendTo(c, M, out, o) {
      var ch = c * c * (3 - 2 * c);
      var dx = BH[0] - BA[0], dy = BH[1] - BA[1], dz = BH[2] - BA[2];
      var cv = dy < 0 ? c * c : 1 - (1 - c) * (1 - c);
      var x = BA[0] + dx * ch, y = BA[1] + dy * cv + Math.sin(c * Math.PI) * Math.min(0.1 * Math.sqrt(dx * dx + dz * dz), 2.5);
      var z = BA[2] + dz * ch;
      if (M) {
        var e = M.elements;
        out[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
        out[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        out[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      } else { out[o] = x; out[o + 1] = y; out[o + 2] = z; }
    }
    var CS = [-1, 1, 1, -1], CT = [-1, -1, 1, 1];
    function placeAmber(u, v, M, rowAmt, rejAmt, lineAmt) {
      var q, e, c2, cq;
      for (q = 0; q < NRC; q++) {
        c2 = cells[ROW * COLS + q];
        cq = cl((v - c2.delay * (1 - SOFT)) / SOFT);
        for (e = 0; e < 4; e++) {
          var lu = CS[e] * (hw + MQ), lv = CT[e] * (hh + MQ);
          mess(c2, lu, lv, false, BA, 0);
          T2W(c2.uc + lu, c2.vc + lv, 0, BH, 0);
          blendTo(cq, M, qPos, (q * 4 + e) * 3);
          qAmt[q * 4 + e] = rowAmt;
        }
      }
      for (q = 0; q < rejects.length; q++) {
        var rj = rejects[q];
        cq = cl((v - rj.delay * (1 - SOFT)) / SOFT);
        var lit = rejAmt * sm(cq / 0.4);
        for (e = 0; e < 4; e++) {
          var lu2 = CS[e] * (hw + MQ), lv2 = CT[e] * (hh + MQ);
          mess(rj, lu2, lv2, false, BA, 0);
          trayHome(rj, lu2, lv2, BH);
          blendTo(cq, null, qPos, ((NRC + q) * 4 + e) * 3);
          qAmt[(NRC + q) * 4 + e] = lit;
        }
      }
      for (e = 0; e < 4; e++) {
        RL(CS[e] * (LHW + MQ), RCY + LINES[ROWLINE] * RHH + CT[e] * MQ, 0.08, qPos, (QL * 4 + e) * 3);
        qAmt[QL * 4 + e] = lineAmt;
      }
      ambGeo.attributes.position.needsUpdate = true;
      ambGeo.attributes.aAmt.needsUpdate = true;
    }

    // where the wave front is (in table units across the row) for a given wave value and row
    function frontU(v, rowF) {
      var dMid = (v - SOFT / 2) / (1 - SOFT);
      return CW * (dMid * (COLS + ROWLAG) - ROWLAG * rowF + 0.5);
    }
    var P3 = [0, 0, 0];
    function placeFront(v) {
      var span = 4.5, ext = 0.9;
      var ub = frontU(v, 1), ut = frontU(v, 0);
      T2W(ub - span / 2, -ext, 0.3, frontPos, 0);
      T2W(ub + span / 2, -ext, 0.3, frontPos, 3);
      T2W(ut + span / 2, H + ext, 0.3, frontPos, 6);
      T2W(ut - span / 2, H + ext, 0.3, frontPos, 9);
      frontGeo.attributes.position.needsUpdate = true;
    }

    // where a point of a cell is at u, worked out the same way as on the graphics card
    function cellAt(c2, lu, lv, u, out) {
      var v = wave(u), st = c2.delay * (1 - SOFT);
      var c = Math.min(1, Math.max(0, (v - st) / SOFT));
      mess(c2, lu, lv, false, A3, 0);
      T2W(c2.uc + lu, c2.vc + lv, 0, H3, 0);
      var ch = c * c * (3 - 2 * c);
      var dy = H3[1] - A3[1], cv = dy < 0 ? c * c : 1 - (1 - c) * (1 - c);
      var dx = H3[0] - A3[0], dz = H3[2] - A3[2];
      out[0] = A3[0] + dx * ch;
      out[1] = A3[1] + dy * cv + Math.sin(c * Math.PI) * Math.min(0.1 * Math.sqrt(dx * dx + dz * dz), 2.5);
      out[2] = A3[2] + dz * ch;
      return out;
    }
    var headCell = cells[ROW * COLS + COLS - 1];
    // the row's places on screens 4 and 5: the right end of the report's amber line, and its dot in the scatter
    var LINE_END = [0, 0, 0], DOT = [0, 0, 0];
    RL(0.9 * RHW, RCY + LINES[ROWLINE] * RHH, 0.1, LINE_END, 0);
    CL(ROWDOT[0], ROWDOT[1], DOT, 0); DOT[2] += 0.1;
    var RA = [0, 0, 0];
    function arc(a, b, t, lift, out) {
      var e = sm(t);
      out[0] = a[0] + (b[0] - a[0]) * e;
      out[1] = a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * e) * lift;
      out[2] = a[2] + (b[2] - a[2]) * e;
      return out;
    }
    function rowAt(u, time, out) {
      if (u < 0.49) return cellAt(headCell, hw + 0.45, 0, u, out);
      if (u < 0.655) return arc(cellAt(headCell, hw + 0.45, 0, 0.49, RA), LINE_END, (u - 0.49) / 0.045, 4, out);
      return arc(LINE_END, DOT, (u - 0.655) / 0.075, 5, out);
    }

    // places for the focus and the anchors
    var REPORT_C = [0, 0, 0], REPORT_TOP = [0, 0, 0], CHART_C = [0, 0, 0], CHART_TOP = [0, 0, 0];
    // (the report's label hangs high enough above the tab that it stays clear of the fan's top workbook)
    RL(0, RCY, 0, REPORT_C, 0); RL(0, RCY + RHH * 1.26 + 1.6, 0, REPORT_TOP, 0);
    CL(0, PH * 0.45, CHART_C, 0); CL(0, PH + 0.8, CHART_TOP, 0);

    // matrices, made once and reused every frame
    var Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Ms = new THREE.Matrix4();
    var M0 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M4 = new THREE.Matrix4(), M6 = new THREE.Matrix4(), M7 = new THREE.Matrix4();
    // a group that is not on stage waits as wide dust: its points spread out around a centre (k = 0) and gather
    // in (k = 1)
    function spread(M, k, cx, cy, cz, sx, sy, sz) {
      var f = 1 - k;
      Mt.makeTranslation(cx, cy, cz);
      Ms.makeScale(1 + (sx - 1) * f, 1 + (sy - 1) * f, 1 + (sz - 1) * f);
      M.multiplyMatrices(Mt, Ms);
      Mt.makeTranslation(-cx, -cy, -cz);
      M.multiply(Mt);
      return M;
    }
    var BASE_Y = PB + B0 * cP, BASE_Z = PZ - B0 * sP;
    var F3 = [0, 0, 0];

    return {
      camera: [
        { u: 0.14, pos: [-7, 9.5, 37], look: [1, 11, -8], tall: [11, 7, -9], fov: 42, blur: 9 },
        { u: 0.30, pos: [40, 12, 30], look: [5, 5, -9], tall: [15, 1.5, -6], fov: 46, blur: 12 },
        { u: 0.46, pos: [18, 11.5, 60], look: [2.5, 8, -9], tall: [14, 3, -6], fov: 40, blur: 7 },
        { u: 0.62, pos: [50, 8, 29], look: [43, 7, -3], tall: [47, 6, -3], fov: 42, blur: 8 },
        { u: 0.78, pos: [17, 20, 31], look: [2.5, 15.5, -16], tall: [9, 12.5, -16], fov: 44, blur: 9 }
      ],
      row: rowAt,
      anchors: {
        mess: [CENTRE[0], CENTRE[1], CENTRE[2] + 1.2],
        wave: function (u, time, out) { T2W(frontU(wave(u), 0), H + 1.2, 0.3, out, 0); return out; },
        tray: [TRAY.x, TRAY.h + 0.6, TRAY.z],
        table: function (u, time, out) {
          var t = tilt(u);
          T2Wl(W / 2, H / 2, 0, LEAN + TILT * t, out, 0);
          return out;
        },
        merge: REPORT_TOP,
        explorer: CHART_TOP
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var pr = api.presence;
        // screens 1 to 3: the wave puts the table in order and drops the rejects into the tray
        var v = wave(u);
        // while the workbooks merge, the table waits as dim dust, and gathers again before it turns back
        var k0 = sm((u - 0.5) / 0.05) * (1 - sm((u - 0.625) / 0.04));
        api.setBlend(0, v, SOFT);
        api.setBlend(1, v, SOFT);
        api.setFormed(0, (0.9 + 0.1 * v) * (1 - k0) + 0.1 * k0);
        // from screen 4 on, the tray and its rejects are only dim dust: their story is told
        var td = sm((u - 0.5) / 0.05);
        api.setFormed(1, 1 - 0.85 * td);
        api.setFormed(2, 1 - 0.85 * td);
        spread(M2, 1 - td, TRAY.x, TRAY.h, TRAY.z, 2.5, 1.6, 2.5);
        api.setGroup(1, M2); api.setGroup(2, M2);
        trayMesh.visible = td < 0.98;
        trayMesh.scale.y = Math.max(0.02, 1 - td);
        api.setFormed(3, 0.15);
        placeFront(v);
        // the line fades as its top end passes the table's right edge, so it never stands alone in the air
        frontMat.uniforms.uAmt.value = sm(v / 0.04) * sm((W + 0.6 - frontU(v, 0)) / 3) * pr;

        // screen 5 begins with the table turning back on its bottom edge
        var tl = tilt(u);
        spread(M0, 1 - k0, CENTRE[0], CENTRE[1], CENTRE[2], 3, 1.6, 3);
        Mt.makeTranslation(0, Y0, ZP); M0.multiply(Mt);
        Mr.makeRotationX(-TILT * tl); M0.multiply(Mr);
        Mt.makeTranslation(0, -Y0, -ZP); M0.multiply(Mt);
        api.setGroup(0, M0);
        pivot.rotation.x = -TILT * tl;
        var sb = 1 - k0;
        backing.visible = sb > 0.02;
        backing.scale.set(Math.max(0.02, sb), Math.max(0.02, sb), 1);

        // screen 4: the fan gathers out of dust, the row arrives on its line, the workbooks slide into the report
        // one after the other and the frame closes
        var g4 = sm((u - 0.455) / 0.065);
        spread(M4, g4, RX, 10, RZ, 3.2, 1.1, 3.2);
        api.setGroup(4, M4); api.setGroup(5, M4);
        api.setFormed(4, 0.1 + 0.9 * g4); api.setFormed(5, 0.1 + 0.9 * g4);
        slab.visible = g4 > 0.01;
        slab.scale.set(1, Math.max(0.01, g4), 1);
        // each workbook slides in quickly enough that it has landed before the next one leaves the fan, and the rest
        // (u 0.62) falls in such a pause: eight have merged, the last four wait in the fan, none is in the air
        var v4 = cl((u - 0.5395) / 0.12), SOFT4 = 0.07;
        api.setBlend(4, v4, SOFT4);
        api.setBlend(5, cl((u - 0.65) / 0.025), 0.12);

        // all the amber but the row's own light goes out before the scene leaves
        var fade = (1 - sm((u - 0.8) / 0.03)) * pr;
        placeAmber(u, v, M0, (1 - k0) * fade, (1 - td) * fade, sm((u - 0.528) / 0.016) * g4 * fade);
        // the tick: runs down the report from the moment the latest workbook has arrived
        var ph = 2, k;
        for (k = NWB - 1; k >= 0; k--) {
          var arr = (k / (NWB - 1)) * (1 - SOFT4) + SOFT4;
          if (v4 >= arr) { ph = (v4 - arr) / 0.075; break; }
        }
        tickMat.uniforms.uPh.value = Math.min(ph, 1);
        tickMat.uniforms.uAmt.value = (ph < 1 ? Math.sin(Math.PI * ph) : 0) * pr;

        // screen 5: the explorer gathers into the turned table's cells, lifts out of them into the chart, the bars
        // grow, a chip is switched and the bars regroup
        var g6 = sm((u - 0.645) / 0.055);
        spread(M6, g6, CX, 14, -16, 3, 1.2, 3);
        api.setGroup(6, M6);
        api.setFormed(6, 0.1 + 0.9 * g6);
        api.setBlend(6, sm((u - 0.695) / 0.05), 0.3);
        var g7 = sm((u - 0.698) / 0.03), grow = sm((u - 0.706) / 0.04);
        spread(M7, g7, CX, 14, -16, 3, 1.2, 3);
        Mt.makeTranslation(0, BASE_Y, BASE_Z); Ms.makeScale(1, 0.02 + 0.98 * grow, 1);
        M7.multiply(Mt); M7.multiply(Ms); Mt.makeTranslation(0, -BASE_Y, -BASE_Z); M7.multiply(Mt);
        api.setGroup(7, M7);
        api.setFormed(7, 0.1 + 0.9 * g7);
        api.setBlend(7, sm((u - 0.75) / 0.028), 0.35);
        chipMat.uniforms.uSel.value = sm((u - 0.744) / 0.01);
        chipMat.uniforms.uAmt.value = sm((u - 0.72) / 0.03) * pr;

        // sharp where the story is: the mess, the wave front, the clean table, the report, the explorer
        if (v > 0.02 && v < 0.98) T2W(frontU(v, 0.5), H / 2, 0, F3, 0);
        else { F3[0] = CENTRE[0]; F3[1] = CENTRE[1]; F3[2] = CENTRE[2]; }
        var fa = sm((u - 0.47) / 0.08), fb = sm((u - 0.645) / 0.07);
        for (k = 0; k < 3; k++) {
          F3[k] = F3[k] + (REPORT_C[k] - F3[k]) * fa;
          F3[k] = F3[k] + (CHART_C[k] - F3[k]) * fb;
        }
        api.setFocus(F3[0], F3[1], F3[2]);
      },
      dispose: function () {
        frontGeo.dispose(); frontMat.dispose(); backMat.dispose(); tickMat.dispose(); chipMat.dispose();
        tick.geometry.dispose(); chipGlow.geometry.dispose(); ambGeo.dispose(); ambMat.dispose();
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      }
    };
  }
});
