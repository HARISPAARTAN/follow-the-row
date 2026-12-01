// Scene 5, "The report", four screens.
//   1  A sales dashboard of dark glass hangs over a square of the city, slightly turned. Its parts stand a
//      little in front of the glass at different depths: a headline tile, a slicer of four regions, a bar chart
//      of twelve months, a ring chart, a map-like grid of areas and a line chart with a soft area under it.
//      The row starts as the headline number.
//   2  The slicer's selection moves from "All" to "South": a ring of light runs outwards over the glass from
//      the chip, and every chart regroups as the ring passes it. The row flies to the bar the number stands for.
//   3  The camera pulls back: the dashboard is the middle one of three glass pages standing in a row, one
//      behind the other with depth between them. A finance page (a waterfall and a table of lines) stands
//      behind, a support page (a heat map of days and hours and a queue of rows) in front; both gather out of
//      the dust as the camera leaves the slicer.
//   4  Close on the support page's headline tile: from behind it a plain number card slides out, comes
//      forward and travels across until its number locks beside the tile's number; a short amber line joins
//      the two and a tick lights above it. The row rests on the line. The other pages stand out of focus
//      behind, and their ticks light a moment later as small soft lights in the blur.
//
// What each part of the scene does here:
//   pos / kind      every chart as it reads for the selected region; the other pages and the ticks in place
//   alt / kindAlt   every chart as it reads for all regions; the other pages as dust; the ticks hidden
//                   behind the sales tile
//   delay           on the dashboard the distance from the clicked chip, so the change runs outwards like a
//                   ripple; on the other pages a sweep from their headline tile; on the ticks their turn
//   group           0 glass, frames and the ticks; 1, 5 the bars (near and far from the click), with their old
//                   tops that lift off as faint sparks; 7 the amber bar, which turns cool again from u 0.78;
//                   2 ring, 3 map and line, 4 the other two pages, 6 dust
//   setBlend        the charts from "all regions" to "South" as u passes about 0.33 .. 0.45; group 0 flares up
//                   as the ripple passes on the first half of its range and lights the ticks on the second;
//                   group 4 gathers the two pages at about 0.45 .. 0.55
//   setGroup        the charts grow out of the glass as the light arrives; each group of bars sinks while it
//                   changes, the ring turns a sixth of a circle
//   row / anchors   the amber row; kpi, bars, ring, slicer, pages and match for the page's labels
//   solids          the glass face, the three headline tiles, the slicer and the number card (canvas
//                   screens), their reflections
//   lights          the ring of light, the slicer's amber highlight, a soft glow behind the glass, a sheen,
//                   the amber line between the support number and its check
SHOW.scenes.push({
  id: 'report', order: 5,
  leave: 'burst',
  touch: 1,
  mood: { top: '#04101f', bottom: '#02060d', horizon: '#12406b', cool: '#cfe6ff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var high = ctx.quality !== 'low';
    var n = 0;
    var PI = Math.PI;
    var FONT = '"Segoe UI", system-ui, sans-serif';

    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    // ---------------- the panel: a in metres along it from its left edge, b up from its bottom edge,
    // w out of the glass towards the viewer
    var PW = 34, PH = 19.5, YAW = -12 * PI / 180;
    var RX = Math.cos(YAW), RZ = -Math.sin(YAW), NX = Math.sin(YAW), NZ = Math.cos(YAW);
    var OY = 3;
    var OX = 6 - (PW / 2) * RX, OZ = -8 - (PW / 2) * RZ;
    function P2W(a, b, w, out, o) {
      o = o || 0;
      out[o] = OX + a * RX + w * NX;
      out[o + 1] = OY + b;
      out[o + 2] = OZ + a * RZ + w * NZ;
      return out;
    }
    function P2Wn(a, b, w) { return P2W(a, b, w, [0, 0, 0], 0); }

    // ---------------- layout of the report page
    var KPI = { a0: 0.8, b0: 11.5, a1: 11.0, b1: 18.7, w: 1.15 };
    var SLC = { a0: 12.2, b0: 17.05, a1: 26.1, b1: 18.65, w: 1.55 };
    var TBAR = { a0: 12.2, b0: 8.2, a1: 26.1, b1: 16.35 };
    var TRNG = { a0: 27.1, b0: 8.2, a1: 33.2, b1: 16.35 };
    var THEAT = { a0: 0.8, b0: 0.8, a1: 11.0, b1: 10.7 };
    var TLINE = { a0: 12.2, b0: 0.8, a1: 33.2, b1: 7.4 };

    var CHIPS = ['All', 'North', 'South', 'West'];
    var CHIP_GAP = 0.25, CHIP_W = ((SLC.a1 - SLC.a0) - 0.3 - 3 * CHIP_GAP) / 4, CHIP_H = 1.08;
    function chipA(i) { return SLC.a0 + 0.15 + i * (CHIP_W + CHIP_GAP) + CHIP_W / 2; }
    var CHIP_B = (SLC.b0 + SLC.b1) / 2;
    var PICK = 2;                                    // the chip that is clicked
    var CA = chipA(PICK), CB = CHIP_B;               // where the ripple starts
    var DMAX = 27;
    function rip(a, b) { var da = a - CA, db = b - CB; return cl(Math.sqrt(da * da + db * db) / DMAX); }

    // ---------------- the three pages in a row: offsets in the dashboard's frame, all standing parallel to it
    var PAGES = [
      { da: -6, dw: -18 },                           // finance, behind
      { da: 0, dw: 0 },                              // sales, the dashboard
      { da: 12, dw: 18 }                             // support, in front
    ];

    // ---------------- the ripple: when it runs, and how soft one point's crossing is
    var SOFT = 0.17;
    var R0 = 0.333, R1 = 0.447;
    function ripple(u) { return cl((u - R0) / (R1 - R0)); }
    // group 0 runs the ripple's flare on the first half of its range and the ticks on the second half;
    // its delays are scaled so that the flare stays in step with the charts
    var K0 = 0.5, SOFT0 = K0 * SOFT, D0 = K0 * (1 - SOFT) / (1 - SOFT0);
    var TK0 = 0.62, TK1 = 0.78;
    var TAU = [0.735, 0.722, 0.700];                 // when each page's tick lights: support first
    function tickDelay(t) { return (K0 + (1 - K0) * (t - TK0) / (TK1 - TK0)) / (1 - SOFT0); }
    function blend0(u) { return u <= TK0 ? K0 * ripple(u) : K0 + (1 - K0) * cl((u - TK0) / (TK1 - TK0)); }
    // the other two pages gather out of the dust
    var PF0 = 0.445, PF1 = 0.545;

    // ---------------- example data (invented)
    var revA = [2.9, 2.4, 3.1, 3.6, 4.0, 4.4, 3.8, 3.3, 4.1, 4.5, 4.3, 4.82];
    var revB = [1.42, 1.10, 0.62, 0.85, 1.25, 0.95, 0.70, 1.05, 1.48, 1.30, 0.88, 1.37];
    var MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    var shareA = [0.38, 0.24, 0.17, 0.12, 0.09];
    var shareB = [0.21, 0.33, 0.11, 0.26, 0.09];
    function lineA(t) { return 0.42 + 0.3 * t + 0.11 * Math.sin(t * 10.5 + 0.4) + 0.05 * Math.sin(t * 27 + 1.3); }
    function lineB(t) { return 0.6 - 0.2 * t + 0.17 * Math.sin(t * 7.2 + 2.1) + 0.06 * Math.sin(t * 19 + 1); }
    // tickets of a support desk by weekday and hour (0 is 08:00, 11 is 19:00)
    function heatVal(day, h) {
      var v;
      if (day < 5) v = 0.18 + 0.72 * Math.exp(-(h - 2) * (h - 2) / 3.2) + 0.5 * Math.exp(-(h - 7) * (h - 7) / 4);
      else v = 0.08 + 0.18 * Math.exp(-(h - 4) * (h - 4) / 6);
      if (day === 0) v *= 1.2;
      if (day === 4) v *= 0.8;
      return v;
    }
    // revenue by area on a map-like grid: rows run north to south, columns west to east
    var MAPM = ['....####....', '..#######...', '.#########..', '##########..', '.##########.', '..#########.', '....#####...'];
    function inMap(r, c) { return MAPM[r].charAt(c) === '#'; }
    function isSouth(r, c) { return c > 3 && r > 2; }
    function mapVal(r, c) {
      return 0.2 + 0.3 * R() + 0.75 * Math.exp(-((r - 1.5) * (r - 1.5) + (c - 6) * (c - 6)) / 3) +
        0.6 * Math.exp(-((r - 4.5) * (r - 4.5) + (c - 8) * (c - 8)) / 4) +
        0.5 * Math.exp(-((r - 3) * (r - 3) + (c - 1.5) * (c - 1.5)) / 2.5);
    }

    // ---------------- writing points
    var H3 = [0, 0, 0], A3 = [0, 0, 0], S3 = [0, 0, 0];
    function put(h, a, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = h[0]; pos[i3 + 1] = h[1]; pos[i3 + 2] = h[2];
      alt[i3] = a[0]; alt[i3 + 1] = a[1]; alt[i3 + 2] = a[2];
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    // a still point on the panel
    // (on the glass the delay is the ripple's: a still point flares up for a moment as the ring of light passes)
    function still(a, b, w, k, s, g) { P2W(a, b, w, S3, 0); return put(S3, S3, k, k, s, g, g === 0 ? rip(a, b) * D0 : 0); }
    // a still line on the panel, density in points per metre
    function stillLine(a0, b0, w0, a1, b1, w1, dens, k, s, g) {
      var L = Math.sqrt((a1 - a0) * (a1 - a0) + (b1 - b0) * (b1 - b0) + (w1 - w0) * (w1 - w0));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        still(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, w0 + (w1 - w0) * t, k, s, g);
      }
    }
    function stillRect(r, w, dens, k, s, g, kTop) {
      stillLine(r.a0, r.b0, w, r.a1, r.b0, w, dens, k, s, g);
      stillLine(r.a0, r.b1, w, r.a1, r.b1, w, dens, kTop === undefined ? k : kTop, s, g);
      stillLine(r.a0, r.b0, w, r.a0, r.b1, w, dens, k, s, g);
      stillLine(r.a1, r.b0, w, r.a1, r.b1, w, dens, k, s, g);
    }

    // ================================================================ group 1: the bar chart
    var NB = 12, B_A0 = 12.85, B_PITCH = (25.55 - 12.85) / NB, B_W = 0.62, B_BASE = 9.45, B_MAX = 5.25;
    var B_W0 = 0.28, B_W1 = 0.98;
    var maxA = Math.max.apply(null, revA), maxB = Math.max.apply(null, revB);
    var barHA = [], barHB = [], barD = [];
    var bi;
    for (bi = 0; bi < NB; bi++) {
      barHA.push(B_MAX * revA[bi] / maxA);
      barHB.push(B_MAX * revB[bi] / maxB);
      barD.push(rip(B_A0 + (bi + 0.5) * B_PITCH, B_BASE + 0.5 * (barHA[bi] + barHB[bi])));
    }
    var AMB = NB - 1;                                // the bar the headline number stands for
    // the bars are split into two groups by when the ripple reaches them (near, far), so that each group can
    // sink while its bars change and rise again to their new heights; the amber bar has a group of its own
    // (7): it changes height by its group's matrix and colour by its blend, so it can turn cool again later
    var BAR_G = [1, 5], AMB_G = 7, barG = [], bandLo = [1, 1], bandHi = [0, 0];
    (function bands() {
      var order = [];
      for (var i = 0; i < NB; i++) order.push(i);
      order.sort(function (x, y) { return barD[x] - barD[y]; });
      for (var j = 0; j < NB; j++) {
        var bnd = Math.min(1, Math.floor(j * 2 / NB)), b = order[j];
        barG[b] = bnd;
        bandLo[bnd] = Math.min(bandLo[bnd], barD[b] * (1 - SOFT));
        bandHi[bnd] = Math.max(bandHi[bnd], Math.min(1, barD[b] + 0.055) * (1 - SOFT) + SOFT);
      }
    })();
    function barA(i, ua) { return B_A0 + i * B_PITCH + (B_PITCH - B_W) / 2 + ua * B_W; }
    function barPt(i, ua, t, uw, k, ka, s) {
      var a = barA(i, ua), w = B_W0 + uw * (B_W1 - B_W0);
      P2W(a, B_BASE + t * barHB[i], w, H3, 0);
      if (i === AMB) { put(H3, H3, k, ka, s, AMB_G, barD[i]); return; }
      P2W(a, B_BASE + t * barHA[i], w, A3, 0);
      put(H3, A3, k, ka, s, BAR_G[barG[i]], barD[i]);
    }
    (function bars() {
      for (var i = 0; i < NB; i++) {
        var amber = i === AMB;
        var kE = amber ? 2 : 0, kF = amber ? 2 : 1, kT = amber ? 2 : 3;
        var hMax = Math.max(barHA[i], barHB[i]);
        var e, j, m, t;
        // four upright edges, the front ones brighter
        for (e = 0; e < 4; e++) {
          var ua = e & 1, uw = e >> 1;
          m = Math.round(hMax * (uw ? 150 : 90) * Q) + 3;
          for (j = 0; j < m; j++) { t = (j + R()) / m; barPt(i, ua, t, uw, kE, uw ? 0 : 1, uw ? 0.95 : 0.7); }
        }
        // the top: a bright rim and a lit cap
        var rimM = Math.round(B_W * 190 * Q) + 3, depM = Math.round((B_W1 - B_W0) * 190 * Q) + 3;
        for (j = 0; j < rimM; j++) { t = (j + R()) / rimM; barPt(i, t, 1, 1, kT, 3, 1.0); barPt(i, t, 1, 0, kE, 0, 0.8); }
        for (j = 0; j < depM; j++) { t = (j + R()) / depM; barPt(i, 0, 1, t, kE, 0, 0.85); barPt(i, 1, 1, t, kE, 0, 0.85); }
        m = Math.round(420 * Q) + 4;
        for (j = 0; j < m; j++) barPt(i, R(), 1, R(), kE, 0, 0.42);
        // the foot, dim
        for (j = 0; j < rimM; j++) { t = (j + R()) / rimM; barPt(i, t, 0, 1, 1, 1, 0.6); barPt(i, t, 0, 0, 1, 1, 0.5); }
        // the front face: a sparse glow, denser towards the top
        m = Math.round(hMax * 300 * Q) + 4;
        for (j = 0; j < m * 0.55; j++) barPt(i, 0.06 + 0.88 * R(), Math.pow(R(), 0.6), 1, kF, 1, 0.38);
        // the side face that the camera sees from the right
        m = Math.round(hMax * 90 * Q) + 2;
        for (j = 0; j < m; j++) barPt(i, 1, Math.pow(R(), 0.7), R(), 1, 1, 0.34);
      }
    })();

    // ================================================================ group 2: the ring chart
    var RC_A = 30.15, RC_B = 11.85, RO = 2.5, RI = 1.58, RW0 = 0.32, RW1 = 0.88;
    var stA = [0], stB = [0];
    for (var si = 0; si < 5; si++) { stA.push(stA[si] + shareA[si]); stB.push(stB[si] + shareB[si]); }
    var RGAP = 0.012;
    var segEdgeK = [3, 0, 0, 0, 0], segFillK = [0, 0, 1, 0, 1];
    var segEdgeS = [1.0, 0.9, 0.75, 0.8, 0.6], segFill = [1.5, 0.9, 0.7, 0.6, 0.35];
    var ringDlo = 1, ringDhi = 0;
    function ringAng(st, sh, j, t) { return PI / 2 - 2 * PI * (st[j] + RGAP / 2 + t * (sh[j] - RGAP)); }
    function ringPt(j, t, rho, uw, k, ka, s) {
      var aA = ringAng(stA, shareA, j, t), aB = ringAng(stB, shareB, j, t);
      var w = RW0 + uw * (RW1 - RW0);
      var ha = RC_A + rho * Math.cos(aB), hb = RC_B + rho * Math.sin(aB);
      var la = RC_A + rho * Math.cos(aA), lb = RC_B + rho * Math.sin(aA);
      P2W(ha, hb, w, H3, 0); P2W(la, lb, w, A3, 0);
      var dr = rip((ha + la) / 2, (hb + lb) / 2);
      if (dr < ringDlo) ringDlo = dr; if (dr > ringDhi) ringDhi = dr;
      put(H3, A3, k, ka, s, 2, dr);
    }
    (function ring() {
      for (var j = 0; j < 5; j++) {
        var arcO = 2 * PI * RO * Math.max(shareA[j], shareB[j]), arcI = 2 * PI * RI * Math.max(shareA[j], shareB[j]);
        var kE = segEdgeK[j], sE = segEdgeS[j], kF = segFillK[j];
        var m, i, t;
        m = Math.round(arcO * 190 * Q) + 4;
        for (i = 0; i < m; i++) { t = (i + R()) / m; ringPt(j, t, RO, 1, kE, kE, sE); ringPt(j, t, RO, 0, 0, 0, sE * 0.7); }
        m = Math.round(arcI * 170 * Q) + 4;
        for (i = 0; i < m; i++) { t = (i + R()) / m; ringPt(j, t, RI, 1, kE, kE, sE * 0.9); ringPt(j, t, RI, 0, 1, 1, sE * 0.6); }
        // the two ends of the segment
        m = Math.round((RO - RI) * 170 * Q) + 3;
        for (i = 0; i < m; i++) {
          var rr = RI + (RO - RI) * (i + R()) / m;
          ringPt(j, 0, rr, 1, kE, kE, sE * 0.85); ringPt(j, 1, rr, 1, kE, kE, sE * 0.85);
          ringPt(j, 0, rr, R(), 1, 1, 0.5); ringPt(j, 1, rr, R(), 1, 1, 0.5);
        }
        // the front face
        var area = PI * (RO * RO - RI * RI) * Math.max(shareA[j], shareB[j]);
        m = Math.round(area * 520 * segFill[j] * Q) + 4;
        for (i = 0; i < m; i++) ringPt(j, R(), RI + (RO - RI) * Math.sqrt(R()), 1, kF, kF, 0.42);
      }
    })();

    // ================================================================ group 3: the map of areas
    // Each cell of the map stands out of the glass by its level. For all regions every area shows its revenue;
    // for "South" the southern areas light up and the others sink flat and dim.
    var HC = 12, HR = 7, H_A0 = 2.5, H_PA = 0.695, H_BT = 8.3, H_PB = 0.94, H_CW = 0.54, H_CH = 0.7;
    var heatA = [], heatB = [];
    (function levels() {
      for (var r = 0; r < HR; r++) {
        for (var c = 0; c < HC; c++) {
          var la = Math.max(0, Math.min(3, Math.floor(mapVal(r, c) * 4)));
          heatA.push(la);
          heatB.push(isSouth(r, c) ? Math.min(3, la + 1) : 0);
        }
      }
    })();
    function heatW(l) { return 0.16 + 0.34 * l; }
    var litShare = [0.08, 0.38, 0.7, 1.0];
    function heatK(l, r) { if (r >= litShare[l]) return 1; return l === 0 ? 1 : 0; }
    (function heat() {
      var dens = 130;
      for (var r = 0; r < HR; r++) {
        for (var c = 0; c < HC; c++) {
          if (!inMap(r, c)) continue;
          var idx = r * HC + c, la = heatA[idx], lb = heatB[idx];
          var ca = H_A0 + (c + 0.5) * H_PA, cb = H_BT - (r + 0.5) * H_PB;
          var d = rip(ca, cb);
          var hw = H_CW / 2, hh = H_CH / 2;
          var per = 2 * (H_CW + H_CH), m = Math.round(per * dens * Q) + 4, i, t, a, b, q;
          for (i = 0; i < m; i++) {
            t = (i + R()) / m * per;
            if (t < H_CW) { a = -hw + t; b = -hh; }
            else if (t < 2 * H_CW) { a = -hw + t - H_CW; b = hh; }
            else if (t < 2 * H_CW + H_CH) { a = -hw; b = -hh + t - 2 * H_CW; }
            else { a = hw; b = -hh + t - 2 * H_CW - H_CH; }
            q = R();
            P2W(ca + a, cb + b, heatW(lb), H3, 0); P2W(ca + a, cb + b, heatW(la), A3, 0);
            put(H3, A3, lb === 0 ? 1 : lb === 3 ? 3 : 0, la === 0 ? 1 : la === 3 ? 3 : 0, lb === 3 || la === 3 ? 0.75 : 0.62, 3, d);
          }
          m = Math.round(H_CW * H_CH * 650 * Q) + 3;
          for (i = 0; i < m; i++) {
            a = (R() - 0.5) * H_CW * 0.9; b = (R() - 0.5) * H_CH * 0.9; q = R();
            P2W(ca + a, cb + b, heatW(lb), H3, 0); P2W(ca + a, cb + b, heatW(la), A3, 0);
            put(H3, A3, heatK(lb, q), heatK(la, q), 0.42, 3, d);
          }
        }
      }
    })();

    // ================================================================ group 3 too: the line chart with its area
    var L_A0 = 12.95, L_A1 = 32.55, L_BASE = 1.55, L_H = 4.1, L_W = 0.62;
    function lineB2(t) { return L_BASE + L_H * lineB(t); }
    function lineA2(t) { return L_BASE + L_H * lineA(t); }
    (function line() {
      var len = (L_A1 - L_A0) * 1.15;
      var m = Math.round(len * 420 * Q) + 8, i, t, a, d, q;
      for (i = 0; i < m; i++) {
        t = (i + R()) / m; a = L_A0 + (L_A1 - L_A0) * t;
        var off = (R() - 0.5) * 0.07, wo = (R() - 0.5) * 0.06;
        d = rip(a, (lineA2(t) + lineB2(t)) / 2);
        P2W(a, lineB2(t) + off, L_W + wo, H3, 0); P2W(a, lineA2(t) + off, L_W + wo, A3, 0);
        put(H3, A3, 0, 0, 0.95, 3, d);
      }
      // the data points: small white-hot dots, one per week
      for (var wk = 0; wk < 26; wk++) {
        t = wk / 25; a = L_A0 + (L_A1 - L_A0) * t;
        d = rip(a, (lineA2(t) + lineB2(t)) / 2);
        var dm = Math.round(60 * Q) + 3;
        for (i = 0; i < dm; i++) {
          var ang = R() * 2 * PI, rr = 0.11 * Math.sqrt(R());
          P2W(a + Math.cos(ang) * rr, lineB2(t) + Math.sin(ang) * rr, L_W + 0.04, H3, 0);
          P2W(a + Math.cos(ang) * rr, lineA2(t) + Math.sin(ang) * rr, L_W + 0.04, A3, 0);
          put(H3, A3, 3, 3, 0.55, 3, d);
        }
      }
      // the soft area under the line, densest just under it
      m = Math.round((L_A1 - L_A0) * 3 * 190 * Q) + 8;
      for (i = 0; i < m; i++) {
        t = R(); a = L_A0 + (L_A1 - L_A0) * t; q = Math.pow(R(), 0.55);
        d = rip(a, (lineA2(t) + lineB2(t)) / 2);
        var w = L_W - 0.1 - (1 - q) * 0.25;
        P2W(a, L_BASE + q * (lineB2(t) - L_BASE), w, H3, 0);
        P2W(a, L_BASE + q * (lineA2(t) - L_BASE), w, A3, 0);
        var near = q > 0.95 && R() < 0.5;
        put(H3, A3, near ? 0 : 1, near ? 0 : 1, near ? 0.45 : 0.4 + 0.2 * R(), 3, d);
      }
    })();

    // ================================================================ the old tops of the bars (in the bars' groups)
    // Each bar's old top sits on the bar before the click; when the bar changes it lifts off as faint sparks.
    (function oldTops() {
      for (var i = 0; i < NB; i++) {
        var m = Math.round(330 * Q) + 4;
        for (var j = 0; j < m; j++) {
          var ua = R(), uw = R() < 0.5 ? 1 : R();
          var a = barA(i, ua), w = B_W0 + uw * (B_W1 - B_W0);
          P2W(a, B_BASE + barHA[i], w, A3, 0);
          var up = 1.2 + 6.5 * Math.pow(R(), 1.8);
          P2W(a + (R() - 0.5) * 1.6, B_BASE + Math.max(barHA[i], barHB[i]) + up, w + (R() - 0.2) * 1.6, H3, 0);
          put(H3, A3, R() < 0.3 ? 0 : 1, uw > 0.99 ? 3 : 0, 0.3 + 0.4 * R(), BAR_G[barG[i]], Math.min(1, barD[i] + 0.015 + 0.04 * R()));
        }
      }
    })();

    // ================================================================ group 0: the glass, its frames, the raised tiles
    (function glass() {
      // the bright rim of the glass, the top edge white-hot, and a dim back edge that gives it thickness
      stillLine(0, PH, 0.06, PW, PH, 0.06, 130, 3, 0.75, 0);
      stillLine(0, 0, 0.06, PW, 0, 0.06, 170, 0, 0.8, 0);
      stillLine(0, 0, 0.06, 0, PH, 0.06, 180, 0, 0.8, 0);
      stillLine(PW, 0, 0.06, PW, PH, 0.06, 180, 0, 0.8, 0);
      stillRect({ a0: 0, b0: 0, a1: PW, b1: PH }, -0.3, 45, 1, 0.6, 0);
      // faint frames of the chart tiles on the glass
      stillRect(TBAR, 0.05, 40, 1, 0.5, 0);
      stillRect(TRNG, 0.05, 40, 1, 0.5, 0);
      stillRect(THEAT, 0.05, 40, 1, 0.5, 0);
      stillRect(TLINE, 0.05, 40, 1, 0.5, 0);
      // the headline tile and the slicer stand in front of the glass on short posts
      var e = 0.02;
      stillRect({ a0: KPI.a0 - e, b0: KPI.b0 - e, a1: KPI.a1 + e, b1: KPI.b1 + e }, KPI.w + 0.02, 140, 0, 0.8, 0);
      stillRect({ a0: SLC.a0 - e, b0: SLC.b0 - e, a1: SLC.a1 + e, b1: SLC.b1 + e }, SLC.w + 0.02, 110, 0, 0.7, 0);
      var posts = [[KPI.a0 + 0.4, KPI.b0 + 0.4, KPI.w], [KPI.a1 - 0.4, KPI.b0 + 0.4, KPI.w], [KPI.a0 + 0.4, KPI.b1 - 0.4, KPI.w], [KPI.a1 - 0.4, KPI.b1 - 0.4, KPI.w],
        [SLC.a0 + 0.4, CHIP_B, SLC.w], [SLC.a1 - 0.4, CHIP_B, SLC.w]];
      for (var p = 0; p < posts.length; p++) stillLine(posts[p][0], posts[p][1], 0.04, posts[p][0], posts[p][1], posts[p][2] - 0.08, 80, 1, 0.5, 0);
      // the base lines of the bar chart and the line chart
      stillLine(TBAR.a0 + 0.5, B_BASE, 0.12, TBAR.a1 - 0.5, B_BASE, 0.12, 90, 1, 0.55, 0);
      stillLine(L_A0, L_BASE, 0.12, L_A1, L_BASE, 0.12, 90, 1, 0.55, 0);
      // a fine sparkle on the glass
      var m = Math.round(3600 * Q);
      for (var i = 0; i < m; i++) still(R() * PW, R() * PH, 0.04 + 0.08 * R(), 1, 0.22 + 0.2 * R(), 0);
      // two thin wires the glass hangs from
      for (var c = 0; c < 2; c++) {
        var ac = c ? PW - 3 : 3, m2 = Math.round((44 - OY - PH) * 30 * Q) + 2;
        for (var j = 0; j < m2; j++) { var bb = PH + (44 - OY - PH) * (j + R()) / m2; still(ac, bb, -0.1, 1, 0.42, 0); }
      }
    })();

    // ================================================================ camera rests
    var CENTRE = P2Wn(PW / 2, PH / 2, 0.5);
    var BARS_C = P2Wn((TBAR.a0 + TBAR.a1) / 2, 13.2, 0.6);
    var rests = [
      // 1 the dashboard at an angle
      { u: 0.15, pos: P2Wn(-9, 3, 40), look: P2Wn(5, 8.8, 0), tall: P2Wn(14, 3, 0), fov: 42, blur: 17 },
      // 2 the slicer, the bars and the ring as the selection changes
      { u: 0.36, pos: P2Wn(31, 9.0, 34), look: P2Wn(17.8, 12.6, 0.6), tall: P2Wn(12.0, 8.5, 0.6), fov: 40, blur: 16 },
      // 3 back and to the side: the three pages in a row
      { u: 0.57, pos: P2Wn(-40, 16, 60), look: P2Wn(5.5, 9, -4), tall: P2Wn(14, 10, 0), fov: 42, blur: 8 },
      // 4 close on the support page's headline tile and its check, the other pages out of focus behind
      { u: 0.77, pos: P2Wn(14, 16, 45), look: P2Wn(14, 15, 19), tall: P2Wn(17.6, 14.5, 19), fov: 34, blur: 30 }
    ];
    // a place in the loose dust around the scene, away from the cameras
    function dustAt(out) {
      for (;;) {
        out[0] = -88 + R() * 176; out[1] = 0.3 + Math.pow(R(), 1.6) * 32; out[2] = -75 + R() * 125;
        var near = false;
        for (var ri = 0; ri < rests.length; ri++) {
          var dx = out[0] - rests[ri].pos[0], dy = out[1] - rests[ri].pos[1], dz = out[2] - rests[ri].pos[2];
          if (dx * dx + dy * dy + dz * dz < 100) { near = true; break; }
        }
        if (!near) return out;
      }
    }

    // ================================================================ group 4: the finance and the support page
    // Both pages have the dashboard's size and stand parallel to it, with a headline tile at the top left (a
    // canvas screen) and their own charts made of points. Each point waits in the dust and gathers into its
    // page in a sweep that starts at the headline tile.
    var pg = null;
    function sweep(a, b) { return cl(0.82 * (0.62 * a / PW + 0.38 * (PH - b) / PH) + 0.18 * R()); }
    function sp(a, b, w, k, s) {
      P2W(a + pg.da, b, w + pg.dw, H3, 0);
      dustAt(A3);
      put(H3, A3, k, 1, s, 4, sweep(a, b));
    }
    function spLine(a0, b0, w0, a1, b1, w1, dens, k, s) {
      var L = Math.sqrt((a1 - a0) * (a1 - a0) + (b1 - b0) * (b1 - b0) + (w1 - w0) * (w1 - w0));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        sp(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, w0 + (w1 - w0) * t, k, s);
      }
    }
    function spRect(a0, b0, a1, b1, w, dens, k, s, kTop) {
      spLine(a0, b0, w, a1, b0, w, dens, k, s);
      spLine(a0, b1, w, a1, b1, w, dens, kTop === undefined ? k : kTop, s);
      spLine(a0, b0, w, a0, b1, w, dens, k, s);
      spLine(a1, b0, w, a1, b1, w, dens, k, s);
    }
    // an upright box between b0 and b1 standing out of the glass from w0 to w1: edges, rims and a sparse face
    function spBox(a0, a1, b0, b1, w0, w1, kE, kTop, kFace, faceDens) {
      var h = b1 - b0, e, j, m, t;
      for (e = 0; e < 4; e++) {
        var aa = e & 1 ? a1 : a0, ww = e >> 1 ? w1 : w0;
        m = Math.round(h * (e >> 1 ? 65 : 25) * Q) + 2;
        for (j = 0; j < m; j++) { t = (j + R()) / m; sp(aa, b0 + h * t, ww, e >> 1 ? kE : 1, e >> 1 ? 0.9 : 0.65); }
      }
      spLine(a0, b1, w1, a1, b1, w1, 105, kTop, 1.0);
      spLine(a0, b1, w0, a1, b1, w0, 55, kE, 0.75);
      spLine(a0, b0, w1, a1, b0, w1, 80, kE === 1 ? 0 : 1, 0.7);
      spLine(a0, b1, w0, a0, b1, w1, 90, kE, 0.8); spLine(a1, b1, w0, a1, b1, w1, 90, kE, 0.8);
      m = Math.round((a1 - a0) * h * faceDens * Q) + 2;
      for (j = 0; j < m; j++) sp(a0 + (a1 - a0) * (0.05 + 0.9 * R()), b0 + h * Math.pow(R(), 0.7), w1, kFace, 0.36);
    }
    // what both pages share: the glass rim, its back edge, a fine sparkle, the wires, the headline tile's frame
    function sideGlass() {
      spLine(0, PH, 0.06, PW, PH, 0.06, 75, 3, 0.85);
      spLine(0, 0, 0.06, PW, 0, 0.06, 65, 0, 0.9);
      spLine(0, 0, 0.06, 0, PH, 0.06, 70, 0, 0.9);
      spLine(PW, 0, 0.06, PW, PH, 0.06, 70, 0, 0.9);
      spRect(0, 0, PW, PH, -0.3, 14, 1, 0.65);
      var m = Math.round(1100 * Q), i;
      for (i = 0; i < m; i++) sp(R() * PW, R() * PH, 0.04 + 0.08 * R(), 1, 0.22 + 0.2 * R());
      for (var c = 0; c < 2; c++) spLine(c ? PW - 3 : 3, PH, -0.1, c ? PW - 3 : 3, 44 - OY, -0.1, 16, 1, 0.45);
      var e = 0.02;
      spRect(KPI.a0 - e, KPI.b0 - e, KPI.a1 + e, KPI.b1 + e, KPI.w + 0.02, 75, 0, 0.85);
      var posts = [[KPI.a0 + 0.4, KPI.b0 + 0.4], [KPI.a1 - 0.4, KPI.b0 + 0.4], [KPI.a0 + 0.4, KPI.b1 - 0.4], [KPI.a1 - 0.4, KPI.b1 - 0.4]];
      for (i = 0; i < 4; i++) spLine(posts[i][0], posts[i][1], 0.04, posts[i][0], posts[i][1], KPI.w - 0.08, 70, 1, 0.5);
    }
    // a line of "text" in a table: a short dash of points
    function spText(a0, a1, b, k, s) { spLine(a0, b, 0.14, a1, b, 0.14, 60, k, s); }

    // ---------------- the finance page: a waterfall of rising and falling steps, a table of lines
    pg = PAGES[0];
    (function finance() {
      sideGlass();
      // the waterfall across the bottom
      var FT = { a0: 0.8, b0: 0.8, a1: 33.2, b1: 10.6 };
      spRect(FT.a0, FT.b0, FT.a1, FT.b1, 0.05, 14, 1, 0.55);
      var steps = [4.2, 1.1, 0.7, -0.9, 0.5, -1.4, -0.6, 0.9, -0.8, 0.4, -0.3];
      var NW = steps.length + 1, pitch = (FT.a1 - FT.a0 - 1.4) / NW, bw = 1.55, base = 1.7, sc = 8.0 / 6.0;
      spLine(FT.a0 + 0.5, base, 0.12, FT.a1 - 0.5, base, 0.12, 50, 1, 0.6);
      var run = 0, i, lo, hi, a0;
      for (i = 0; i < NW; i++) {
        a0 = FT.a0 + 0.7 + i * pitch + (pitch - bw) / 2;
        var total = i === 0 || i === NW - 1, d = i < steps.length ? steps[i] : 0;
        if (total) { lo = 0; hi = i === 0 ? steps[0] : run; }
        else { lo = Math.min(run, run + d); hi = Math.max(run, run + d); }
        var up = total || d > 0;
        spBox(a0, a0 + bw, base + lo * sc, base + hi * sc, 0.28, 0.9, up ? 0 : 1, up ? 3 : 0, 1, total ? 80 : up ? 50 : 25);
        if (i === 0) run = steps[0]; else if (!total) run += d;
        // a dotted line from this step's end to the next step
        if (i < NW - 1) {
          var lvl = base + run * sc, aN = a0 + pitch;
          for (var q = 0; q < 10; q++) sp(a0 + bw + (aN - a0 - bw) * (q + 0.5) / 10, lvl, 0.9, 1, 0.45);
        }
      }
      // the table of lines at the top right: a header, seven rows and a total
      var TT = { a0: 12.2, b0: 11.4, a1: 33.2, b1: 18.6 };
      spRect(TT.a0, TT.b0, TT.a1, TT.b1, 0.05, 20, 1, 0.5);
      var cols = [23.0, 27.6, 32.6], r, c, len;
      spText(12.8, 15.6, 17.9, 0, 0.55);
      for (c = 0; c < 3; c++) spText(cols[c] - 1.6, cols[c], 17.9, 0, 0.55);
      spLine(12.6, 17.45, 0.1, 32.8, 17.45, 0.1, 60, 0, 0.5);
      for (r = 0; r < 7; r++) {
        var bb = 16.85 - r * 0.78, last = r === 6;
        if (last) spLine(12.6, bb + 0.4, 0.1, 32.8, bb + 0.4, 0.1, 70, 0, 0.55);
        else spLine(12.6, bb - 0.39, 0.08, 32.8, bb - 0.39, 0.08, 14, 1, 0.45);
        len = last ? 1.8 : 1.6 + 2.6 * R();
        spText(12.8, 12.8 + len, bb, last ? 3 : 0, last ? 0.6 : 0.5);
        for (c = 0; c < 3; c++) { len = 0.9 + 0.9 * R(); spText(cols[c] - len, cols[c], bb, last ? 3 : c === 2 ? 0 : 1, last ? 0.6 : 0.48); }
      }
    })();

    // ---------------- the support page: a heat map of days and hours, a queue of rows
    pg = PAGES[2];
    (function support() {
      sideGlass();
      // the heat map at the top right
      var HT = { a0: 12.2, b0: 8.6, a1: 33.2, b1: 18.6 };
      spRect(HT.a0, HT.b0, HT.a1, HT.b1, 0.05, 20, 1, 0.5);
      var cw = 1.3, ch = 1.0, pa = 1.66, pb = 1.27, ca0 = 13.45, cb0 = 17.75;
      for (var r = 0; r < 7; r++) {
        for (var c = 0; c < 12; c++) {
          var l = Math.max(0, Math.min(3, Math.floor((heatVal(r, c) + (R() - 0.5) * 0.12) * 4)));
          var ca = ca0 + c * pa, cb = cb0 - r * pb, w = heatW(l);
          var kE = l === 0 ? 1 : l === 3 ? 3 : 0;
          spRect(ca - cw / 2, cb - ch / 2, ca + cw / 2, cb + ch / 2, w, 32, kE, l === 3 ? 0.75 : 0.6);
          var m = Math.round(cw * ch * 60 * Q) + 2;
          for (var i = 0; i < m; i++) { var q = R(); sp(ca + (R() - 0.5) * cw * 0.9, cb + (R() - 0.5) * ch * 0.9, w, heatK(l, q), 0.42); }
        }
      }
      // a split bar of ticket states under the headline tile
      var segs = [0.55, 0.3, 0.15], sa = 1.3, sk = [0, 1, 1];
      for (var s = 0; s < 3; s++) {
        var sw = 9.2 * segs[s];
        spRect(sa, 9.4, sa + sw - 0.12, 10.1, 0.35, 90, sk[s], 0.6);
        var mm = Math.round(sw * 0.7 * 90 * Q) + 2;
        for (var j = 0; j < mm; j++) sp(sa + (sw - 0.12) * R(), 9.4 + 0.7 * R(), 0.35, s === 0 ? 0 : 1, 0.36);
        sa += sw;
      }
      // the queue across the bottom: five tickets, the newest in front
      var QT = { a0: 0.8, b0: 0.8, a1: 33.2, b1: 7.9 };
      spRect(QT.a0, QT.b0, QT.a1, QT.b1, 0.05, 20, 1, 0.5);
      for (var t = 0; t < 5; t++) {
        var cb2 = 7.05 - t * 1.36, w2 = t === 0 ? 0.6 : 0.3, kq = t === 0 ? 0 : 1;
        spRect(1.3, cb2 - 0.5, 32.7, cb2 + 0.5, w2, t === 0 ? 40 : 18, kq, 0.65);
        var dm = Math.round(110 * Q) + 6;
        for (var d = 0; d < dm; d++) {
          var an = R() * 2 * PI, rr = 0.2 * Math.sqrt(R());
          sp(2.1 + Math.cos(an) * rr, cb2 + Math.sin(an) * rr, w2 + 0.03, t === 0 ? 3 : 0, 0.55);
        }
        spText(3.0, 3.0 + 4 + 5 * R(), cb2 + 0.12, t === 0 ? 3 : 0, 0.5);
        spText(3.0, 3.0 + 2 + 3 * R(), cb2 - 0.22, 1, 0.42);
        spText(17.0, 17.0 + 2.5 + 3 * R(), cb2, 1, 0.45);
        spRect(28.6, cb2 - 0.27, 31.9, cb2 + 0.27, w2 + 0.03, 40, t < 2 ? 0 : 1, 0.6);
      }
    })();

    // ================================================================ the headline numbers and their checks
    // Where each tile's big number ends and sits: the number cards and the ticks are placed against it.
    var mg = document.createElement('canvas').getContext('2d');
    mg.font = '600 185px ' + FONT;
    function numEndOf(text) { return 0.55 + mg.measureText(text).width / 100 - 0.06; }
    var BIG = ['€ 0.86 M', '€ 1.37 M', '1,284'];
    var NUM_END = [], NUM_MID = [];
    for (var ni = 0; ni < 3; ni++) {
      NUM_END.push(KPI.a0 + numEndOf(BIG[ni]));
      NUM_MID.push(KPI.b1 - (ni === 1 ? 3.55 : 3.75) + 0.65);
    }
    // the support page's check: its card locks beside the number, a short amber line between the two
    var CARD_W = 5.6, CARD_H = 3.0, CARD_PAD = 0.35, CARD_BASE = 2.55;
    var LOCK_L = NUM_END[2] + 1.3;
    var LINE_A0 = NUM_END[2] + 0.15, LINE_A1 = LOCK_L + CARD_PAD - 0.15, LINE_W = KPI.w + 0.45;

    // ================================================================ the ticks (group 0)
    // A tick for each page: on the support page above the amber line, on the sales tile right of the number,
    // on the finance page above its tile.
    // Until its turn every tick waits hidden behind the sales tile; then it lights and moves into place.
    // (the finance tick stands higher, so that it shows above the dashboard from the support page)
    var TICK_POS = [[(KPI.a0 + KPI.a1) / 2 + 0.6, KPI.b1 + 2.7], [NUM_END[1] + 0.8, NUM_MID[1] + 0.35],
      [(LINE_A0 + LOCK_L) / 2, NUM_MID[2] + 1.05]];
    var TICK_W = KPI.w + 0.3;
    var TKP = [[-0.46, 0.0], [-0.12, -0.34], [0.5, 0.38]];
    (function ticks() {
      for (var j = 0; j < 3; j++) {
        var p = PAGES[j], d = tickDelay(TAU[j]);
        for (var s = 0; s < 2; s++) {
          var x0 = TKP[s][0], y0 = TKP[s][1], x1 = TKP[s + 1][0], y1 = TKP[s + 1][1];
          var m = Math.round(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) * 800 * Q) + 14;
          for (var i = 0; i < m; i++) {
            var t = (i + R()) / m;
            P2W(TICK_POS[j][0] + p.da + x0 + (x1 - x0) * t + (R() - 0.5) * 0.06, TICK_POS[j][1] + y0 + (y1 - y0) * t + (R() - 0.5) * 0.06,
              TICK_W + p.dw + (R() - 0.5) * 0.04, H3, 0);
            P2W((KPI.a0 + KPI.a1) / 2 + (R() - 0.5) * 1.6, 15.1 + (R() - 0.5) * 1.6, KPI.w - 0.55, A3, 0);
            put(H3, A3, 3, 1, 0.8 + 0.3 * R(), 0, d);
          }
        }
      }
    })();

    // ================================================================ group 6: dust, loose in the air, and what is left over
    while (n < N) {
      dustAt(S3);
      var br = R() < 0.04;
      put(S3, S3, br ? 0 : 1, br ? 0 : 1, br ? 0.55 : 0.35 + 0.5 * R(), 6, 0);
    }

    // ================================================================ canvas screens
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function rrect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    }
    function texOf(c) {
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    }
    function pill(g, x, y, text, px) {
      g.font = '600 ' + px + 'px ' + FONT;
      var tw = g.measureText(text).width, h = px * 1.75, w = tw + px * 1.5;
      rrect(g, x - w, y, w, h, h / 2);
      // in the canvas's cool blue: amber belongs to the row alone
      g.fillStyle = 'rgba(140,203,255,0.08)'; g.fill();
      g.lineWidth = Math.max(2, px * 0.08); g.strokeStyle = '#8CCBFF'; g.stroke();
      g.fillStyle = '#8CCBFF'; g.textBaseline = 'middle'; g.fillText(text, x - w + px * 0.75, y + h / 2 + px * 0.04);
      g.textBaseline = 'alphabetic';
    }

    // the glass face: dark glass, tile backs, titles, axis labels
    var FW = high ? 3072 : 1536, FH = Math.round(FW * PH / PW), SC = FW / PW;
    function X(a) { return a * SC; }
    function Y(b) { return (PH - b) * SC; }
    var faceCv = canvas(FW, FH);
    (function drawFace() {
      var g = faceCv.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, FH);
      bg.addColorStop(0, '#0c1a2a'); bg.addColorStop(1, '#050b13');
      g.fillStyle = bg; g.fillRect(0, 0, FW, FH);
      var gl = g.createRadialGradient(X(8), Y(PH + 2), 0, X(8), Y(PH + 2), X(26));
      gl.addColorStop(0, 'rgba(120,190,255,0.10)'); gl.addColorStop(1, 'rgba(120,190,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, FW, FH);
      function tile(r, title) {
        rrect(g, X(r.a0), Y(r.b1), X(r.a1 - r.a0), (r.b1 - r.b0) * SC, 0.28 * SC);
        g.fillStyle = 'rgba(16,34,54,0.62)'; g.fill();
        g.lineWidth = 0.035 * SC; g.strokeStyle = 'rgba(140,200,255,0.16)'; g.stroke();
        if (title) {
          g.fillStyle = '#B9CADB'; g.font = '600 ' + Math.round(0.4 * SC) + 'px ' + FONT;
          g.fillText(title, X(r.a0 + 0.5), Y(r.b1 - 0.75));
        }
      }
      // the raised tiles cast a soft shadow on the glass
      function shadow(r) {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 0.6 * SC; g.shadowOffsetY = 0.15 * SC;
        rrect(g, X(r.a0), Y(r.b1), X(r.a1 - r.a0), (r.b1 - r.b0) * SC, 0.2 * SC);
        g.fillStyle = 'rgba(3,7,12,0.9)'; g.fill();
        g.restore();
      }
      shadow(KPI); shadow(SLC);
      tile(TBAR, 'Revenue by month');
      tile(TRNG, 'Share by channel');
      tile(THEAT, 'Revenue by area');
      tile(TLINE, 'Orders per week');
      var i, small = Math.round(0.3 * SC);
      // the bar chart: grid and months
      g.strokeStyle = 'rgba(150,200,240,0.10)'; g.lineWidth = 0.025 * SC;
      for (i = 1; i <= 4; i++) { var gy = Y(B_BASE + B_MAX * i / 4); g.beginPath(); g.moveTo(X(TBAR.a0 + 0.5), gy); g.lineTo(X(TBAR.a1 - 0.5), gy); g.stroke(); }
      g.fillStyle = '#7F93A8'; g.font = '500 ' + small + 'px ' + FONT; g.textAlign = 'center';
      for (i = 0; i < NB; i++) g.fillText(MONTHS[i], X(barA(i, 0.5)), Y(B_BASE - 0.55));
      // the map: the names of its regions in the free corners
      g.textAlign = 'left';
      g.fillText('West', X(2.6), Y(7.65)); g.fillText('North', X(8.3), Y(7.65)); g.fillText('South', X(9.0), Y(2.05));
      g.textAlign = 'center';
      // the line chart: grid and a few weeks
      g.strokeStyle = 'rgba(150,200,240,0.08)';
      for (i = 1; i <= 3; i++) { var ly = Y(L_BASE + L_H * i / 3); g.beginPath(); g.moveTo(X(L_A0), ly); g.lineTo(X(L_A1), ly); g.stroke(); }
      for (i = 0; i < 26; i += 5) g.fillText('W' + (i + 1), X(L_A0 + (L_A1 - L_A0) * i / 25), Y(L_BASE - 0.45));
      g.textAlign = 'left';
      // the ring chart: a legend of channels
      var chan = ['Online', 'Retail', 'Partner', 'Field', 'Other'];
      g.font = '500 ' + Math.round(0.24 * SC) + 'px ' + FONT;
      for (i = 0; i < 5; i++) {
        var lx = X(TRNG.a0 + 0.5 + (i % 3) * 1.85), lyy = Y(TRNG.b0 + 0.95 - Math.floor(i / 3) * 0.42);
        g.fillStyle = i === 0 ? '#EAF4FF' : i === 2 || i === 4 ? '#5D7389' : '#A9C4DE';
        g.beginPath(); g.arc(lx + 0.08 * SC, lyy - 0.08 * SC, 0.07 * SC, 0, 2 * PI); g.fill();
        g.fillStyle = '#7F93A8'; g.fillText(chan[i], lx + 0.22 * SC, lyy);
      }
      // the page's own title and the example tag
      g.fillStyle = '#DCE8F3'; g.font = '600 ' + Math.round(1.0 * SC) + 'px ' + FONT;
      g.fillText('Sales', X(28.1), Y(17.0));
      pill(g, X(33.2), Y(19.12), 'example data', Math.round(0.26 * SC));
    })();

    // the headline tile, before and after the click
    var KW = high ? 2048 : 1024, KH = Math.round(KW * (KPI.b1 - KPI.b0) / (KPI.a1 - KPI.a0)), KS = KW / (KPI.a1 - KPI.a0);
    var numEnd = 0, numMid = 0;
    function drawKpi(region, big, delta, margin, open) {
      var c = canvas(KW, KH), g = c.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, KH);
      bg.addColorStop(0, '#0f2133'); bg.addColorStop(1, '#08111c');
      g.fillStyle = bg; g.fillRect(0, 0, KW, KH);
      var gl = g.createRadialGradient(KW * 0.1, 0, 0, KW * 0.1, 0, KW * 0.9);
      gl.addColorStop(0, 'rgba(150,205,255,0.10)'); gl.addColorStop(1, 'rgba(150,205,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, KW, KH);
      var pad = 0.55 * KS;
      g.fillStyle = '#9DB0C3'; g.font = '600 ' + Math.round(0.4 * KS) + 'px ' + FONT;
      g.fillText('Revenue · November', pad, 0.95 * KS);
      pill(g, KW - pad, 0.42 * KS, 'example data', Math.round(0.27 * KS));
      g.fillStyle = '#8CCBFF'; g.font = '500 ' + Math.round(0.36 * KS) + 'px ' + FONT;
      g.fillText(region, pad, 1.6 * KS);
      g.fillStyle = '#F7B850'; g.font = '600 ' + Math.round(1.85 * KS) + 'px ' + FONT;
      g.fillText(big, pad - 0.06 * KS, 3.55 * KS);
      numEnd = (pad + g.measureText(big).width) / KS; numMid = 2.95;
      g.fillStyle = '#BFD6EA'; g.font = '500 ' + Math.round(0.36 * KS) + 'px ' + FONT;
      g.fillText(delta, pad, 4.3 * KS);
      g.fillStyle = 'rgba(150,200,240,0.16)'; g.fillRect(pad, 4.85 * KS, KW - 2 * pad, 0.03 * KS);
      g.fillStyle = 'rgba(150,200,240,0.16)'; g.fillRect(KW / 2, 5.15 * KS, 0.03 * KS, 1.6 * KS);
      g.fillStyle = '#9DB0C3'; g.font = '500 ' + Math.round(0.36 * KS) + 'px ' + FONT;
      g.fillText('Margin', pad, 5.6 * KS); g.fillText('Open tickets', KW / 2 + pad * 0.7, 5.6 * KS);
      g.fillStyle = '#EEF3F8'; g.font = '600 ' + Math.round(0.82 * KS) + 'px ' + FONT;
      g.fillText(margin, pad, 6.6 * KS); g.fillText(open, KW / 2 + pad * 0.7, 6.6 * KS);
      return c;
    }
    var kpiB = drawKpi('South', '€ 1.37 M', '▲ 2.1 % on last year', '28.9 %', '41');
    var kpiA = drawKpi('All regions', '€ 4.82 M', '▲ 6.4 % on last year', '31.4 %', '128');

    // the slicer, before and after the click
    var SW = high ? 2048 : 1024, SH = Math.round(SW * (SLC.b1 - SLC.b0) / (SLC.a1 - SLC.a0)), SS = SW / (SLC.a1 - SLC.a0);
    function drawSlicer(sel) {
      var c = canvas(SW, SH), g = c.getContext('2d');
      g.fillStyle = '#0a1622'; g.fillRect(0, 0, SW, SH);
      for (var i = 0; i < 4; i++) {
        var x = (chipA(i) - SLC.a0 - CHIP_W / 2) * SS, y = (SLC.b1 - CHIP_B - CHIP_H / 2) * SS, w = CHIP_W * SS, h = CHIP_H * SS;
        rrect(g, x, y, w, h, h / 2);
        var on = i === sel;
        g.fillStyle = on ? 'rgba(242,169,59,0.16)' : 'rgba(150,200,240,0.05)'; g.fill();
        g.lineWidth = (on ? 0.05 : 0.03) * SS; g.strokeStyle = on ? '#F2A93B' : 'rgba(150,200,240,0.28)'; g.stroke();
        g.fillStyle = on ? '#F7B850' : '#C3D3E2'; g.font = (on ? '600 ' : '500 ') + Math.round(0.5 * SS) + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(CHIPS[i], x + w / 2, y + h / 2 + 0.02 * SS);
      }
      return c;
    }
    var slcA = drawSlicer(0), slcB = drawSlicer(PICK);

    // the headline tiles of the finance and the support page
    function drawSide(title, sub, big, l1, v1, l2, v2) {
      var c = canvas(KW, KH), g = c.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, KH);
      bg.addColorStop(0, '#0f2133'); bg.addColorStop(1, '#08111c');
      g.fillStyle = bg; g.fillRect(0, 0, KW, KH);
      var gl = g.createRadialGradient(KW * 0.1, 0, 0, KW * 0.1, 0, KW * 0.9);
      gl.addColorStop(0, 'rgba(150,205,255,0.10)'); gl.addColorStop(1, 'rgba(150,205,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, KW, KH);
      var pad = 0.55 * KS;
      g.fillStyle = '#DCE8F3'; g.font = '600 ' + Math.round(0.62 * KS) + 'px ' + FONT;
      g.fillText(title, pad, 1.05 * KS);
      pill(g, KW - pad, 0.42 * KS, 'example data', Math.round(0.27 * KS));
      g.fillStyle = '#9DB0C3'; g.font = '500 ' + Math.round(0.36 * KS) + 'px ' + FONT;
      g.fillText(sub, pad, 1.75 * KS);
      g.fillStyle = '#F7B850'; g.font = '600 ' + Math.round(1.85 * KS) + 'px ' + FONT;
      g.fillText(big, pad - 0.06 * KS, 3.75 * KS);
      g.fillStyle = 'rgba(150,200,240,0.16)'; g.fillRect(pad, 4.85 * KS, KW - 2 * pad, 0.03 * KS);
      g.fillStyle = 'rgba(150,200,240,0.16)'; g.fillRect(KW / 2, 5.15 * KS, 0.03 * KS, 1.6 * KS);
      g.fillStyle = '#9DB0C3'; g.font = '500 ' + Math.round(0.36 * KS) + 'px ' + FONT;
      g.fillText(l1, pad, 5.6 * KS); g.fillText(l2, KW / 2 + pad * 0.7, 5.6 * KS);
      g.fillStyle = '#EEF3F8'; g.font = '600 ' + Math.round(0.82 * KS) + 'px ' + FONT;
      g.fillText(v1, pad, 6.6 * KS); g.fillText(v2, KW / 2 + pad * 0.7, 6.6 * KS);
      return c;
    }
    var finCv = drawSide('Finance', 'Operating result · Q3', '€ 0.86 M', 'Costs', '€ 3.12 M', 'Margin', '21.6 %');
    var supCv = drawSide('Support', 'Tickets closed · November', '1,284', 'Median reply', '3.4 h', 'Backlog', '212');

    // the plain number card of the support page: the same figure, worked out a second way, its number set at
    // the size of the tile's number so that the two can sit side by side
    var CW = high ? 1024 : 512, CH = Math.round(CW * CARD_H / CARD_W), CS = CW / CARD_W;
    function drawCard(label, big) {
      var c = canvas(CW, CH), g = c.getContext('2d');
      g.fillStyle = '#0d1b29'; g.fillRect(0, 0, CW, CH);
      g.lineWidth = 0.04 * CS; g.strokeStyle = 'rgba(170,215,255,0.5)';
      g.strokeRect(0.05 * CS, 0.05 * CS, CW - 0.1 * CS, CH - 0.1 * CS);
      g.fillStyle = '#9DB0C3'; g.font = '500 ' + Math.round(0.3 * CS) + 'px ' + FONT;
      g.fillText(label, CARD_PAD * CS, 0.62 * CS);
      g.fillStyle = '#EEF3F8'; g.font = '600 ' + Math.round(1.85 * CS) + 'px ' + FONT;
      g.fillText(big, (CARD_PAD - 0.06) * CS, CARD_BASE * CS);
      return c;
    }
    var cardCv = drawCard('Check · from the ticket log', '1,284');

    var texs = [];
    function texKeep(c) { var t = texOf(c); texs.push(t); return t; }
    var faceTex = texKeep(faceCv), kpiTexA = texKeep(kpiA), kpiTexB = texKeep(kpiB), slcTexA = texKeep(slcA), slcTexB = texKeep(slcB);
    var finTex = texKeep(finCv), supTex = texKeep(supCv);
    var cardTex = texKeep(cardCv);
    var SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    var SCREEN_FS = [
      'uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform float uFade; uniform float uGain;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 fc = floor(gl_FragCoord.xy);',
      '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  if (dith > clamp(uFade * 2.5, 0.0, 1.0)) discard;',
      // the screen dims first and only dissolves once it is dark, so no lone bright pixels are left to fringe
      '  vec3 c = mix(texture2D(uA, vUv).rgb, texture2D(uB, vUv).rgb, uMix) * uGain * uFade * uFade;',
      '  gl_FragColor = vec4(c, 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    var screenMats = [];
    function screenMat(ta, tb, gain, glow) {
      var m = new THREE.ShaderMaterial({
        uniforms: { uA: { value: ta }, uB: { value: tb }, uMix: { value: 0 }, uFade: { value: 1 }, uGain: { value: gain } },
        vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, side: THREE.DoubleSide
      });
      // a reflection adds its light to the mirror image under the wet floor instead of covering it
      if (glow) { m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; }
      screenMats.push(m);
      return m;
    }

    var solids = new THREE.Group();
    var MIRROR = new THREE.Matrix4().makeScale(1, -1, 1);
    // a screen on a page at (a0..a1, b0..b1), w out of the glass, with its reflection under the floor
    // (the meshes come back as well, so that a screen can be hidden until its page has gathered)
    function screen(r, w, ta, tb, gain, mirGain, p) {
      p = p || PAGES[1];
      var geo = new THREE.PlaneGeometry(r.a1 - r.a0, r.b1 - r.b0);
      var mat = screenMat(ta, tb, gain), mirMat = mirGain > 0 ? screenMat(ta, tb, mirGain, true) : null;
      var m = new THREE.Mesh(geo, mat);
      P2W((r.a0 + r.a1) / 2 + p.da, (r.b0 + r.b1) / 2, w + p.dw, S3, 0);
      m.position.set(S3[0], S3[1], S3[2]); m.rotation.y = YAW; m.updateMatrix();
      solids.add(m);
      var mm = null;
      if (mirMat) {
        mm = new THREE.Mesh(geo, mirMat);
        mm.matrixAutoUpdate = false; mm.matrix.multiplyMatrices(MIRROR, m.matrix);
        mm.renderOrder = 1.2;
        solids.add(mm);
      }
      return [mat, mirMat, m, mm];
    }
    // the dark slabs behind the tiles, kept so that they can leave together with the screens
    var slabs = [];
    function slab(r, w, depth) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(r.a1 - r.a0, r.b1 - r.b0, depth), ctx.core);
      P2W((r.a0 + r.a1) / 2, (r.b0 + r.b1) / 2, w, S3, 0);
      m.position.set(S3[0], S3[1], S3[2]); m.rotation.y = YAW;
      solids.add(m);
      slabs.push(m);
    }
    var faceMats = screen({ a0: 0, b0: 0, a1: PW, b1: PH }, 0, faceTex, faceTex, 0.95, 0.5);
    var kpiMats = screen(KPI, KPI.w, kpiTexA, kpiTexB, 0.92, 0.45);
    slab(KPI, KPI.w - 0.16, 0.14);
    var slcMats = screen(SLC, SLC.w, slcTexA, slcTexB, 0.92, 0.45);
    slab(SLC, SLC.w - 0.16, 0.14);
    // the headline tiles of the other two pages; on low detail without reflections
    var sideMats = [screen(KPI, KPI.w, finTex, finTex, 0.92, high ? 0.45 : 0, PAGES[0]),
      screen(KPI, KPI.w, supTex, supTex, 0.92, high ? 0.45 : 0, PAGES[2])];
    // the number card: hidden until it slides out from behind its tile
    var cardMat = screenMat(cardTex, cardTex, 0.9);
    var card = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), cardMat);
    card.rotation.y = YAW; card.visible = false;
    solids.add(card);

    // ================================================================ lights
    var lights = new THREE.Group();
    var LIGHT_VS = SCREEN_VS;
    var FS_END = ['  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
    function lightMat(uniforms, body) {
      return new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: LIGHT_VS,
        fragmentShader: body + '\n' + FS_END,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
    }
    function quad(a0, b0, a1, b1, w, mat) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0), mat);
      P2W((a0 + a1) / 2, (b0 + b1) / 2, w, S3, 0);
      m.position.set(S3[0], S3[1], S3[2]); m.rotation.y = YAW;
      m.frustumCulled = false;
      lights.add(m);
      return m;
    }
    // the ring of light that runs outwards over the glass from the clicked chip
    var ringMat = lightMat({ uSize: { value: new THREE.Vector2(PW, PH) }, uC: { value: new THREE.Vector2(CA, CB) }, uR: { value: 0 }, uAmt: { value: 0 } }, [
      'uniform vec2 uSize; uniform vec2 uC; uniform float uR; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * uSize;',
      '  float x = distance(p, uC) - uR;',
      '  float ring = exp(-x * x * 16.0) * 1.1 + exp(-x * x * 0.8) * 0.2;',
      '  float wash = smoothstep(-8.0, -1.5, x) * (1.0 - smoothstep(-1.5, 0.0, x)) * 0.05;',
      '  float edge = min(min(p.x, uSize.x - p.x), min(p.y, uSize.y - p.y));',
      '  vec3 c = vec3(0.55, 0.86, 1.0) * (ring + wash) * uAmt * smoothstep(0.0, 0.35, edge);',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    quad(0, 0, PW, PH, 0.07, ringMat);
    // the slicer's amber highlight: it slides to the clicked chip and pulses once
    var hiMat = lightMat({ uSize: { value: new THREE.Vector2(SLC.a1 - SLC.a0 + 3, SLC.b1 - SLC.b0 + 3) }, uP: { value: new THREE.Vector2(0, 0) },
      uHalf: { value: new THREE.Vector2(CHIP_W / 2, CHIP_H / 2) }, uAmt: { value: 0 }, uPulse: { value: 0 } }, [
      'uniform vec2 uSize; uniform vec2 uP; uniform vec2 uHalf; uniform float uAmt; uniform float uPulse; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * uSize - uP;',
      '  float rad = uHalf.y;',
      '  vec2 q = abs(p) - uHalf + rad;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;',
      '  float out1 = max(sd, 0.0);',
      '  float halo = exp(-out1 * 4.0) * 0.32 + exp(-out1 * 1.1) * 0.12 * (1.0 + 3.0 * uPulse);',
      '  float rim = exp(-sd * sd * 300.0) * (0.6 + 1.4 * uPulse);',
      '  float inner = sd < 0.0 ? 0.06 * uPulse : 0.0;',
      '  vec3 c = vec3(0.89, 0.40, 0.045) * (halo + rim + inner) * uAmt;',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    quad(SLC.a0 - 1.5, SLC.b0 - 1.5, SLC.a1 + 1.5, SLC.b1 + 1.5, SLC.w + 0.03, hiMat);
    // a soft cool glow behind the glass, so its outline stands against the dark
    var haloMat = lightMat({ uSize: { value: new THREE.Vector2(PW + 26, PH + 20) }, uHalf: { value: new THREE.Vector2(PW / 2, PH / 2) }, uAmt: { value: 0 } }, [
      'uniform vec2 uSize; uniform vec2 uHalf; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * uSize;',
      '  vec2 q = abs(p) - uHalf;',
      '  float sd = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0);',
      '  float g = exp(-sd * 0.35) * 0.05 + exp(-sd * 1.6) * 0.12;',
      '  float top = 0.75 + 0.5 * smoothstep(-uHalf.y, uHalf.y, p.y);',
      '  vec3 c = vec3(0.28, 0.6, 1.0) * g * top * uAmt;',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    quad(-13, -10, PW + 13, PH + 10, -1.4, haloMat);
    // a slow sheen that crosses the glass
    var sheenMat = lightMat({ uSize: { value: new THREE.Vector2(PW, PH) }, uPos: { value: 0 }, uAmt: { value: 0 } }, [
      'uniform vec2 uSize; uniform float uPos; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * uSize;',
      '  float s = p.x * 0.85 + p.y * 0.55 - uPos;',
      '  float g = exp(-s * s * 0.06) * 0.035 + exp(-s * s * 2.5) * 0.02;',
      '  vec3 c = vec3(0.6, 0.82, 1.0) * g * uAmt;',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    if (high) quad(0, 0, PW, PH, 0.025, sheenMat);                // low detail saves its two draw calls
    // the short amber line between the support tile's number and its check, the row's place at the end;
    // it grows out from its middle once the card has locked
    var LINE_L = LINE_A1 - LINE_A0;
    var lineMat = lightMat({ uSize: { value: new THREE.Vector2(LINE_L + 1.2, 1.0) }, uLen: { value: 0 }, uAmt: { value: 0 } }, [
      'uniform vec2 uSize; uniform float uLen; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * uSize;',
      '  float hl = uLen * (uSize.x - 1.2) * 0.5;',
      '  float dx = max(abs(p.x) - hl, 0.0);',
      '  float core = exp(-p.y * p.y * 900.0) * exp(-dx * dx * 400.0);',
      '  float glow = exp(-p.y * p.y * 40.0) * exp(-dx * dx * 12.0) * 0.25;',
      '  vec3 c = vec3(0.89, 0.40, 0.045) * (core * 1.6 + glow) * uAmt * step(0.001, uLen);',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    quad(LINE_A0 - 0.6 + PAGES[2].da, NUM_MID[2] - 0.5, LINE_A1 + 0.6 + PAGES[2].da, NUM_MID[2] + 0.5, LINE_W + PAGES[2].dw, lineMat);

    // ================================================================ the story, worked out from u
    var MB = [new THREE.Matrix4(), new THREE.Matrix4()], M7 = new THREE.Matrix4();
    var M3 = new THREE.Matrix4(), M4 = new THREE.Matrix4();
    var NRM = new THREE.Vector3(NX, 0, NZ);
    var RING_C = P2Wn(RC_A, RC_B, 0.6);
    // the charts grow out of the glass as the light arrives
    function growY(M, s, yb) { M.set(1, 0, 0, 0, 0, s, 0, (1 - s) * yb, 0, 0, 1, 0, 0, 0, 0, 1); return M; }
    function growOut(M, s) {
      // scale along the glass's normal about the glass
      var k = s - 1, nd = NX * OX + NZ * OZ;
      M.set(1 + k * NX * NX, 0, k * NX * NZ, -k * nd * NX,
        0, 1, 0, 0,
        k * NZ * NX, 0, 1 + k * NZ * NZ, -k * nd * NZ,
        0, 0, 0, 1);
      return M;
    }
    function spinRing(M, ang, s) {
      M.makeRotationAxis(NRM, ang);
      var e = M.elements, i;
      for (i = 0; i < 3; i++) { e[i] *= s; e[4 + i] *= s; e[8 + i] *= s; }
      e[12] = RING_C[0] - (e[0] * RING_C[0] + e[4] * RING_C[1] + e[8] * RING_C[2]);
      e[13] = RING_C[1] - (e[1] * RING_C[0] + e[5] * RING_C[1] + e[9] * RING_C[2]);
      e[14] = RING_C[2] - (e[2] * RING_C[0] + e[6] * RING_C[1] + e[10] * RING_C[2]);
      return M;
    }
    function grow(u, a, b) { return sm((u - a) / (b - a)); }
    var RING_LO = ringDlo * (1 - SOFT), RING_HI = ringDhi * (1 - SOFT) + SOFT;

    // the row: on the headline number first, then on top of the bar the number stands for, then on the amber
    // line between the support tile's number and its check
    var KPI_ROW = [KPI.a0 + numEnd + 0.55, KPI.b1 - numMid, KPI.w + 0.4];
    var BAR_ROW = [barA(AMB, 0.5), B_BASE + barHB[AMB] + 0.5, (B_W0 + B_W1) / 2 + 0.1];
    var SUP = PAGES[2];
    var LINE_ROW = [(LINE_A0 + LINE_A1) / 2 + SUP.da, NUM_MID[2], LINE_W + 0.15 + SUP.dw];
    var F0 = 0.415, F1 = 0.495, FT0 = 0.62, FT1 = 0.695;
    // control points of the two flights, as offsets from where each flight starts and ends
    var C_KB = [[4.5, -1.0, 5.0], [-3.0, 2.2, 4.0]], C_BT = [[-1.0, 4.0, 6.0], [-1.5, 2.5, 5.0]];
    var rp = [0, 0, 0];
    function bez(P, Q, C, e, out) {
      var s = 1 - e, w0 = s * s * s, w1 = 3 * s * s * e, w2 = 3 * s * e * e, w3 = e * e * e;
      for (var i = 0; i < 3; i++) out[i] = w0 * P[i] + w1 * (P[i] + C[0][i]) + w2 * (Q[i] + C[1][i]) + w3 * Q[i];
      return out;
    }
    function rowPanel(u, time, out) {
      var bob = 0.06 * Math.sin(time * 1.1), f;
      if (u < FT0) {
        f = sm((u - F0) / (F1 - F0));
        if (f <= 0) { out[0] = KPI_ROW[0]; out[1] = KPI_ROW[1]; out[2] = KPI_ROW[2]; }
        else if (f >= 1) { out[0] = BAR_ROW[0]; out[1] = BAR_ROW[1]; out[2] = BAR_ROW[2]; }
        // a curve that lifts out of the glass, runs over the bars and settles on the top
        else bez(KPI_ROW, BAR_ROW, C_KB, f, out);
      } else {
        f = sm((u - FT0) / (FT1 - FT0));
        if (f >= 1) { out[0] = LINE_ROW[0]; out[1] = LINE_ROW[1]; out[2] = LINE_ROW[2]; }
        // up from the bar, out of the glass and forward to the support page's headline tile
        else bez(BAR_ROW, LINE_ROW, C_BT, f, out);
      }
      out[1] += bob;
      return out;
    }
    function rowWorld(u, time, out) { rowPanel(u, time, rp); return P2W(rp[0], rp[1], rp[2], out, 0); }

    // the number card: it slides out sideways from behind its tile, comes forward and travels back across
    // until its number locks beside the tile's number
    var CARD_A0 = (KPI.a0 + KPI.a1) / 2, CARD_A1 = KPI.a1 + CARD_W / 2 + 0.7, CARD_A2 = LOCK_L + CARD_W / 2;
    var CARD_B = KPI.b1 - 3.75 + CARD_BASE - CARD_H / 2;
    var CARD_W0 = KPI.w - 0.45, CARD_W1 = KPI.w + 0.3;
    var C0 = TAU[2] - 0.064;
    var CP = [0, 0, 0];

    var FOC = [0, 0, 0];
    var TILE_C = P2Wn((KPI.a0 + KPI.a1) / 2 + SUP.da, 15.5, KPI.w + SUP.dw);
    var KPI_D = rip(KPI.a0 + numEnd * 0.5, KPI.b1 - numMid);
    var IDENT = new THREE.Matrix4();

    return {
      camera: rests,
      row: rowWorld,
      anchors: {
        kpi: P2Wn((KPI.a0 + KPI.a1) / 2, KPI.b1 + 0.15, KPI.w + 0.1),
        bars: P2Wn((TBAR.a0 + TBAR.a1) / 2, 15.2, 0.8),
        ring: P2Wn(RC_A, RC_B, RW1),
        slicer: P2Wn((SLC.a0 + SLC.a1) / 2, CHIP_B, SLC.w + 0.1),
        pages: P2Wn(PW / 2, PH + 0.6, 0),
        // above the support tick, just over the top edge of the number and its check card, so that the label
        // hanging from it covers neither number nor the card's header
        match: P2Wn(TICK_POS[2][0] + SUP.da, TICK_POS[2][1] + 1.6, TICK_W + SUP.dw)
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var v = ripple(u), i;
        for (i = 1; i <= 3; i++) { api.setBlend(i, v, SOFT); api.setFormed(i, 1); }
        api.setBlend(5, v, SOFT); api.setFormed(5, 1);
        // the amber bar turns amber as the ripple reaches it and cool again before the light leaves
        api.setBlend(7, v * (1 - sm((u - 0.78) / 0.018)), SOFT); api.setFormed(7, 1);
        // the glass flares as the ripple passes; later the same group lights the ticks
        api.setBlend(0, blend0(u), SOFT0); api.setFormed(0, 1);
        // the finance and the support page gather out of the dust
        api.setBlend(4, cl((u - PF0) / (PF1 - PF0)), 0.15);
        api.setFormed(4, 0.25 + 0.75 * sm((u - PF0 + 0.01) / 0.07));
        api.setGroup(4, IDENT);
        api.setFormed(6, 0.15);
        // the charts grow out of the glass as the light arrives
        // and each group of bars sinks by about 40 % while its bars change, then rises to the new heights
        var gb = 0.03 + 0.97 * grow(u, 0.03, 0.13);
        for (i = 0; i < 2; i++) {
          var x = cl((v - bandLo[i]) / Math.max(0.01, bandHi[i] - bandLo[i]));
          var dip = Math.sin(PI * x);
          api.setGroup(BAR_G[i], growY(MB[i], gb * (1 - 0.42 * dip), OY + B_BASE));
        }
        // the amber bar stands at its new height at home; before its change the matrix stretches it to the old one
        var c7 = cl((v - barD[AMB] * (1 - SOFT)) / SOFT), h7 = barHA[AMB] + (barHB[AMB] - barHA[AMB]) * sm(c7);
        api.setGroup(AMB_G, growY(M7, gb * h7 / barHB[AMB] * (1 - 0.42 * Math.sin(PI * c7)), OY + B_BASE));
        var gr = grow(u, 0.04, 0.14);
        // the ring turns a sixth of a circle while its segments resize
        var turn = sm((v - RING_LO) / (RING_HI - RING_LO));
        api.setGroup(2, spinRing(M3, -1.6 * (1 - gr) - (PI / 3) * turn, 0.4 + 0.6 * gr));
        api.setGroup(3, growOut(M4, 0.12 + 0.88 * grow(u, 0.05, 0.145)));

        // screens: they come in once the light has arrived and are gone by u 0.80, before the points of the
        // burst start to move across them; the dark slabs behind the tiles go while the screens still cover them
        var fade = api.presence * sm((u - 0.02) / 0.08) * (1 - sm((u - 0.772) / 0.028));
        var leftAt = u > 0.5 && fade < 0.3;
        for (i = 0; i < slabs.length; i++) slabs[i].visible = !leftAt;
        // close on the support page the screens behind it dim, so that the two numbers stand out
        var bg = fade * (1 - 0.4 * sm((u - 0.62) / 0.12));
        faceMats[0].uniforms.uFade.value = bg; faceMats[1].uniforms.uFade.value = bg;
        var kmix = sm((v - KPI_D * (1 - SOFT)) / SOFT);
        kpiMats[0].uniforms.uFade.value = bg; kpiMats[1].uniforms.uFade.value = bg;
        kpiMats[0].uniforms.uMix.value = kmix; kpiMats[1].uniforms.uMix.value = kmix;
        var smix = sm((u - 0.324) / 0.007);
        slcMats[0].uniforms.uFade.value = bg; slcMats[1].uniforms.uFade.value = bg;
        slcMats[0].uniforms.uMix.value = smix; slcMats[1].uniforms.uMix.value = smix;
        // the other pages' tiles appear once their pages have gathered
        var sfade = fade * sm((u - 0.5) / 0.05);
        for (i = 0; i < 2; i++) {
          var sm4 = sideMats[i];
          var f4 = i === 0 ? sfade * bg / Math.max(fade, 0.001) : sfade;
          sm4[0].uniforms.uFade.value = f4; sm4[2].visible = sfade > 0.002;
          if (sm4[1]) { sm4[1].uniforms.uFade.value = f4; sm4[3].visible = sfade > 0.002; }
        }
        // the support page's check card, a little before its tick
        if (u < C0 || fade <= 0.002) card.visible = false;
        else {
          var s1 = sm((u - C0) / 0.022), s2 = sm((u - C0 - 0.017) / 0.013), s3 = sm((u - C0 - 0.028) / 0.03);
          P2W(CARD_A0 + (CARD_A1 - CARD_A0) * s1 - (CARD_A1 - CARD_A2) * s3 + SUP.da, CARD_B,
            CARD_W0 + (CARD_W1 - CARD_W0) * s2 + SUP.dw, CP, 0);
          card.position.set(CP[0], CP[1], CP[2]);
          card.visible = true;
          cardMat.uniforms.uFade.value = fade;
        }
        // the amber line between the two numbers grows once the card has locked
        lineMat.uniforms.uLen.value = sm((u - C0 - 0.054) / 0.012);
        lineMat.uniforms.uAmt.value = fade;

        // the ring of light: it sits where the points are halfway through their change
        var rr = (v - SOFT / 2) / (1 - SOFT) * DMAX;
        ringMat.uniforms.uR.value = Math.max(0, rr);
        ringMat.uniforms.uAmt.value = sm(v / 0.03) * (1 - sm((v - 0.8) / 0.2)) * api.presence;
        // the highlight slides from "All" to the clicked chip and pulses once
        var slide = sm((u - 0.316) / 0.013);
        hiMat.uniforms.uP.value.set(chipA(0) + (CA - chipA(0)) * slide - (SLC.a0 - 1.5), CHIP_B - (SLC.b0 - 1.5));
        var pulse = sm((u - 0.327) / 0.006) * (1 - sm((u - 0.336) / 0.05));
        hiMat.uniforms.uPulse.value = pulse;
        hiMat.uniforms.uAmt.value = fade;
        haloMat.uniforms.uAmt.value = api.presence;
        sheenMat.uniforms.uPos.value = 18 + 20 * Math.sin(time * 0.08);
        sheenMat.uniforms.uAmt.value = fade;

        // sharp where the story is: the whole page, then the slicer and the bars, the row of pages, the tiles
        var kb = sm((u - 0.2) / 0.12) * (1 - sm((u - 0.42) / 0.08));
        var kt = sm((u - 0.6) / 0.12);
        for (i = 0; i < 3; i++) FOC[i] = (CENTRE[i] + (BARS_C[i] - CENTRE[i]) * kb) * (1 - kt) + TILE_C[i] * kt;
        api.setFocus(FOC[0], FOC[1], FOC[2]);
      },
      dispose: function () {
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        lights.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        for (var i = 0; i < screenMats.length; i++) screenMats[i].dispose();
        for (i = 0; i < texs.length; i++) texs[i].dispose();
      }
    };
  }
});
