// Scene 4, "The grid": a long ridge of hills whose crest is one day of electricity demand (example data).
// Contour lines run along its slopes like the level lines of a chart and faint lines run down it at every
// hour. The crest is a bright amber line up to "now" (hour 17), where the ridge ends in a high shoulder over
// a dark valley. From there a forecast band opens ahead like a searchlight: narrow at "now", wider with
// distance, between a lower and an upper bound, with a dashed centre line. As it opens, light falls on the
// valley: a baseline and the hour lines of the chart rise out of the floor and the far hills light up.
// Wind turbines turn on the near ground with streamlines of wind drifting past them, and a row of pylons
// carries the power across the scene to a small substation, with pulses of light running along the cables.
// Later a glass panel rises in the valley with one benchmark item: a benchmark question in plain words, its reference query
// typed under it line by line, a thin line of light from the panel into the ridge, one hour's column of the
// ridge lit, and the expected result with a tick.
//
// What each part of the scene does here:
//   pos / kind      the landscape, the band in its open place, the lit chart floor and far hills
//   alt / kindAlt   the band's points inside the ridge under "now" (hidden by the ridge's dark core); the
//                   chart floor's lines lying flat and dim on the floor; the far hills dim
//   delay           how far along the band a point is: the band and the light on the valley unroll forwards
//   group           0 landscape, turbines' towers, pylons, cables, substation; 1 the forecast band;
//                   2 the chart floor, far hills, the queried hour's column and dust; 3..7 the five rotors
//   setBlend        opens the band (u 0.24 .. 0.36) and lights the valley a little behind it; group 2's last
//                   stretch lights the queried hour's column (u 0.52 .. 0.55)
//   row / anchors   the row rides the crest up to "now"; peak, forecast, turbine and query for the labels
//   solids          the ridge and the transformers as dark cores; the query panel, a screen with a canvas
//   lights          the band's see-through fill and searchlight edge, the light pool on the valley floor,
//                   the wind's streamlines and the pulses on the cables
SHOW.scenes.push({
  id: 'grid', order: 4,
  leave: 'fold',
  touch: 1,
  mood: { top: '#03141a', bottom: '#010708', horizon: '#0e4a4f', cool: '#cdeff2' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var PI = Math.PI;
    var n = 0;

    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

    // ---------------- writing points
    function P(x, y, z, k, s, g) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
      alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
      kind[n] = k; kindAlt[n] = k; size[n] = s; group[n] = g; delay[n] = 0;
      return n++;
    }
    function A(i, x, y, z, ka, d) {
      if (i < 0) return;
      var i3 = i * 3;
      alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
      kindAlt[i] = ka; delay[i] = d;
    }
    function seg(ax, ay, az, bx, by, bz, dens, k, s, g, jit) {
      var dx = bx - ax, dy = by - ay, dz = bz - az;
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz), m = Math.max(2, Math.round(L * dens * Q));
      jit = jit || 0;
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        P(ax + dx * t + (R() - 0.5) * jit, ay + dy * t + (R() - 0.5) * jit, az + dz * t + (R() - 0.5) * jit, k, s, g);
      }
    }

    // ---------------- the day of demand (example data, GW at every hour, on into the next morning)
    var DEM = [46, 44, 42.5, 41.8, 42, 44, 49, 56, 61, 63, 64, 64.5, 64, 63, 62.5, 62.5, 64, 67,
      70.5, 71, 68, 63, 57.5, 52, 47.5, 45, 43.5, 43, 43.5, 46, 51, 57];
    var NOW = 17, HEND = 31;
    function dem(h) {
      h = clamp(h, 0, HEND);
      var i = Math.min(HEND - 1, Math.floor(h)), t = h - i;
      var p0 = DEM[Math.max(0, i - 1)], p1 = DEM[i], p2 = DEM[i + 1], p3 = DEM[Math.min(HEND, i + 2)];
      return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    }
    // metres: an hour is 3.5 m along x, a gigawatt half a metre of height
    var X0 = -52, HX = 3.5;
    function hX(h) { return X0 + h * HX; }
    function crestY(h) { return (dem(h) - 30) * 0.5; }
    // the crest bows a little towards the viewer during the day, and the forecast bends gently forwards
    function zc(h) {
      if (h <= NOW) { var hh = Math.max(0, h); return -10 + 2.2 * (1 - Math.cos(0.32 * (NOW - hh))); }
      return -10 + 0.045 * (h - NOW) * (h - NOW);
    }
    function zcd(h) { return h <= NOW ? -2.2 * 0.32 * Math.sin(0.32 * (NOW - Math.max(0, h))) : 0.09 * (h - NOW); }
    var xNow = hX(NOW), yNow = crestY(NOW), zNow = zc(NOW);

    // the ridge's height: the day's curve as a crest, falling away in front and behind; it ends at "now"
    // in a high shoulder over the valley and at midnight's start in a gentle slope
    function ridgeH(x, z) {
      var h = (x - X0) / HX, hc = h < 0 ? 0 : h > NOW ? NOW : h;
      var fall = 1, e;
      if (h > NOW) { e = (h - NOW) * HX / 11; if (e >= 1) return 0; fall = Math.pow(Math.cos(e * PI / 2), 1.5); }
      else if (h < 0) { e = -h * HX / 13; if (e >= 1) return 0; fall = Math.pow(Math.cos(e * PI / 2), 1.4); }
      var d = z - zc(hc);
      var t = d > 0 ? d / (16 + 2.5 * Math.sin(x * 0.19 + 1.0)) : -d / (20 + 3 * Math.sin(x * 0.13 + 2.0));
      if (t >= 1) return 0;
      var pr = Math.pow(Math.cos(t * PI / 2), 1.1) * (1 + 0.08 * Math.sin(x * 0.55 + z * 0.23) * Math.sin(t * PI));
      return crestY(hc) * pr * fall;
    }

    // the band at an hour of the forecast: centre, the horizontal direction across it, and its half widths
    var BF = { x: 0, y: 0, z: 0, nx: 0, nz: 0, tx: 0, tz: 0, wy: 0, wz: 0, s: 0 };
    function band(h) {
      var dz = zcd(h), l = Math.sqrt(HX * HX + dz * dz);
      BF.x = hX(h); BF.y = crestY(h); BF.z = zc(h);
      BF.tx = HX / l; BF.tz = dz / l;
      BF.nx = -BF.tz; BF.nz = BF.tx;
      var a = Math.max(0, h - NOW);
      // it widens steadily with distance from "now", like a beam of light
      BF.wy = 0.12 + 0.5 * a;
      BF.wz = 0.85 * BF.wy;
      BF.s = a / (HEND - NOW);
      return BF;
    }
    function bandDelay(s) { return s * 0.9 + 0.015; }

    // ---------------- the ridge (group 0)
    var CONTOUR = 1.6;
    (function ridge() {
      var want = Math.round(82000 * Q), made = 0, tries = 0;
      var xa = X0 - 13, xb = xNow + 11.5;
      while (made < want && tries < want * 10) {
        tries++;
        var x = xa + R() * (xb - xa);
        var h = clamp((x - X0) / HX, 0, NOW);
        var z = zc(h) - 23 + R() * 41.5;
        var y = ridgeH(x, z);
        if (y < 0.12) continue;
        var f = y / CONTOUR - Math.floor(y / CONTOUR), dd = Math.min(f, 1 - f) * CONTOUR;
        var iso = Math.exp(-dd * dd / 0.0035);
        // and one line round the foot, where the hill meets the floor
        iso = Math.max(iso, Math.exp(-(y - 0.35) * (y - 0.35) / 0.004));
        if (R() > 0.07 + 0.93 * iso) continue;
        // contour lines a little brighter towards the crest, faces faint
        var hi = y / 19;
        P(x, y + 0.04, z, iso > 0.3 ? 0 : 1, iso > 0.3 ? 0.42 + 0.3 * hi : 0.3, 0);
        made++;
      }
      // one line down the front slope at every hour, like the upright lines of a chart
      for (var k = 0; k <= NOW; k++) {
        var hx = hX(k), z0 = zc(k), m = Math.round(26 * 18 * Q) + 6;
        for (var i = 0; i < m; i++) {
          var d = 18 * (i + R()) / m, yy = ridgeH(hx, z0 + d);
          if (yy < 0.1) break;
          P(hx + (R() - 0.5) * 0.03, yy + 0.06, z0 + d, 0, 0.4, 0);
        }
      }
      // the crest up to "now": the measured curve, in amber, with a bead at every hour; before the scene
      // leaves it turns cool, from "now" backwards (its second place is the same, in the cool colour)
      function cool(i, h) {
        if (i < 0) return;
        A(i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], 0, 0.3 + 0.6 * h / NOW);
      }
      var nc = Math.round(11000 * Q);
      for (var c = 0; c < nc; c++) {
        var ch = NOW * (c + R()) / nc;
        cool(P(hX(ch) + (R() - 0.5) * 0.05, crestY(ch) + 0.12 + (R() - 0.5) * 0.06, zc(ch) + (R() - 0.5) * 0.06, 2, 1.05, 0), ch);
      }
      var nh = Math.round(2600 * Q);
      for (c = 0; c < nh; c++) {
        var cg = NOW * R();
        cool(P(hX(cg) + (R() - 0.5) * 0.4, crestY(cg) + 0.12 + (R() - 0.5) * 0.4, zc(cg) + (R() - 0.5) * 0.4, 2, 0.45, 0), cg);
      }
      for (k = 0; k <= NOW; k++) {
        var bx = hX(k), by = crestY(k) + 0.14, bz = zc(k), mb = Math.round(80 * Q) + 6;
        for (var j = 0; j < mb; j++) {
          var th = R() * 2 * PI, ph = Math.acos(2 * R() - 1), rr = 0.26 * Math.cbrt(R());
          cool(P(bx + rr * Math.sin(ph) * Math.cos(th), by + rr * Math.cos(ph), bz + rr * Math.sin(ph) * Math.sin(th), k === NOW ? 3 : 2, 1.2, 0), k);
        }
      }
    })();

    // ---------------- the forecast band (group 1): in its open place at home, hidden in the ridge under "now" before
    var TIP = [xNow, yNow + 0.12, zNow];
    function bandPoint(x, y, z, k, s, sBand) {
      var i = P(x, y, z, k, s, 1);
      if (i < 0) return;
      // the hidden place: inside the ridge under the last stretch of the measured curve
      var ah = NOW - 3.2 * R(), ax = hX(ah), az = zc(ah) + (R() - 0.5) * 3;
      var ay = Math.max(0.5, ridgeH(ax, az) - 1.3 - 2.6 * R());
      A(i, ax, ay, az, 1, bandDelay(sBand) + (R() - 0.5) * 0.03);
    }
    (function forecast() {
      var L = (HEND - NOW) * HX * 1.08;          // the band's length in metres, roughly
      // bounds, quantile lines and the side edges, all along the band
      // the last six metres thin out, so the beam ends softly instead of in an edge
      var FEATHER = 6 / ((HEND - NOW) * HX);
      function keep(s) { return R() < 1 - sm((s - (1 - FEATHER)) / FEATHER); }
      function along(dens, fn) {
        var m = Math.round(L * dens * Q) + 4;
        for (var i = 0; i < m; i++) {
          var h = NOW + (HEND - NOW) * (i + R()) / m, B = band(h);
          if (keep(B.s)) fn(B, h);
        }
      }
      // the range's bounds: dense and bright, the beam's edges
      along(170, function (B) { bandPoint(B.x, B.y + B.wy, B.z, 0, 1.0, B.s); });
      along(170, function (B) { bandPoint(B.x, B.y - B.wy, B.z, 0, 1.0, B.s); });
      along(60, function (B) { bandPoint(B.x + B.nx * B.wz, B.y, B.z + B.nz * B.wz, 0, 0.55, B.s); });
      along(60, function (B) { bandPoint(B.x - B.nx * B.wz, B.y, B.z - B.nz * B.wz, 0, 0.55, B.s); });
      // the inner quantile lines, dim
      along(30, function (B) { bandPoint(B.x, B.y + 0.5 * B.wy, B.z, 1, 0.42, B.s); });
      along(30, function (B) { bandPoint(B.x, B.y - 0.5 * B.wy, B.z, 1, 0.42, B.s); });
      // the expected value: one smooth line through the middle
      along(110, function (B) { bandPoint(B.x, B.y, B.z, 3, 0.75, B.s); });
      // a faint ring across the band at every hour, and a small bead on the middle line
      for (var hr = NOW + 1; hr < HEND; hr++) {
        var B = band(hr);
        var circ = 2 * PI * Math.sqrt((B.wy * B.wy + B.wz * B.wz) / 2);
        var m = Math.round(circ * 20 * Q) + 10;
        for (var i = 0; i < m; i++) {
          var th = 2 * PI * (i + R()) / m, cy = Math.cos(th), sz = Math.sin(th);
          bandPoint(B.x + B.nx * sz * B.wz, B.y + cy * B.wy, B.z + B.nz * sz * B.wz, 1, 0.32, B.s);
        }
        var mb = Math.round(50 * Q) + 6;
        for (i = 0; i < mb; i++) {
          var u1 = R() * 2 * PI, u2 = Math.acos(2 * R() - 1), rr = 0.2 * Math.cbrt(R());
          bandPoint(B.x + rr * Math.sin(u2) * Math.cos(u1), B.y + rr * Math.cos(u2), B.z + rr * Math.sin(u2) * Math.sin(u1), 3, 0.9, B.s);
        }
      }
    })();

    // ---------------- the chart floor under the band and the far hills (group 2): dim before, lit after
    (function valley() {
      // the baseline on the floor under the band, and a tick at every hour
      var m = Math.round((HEND - NOW) * HX * 70 * Q) + 10, i, B;
      for (i = 0; i < m; i++) {
        var h = NOW + 0.3 + (HEND - NOW - 0.3) * (i + R()) / m;
        B = band(h);
        var k = P(B.x, 0.05, B.z, 0, 0.55, 2);
        A(k, B.x, 0.05, B.z, 1, 0.78 * (bandDelay(B.s) + 0.02));
      }
      // upright lines at every hour of the forecast, rising from the floor to the band's lower bound
      for (var hr = NOW + 1; hr < HEND; hr++) {
        B = band(hr);
        var top = B.y - B.wy - 0.4, cnt = Math.round(top * 38 * Q) + 6;
        for (i = 0; i < cnt; i++) {
          var t = (i + R()) / cnt;
          if ((t * top) % 0.5 > 0.28) continue;
          var y = 0.05 + t * top;
          var kk = P(B.x, y, B.z, 0, 0.5 - 0.15 * t, 2);
          A(kk, B.x + (R() - 0.5) * 0.3, 0.05, B.z + (R() - 0.5) * 0.3, 1, 0.78 * (bandDelay(B.s) + 0.03 + 0.05 * t));
        }
      }
    })();
    // far hills: a range behind the valley and one at its far end, where the band points
    function backH(x, z) {
      var zr = -64 + 5 * Math.sin(x * 0.031 + 0.4);
      var t = Math.abs(z - zr) / 13;
      if (t >= 1) return 0;
      var top = 7 + 3.2 * Math.sin(x * 0.067 + 1.3) + 1.8 * Math.sin(x * 0.17 + 0.2) + 0.9 * Math.sin(x * 0.39);
      var ends = 1 - sm((Math.abs(x) - 70) / 16);
      return top * Math.pow(Math.cos(t * PI / 2), 1.2) * ends;
    }
    function eastH(x, z) {
      var xr = 93 + 4 * Math.sin(z * 0.05 + 0.6);
      var t = Math.abs(x - xr) / 11;
      if (t >= 1 || z > 34) return 0;
      var top = 9 + 3 * Math.sin(z * 0.08 + 0.5) + 1.6 * Math.sin(z * 0.21 + 1.7);
      var ends = 1 - sm((z - 18) / 16);
      return top * Math.pow(Math.cos(t * PI / 2), 1.2) * ends;
    }
    function farH(x, z) { return Math.max(backH(x, z), eastH(x, z)); }

    // ---------------- the hour the benchmark question is about: its stretch of the ridge lights up (group 2, last stretch)
    var QH = 11;                                   // 11:00, the highest load of the morning in the example data
    var QX0 = hX(QH - 0.5), QX1 = hX(QH + 0.5), QZ = zc(QH);
    function colPoint(x, y, z, k, s) {
      var i = P(x, y, z, k, s, 2);
      A(i, x, y, z, 1, 0.965 + 0.02 * R());
    }
    (function column() {
      var e, i, m, z, y;
      // its two edges run down the slopes on both sides, densely
      for (e = 0; e < 2; e++) {
        var ex = e ? QX1 : QX0;
        m = Math.round(48 * 75 * Q) + 20;
        for (i = 0; i < m; i++) {
          z = QZ - 23 + 41.5 * (i + R()) / m; y = ridgeH(ex, z);
          if (y < 0.1) continue;
          colPoint(ex + (R() - 0.5) * 0.04, y + 0.1, z, 3, 0.62);
        }
      }
      // its face, sparser, brighter near the crest
      m = Math.round(5200 * Q);
      for (i = 0; i < m; i++) {
        var x = QX0 + (QX1 - QX0) * R();
        z = QZ - 23 + 41.5 * R(); y = ridgeH(x, z);
        if (y < 0.1) continue;
        colPoint(x, y + 0.08, z, y > 11 ? 3 : 0, 0.42);
      }
      // the top of the column, across the crest
      m = Math.round(260 * Q) + 20;
      for (i = 0; i < m; i++) {
        var cx = QX0 + (QX1 - QX0) * (i + R()) / m;
        colPoint(cx, crestY((cx - X0) / HX) + 0.5, zc((cx - X0) / HX), 3, 0.8);
      }
    })();
    // where the line of light from the panel meets the ridge: on the column's front slope
    var QHIT = [hX(QH), ridgeH(hX(QH), QZ + 6.5) + 0.2, QZ + 6.5];
    (function farHills() {
      var want = Math.round(26000 * Q), made = 0, tries = 0;
      while (made < want && tries < want * 12) {
        tries++;
        var x, z;
        if (R() < 0.62) { x = -86 + R() * 172; z = -77 + R() * 26; }
        else { x = 80 + R() * 26; z = -60 + R() * 94; }
        if (x * x + z * z > 116 * 116) continue;
        var y = farH(x, z);
        if (y < 0.15) continue;
        var f = y / 1.4 - Math.floor(y / 1.4), dd = Math.min(f, 1 - f) * 1.4;
        var iso = Math.exp(-dd * dd / 0.004);
        if (R() > 0.08 + 0.92 * iso) continue;
        // the hills the band points at light up when the light reaches the end of the band
        var lit = x > 70 ? Math.exp(-Math.pow((z + 1) / 26, 2)) : 0.35 * Math.exp(-Math.pow((x - 60) / 22, 2));
        var on = iso > 0.3 && R() < lit;
        var k = P(x, y + 0.04, z, on ? 0 : 1, iso > 0.3 ? 0.5 : 0.32, 2);
        if (on) A(k, x, y + 0.04, z, 1, 0.78 * (0.82 + 0.12 * R()));
        made++;
      }
    })();

    // ---------------- wind turbines on the near ground (towers group 0, rotors groups 3..7)
    var AX = new THREE.Vector3(-0.35, 0, 1).normalize();       // where the rotors face: into the wind
    var UP = new THREE.Vector3(0, 1, 0);
    var SIDE = new THREE.Vector3().crossVectors(UP, AX).normalize();
    var TURB = [
      { x: 11, z: 28, h: 15.5, r: 7.2, ph: 0.15, sp: 0.62 },
      { x: -2, z: 52, h: 16.5, r: 7.8, ph: 0.75, sp: 0.55 },
      { x: 25, z: 51, h: 15, r: 7, ph: 1.6, sp: 0.7 },
      { x: -34, z: 63, h: 16, r: 7.5, ph: 2.3, sp: 0.5 },
      { x: 59, z: 29, h: 16, r: 7.4, ph: 0.4, sp: 0.58 }
    ];
    var coreParts = [];
    (function turbines() {
      for (var ti = 0; ti < TURB.length; ti++) {
        var T = TURB[ti], H = T.h, g = 3 + ti, i, m;
        var r0 = 0.95, r1 = 0.42;
        // the tower: a tapered tube; its outline reads by itself where the tube turns away from the eye
        m = Math.round(2600 * Q) + 40;
        for (i = 0; i < m; i++) {
          var y = R() * H, rr = r0 + (r1 - r0) * y / H, a = R() * 2 * PI;
          P(T.x + Math.cos(a) * rr, y, T.z + Math.sin(a) * rr, 0, 0.36, 0);
        }
        m = Math.round(160 * Q) + 8;
        for (i = 0; i < m; i++) { var ab = R() * 2 * PI; P(T.x + Math.cos(ab) * (r0 + 0.05), 0.08, T.z + Math.sin(ab) * (r0 + 0.05), 0, 0.7, 0); }
        // the nacelle: a box along the rotor's axis on top of the tower
        var hy = H + 0.7;
        var ncx = T.x - AX.x * 0.5, ncz = T.z - AX.z * 0.5;
        var hw = 0.6, hh = 0.65, hl = 1.8;
        var cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (i = 0; i < 4; i++) {
          var c0 = cs[i], c1 = cs[(i + 1) % 4];
          var ax0 = ncx + SIDE.x * c0[0] * hw, az0 = ncz + SIDE.z * c0[0] * hw, ay0 = hy + c0[1] * hh;
          var ax1 = ncx + SIDE.x * c1[0] * hw, az1 = ncz + SIDE.z * c1[0] * hw, ay1 = hy + c1[1] * hh;
          seg(ax0 - AX.x * hl, ay0, az0 - AX.z * hl, ax0 + AX.x * hl, ay0, az0 + AX.z * hl, 30, 0, 0.45, 0);
          seg(ax0 - AX.x * hl, ay0, az0 - AX.z * hl, ax1 - AX.x * hl, ay1, az1 - AX.z * hl, 30, 0, 0.45, 0);
          seg(ax0 + AX.x * hl, ay0, az0 + AX.z * hl, ax1 + AX.x * hl, ay1, az1 + AX.z * hl, 30, 0, 0.45, 0);
        }
        // the rotor: hub and three tapered blades, built at their pose for time 0
        T.hub = [T.x + AX.x * 1.75, hy, T.z + AX.z * 1.75];
        m = Math.round(150 * Q) + 12;
        for (i = 0; i < m; i++) {
          var u1 = R() * 2 * PI, u2 = Math.acos(2 * R() - 1), sr = 0.5;
          var sx = Math.sin(u2) * Math.cos(u1), sy = Math.cos(u2), sz = Math.sin(u2) * Math.sin(u1);
          var fwd = sz > 0 ? 1 + sz * 0.9 : 1;
          P(T.hub[0] + SIDE.x * sx * sr + AX.x * sz * sr * fwd, T.hub[1] + sy * sr, T.hub[2] + SIDE.z * sx * sr + AX.z * sz * sr * fwd, 0, 0.42, g);
        }
        for (var b = 0; b < 3; b++) {
          var ph = T.ph + b * 2 * PI / 3;
          var dX = Math.sin(ph) * SIDE.x, dY = Math.cos(ph), dZ = Math.sin(ph) * SIDE.z;       // along the blade
          var pX = Math.cos(ph) * SIDE.x, pY = -Math.sin(ph), pZ = Math.cos(ph) * SIDE.z;     // across the blade
          m = Math.round(T.r * 70 * Q) + 10;
          for (i = 0; i < m; i++) {
            var s = 0.45 + (T.r - 0.45) * (i + R()) / m, f = s / T.r;
            var chord = 0.85 * (1 - 0.78 * f) * Math.min(1, 0.45 + f * 5);
            var lead = chord * 0.32, trail = -chord * 0.68;
            var bx0 = T.hub[0] + dX * s, by0 = T.hub[1] + dY * s, bz0 = T.hub[2] + dZ * s;
            P(bx0 + pX * lead, by0 + pY * lead, bz0 + pZ * lead, 0, 0.6, g);
            P(bx0 + pX * trail, by0 + pY * trail, bz0 + pZ * trail, 0, 0.4, g);
            if (R() < 0.25) {
              var cc = trail + (lead - trail) * R();
              P(bx0 + pX * cc, by0 + pY * cc, bz0 + pZ * cc, 1, 0.35, g);
            }
          }
        }
      }
    })();

    // ---------------- the power line: pylons, cables and a small substation (group 0)
    // the line runs from the turbines to the left along the foot of the ridge; the pylons and the substation are
    // placed so that none of them stands in front of another from the camera of the last rest
    var PYL = [[-5, 26], [-28, 26], [-51, 26.5]];
    var PH = 12.5;
    var NP = PYL.length;
    var LDx = PYL[NP - 1][0] - PYL[0][0], LDz = PYL[NP - 1][1] - PYL[0][1], LL = Math.sqrt(LDx * LDx + LDz * LDz);
    LDx /= LL; LDz /= LL;
    var PDx = -LDz, PDz = LDx;
    var SUB = { x: -71.5, z: 31.5, w: 9, d: 7 };
    var attach = [];
    var W3 = [0, 0, 0], V3 = [0, 0, 0];
    (function pylons() {
      for (var pi = 0; pi < PYL.length; pi++) {
        var px = PYL[pi][0], pz = PYL[pi][1], h = PH;
        var Wp = function (u, y, v, out) { out[0] = px + LDx * u + PDx * v; out[1] = y; out[2] = pz + LDz * u + PDz * v; return out; };
        var line = function (a, b, dens, k, s) { seg(a[0], a[1], a[2], b[0], b[1], b[2], dens, k, s, 0, 0.015); };
        var hwAt = function (y) { return 1.6 - (1.6 - 0.42) * Math.min(1, y / (h - 0.6)); };
        var cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], c;
        for (c = 0; c < 4; c++) {
          line(Wp(cs[c][0] * 1.6, 0, cs[c][1] * 1.6, W3), Wp(cs[c][0] * 0.42, h - 0.6, cs[c][1] * 0.42, V3), 46, 0, 0.6);
          line(Wp(cs[c][0] * 0.42, h - 0.6, cs[c][1] * 0.42, W3), Wp(0, h + 1.4, 0, V3), 40, 0, 0.55);
        }
        var lv = [0.05, 2.5, 4.7, 6.7, 8.5, 10.2, h - 0.6];
        for (var li = 0; li < lv.length; li++) {
          var a = hwAt(lv[li]);
          for (c = 0; c < 4; c++) {
            var c0 = cs[c], c1 = cs[(c + 1) % 4];
            line(Wp(c0[0] * a, lv[li], c0[1] * a, W3), Wp(c1[0] * a, lv[li], c1[1] * a, V3), 26, 0, 0.42);
            if (li + 1 < lv.length) {
              var bb = hwAt(lv[li + 1]);
              line(Wp(c0[0] * a, lv[li], c0[1] * a, W3), Wp(c1[0] * bb, lv[li + 1], c1[1] * bb, V3), 15, 1, 0.42);
              line(Wp(c1[0] * a, lv[li], c1[1] * a, W3), Wp(c0[0] * bb, lv[li + 1], c0[1] * bb, V3), 15, 1, 0.42);
            }
          }
        }
        // two cross arms with insulators hanging at their tips
        var arms = [{ y: h - 1.0, L: 3.1 }, { y: h - 3.7, L: 4.0 }], at = [];
        for (var ai = 0; ai < 2; ai++) {
          for (var sd = -1; sd <= 1; sd += 2) {
            var AY = arms[ai].y, AL = arms[ai].L;
            line(Wp(-0.38, AY, sd * 0.42, W3), Wp(-0.05, AY, sd * AL, V3), 40, 0, 0.6);
            line(Wp(0.38, AY, sd * 0.42, W3), Wp(0.05, AY, sd * AL, V3), 40, 0, 0.6);
            line(Wp(0, AY - 0.75, sd * 0.42, W3), Wp(0, AY, sd * AL, V3), 22, 1, 0.42);
            line(Wp(0, AY, sd * AL, W3), Wp(0, AY - 0.9, sd * AL, V3), 90, 3, 0.75);
            at.push(Wp(0, AY - 0.9, sd * AL, [0, 0, 0]));
          }
        }
        at.push(Wp(0, h + 1.4, 0, [0, 0, 0]));
        attach.push(at);
      }
    })();
    // where the wires land at the substation's gantry
    var gantry = [];
    (function gantryPoints() {
      // in the same order as the wires on a pylon: upper arm left and right, lower arm left and right, top
      var gx = SUB.x + SUB.w / 2 + 0.8, offs = [-1.6, 1.6, -2.3, 2.3], hs = [7.4, 7.4, 6.2, 6.2];
      for (var i = 0; i < 4; i++) gantry.push([gx + PDx * offs[i], hs[i], SUB.z + PDz * offs[i]]);
      gantry.push([gx, 8.6, SUB.z]);
    })();
    // the cables: hanging wires, as points (and as lit ribbons in the lights below)
    var cableRuns = [];                // [ax, ay, az, bx, by, bz, sag, distance at start]
    (function cables() {
      var dist0 = 0, k, w, span;
      function wire(a, b, sag, d0, dens, s) {
        var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.sqrt(dx * dx + dz * dz);
        var m = Math.max(3, Math.round(len * dens * Q));
        for (var i = 0; i < m; i++) {
          var u = (i + R()) / m;
          P(a[0] + dx * u, a[1] + dy * u - sag * 4 * u * (1 - u), a[2] + dz * u, 0, s, 0);
        }
        cableRuns.push([a[0], a[1], a[2], b[0], b[1], b[2], sag, d0]);
        return len;
      }
      for (k = 0; k < NP - 1; k++) {
        span = 0;
        for (w = 0; w < 5; w++) span = wire(attach[k][w], attach[k + 1][w], w === 4 ? 0.9 : 1.3, dist0, w === 4 ? 18 : 30, w === 4 ? 0.36 : 0.48);
        dist0 += span;
      }
      for (w = 0; w < 5; w++) span = wire(attach[NP - 1][w], gantry[w], 0.5, dist0, 30, 0.48);
      // a buried cable shown on the floor: from turbine to turbine and on to the first pylon
      var chain = [3, 1, 2, 4, 0], back = 0, legs = [], ci2;
      for (ci2 = 0; ci2 < chain.length; ci2++) {
        var Ta = TURB[chain[ci2]], Tb = ci2 + 1 < chain.length ? TURB[chain[ci2 + 1]] : { x: PYL[0][0], z: PYL[0][1] };
        var lx = Tb.x - Ta.x, lz = Tb.z - Ta.z;
        legs.push(Math.sqrt(lx * lx + lz * lz));
        back += legs[ci2];
      }
      var d0 = -back;
      for (ci2 = 0; ci2 < chain.length; ci2++) {
        var T1 = TURB[chain[ci2]], T2 = ci2 + 1 < chain.length ? TURB[chain[ci2 + 1]] : { x: PYL[0][0], z: PYL[0][1] };
        wire([T1.x, 0.06, T1.z], [T2.x, 0.06, T2.z], 0, d0, 10, 0.4);
        d0 += legs[ci2];
      }
    })();
    (function substation() {
      var s = SUB, x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, z0 = s.z - s.d / 2, z1 = s.z + s.d / 2, c;
      var cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (c = 0; c < 4; c++) {
        var a = cs[c], b = cs[(c + 1) % 4];
        seg(a[0], 1.8, a[1], b[0], 1.8, b[1], 30, 0, 0.5, 0);
        seg(a[0], 0.06, a[1], b[0], 0.06, b[1], 20, 0, 0.45, 0);
        seg(a[0], 0, a[1], a[0], 1.8, a[1], 40, 0, 0.5, 0);
      }
      // the gantry where the line lands
      var gx = x1 + 0.8, ga = [gx - PDx * 2.8, s.z - PDz * 2.8], gb = [gx + PDx * 2.8, s.z + PDz * 2.8];
      seg(ga[0], 0, ga[1], ga[0], 8.6, ga[1], 50, 0, 0.6, 0);
      seg(gb[0], 0, gb[1], gb[0], 8.6, gb[1], 50, 0, 0.6, 0);
      seg(ga[0], 8.6, ga[1], gb[0], 8.6, gb[1], 50, 0, 0.6, 0);
      seg(ga[0], 6.8, ga[1], gb[0], 6.8, gb[1], 40, 0, 0.5, 0);
      // two transformers: boxes with bright edges and dark cores
      var tf = [[s.x - 1.8, s.z], [s.x + 2.2, s.z]];
      for (var t = 0; t < 2; t++) {
        var cx = tf[t][0], cz = tf[t][1], bw = 1.3, bd = 1.1, bh = 2.4;
        var bc = [[cx - bw, cz - bd], [cx + bw, cz - bd], [cx + bw, cz + bd], [cx - bw, cz + bd]];
        for (c = 0; c < 4; c++) {
          var p = bc[c], q = bc[(c + 1) % 4];
          seg(p[0], 0.05, p[1], q[0], 0.05, q[1], 50, 0, 0.6, 0);
          seg(p[0], bh, p[1], q[0], bh, q[1], 50, 0, 0.7, 0);
          seg(p[0], 0, p[1], p[0], bh, p[1], 50, 0, 0.6, 0);
        }
        // bushings on top
        for (var bi = -1; bi <= 1; bi++) seg(cx + bi * 0.8, bh, cz, cx + bi * 0.8, bh + 1.2, cz, 80, 3, 0.6, 0);
        var box = new THREE.BoxGeometry(bw * 2 - 0.1, bh - 0.1, bd * 2 - 0.1);
        box.translate(cx, bh / 2, cz); coreParts.push(box);
      }
    })();

    // ---------------- dust, loose in the air, wide and thin, and whatever is left over (group 2)
    var CAM2 = [-8, 19, 8];
    while (n < N) {
      var dx = -100 + R() * 200, dz = -85 + R() * 150, dy = 0.3 + Math.pow(R(), 1.7) * 32;
      if (dx * dx + dz * dz > 112 * 112) continue;
      var ex = dx - CAM2[0], ey = dy - CAM2[1], ez = dz - CAM2[2];
      if (ex * ex + ey * ey + ez * ez < 100 && R() < 0.85) continue;
      var br = R() < 0.04;
      P(dx, dy, dz, br ? 0 : 1, br ? 0.5 : 0.3 + 0.45 * R(), 2);
    }

    // ---------------- solids: the ridge and far hills as dark cores just under their surfaces, and the parts above
    // A height field as a dark core, a little under the points' surface. Cells that lie wholly on the floor are
    // left out, so the wet floor and its reflections show around the hills.
    var FP = [0, 0, 0];
    function heightField(nx, nz, place) {
      var P3 = new Float32Array((nx + 1) * (nz + 1) * 3), idx = [];
      for (var iz = 0; iz <= nz; iz++) {
        for (var ix = 0; ix <= nx; ix++) {
          place(ix / nx, iz / nz, FP);
          var o = (iz * (nx + 1) + ix) * 3;
          P3[o] = FP[0]; P3[o + 1] = FP[1] > -0.24 ? FP[1] : -0.3; P3[o + 2] = FP[2];
        }
      }
      for (iz = 0; iz < nz; iz++) {
        for (ix = 0; ix < nx; ix++) {
          var a0 = iz * (nx + 1) + ix, a1 = a0 + 1, a2 = a0 + nx + 1, a3 = a2 + 1;
          if (P3[a0 * 3 + 1] < 0 && P3[a1 * 3 + 1] < 0 && P3[a2 * 3 + 1] < 0 && P3[a3 * 3 + 1] < 0) continue;
          idx.push(a0, a2, a1, a1, a2, a3);
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P3, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    // only a low strip just under the crest is dark: enough to hide the far slope's lines behind the near
    // ones at the top, while the slopes stay a sheet of contour lines and the base stays clean
    coreParts.push(heightField(ctx.quality === 'high' ? 190 : 120, ctx.quality === 'high' ? 22 : 16, function (fx, fz, out) {
      var x = X0 + 0.5 + (xNow - X0 - 1) * fx, h = clamp((x - X0) / HX, 0, NOW);
      var tw = 0.3 * Math.min(1, Math.min(fx, 1 - fx) * 12);
      var t = tw * (-1 + 2 * fz), wb = 20 + 3 * Math.sin(x * 0.13 + 2.0), wf = 16 + 2.5 * Math.sin(x * 0.19 + 1.0);
      var z = zc(h) + (t < 0 ? t * wb : t * wf);
      var edge = tw > 0 ? Math.abs(t) / tw : 1;
      out[0] = x; out[1] = ridgeH(x, z) - 0.3 - 0.9 * sm((edge - 0.7) / 0.3); out[2] = z;
    }));

    // merge every dark part into one mesh, so the solids cost one draw call
    function mergeParts(parts) {
      var nv = 0, ni = 0, i, k;
      for (i = 0; i < parts.length; i++) { nv += parts[i].attributes.position.count; ni += parts[i].index.count; }
      var Pm = new Float32Array(nv * 3), Nm = new Float32Array(nv * 3), Im = new Uint32Array(ni), ov = 0, oi = 0;
      for (i = 0; i < parts.length; i++) {
        var g = parts[i], c = g.attributes.position.count, ia = g.index.array;
        Pm.set(g.attributes.position.array, ov * 3);
        Nm.set(g.attributes.normal.array, ov * 3);
        for (k = 0; k < ia.length; k++) Im[oi + k] = ia[k] + ov;
        oi += ia.length; ov += c;
        g.dispose();
      }
      var G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.BufferAttribute(Pm, 3));
      G.setAttribute('normal', new THREE.BufferAttribute(Nm, 3));
      G.setIndex(new THREE.BufferAttribute(Im, 1));
      return G;
    }
    var solids = new THREE.Group();
    var solidGeo = mergeParts(coreParts);
    // the same dark material as every core, except that it leaves no dark image in the wet floor: the strip
    // hangs high above the floor, and its reflection would show as a dark band under the hills; seen from
    // below (a low view) it is not drawn, so it never shows as a dark ribbon under the crest
    var coreNoImage = new THREE.ShaderMaterial({
      uniforms: ctx.core.uniforms, vertexShader: ctx.core.vertexShader, side: THREE.FrontSide,
      fragmentShader: ctx.core.fragmentShader.replace('void main() {', 'void main() {\n  if (vW.y < -0.02) discard;')
    });
    solids.add(new THREE.Mesh(solidGeo, coreNoImage));

    // ---------------- the query panel: a glass screen that rises out of the valley floor in front of the shoulder
    var PANEL = { x: 20.5, z: 6, yaw: 0.61, w: 9.6, h: 6, y0: 1.4 };   // centre, turn about y, size, lower edge
    var PCOS = Math.cos(PANEL.yaw), PSIN = Math.sin(PANEL.yaw);
    var panel = (function () {
      var CW = 1280, CH = 800, F = '"Segoe UI", system-ui, sans-serif';
      var cv = document.createElement('canvas');
      cv.width = CW; cv.height = CH;
      var g = cv.getContext('2d');
      var TXT = '#EAF3F6', MUTE = '#86A3AC', KEY = '#8CDCFF', NUM = '#B5F0E4';
      g.clearRect(0, 0, CW, CH);
      g.textBaseline = 'alphabetic';
      function label(t, y) { g.fillStyle = MUTE; g.font = '600 25px ' + F; g.fillText(t, 64, y); }
      label('BENCHMARK QUESTION', 74);
      g.fillStyle = TXT; g.font = '600 46px ' + F;
      g.fillText('Which hour this morning had the highest load?', 64, 134);
      g.fillStyle = 'rgba(150,220,235,0.16)'; g.fillRect(64, 170, CW - 128, 2);
      label('REFERENCE QUERY', 214);
      // the query, one line per band of 48 px; keywords and names in their own colours
      var Q_LINES = [
        [['SELECT ', KEY], ['hour, load_gw', TXT]],
        [['FROM ', KEY], ['load_hourly', TXT]],
        [['WHERE ', KEY], ['day = ', TXT], ['current_date', KEY]],
        [['  AND ', KEY], ['hour < ', TXT], ['12', NUM]],
        [['ORDER BY ', KEY], ['load_gw ', TXT], ['DESC', KEY]],
        [['LIMIT ', KEY], ['1', NUM], [';', TXT]]
      ];
      for (var li = 0; li < Q_LINES.length; li++) {
        var xx, yy = 266 + 48 * li;
        g.fillStyle = 'rgba(134,163,172,0.55)'; g.font = '500 24px ' + F; g.fillText(String(li + 1), 64, yy);
        xx = 108; g.font = '500 36px ' + F;
        for (var pi = 0; pi < Q_LINES[li].length; pi++) {
          g.fillStyle = Q_LINES[li][pi][1]; g.fillText(Q_LINES[li][pi][0], xx, yy);
          xx += g.measureText(Q_LINES[li][pi][0]).width;
        }
      }
      g.fillStyle = 'rgba(150,220,235,0.16)'; g.fillRect(64, 566, CW - 128, 2);
      label('EXPECTED RESULT', 614);
      g.fillStyle = TXT; g.font = '600 64px ' + F; g.fillText('11:00', 64, 706);
      var rw = g.measureText('11:00').width;
      g.fillStyle = NUM; g.fillText('64.5 GW', 64 + rw + 48, 706);
      // the tick beside the expected result: a ring with a check mark
      var TICKX = 64 + rw + 48 + g.measureText('64.5 GW').width + 56, TICKY = 684;
      g.beginPath(); g.arc(TICKX, TICKY, 24, 0, 2 * PI); g.strokeStyle = 'rgba(140,220,255,0.85)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(TICKX - 11, TICKY + 1); g.lineTo(TICKX - 3, TICKY + 9); g.lineTo(TICKX + 12, TICKY - 9);
      g.strokeStyle = '#BFF3FF'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
      g.font = '600 24px ' + F;
      var tg = 'example data', tw = g.measureText(tg).width + 36, tx = CW - 64 - tw, ty = 662;
      g.beginPath();
      g.moveTo(tx + 20, ty); g.arcTo(tx + tw, ty, tx + tw, ty + 40, 20); g.arcTo(tx + tw, ty + 40, tx, ty + 40, 20);
      g.arcTo(tx, ty + 40, tx, ty, 20); g.arcTo(tx, ty, tx + tw, ty, 20); g.closePath();
      g.strokeStyle = 'rgba(140,220,255,0.75)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = KEY; g.fillText(tg, tx + 18, ty + 28);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      var cu = ctx.core.uniforms;
      // the screen draws its own dark glass and frame, and shows the canvas's words band by band:
      // the question as it rises, the query's lines typed one by one, then the result
      var FS = [
        'uniform sampler2D uMap; uniform float uLines; uniform float uResult; uniform float uTick; uniform float uDim; uniform float uSign;',
        'uniform float uFocus; uniform float uBlurK; uniform float uPresence; uniform float uVig; uniform vec2 uScreen;',
        'varying vec2 vUv; varying vec3 vW;',
        'float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }',
        'void main() {',
        // hidden below the floor while it rises (and above the floor for its image in the floor)
        '  if (vW.y * uSign < 0.0) discard;',
        '  vec2 fc = floor(gl_FragCoord.xy);',
        '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
        '  if (dith > uPresence) discard;',
        '  float dist = length(vW - cameraPosition);',
        '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
        '  float bias = clamp(log2(max(coc, 1.0)) * 1.2, 0.0, 4.0);',
        '  float px = vUv.x * 1280.0, py = (1.0 - vUv.y) * 800.0;',
        '  vec3 bg = mix(vec3(0.030, 0.075, 0.090), vec3(0.012, 0.030, 0.040), 1.0 - vUv.y);',
        '  bg += vec3(0.25, 0.55, 0.6) * 0.05 * exp(-pow((vUv.x * 0.6 + vUv.y * 0.6 - 1.05) * 4.0, 2.0));',
        '  float ed = min(min(vUv.x, 1.0 - vUv.x) * 1.6, min(vUv.y, 1.0 - vUv.y));',
        '  bg += vec3(0.55, 0.86, 0.95) * (smoothstep(0.006, 0.0, ed) * 0.55 + smoothstep(0.05, 0.0, ed) * 0.05);',
        '  float a = 1.0;',
        '  if (py > 180.0 && py < 560.0) {',
        '    float li = floor((py - 228.0) / 48.0);',
        '    if (py < 228.0) a = clamp(uLines * 3.0, 0.0, 1.0);',
        '    else { float f = clamp(uLines - li, 0.0, 1.0); a = step(px, 108.0 + f * 1000.0) * step(0.001, f); }',
        '  } else if (py >= 560.0) a = abs(px - ' + TICKX.toFixed(1) + ') < 34.0 && abs(py - ' + TICKY.toFixed(1) + ') < 34.0 ? uTick : uResult;',
        '  vec4 t = texture2D(uMap, vUv, bias);',
        '  vec3 c = mix(bg, t.rgb, t.a * a);',
        '  gl_FragColor = vec4(c * uDim * vignette(), 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n');
      var VS = 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
      var SHARED = { uLines: { value: 0 }, uResult: { value: 0 }, uTick: { value: 0 } };
      function mat(dim, sign) {
        return new THREE.ShaderMaterial({
          uniforms: {
            uMap: { value: tex }, uLines: SHARED.uLines, uResult: SHARED.uResult, uTick: SHARED.uTick, uDim: { value: dim }, uSign: { value: sign },
            uFocus: cu.uFocus, uBlurK: cu.uBlurK, uPresence: cu.uPresence, uVig: cu.uVig, uScreen: cu.uScreen
          },
          vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide
        });
      }
      var geo = new THREE.PlaneGeometry(PANEL.w, PANEL.h);
      var m0 = mat(1, 1), m1 = mat(0.18, -1);
      var screen = new THREE.Mesh(geo, m0), image = new THREE.Mesh(geo, m1);
      screen.rotation.y = PANEL.yaw; image.rotation.y = PANEL.yaw; image.scale.y = -1;
      screen.position.set(PANEL.x, -10, PANEL.z); image.position.set(PANEL.x, 10, PANEL.z);
      solids.add(screen); solids.add(image);
      return { screen: screen, image: image, geo: geo, m0: m0, m1: m1, tex: tex, shared: SHARED };
    })();
    // a point on the panel at its full height: dx along its width from the centre, dy above the floor
    function panelAt(dx, dy, out) {
      out[0] = PANEL.x + dx * PCOS; out[1] = dy; out[2] = PANEL.z - dx * PSIN;
      return out;
    }
    var QFROM = panelAt(-PANEL.w / 2 + 0.05, PANEL.y0 + PANEL.h * 0.6, [0, 0, 0]);

    // ---------------- lights 1: the band's fill, its searchlight edge and the pool of light on the valley floor
    var lights = new THREE.Group();
    var beam = (function () {
      var nS = 80, nA = 6, nT = 32, ab = [], ps = [], nm = [], idx = [];
      var base, i, j;
      var cs = [];
      function vert(x, y, z, s, a, type, nx, ny, nz) {
        ps.push(x, y, z); ab.push(s, a, type, 0); nm.push(nx, ny, nz);
        cs.push(BF.x, BF.y, BF.z);
      }
      function grid(cols, rows, fn) {
        var b0 = ps.length / 3;
        for (i = 0; i <= cols; i++) for (j = 0; j <= rows; j++) fn(i, j);
        for (i = 0; i < cols; i++) for (j = 0; j < rows; j++) {
          var a0 = b0 + i * (rows + 1) + j, a1 = a0 + 1, a2 = a0 + rows + 1, a3 = a2 + 1;
          idx.push(a0, a2, a1, a1, a2, a3);
        }
      }
      function hAt(i) { return NOW + (HEND - NOW) * i / nS; }
      // the fill: a sheet through the centre line, from the lower to the upper bound
      grid(nS, nA, function (i, j) {
        var B = band(hAt(i)), a = -1 + 2 * j / nA;
        vert(B.x, B.y + a * B.wy, B.z, B.s, a, 0, B.nx, 0, B.nz);
      });
      // the searchlight edge: an open tube whose cross-section is the band's ellipse
      grid(nS, nT, function (i, j) {
        var B = band(hAt(i)), th = 2 * PI * j / nT, cy = Math.cos(th), sz = Math.sin(th);
        var nx = B.nx * sz * B.wy, ny = cy * B.wz, nz = B.nz * sz * B.wy, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        vert(B.x + B.nx * sz * B.wz, B.y + cy * B.wy, B.z + B.nz * sz * B.wz, B.s, cy, 1, nx / l, ny / l, nz / l);
      });
      // the pool of light on the floor under the band
      grid(nS, 4, function (i, j) {
        var B = band(hAt(i)), a = -1 + 2 * j / 4, wd = 2.5 + B.wz * 2.2;
        vert(B.x + B.nx * a * wd, 0.06, B.z + B.nz * a * wd, B.s, a, 2, 0, 1, 0);
      });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3));
      g.setAttribute('aB', new THREE.Float32BufferAttribute(ab, 4));
      g.setAttribute('aC', new THREE.Float32BufferAttribute(cs, 3));
      g.setIndex(idx);
      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uTip: { value: new THREE.Vector3(TIP[0], TIP[1], TIP[2]) }, uV: { value: 0 }, uV2: { value: 0 },
          uSoft: { value: 0.14 }, uAmt: { value: 0 }, uFront: { value: -1 }
        },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          'uniform vec3 uTip; uniform float uV; uniform float uV2; uniform float uSoft;',
          'attribute vec4 aB; attribute vec3 aC;',
          'varying float vS; varying float vA; varying float vC; varying float vT; varying vec3 vN; varying vec3 vW;',
          'void main() {',
          '  float type = aB.z;',
          '  float dl = aB.x * 0.9 + 0.015;',
          '  float v = type > 1.5 ? uV2 : uV;',
          '  float c = clamp((v - dl * (1.0 - uSoft)) / uSoft, 0.0, 1.0);',
          '  float ch = c * c * (3.0 - 2.0 * c);',
          // each ring of the band swells from its own centre as the opening passes; the pool on the floor only lights up
          '  vec3 p = type > 1.5 ? position : mix(aC, position, ch);',
          '  vS = aB.x; vA = aB.y; vC = ch; vT = type;',
          '  vec4 w = modelMatrix * vec4(p, 1.0);',
          '  vW = w.xyz; vN = mat3(modelMatrix) * normal;',
          '  gl_Position = projectionMatrix * viewMatrix * w;',
          '}'].join('\n'),
        fragmentShader: [
          'uniform float uAmt; uniform float uFront;',
          'varying float vS; varying float vA; varying float vC; varying float vT; varying vec3 vN; varying vec3 vW;',
          'void main() {',
          '  vec3 tint = vec3(0.74, 0.95, 1.0);',
          '  float front = exp(-pow((vS - uFront) / 0.02, 2.0));',
          '  float a;',
          '  if (vT < 0.5) {',
          // the fill: brighter towards the centre line and along the bounds, fading a little with distance
          '    float ax = abs(vA);',
          '    a = (0.025 + 0.03 * exp(-ax * ax * 8.0) + 0.09 * smoothstep(0.6, 1.0, ax)) * (1.0 - 0.3 * vS) + front * 0.3 * (1.0 - ax * 0.7);',
          '  } else if (vT < 1.5) {',
          '    vec3 v = normalize(cameraPosition - vW);',
          '    float rim = 1.0 - abs(dot(normalize(vN), v));',
          '    a = 0.06 * pow(rim, 3.0) * (1.0 - 0.45 * vS) * vC + front * 0.015;',
          '  } else {',
          '    a = 0.11 * exp(-vA * vA * 3.5) * (1.0 - 0.35 * vS);',
          '  }',
          '  a *= vC * vC * uAmt * smoothstep(0.0, 0.05, vS) * (1.0 - smoothstep(0.88, 1.0, vS));',
          '  gl_FragColor = vec4(tint * a, 1.0);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'].join('\n')
      });
      var mesh = new THREE.Mesh(g, mat);
      mesh.frustumCulled = false;
      lights.add(mesh);
      return { geo: g, mat: mat };
    })();

    // ---------------- lights 2: the wind's streamlines and the pulses on the cables, as thin lit ribbons
    var flow = (function () {
      var ps = [], tn = [], fa = [], wa = [], idx = [];
      function strip(pts, type, rnd, width) {
        // pts: flat list x, y, z, distance along
        var m = pts.length / 4, b0 = ps.length / 3, i;
        for (i = 0; i < m; i++) {
          var i0 = Math.max(0, i - 1), i1 = Math.min(m - 1, i + 1);
          var tx = pts[i1 * 4] - pts[i0 * 4], ty = pts[i1 * 4 + 1] - pts[i0 * 4 + 1], tz = pts[i1 * 4 + 2] - pts[i0 * 4 + 2];
          var u = m > 1 ? i / (m - 1) : 0;
          for (var sd = -1; sd <= 1; sd += 2) {
            ps.push(pts[i * 4], pts[i * 4 + 1], pts[i * 4 + 2]);
            tn.push(tx, ty, tz);
            fa.push(sd, pts[i * 4 + 3], type, rnd);
            wa.push(width, u);
          }
        }
        for (i = 0; i < m - 1; i++) {
          var a0 = b0 + i * 2;
          idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2);
        }
      }
      // the wind: lines that start upwind in front of the turbines, drift between them and rise over the ridge
      var Wd = { x: -AX.x, z: -AX.z }, Wn = { x: -Wd.z, z: Wd.x };
      var nLines = 26;
      for (var li = 0; li < nLines; li++) {
        var pts = [], sx = -22 + 66 * (li + R()) / nLines, sz = 58 + 6 * R(), y0 = 3 + 20 * Math.pow(R(), 0.8);
        var ph1 = R() * 6.28, ph2 = R() * 6.28, len = 30 + 10 * R(), step = 1.0;
        // a streak that would pass close to the camera of the query's view is left out
        var near = false;
        for (var ss = 0; ss <= len; ss += 2) {
          var ex = sx + Wd.x * ss - 34, ey = y0 - 7.5, ez = sz + Wd.z * ss - 30;
          if (ex * ex + ey * ey + ez * ez < 22 * 22) { near = true; break; }
        }
        if (near) continue;
        for (var s = 0; s <= len; s += step) {
          var x = sx + Wd.x * s + Wn.x * 1.6 * Math.sin(s * 0.05 + ph1);
          var z = sz + Wd.z * s + Wn.z * 1.6 * Math.sin(s * 0.05 + ph1);
          var y = y0 + 0.7 * Math.sin(s * 0.07 + ph2);
          pts.push(x, y, z, s);
        }
        strip(pts, 0, R(), 0.03);
      }
      // the cables: the same hanging curves as the wire points, with the distance along the route
      for (var ci = 0; ci < cableRuns.length; ci++) {
        var c = cableRuns[ci], cp = [], m = 40;
        var dx = c[3] - c[0], dy = c[4] - c[1], dz = c[5] - c[2], L = Math.sqrt(dx * dx + dz * dz);
        for (var k = 0; k <= m; k++) {
          var u = k / m;
          cp.push(c[0] + dx * u, c[1] + dy * u - c[6] * 4 * u * (1 - u) + 0.02, c[2] + dz * u, c[7] + u * L);
        }
        strip(cp, c[1] < 1 ? 2 : 1, (ci % 5) / 5, 0.04);
      }
      // the query's line of light: a shallow arc from the panel's left edge to the queried hour on the ridge
      var qp = [], qm = 70, qd = 0, lx = QFROM[0], ly = QFROM[1], lz = QFROM[2];
      for (var qk = 0; qk <= qm; qk++) {
        var qu = qk / qm, qa = 1 - qu;
        var qx = qa * qa * QFROM[0] + 2 * qa * qu * (QFROM[0] + QHIT[0]) * 0.5 + qu * qu * QHIT[0];
        var qy = qa * qa * QFROM[1] + 2 * qa * qu * (Math.max(QFROM[1], QHIT[1]) + 3.5) + qu * qu * QHIT[1];
        var qz = qa * qa * QFROM[2] + 2 * qa * qu * (QFROM[2] + QHIT[2]) * 0.5 + qu * qu * QHIT[2];
        qd += Math.sqrt((qx - lx) * (qx - lx) + (qy - ly) * (qy - ly) + (qz - lz) * (qz - lz));
        lx = qx; ly = qy; lz = qz;
        qp.push(qx, qy, qz, qd);
      }
      strip(qp, 3, 0, 0.035);
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      g.setAttribute('aTan', new THREE.Float32BufferAttribute(tn, 3));
      g.setAttribute('aF', new THREE.Float32BufferAttribute(fa, 4));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(wa, 2));
      g.setIndex(idx);
      var mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uQ: { value: 0 }, uQA: { value: 0 } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: [
          'attribute vec3 aTan; attribute vec4 aF; attribute vec2 aW;',
          'varying float vSide; varying float vS; varying float vT; varying float vR; varying float vU; varying float vK;',
          'void main() {',
          '  vec4 w = modelMatrix * vec4(position, 1.0);',
          '  vec3 t = normalize(mat3(modelMatrix) * aTan);',
          '  vec3 toEye = cameraPosition - w.xyz;',
          '  float d = length(toEye);',
          '  vec3 sd = normalize(cross(t, toEye / d));',
          // never thinner than about a pixel; a line drawn wider than it is gives the same light
          '  float wd = max(aW.x, d * 0.0009);',
          '  w.xyz += sd * aF.x * wd;',
          '  vSide = aF.x; vS = aF.y; vT = aF.z; vR = aF.w; vU = aW.y; vK = aW.x / wd;',
          '  gl_Position = projectionMatrix * viewMatrix * w;',
          '}'].join('\n'),
        fragmentShader: [
          'uniform float uTime; uniform float uAmt; uniform float uQ; uniform float uQA;',
          'varying float vSide; varying float vS; varying float vT; varying float vR; varying float vU; varying float vK;',
          'void main() {',
          '  float edge = 1.0 - vSide * vSide;',
          '  vec3 c;',
          '  if (vT < 0.5) {',
          // the wind: long faint streaks drifting downwind
          '    float f = fract((vS - uTime * 5.5) / 22.0 + vR * 7.3);',
          '    float streak = smoothstep(0.0, 0.55, f) * (1.0 - smoothstep(0.55, 0.6, f));',
          '    float ends = smoothstep(0.0, 0.1, vU) * (1.0 - smoothstep(0.75, 1.0, vU));',
          '    c = vec3(0.62, 0.9, 0.95) * (0.012 + 0.2 * streak * streak) * ends;',
          '  } else if (vT < 2.5) {',
          // the cables: a faint glow and pulses of light running from the turbines to the substation
          '    float d = mod(vS - uTime * 9.0 + vR * 11.0, 26.0);',
          '    float pulse = exp(-pow((d - 22.0) / 0.9, 2.0)) + 0.35 * smoothstep(8.0, 22.0, d) * step(d, 22.0);',
          '    c = vec3(0.8, 0.97, 1.0) * ((vT > 1.5 ? 0.03 : 0.05) + 0.9 * pulse);',
          '  } else {',
          // the query's line: drawn from the panel to the ridge, then small pulses run along it into the ridge
          '    float drawn = 1.0 - smoothstep(uQ - 0.015, uQ, vU);',
          '    float head = exp(-pow((vU - uQ) / 0.012, 2.0)) * step(uQ, 0.999);',
          '    float d = mod(vS - uTime * 7.0, 9.0);',
          '    float pulse = exp(-pow((d - 7.5) / 0.6, 2.0));',
          '    c = vec3(0.78, 0.97, 1.0) * ((0.5 + 1.2 * pulse) * drawn + 2.5 * head) * uQA;',
          '  }',
          '  gl_FragColor = vec4(c * edge * vK * uAmt, 1.0);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'].join('\n')
      });
      var mesh = new THREE.Mesh(g, mat);
      mesh.frustumCulled = false;
      lights.add(mesh);
      return { geo: g, mat: mat };
    })();

    // ---------------- the story, worked out from u
    function openV(u) { return sm((u - 0.24) / 0.12); }
    // group 2: the valley's light (to 0.8 by u 0.38), then the queried column (0.8 to 1 at u 0.52 .. 0.55)
    function lightV(u) { return 0.8 * sm((u - 0.26) / 0.12) + 0.2 * clamp((u - 0.52) / 0.03, 0, 1); }
    function rowHour(u) { return NOW * sm((u - 0.08) / 0.18); }
    // the panel: rises (0.42 .. 0.48), its query typed (0.47 .. 0.53), the line drawn (0.515 .. 0.54),
    // the result shown (0.54 .. 0.555); it sinks again after the third view (0.63 .. 0.69)
    function riseQ(u) { return sm((u - 0.42) / 0.06) * (1 - sm((u - 0.63) / 0.06)); }
    function linesQ(u) { return 6 * clamp((u - 0.47) / 0.06, 0, 1); }
    function drawQ(u) { return clamp((u - 0.515) / 0.025, 0, 1); }
    function resultQ(u) { return sm((u - 0.54) / 0.015); }
    function panelY(u) { return (PANEL.y0 + PANEL.h / 2) - (PANEL.y0 + PANEL.h + 0.3) * (1 - riseQ(u)); }
    var PK = band(18.7);
    var PEAK = [PK.x, PK.y + PK.wy + 0.8, PK.z];
    // the turbine nearest to the first view carries the label
    var REST1 = [-67.6, 38, 88.1];
    var hubNear = TURB[0].hub, bestD = 1e9;
    for (var tq = 0; tq < TURB.length; tq++) {
      var hb = TURB[tq].hub, ddx = hb[0] - REST1[0], ddz = hb[2] - REST1[2], dd2 = ddx * ddx + ddz * ddz;
      if (dd2 < bestD) { bestD = dd2; hubNear = hb; }
    }
    var MR = new THREE.Matrix4(), HV = new THREE.Vector3();
    var FOC = [0, 0, 0];
    var MID = [hX(8), crestY(8), zc(8)];
    var PMID = panelAt(-1.2, PANEL.y0 + PANEL.h * 0.55, [0, 0, 0]);

    return {
      camera: [
        { u: 0.15, pos: REST1, look: [0, 4, -8], tall: [0, -30, -8], fov: 52, blur: 8 },
        { u: 0.36, pos: [CAM2[0], CAM2[1], CAM2[2]], look: [40, 12, -14], tall: [30, -2, -8], fov: 46, blur: 9 },
        { u: 0.57, pos: [34, 7.5, 30], look: [0, 7, -2], tall: [12, 0, 0], fov: 42, blur: 9 },
        { u: 0.77, pos: [74, 48, 72], look: [4, 2, -4], tall: [20, -20, -4], fov: 44, blur: 8 }
      ],
      row: function (u, time, out) {
        var h = rowHour(u), bob = 0.12 * Math.sin(time * 1.1) * sm((u - 0.22) / 0.08);
        out[0] = hX(h); out[1] = crestY(h) + 0.6 + bob; out[2] = zc(h);
        return out;
      },
      anchors: {
        peak: PEAK,
        // on the band's upper edge near its visible far end, wherever the opening has reached
        forecast: function (u, time, out) {
          var fv = openV(u), fsf = ((fv - 0.14) / 0.86 - 0.015) / 0.9;
          var B = band(NOW + (HEND - NOW) * clamp(fsf, 0.04, 0.9));
          out[0] = B.x; out[1] = B.y + B.wy + 0.15; out[2] = B.z;
          return out;
        },
        turbine: hubNear,
        // the panel's upper edge, a little in from its left corner, wherever it stands as it rises and sinks
        query: function (u, time, out) {
          panelAt(-PANEL.w / 2 + 1.2, panelY(u) + PANEL.h / 2 + 0.1, out);
          return out;
        }
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var v = openV(u), v2 = lightV(u);
        api.setBlend(1, v, 0.14);
        api.setBlend(2, v2, 0.14);
        api.setBlend(0, 1 - 0.8 * sm((u - 0.8) / 0.05), 0.14);
        for (var g = 0; g < 8; g++) api.setFormed(g, 1);
        // the rotors turn about their hubs
        for (var ti = 0; ti < TURB.length; ti++) {
          var T = TURB[ti];
          MR.makeRotationAxis(AX, time * T.sp);
          HV.set(T.hub[0], T.hub[1], T.hub[2]).applyMatrix4(MR);
          MR.setPosition(T.hub[0] - HV.x, T.hub[1] - HV.y, T.hub[2] - HV.z);
          api.setGroup(3 + ti, MR);
        }
        var bu = beam.mat.uniforms;
        bu.uV.value = v; bu.uV2.value = v2; bu.uAmt.value = api.presence * api.presence;
        var sf = ((v - 0.14) / 0.86 - 0.015) / 0.9;
        bu.uFront.value = v > 0.15 && v < 0.995 ? sf : -1;
        flow.mat.uniforms.uTime.value = time;
        flow.mat.uniforms.uAmt.value = api.presence * api.presence;
        // the panel, its words and the line of light
        var py = panelY(u);
        panel.screen.position.y = py; panel.image.position.y = -py;
        panel.screen.visible = panel.image.visible = py > -PANEL.h / 2;
        panel.shared.uLines.value = linesQ(u);
        panel.shared.uResult.value = resultQ(u);
        panel.shared.uTick.value = sm((u - 0.552) / 0.01);
        flow.mat.uniforms.uQ.value = drawQ(u);
        flow.mat.uniforms.uQA.value = sm((riseQ(u) - 0.6) / 0.4);
        // sharp where the story is: the ridge, then the row at "now", then the front of the opening band
        var fs = (v < 0.99 ? clamp(sf, 0, 1) : 1) * 0.8;
        fs += (0.45 - fs) * sm((u - 0.62) / 0.12);
        var fb = band(NOW + (HEND - NOW) * fs);
        var k = sm((u - 0.2) / 0.1);
        FOC[0] = MID[0] + (fb.x - MID[0]) * k; FOC[1] = MID[1] + (fb.y - MID[1]) * k; FOC[2] = MID[2] + (fb.z - MID[2]) * k;
        // then the panel for the third view
        var kq = sm((u - 0.42) / 0.08) * (1 - sm((u - 0.62) / 0.08));
        FOC[0] += (PMID[0] - FOC[0]) * kq; FOC[1] += (PMID[1] - FOC[1]) * kq; FOC[2] += (PMID[2] - FOC[2]) * kq;
        api.setFocus(FOC[0], FOC[1], FOC[2]);
      },
      dispose: function () {
        beam.geo.dispose(); beam.mat.dispose();
        flow.geo.dispose(); flow.mat.dispose();
        solidGeo.dispose(); coreNoImage.dispose();
        panel.geo.dispose(); panel.m0.dispose(); panel.m1.dispose(); panel.tex.dispose();
      }
    };
  }
});
