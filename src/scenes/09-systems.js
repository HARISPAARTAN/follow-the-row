// Scene 9, "The systems": things that are set up once and keep running. Four pictures, one after the other.
//   1  Six glass web pages stand like the pages of an open book, each a different layout of the same site.
//      One after the other they turn over from the right-hand side to the left.
//   2  Beside them a desktop app window opens: a title bar, a side list that scrolls, a ring that fills and three
//      columns of a pipeline board, across which small cards hop from the first column to the last. The row's
//      card wears an amber frame and arrives last.
//   3  A storage box of dark metal and glass stands on a plinth, four drive bays in its front, office computers
//      round it. A ring above the box carries a circular arrow, the sign for "runs by itself", and the arrow
//      makes one turn while files lift off every computer and flow along thin lines of light into the drives;
//      the drive lights come on one after the other. Then one line rises from the box through the ring to a
//      cloud high in the distance, and the cloud lights up: the second copy. A fainter dashed cloud beside it,
//      a copy that is only planned, never lights. The app window has turned to dust by then.
//   4  Close by: one surveillance camera on a slim pole, large and right of centre, its thin cone of view falling
//      to the lower left, and a recording line running from its back into the box, with small marks where
//      something moved; the box and the cloud stand small and soft behind it at the right (the arrow ring has
//      gone out). The row comes over from the app and settles into the first drive,
//      the box's light turns calm and steady, and the row's copy rises to the cloud: an amber light in the box
//      and one in the cloud. Before the scene leaves, every amber light but the row turns cool and all goes dark.
//
// What each part of the scene does here:
//   pos / kind      every shape in its finished place; file marks in the drives; lights at their final colour
//   alt / kindAlt   cards in their first column, file marks on the computers' screens, lights at their first colour,
//                   the camera's points high above their place
//   delay           cards: when each one moves; marks: when each one leaves; camera points: when each one falls;
//                   lights: the u at which they change
//   group           0 the book's spine and floor marks, 1 the app window, 2 the app's cards, 3 the box, the
//                   computers and the planned cloud, 4 the file marks, 5 the camera and its pole, 6 lights that
//                   change (drive lights, the lit cloud, the two amber places) and the computers' screens, 7 dust
//   setBlend        cards hop across (u 0.21 .. 0.35), marks fly into the drives (u 0.49 .. 0.55), the camera's
//                   points fall into place from high above (u 0.585 .. 0.665), group 6 follows u itself so that
//                   each of its lights changes at its own moment
//   setFormed       each picture's points gather out of dust when its turn comes
//   row / anchors   the row waits by the book, rides the framed card, then flies to the box and stays in drive 1;
//                   sites, app, nas, copy (the lit cloud) and cams (the camera) for the page's labels
//   solids          the app's screen (a canvas, with its list and ring drawn live), the box and its plinth
//   lights          the six pages, the card's amber frame, the arrow ring, the lines of light, the box's glow, the
//                   computers' screen glow, the cloud's glow, the camera's cone, the recording line and its link
SHOW.scenes.push({
  id: 'systems', order: 9,
  leave: 'burst',
  touch: 0.9,
  // an ice-blue indigo, cool and clean, set apart from the navy of the site scene and the finale
  mood: { top: '#10143a', bottom: '#070818', horizon: '#45569c', cool: '#e2eaff', neon: '#8c7cff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var n = 0;
    var PI = Math.PI, TAU = Math.PI * 2;

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = clamp01(v); return v * v * (3 - 2 * v); }

    // ---------------- layout (metres, scene-local)
    // the book of web pages: a vertical spine, pages hinged on it
    var SPX = -34, SPZ = -4, PW = 5.4, PH = 7.4, PY0 = 1.2, NP = 6;
    // the app window: centre, size and a small turn about the vertical
    var AX = -10, AY = 7.8, AZ = -8, AW = 16, AH = 10, PSI = -0.05;
    // the storage box on its plinth
    var NX = 16, NZ = -14, PLH = 0.9, PLR = 3.6, BXW = 2.5, BXD = 2.8, BY0 = PLH, BY1 = 7.1;
    var FRONT = NZ + BXD;
    var BAYX = [-1.65, -0.55, 0.55, 1.65], BAYW = 0.9, BAYY0 = 1.7, BAYY1 = 5.2;
    var LIGHTY = 4.85, SPOTY = 3.3;
    // the ring with the circular arrow above the box
    var RINGC = [NX, 10.5, NZ + 1.2], RINGR = 2.3;
    // office computers round the box: position and the way the screen faces (turn about the vertical)
    var PCS = [
      { x: NX + 9.0, z: NZ + 6.5, yaw: -0.35 },
      { x: NX + 11.8, z: NZ - 2.2, yaw: -0.75 },
      { x: NX + 7.6, z: NZ - 10.5, yaw: -0.55 },
      { x: NX + 2.6, z: NZ - 12.5, yaw: 0.0 },
      { x: NX - 7.5, z: NZ - 9.5, yaw: 0.35 }
    ];
    var CSW = 2.6, CSH = 1.7, CSY = 2.35;          // screen size and the height of its centre
    // the surveillance camera on a pole near the fourth view, so that it stands large and right of centre with
    // the box and the cloud small behind it; it looks down to the lower left, over the open square
    var VIEW4 = [11, 5.6, 22];                         // where the viewer stands at the fourth rest
    var CS = 1.35;                                     // the camera's size against the first plan
    var CAMP = [9.76, 5.57, 15.24];                    // the lens
    var CAMD = [-0.539, -0.8, -0.263];                 // the way it looks
    var CAMT = [CAMP[0] - CAMD[0] * CAMP[1] / CAMD[1], 0.0, CAMP[2] - CAMD[2] * CAMP[1] / CAMD[1]];   // where it meets the floor
    // the cloud that holds the second copy, high in the distance, and beside it a fainter dashed one: planned
    var CLOUD = { x: NX + 4, y: 19, z: NZ - 46, s: 1.6, yaw: 0.05 };
    var PLAN = { x: NX + 30, y: 21, z: NZ - 40, s: 0.95, yaw: -0.4 };
    var CLOUD_C = [[-2.6, 0.9, 1.5], [-0.6, 1.7, 2.1], [1.6, 1.35, 1.7], [3.0, 0.65, 1.15]];

    // ---------------- the story's timing, all from u
    // page k turns over from TURN0 + k * TURNS for TURND
    var TURN0 = 0.122, TURNS = 0.041, TURND = 0.078;
    function turnP(k, u) { return k >= NP - 1 ? 0 : sm((u - (TURN0 + k * TURNS)) / TURND); }
    // the cards hop across the board
    var CARD_U0 = 0.205, CARD_U1 = 0.35, CARD_SOFT = 0.2;
    function cardV(u) { return sm((u - CARD_U0) / (CARD_U1 - CARD_U0)); }
    // the files flow from the computers into the box, and the arrow on the ring makes one turn meanwhile
    var MARK_U0 = 0.485, MARK_U1 = 0.552, MARK_SOFT = 0.32;
    var RING_U0 = MARK_U0, RING_U1 = MARK_U1;
    function markV(u) { return clamp01((u - MARK_U0) / (MARK_U1 - MARK_U0)); }
    // the drive lights, one after the other
    var DRIVE_ON = [0.508, 0.52, 0.532, 0.544];
    // then the box's contents rise along one line to the cloud, which lights up
    var UP_U0 = 0.556, UP_U1 = 0.584, CLOUD_ON = 0.585;
    // the camera, the recording line and the row coming home
    var CAM_U0 = 0.605, ROW_FLY0 = 0.70, ROW_IN = 0.745;
    // the row's copy rises to the cloud
    var AMB_U0 = 0.752, AMB_U1 = 0.772, CLOUD_AMBER = 0.774;
    // before the scene leaves, the amber places turn cool again and everything goes dark
    var END_U0 = 0.80, END_U1 = 0.84;
    var TL_SOFT = 0.012;
    function tlDelay(uAt) { return clamp01(uAt / (1 - TL_SOFT)); }

    // ---------------- writing points
    function put(hx, hy, hz, ax, ay, az, k, ka, s, g, d) {
      if (n >= N) return;
      var i3 = n * 3;
      pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz;
      alt[i3] = ax; alt[i3 + 1] = ay; alt[i3 + 2] = az;
      kind[n] = k; kindAlt[n] = ka; size[n] = s * (0.85 + 0.3 * R()); group[n] = g; delay[n] = d;
      n++;
    }
    // a still point of the current style
    var eG = 7, eK = 0, eKA = 0, eS = 1, eD = 0;
    function set(g, k, ka, s, d) { eG = g; eK = k; eKA = ka === undefined ? k : ka; eS = s; eD = d || 0; }
    function emit(x, y, z) { put(x, y, z, x, y, z, eK, eKA, eS, eG, eD); }
    function line(ax, ay, az, bx, by, bz, dens, jit) {
      var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var m = Math.max(2, Math.round(L * dens * Q)), j = jit || 0;
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        emit(ax + dx * t + (R() - 0.5) * j, ay + dy * t + (R() - 0.5) * j, az + dz * t + (R() - 0.5) * j);
      }
    }
    function boxEdges(x0, y0, z0, x1, y1, z1, dens, jit) {
      line(x0, y0, z0, x1, y0, z0, dens, jit); line(x0, y0, z1, x1, y0, z1, dens, jit);
      line(x0, y1, z0, x1, y1, z0, dens, jit); line(x0, y1, z1, x1, y1, z1, dens, jit);
      line(x0, y0, z0, x0, y0, z1, dens, jit); line(x1, y0, z0, x1, y0, z1, dens, jit);
      line(x0, y1, z0, x0, y1, z1, dens, jit); line(x1, y1, z0, x1, y1, z1, dens, jit);
      line(x0, y0, z0, x0, y1, z0, dens, jit); line(x1, y0, z0, x1, y1, z0, dens, jit);
      line(x0, y0, z1, x0, y1, z1, dens, jit); line(x1, y0, z1, x1, y1, z1, dens, jit);
    }
    function arcXZ(cx, cz, y, r, a0, a1, dens, jit) {
      var m = Math.max(8, Math.round(Math.abs(a1 - a0) * r * dens * Q));
      for (var i = 0; i < m; i++) {
        var a = a0 + (a1 - a0) * (i + R()) / m;
        emit(cx + Math.cos(a) * r + (R() - 0.5) * jit, y, cz + Math.sin(a) * r + (R() - 0.5) * jit);
      }
    }
    function blob(x, y, z, r, count) {
      var m = Math.round(count * Q) + 6;
      for (var i = 0; i < m; i++) {
        var a = R() * TAU, b = Math.acos(2 * R() - 1), rr = r * Math.cbrt(R());
        emit(x + Math.sin(b) * Math.cos(a) * rr, y + Math.cos(b) * rr, z + Math.sin(b) * Math.sin(a) * rr);
      }
    }
    // a rounded rectangle in a plane: centre c, unit axes ex (width) and ey (height)
    function rrect(c, ex, ey, w, h, r, dens, fn) {
      var hw = w / 2, hh = h / 2, sA = 2 * (hw - r), sB = 2 * (hh - r), arc = PI * r / 2;
      var L = 2 * sA + 2 * sB + 4 * arc, m = Math.max(12, Math.round(L * dens * Q));
      for (var q = 0; q < m; q++) {
        var t = R() * L, lx, ly;
        if (t < sA) { lx = -hw + r + t; ly = hh; }
        else if ((t -= sA) < sA) { lx = -hw + r + t; ly = -hh; }
        else if ((t -= sA) < sB) { lx = hw; ly = -hh + r + t; }
        else if ((t -= sB) < sB) { lx = -hw; ly = -hh + r + t; }
        else {
          t -= sB;
          var cn = Math.min(3, Math.floor(t / arc)), a = (t - cn * arc) / r;
          var ccx = cn === 0 || cn === 3 ? hw - r : -hw + r, ccy = cn < 2 ? hh - r : -hh + r;
          var a0 = cn === 0 ? 0 : cn === 1 ? PI / 2 : cn === 2 ? PI : 1.5 * PI;
          lx = ccx + Math.cos(a0 + a) * r; ly = ccy + Math.sin(a0 + a) * r;
        }
        fn(c[0] + ex[0] * lx + ey[0] * ly, c[1] + ex[1] * lx + ey[1] * ly, c[2] + ex[2] * lx + ey[2] * ly);
      }
    }
    var W3 = [0, 0, 0], W4 = [0, 0, 0];

    // ================================================================ 1  the book of web pages (group 0)
    // the spine: a bright upright line with a white-hot top, the hinge of every page
    set(0, 0, 0, 0.9);
    line(SPX, 0.05, SPZ, SPX, PY0 + PH + 0.5, SPZ, 240, 0.03);
    set(0, 3, 3, 0.8);
    blob(SPX, PY0 + PH + 0.55, SPZ, 0.1, 160);
    blob(SPX, 0.12, SPZ, 0.12, 120);
    // the sweep of the pages marked on the floor: an outer arc with ticks, an inner arc, and short marks
    // where the pages stand at rest on either side
    set(0, 0, 1, 0.7);
    arcXZ(SPX, SPZ, 0.05, PW + 0.5, -0.5, PI + 0.5, 70, 0.02);
    set(0, 1, 1, 0.55);
    arcXZ(SPX, SPZ, 0.05, 1.3, -0.5, PI + 0.5, 60, 0.02);
    arcXZ(SPX, SPZ, 0.05, PW + 0.95, 0.05, PI - 0.05, 24, 0.02);
    var a, i, j, k;
    for (a = -0.5; a <= PI + 0.5 + 1e-6; a += PI / 24) {
      var major = Math.abs(Math.round(a / (PI / 6)) * (PI / 6) - a) < 0.01;
      set(0, major ? 0 : 1, major ? 0 : 1, major ? 0.7 : 0.5);
      var r0 = PW + 0.5, r1 = r0 + (major ? 0.55 : 0.25);
      line(SPX + Math.cos(a) * r0, 0.05, SPZ + Math.sin(a) * r0, SPX + Math.cos(a) * r1, 0.05, SPZ + Math.sin(a) * r1, 50);
    }
    // a round foot round the spine
    set(0, 0, 0, 0.6);
    arcXZ(SPX, SPZ, 0.06, 0.55, 0, TAU, 160, 0.01);

    // the angle of every page about the spine (0: lying to the right, facing the viewer; PI: to the left)
    var TH_R = [0.42, 0.24, 0.06, -0.12, -0.3, -0.48];      // waiting on the right, front page first
    var TH_L = [3.02, 2.86, 2.7, 2.54, 2.38];                 // turned over, first turned lies furthest back
    function pageAngle(kk, u) {
      // pages still waiting move up one place each time a page in front of them has turned
      var ahead = 0;
      for (var q = 0; q < kk; q++) ahead += turnP(q, u);
      var waitPlace = Math.max(0, kk - ahead);
      var lo = Math.floor(waitPlace), fr = waitPlace - lo;
      var thWait = TH_R[Math.min(NP - 1, lo)] + (TH_R[Math.min(NP - 1, lo + 1)] - TH_R[Math.min(NP - 1, lo)]) * fr;
      if (kk >= NP - 1) return thWait;
      var t = turnP(kk, u);
      return thWait + (TH_L[kk] - thWait) * t;
    }

    // ================================================================ 2  the app window (groups 1 and 2)
    var cP = Math.cos(PSI), sP = Math.sin(PSI);
    function A2W(lx, ly, lz, out) {
      out[0] = AX + lx * cP + lz * sP; out[1] = AY + ly; out[2] = AZ - lx * sP + lz * cP;
      return out;
    }
    var EXA = [cP, 0, -sP], EYA = [0, 1, 0];
    // canvas pixels of the app's screen to window metres
    var CVW = 1600, CVH = 1000;
    function pxX(px) { return (px / CVW - 0.5) * AW; }
    function pxY(py) { return (0.5 - py / CVH) * AH; }
    // window frame: a dense rounded outline, a second fainter one just inside, the title bar's lower edge and
    // the side list's edge
    function aLine(ax, ay, bx, by, lz, dens) { A2W(ax, ay, lz, W3); A2W(bx, by, lz, W4); line(W3[0], W3[1], W3[2], W4[0], W4[1], W4[2], dens, 0.01); }
    set(1, 0, 0, 0.85);
    A2W(0, 0, 0.02, W3);
    rrect([W3[0], W3[1], W3[2]], EXA, EYA, AW + 0.1, AH + 0.1, 0.45, 170, emit);
    set(1, 1, 1, 0.6);
    rrect([W3[0], W3[1], W3[2]], EXA, EYA, AW + 0.5, AH + 0.5, 0.65, 40, emit);
    set(1, 0, 1, 0.6);
    aLine(-AW / 2 + 0.1, pxY(72), AW / 2 - 0.1, pxY(72), 0.03, 90);
    aLine(pxX(300), pxY(72), pxX(300), -AH / 2 + 0.1, 0.03, 60);
    // the three columns' outlines, faint: the canvas draws them crisply, these make them shimmer
    var COLX = [525, 950, 1375], COLW = 390, COLTOP = 100, COLBOT = 965;
    set(1, 1, 1, 0.5);
    for (i = 0; i < 3; i++) {
      A2W(pxX(COLX[i]), pxY((COLTOP + COLBOT) / 2), 0.03, W3);
      rrect([W3[0], W3[1], W3[2]], EXA, EYA, COLW / CVW * AW, (COLBOT - COLTOP) / CVH * AH, 0.25, 50, emit);
    }
    // a stand under the window: two thin legs to the floor, like a screen on a desk
    set(1, 1, 1, 0.5);
    aLine(-2.2, -AH / 2 - 0.05, -2.2, -AY + 0.05, -0.3, 30);
    aLine(2.2, -AH / 2 - 0.05, 2.2, -AY + 0.05, -0.3, 30);

    // the cards: start column and slot, end column and slot, and when each one moves (0..1 of the hop)
    var SLOTY0 = 205, SLOTP = 128;
    var CARDS = [
      [0, 0, 2, 4, 0.8, true],       // the row: first column, top, arrives last at the bottom of the last column
      [0, 1, 1, 2, 0.06], [0, 2, 2, 2, 0.3], [0, 3, 0, 0, 0.5], [0, 4, 1, 3, 0.62],
      [1, 0, 2, 3, 0.18], [1, 1, 1, 0, 0.36], [1, 2, 1, 1, 0.44],
      [2, 0, 2, 0, 0], [2, 1, 2, 1, 0]
    ];
    var CARD_W = 3.3, CARD_H = 1.02, CARD_LZ = 0.22;
    var rowCard = null;
    function slotPos(col, slot, out) { return A2W(pxX(COLX[col]), pxY(SLOTY0 + slot * SLOTP), CARD_LZ, out); }
    var cA = [0, 0, 0], cH = [0, 0, 0];
    for (i = 0; i < CARDS.length; i++) {
      var cd = CARDS[i], isRow = !!cd[5];
      slotPos(cd[0], cd[1], cA); slotPos(cd[2], cd[3], cH);
      var dq = Math.round(cd[4] * 255) / 255;
      if (isRow) rowCard = { a: [cA[0], cA[1], cA[2]], h: [cH[0], cH[1], cH[2]], d: dq };
      var kC = 0, kF = 1;
      // the card's outline
      var cardPt = function (lx, ly, s, kk) {
        var ox = EXA[0] * lx, oy = ly, oz = EXA[2] * lx;
        put(cH[0] + ox, cH[1] + oy, cH[2] + oz, cA[0] + ox, cA[1] + oy, cA[2] + oz, kk, kk, s, 2, dq);
      };
      rrect([0, 0, 0], [1, 0, 0], [0, 1, 0], CARD_W, CARD_H, 0.16, isRow ? 230 : 170, function (x, y) { cardPt(x, y, isRow ? 0.95 : 0.75, kC); });
      // a title dash, a second shorter one and a small round tag at the right
      var m = Math.round((isRow ? 260 : 170) * Q) + 6;
      var len1 = 1.2 + 0.7 * R(), len2 = 0.6 + 0.6 * R();
      for (j = 0; j < m; j++) cardPt(-CARD_W / 2 + 0.28 + len1 * R(), 0.17 + (R() - 0.5) * 0.06, isRow ? 1.0 : 0.8, kC);
      for (j = 0; j < m * 0.6; j++) cardPt(-CARD_W / 2 + 0.28 + len2 * R(), -0.17 + (R() - 0.5) * 0.05, 0.7, kF);
      for (j = 0; j < m * 0.5; j++) { var ta = R() * TAU; cardPt(CARD_W / 2 - 0.42 + Math.cos(ta) * 0.16, Math.sin(ta) * 0.16, 0.7, kC); }
    }
    // where a point of a card is at u, worked out the same way as on the graphics card
    function cardAt(cd, u, out) {
      var v = cardV(u), st = cd.d * (1 - CARD_SOFT);
      var c = clamp01((v - st) / CARD_SOFT);
      var dx = cd.h[0] - cd.a[0], dy = cd.h[1] - cd.a[1], dz = cd.h[2] - cd.a[2];
      var ch = c * c * (3 - 2 * c), cv = dy < 0 ? c * c : 1 - (1 - c) * (1 - c);
      out[0] = cd.a[0] + dx * ch;
      out[1] = cd.a[1] + dy * cv + Math.sin(c * PI) * Math.min(0.1 * Math.sqrt(dx * dx + dz * dz), 2.5);
      out[2] = cd.a[2] + dz * ch;
      return out;
    }

    // ================================================================ 3  the storage box and the computers (group 3)
    // the plinth
    set(3, 0, 0, 0.75);
    boxEdges(NX - PLR, 0.03, NZ - PLR, NX + PLR, PLH, NZ + PLR, 120, 0.02);
    set(3, 1, 1, 0.5);
    boxEdges(NX - PLR - 0.5, 0.02, NZ - PLR - 0.5, NX + PLR + 0.5, 0.06, NZ + PLR + 0.5, 40, 0.02);
    // the box: bright front edges, quieter back ones
    var bx0 = NX - BXW, bx1 = NX + BXW, bz0 = NZ - BXD, bz1 = FRONT;
    set(3, 0, 0, 0.9);
    line(bx0, BY0, bz1, bx1, BY0, bz1, 190); line(bx0, BY1, bz1, bx1, BY1, bz1, 190);
    line(bx0, BY0, bz1, bx0, BY1, bz1, 190); line(bx1, BY0, bz1, bx1, BY1, bz1, 190);
    line(bx0, BY1, bz0, bx0, BY1, bz1, 150); line(bx1, BY1, bz0, bx1, BY1, bz1, 150);
    set(3, 0, 1, 0.7);
    line(bx0, BY1, bz0, bx1, BY1, bz0, 110);
    line(bx0, BY0, bz0, bx0, BY1, bz0, 110); line(bx1, BY0, bz0, bx1, BY1, bz0, 110);
    line(bx0, BY0, bz0, bx0, BY0, bz1, 90); line(bx1, BY0, bz0, bx1, BY0, bz1, 90);
    // a bevel just inside the front edges
    set(3, 1, 1, 0.55);
    var bev = 0.18;
    line(bx0 + bev, BY0 + bev, bz1 + 0.01, bx1 - bev, BY0 + bev, bz1 + 0.01, 70); line(bx0 + bev, BY1 - bev, bz1 + 0.01, bx1 - bev, BY1 - bev, bz1 + 0.01, 70);
    line(bx0 + bev, BY0 + bev, bz1 + 0.01, bx0 + bev, BY1 - bev, bz1 + 0.01, 70); line(bx1 - bev, BY0 + bev, bz1 + 0.01, bx1 - bev, BY1 - bev, bz1 + 0.01, 70);
    // the four drive bays: outlines, a handle line at the foot, rails
    var FZ = bz1 + 0.03;
    for (i = 0; i < 4; i++) {
      var cx = NX + BAYX[i], hx = BAYW / 2;
      set(3, 0, 0, 0.8);
      line(cx - hx, BAYY0, FZ, cx + hx, BAYY0, FZ, 200); line(cx - hx, BAYY1, FZ, cx + hx, BAYY1, FZ, 200);
      line(cx - hx, BAYY0, FZ, cx - hx, BAYY1, FZ, 200); line(cx + hx, BAYY0, FZ, cx + hx, BAYY1, FZ, 200);
      set(3, 1, 1, 0.55);
      line(cx - hx + 0.15, BAYY0 + 0.32, FZ, cx + hx - 0.15, BAYY0 + 0.32, FZ, 140);
      for (j = 0; j < 7; j++) line(cx - hx + 0.12, BAYY0 + 0.75 + j * 0.3, FZ, cx + hx - 0.12, BAYY0 + 0.75 + j * 0.3, FZ, 50);
    }
    // vents above the bays and a power light
    set(3, 1, 1, 0.55);
    for (j = 0; j < 5; j++) line(NX - 1.9, 5.75 + j * 0.24, FZ, NX + 1.3, 5.75 + j * 0.24, FZ, 60);
    set(3, 3, 3, 0.8);
    blob(NX + 1.85, 6.6, FZ + 0.02, 0.07, 80);
    // the sides: quiet upright ribs
    set(3, 1, 1, 0.45);
    for (j = 0; j < 8; j++) {
      var zz = bz0 + 0.5 + j * (2 * BXD - 1) / 7;
      line(bx0 - 0.01, BY0 + 0.4, zz, bx0 - 0.01, BY1 - 0.4, zz, 22); line(bx1 + 0.01, BY0 + 0.4, zz, bx1 + 0.01, BY1 - 0.4, zz, 22);
    }
    // a faint face on the front, so the box reads as a solid of glass and metal
    set(3, 1, 1, 0.3);
    var nf = Math.round(2600 * Q);
    for (j = 0; j < nf; j++) emit(bx0 + R() * 2 * BXW, BY0 + R() * (BY1 - BY0), FZ - 0.01);

    // the computers: a screen on a foot, each in its own frame (x along the screen, z out of it)
    function P2W(pc, lx, ly, lz, out) {
      var c = Math.cos(pc.yaw), s = Math.sin(pc.yaw);
      out[0] = pc.x + lx * c + lz * s; out[1] = ly; out[2] = pc.z - lx * s + lz * c;
      return out;
    }
    function pLine(pc, ax, ay, az, bx, by, bz, dens) { P2W(pc, ax, ay, az, W3); P2W(pc, bx, by, bz, W4); line(W3[0], W3[1], W3[2], W4[0], W4[1], W4[2], dens, 0.01); }
    for (i = 0; i < PCS.length; i++) {
      var pc = PCS[i], cs = Math.cos(pc.yaw), sn = Math.sin(pc.yaw);
      P2W(pc, 0, CSY, 0, W3);
      set(3, 0, 0, 0.8);
      rrect([W3[0], W3[1], W3[2]], [cs, 0, -sn], [0, 1, 0], CSW, CSH, 0.12, 190, emit);
      set(3, 1, 1, 0.5);
      P2W(pc, 0, CSY, -0.12, W4);
      rrect([W4[0], W4[1], W4[2]], [cs, 0, -sn], [0, 1, 0], CSW - 0.05, CSH - 0.05, 0.12, 60, emit);
      // stem and foot
      set(3, 0, 1, 0.6);
      pLine(pc, 0, CSY - CSH / 2, -0.08, 0, 0.12, -0.1, 90);
      pLine(pc, -0.55, 0.04, 0.25, 0.55, 0.04, 0.25, 90); pLine(pc, -0.55, 0.04, -0.4, 0.55, 0.04, -0.4, 70);
      pLine(pc, -0.55, 0.04, 0.25, -0.55, 0.04, -0.4, 70); pLine(pc, 0.55, 0.04, 0.25, 0.55, 0.04, -0.4, 70);
    }

    // ================================================================ the file marks (group 4)
    // Each mark is a small page with a folded corner, lying on a computer's screen; at home it has melted into
    // one of the drive bays, as part of the glowing fill of that drive.
    var MARKS_PER_PC = 16, MW = 0.5, MH = 0.64;
    function markOutline(fn) {
      var fold = 0.12;
      var segs = [[-MW / 2, -MH / 2, MW / 2, -MH / 2], [MW / 2, -MH / 2, MW / 2, MH / 2 - fold], [MW / 2, MH / 2 - fold, MW / 2 - fold, MH / 2],
        [MW / 2 - fold, MH / 2, -MW / 2, MH / 2], [-MW / 2, MH / 2, -MW / 2, -MH / 2],
        [MW / 2 - fold, MH / 2, MW / 2 - fold, MH / 2 - fold], [MW / 2 - fold, MH / 2 - fold, MW / 2, MH / 2 - fold],
        [-MW / 2 + 0.07, 0.04, MW / 2 - 0.09, 0.04], [-MW / 2 + 0.07, -0.08, MW / 2 - 0.07, -0.08], [-MW / 2 + 0.07, -0.18, 0.02, -0.18]];
      for (var q = 0; q < segs.length; q++) {
        var sg = segs[q], L = Math.sqrt((sg[2] - sg[0]) * (sg[2] - sg[0]) + (sg[3] - sg[1]) * (sg[3] - sg[1]));
        var mm = Math.max(2, Math.round(L * 150 * Math.max(Q, 0.35)));
        for (var t = 0; t < mm; t++) { var f = (t + R()) / mm; fn(sg[0] + (sg[2] - sg[0]) * f, sg[1] + (sg[3] - sg[1]) * f, q >= 7); }
      }
    }
    for (i = 0; i < PCS.length; i++) {
      pc = PCS[i];
      for (j = 0; j < MARKS_PER_PC; j++) {
        // its place on the screen (a little in front of it) and the drive it goes to
        var gx = (j % 4 - 1.5) * 0.58 + (R() - 0.5) * 0.06, gy = (Math.floor(j / 4) - 1.5) * 0.37 + (R() - 0.5) * 0.04;
        var bay = (i + j) % 4, bcx = NX + BAYX[bay];
        var hy0 = BAYY0 + 0.5 + R() * (BAYY1 - BAYY0 - 0.8);
        var md = Math.round(clamp01(i * 0.035 + (j / MARKS_PER_PC) * 0.55 + R() * 0.08) * 255) / 255;
        (function (pcc, gx2, gy2, bcx2, hy2, md2) {
          markOutline(function (lx, ly, inner) {
            P2W(pcc, gx2 + lx * 0.9, CSY + gy2 + ly * 0.55, 0.1, W3);
            var hx2 = bcx2 + (R() - 0.5) * (BAYW - 0.25), hy3 = hy2 + (R() - 0.5) * 0.5;
            put(hx2, hy3, FZ + 0.05, W3[0], W3[1], W3[2], R() < 0.4 ? 0 : 1, inner ? 1 : 0, inner ? 0.6 : 0.75, 4, md2);
          });
        })(pc, gx, gy, bcx, hy0, md);
      }
    }

    // ================================================================ 4  the camera on its pole (group 5)
    var n5 = n;
    // the camera: a housing with a sun shade and a round lens, on a bracket on top of a slim pole, all facing
    // where it looks
    var fx = CAMT[0] - CAMP[0], fy = CAMT[1] - CAMP[1], fz = CAMT[2] - CAMP[2], fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
    fx /= fl; fy /= fl; fz /= fl;
    // right = f x up, up2 = right x f
    var rx = -fz, rz = fx, rl = Math.sqrt(rx * rx + rz * rz); rx /= rl; rz /= rl;
    var ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    function C2W(a1, b1, c1, out) {
      // a1 along right, b1 along up, c1 along the view (behind the lens is negative)
      out[0] = CAMP[0] + rx * a1 + ux * b1 + fx * c1;
      out[1] = CAMP[1] + uy * b1 + fy * c1;
      out[2] = CAMP[2] + rz * a1 + uz * b1 + fz * c1;
      return out;
    }
    function cLine(a1, b1, c1, a2, b2, c2, dens) { C2W(a1, b1, c1, W3); C2W(a2, b2, c2, W4); line(W3[0], W3[1], W3[2], W4[0], W4[1], W4[2], dens, 0.005); }
    set(5, 0, 0, 0.95);
    // housing: a box 0.5 wide, 0.42 high, 1.1 long behind the lens, all times CS
    var hw2 = 0.25 * CS, hh2 = 0.21 * CS, hl = 1.1 * CS;
    var cn2 = [[-hw2, -hh2], [hw2, -hh2], [hw2, hh2], [-hw2, hh2]];
    for (i = 0; i < 4; i++) {
      var p1 = cn2[i], p2 = cn2[(i + 1) % 4];
      cLine(p1[0], p1[1], -0.05, p2[0], p2[1], -0.05, 260); cLine(p1[0], p1[1], -hl, p2[0], p2[1], -hl, 200);
      cLine(p1[0], p1[1], -0.05, p1[0], p1[1], -hl, 200);
    }
    // a sun shade over the lens
    var sh = 0.05 * CS;
    cLine(-hw2 - sh, hh2 + sh, 0.12 * CS, hw2 + sh, hh2 + sh, 0.12 * CS, 200);
    cLine(-hw2 - sh, hh2 + sh, 0.12 * CS, -hw2 - sh, hh2 + sh, -0.6 * CS, 150); cLine(hw2 + sh, hh2 + sh, 0.12 * CS, hw2 + sh, hh2 + sh, -0.6 * CS, 150);
    // the lens: a ring and a white-hot centre
    set(5, 0, 0, 0.8);
    var mL = Math.round(300 * Q) + 20;
    for (i = 0; i < mL; i++) { a = R() * TAU; C2W(Math.cos(a) * 0.16 * CS, Math.sin(a) * 0.16 * CS, 0.0, W3); emit(W3[0], W3[1], W3[2]); }
    for (i = 0; i < mL * 0.6; i++) { a = R() * TAU; C2W(Math.cos(a) * 0.09 * CS, Math.sin(a) * 0.09 * CS, 0.01, W3); emit(W3[0], W3[1], W3[2]); }
    set(5, 3, 3, 0.7);
    C2W(0, 0, 0.02, W3); blob(W3[0], W3[1], W3[2], 0.045 * CS, 70);
    // the bracket under the housing and the slim pole down to the floor, with a small foot plate
    set(5, 0, 1, 0.65);
    C2W(0, -hh2, -hl * 0.55, W4);
    var PX0 = W4[0], PZ0 = W4[2], PTOP = W4[1] - 0.35;
    line(W4[0], W4[1], W4[2], PX0, PTOP, PZ0, 160);
    line(PX0 - 0.07, 0.04, PZ0, PX0 - 0.07, PTOP, PZ0, 110); line(PX0 + 0.07, 0.04, PZ0, PX0 + 0.07, PTOP, PZ0, 110);
    set(5, 1, 1, 0.5);
    line(PX0 - 0.3, 0.04, PZ0 - 0.3, PX0 + 0.3, 0.04, PZ0 - 0.3, 80); line(PX0 - 0.3, 0.04, PZ0 + 0.3, PX0 + 0.3, 0.04, PZ0 + 0.3, 80);
    line(PX0 - 0.3, 0.04, PZ0 - 0.3, PX0 - 0.3, 0.04, PZ0 + 0.3, 80); line(PX0 + 0.3, 0.04, PZ0 - 0.3, PX0 + 0.3, 0.04, PZ0 + 0.3, 80);
    // where the cone's line meets the floor: a faint ellipse
    set(5, 1, 1, 0.5);
    var footR = 2.4;
    arcXZ(CAMT[0], CAMT[2], 0.05, footR, 0, TAU, 60, 0.02);
    // the recording line starts just behind the camera
    var TL0 = C2W(0, 0, -hl - 0.25, [0, 0, 0]);
    // the camera's points wait high above their place (out of every view) and fall into it when its screen
    // comes, so that no loose dust hangs close in front of the viewer at the third rest
    for (i = n5; i < n; i++) {
      alt[i * 3] += (R() - 0.5) * 6; alt[i * 3 + 1] += 30 + R() * 10; alt[i * 3 + 2] += (R() - 0.5) * 6;
      delay[i] = 0.1 + 0.7 * R();
    }

    // ================================================================ lights that change (group 6, follows u)
    // drive status lights: dim until that drive has its copies, then white
    for (i = 0; i < 4; i++) {
      set(6, 3, 1, 0.75, tlDelay(DRIVE_ON[i]));
      blob(NX + BAYX[i], LIGHTY, FZ + 0.06, 0.07, 110);
    }
    // the row's place in the first drive: dim until the row settles there, then amber
    set(6, 2, 1, 0.8, tlDelay(ROW_IN));
    blob(NX + BAYX[0], SPOTY, FZ + 0.08, 0.17, 320);
    // the computers' screens: lit with faint rows of content; they stay on, the copies are made by themselves
    for (i = 0; i < PCS.length; i++) {
      pc = PCS[i];
      set(6, 0, 0, 0.42, 0);
      var mS = Math.round(1300 * Q) + 30;
      for (j = 0; j < mS; j++) {
        var sx2 = (R() - 0.5) * (CSW - 0.3), sy2 = (R() - 0.5) * (CSH - 0.3);
        // rows of content: keep points near a few text lines and a header band
        var band = Math.round((sy2 + 0.6) / 0.24);
        if (Math.abs(sy2 + 0.6 - band * 0.24) > 0.035 && sy2 < 0.45) continue;
        P2W(pc, sx2, CSY + sy2, 0.03, W3); emit(W3[0], W3[1], W3[2]);
      }
      set(6, 3, 3, 0.6, 0);
      P2W(pc, CSW / 2 - 0.15, CSY - CSH / 2 + 0.1, 0.05, W3); blob(W3[0], W3[1], W3[2], 0.05, 40);
    }

    // ================================================================ the clouds
    function CL2W(cl, lx, ly, out) {
      out[0] = cl.x + lx * Math.cos(cl.yaw) * cl.s; out[1] = cl.y + ly * cl.s; out[2] = cl.z - lx * Math.sin(cl.yaw) * cl.s;
      return out;
    }
    function insideCloud(x, y, shrink) {
      for (var q = 0; q < CLOUD_C.length; q++) {
        var dx = x - CLOUD_C[q][0], dy = y - CLOUD_C[q][1];
        if (dx * dx + dy * dy < (CLOUD_C[q][2] - shrink) * (CLOUD_C[q][2] - shrink)) return true;
      }
      return false;
    }
    // the outline of the cloud: the outer parts of its round bumps and a flat foot; dashed when planned
    function cloudOutline(cl, inset, dens, dashed) {
      var xl = 1e9, xr = -1e9, q, c;
      for (q = 0; q < CLOUD_C.length; q++) {
        c = CLOUD_C[q];
        var hcd = Math.sqrt(Math.max(0, (c[2] - inset) * (c[2] - inset) - c[1] * c[1]));
        xl = Math.min(xl, c[0] - hcd); xr = Math.max(xr, c[0] + hcd);
      }
      for (q = 0; q < CLOUD_C.length; q++) {
        c = CLOUD_C[q];
        var rr2 = c[2] - inset, m = Math.round(TAU * rr2 * cl.s * dens * Q);
        for (var t = 0; t < m; t++) {
          var a2 = (t + R()) / m * TAU, x = c[0] + Math.cos(a2) * rr2, y = c[1] + Math.sin(a2) * rr2;
          if (y < inset || insideCloud(x, y, inset + 0.01)) continue;
          if (dashed && ((a2 * rr2 * cl.s / 0.75) % 1) > 0.5) continue;
          CL2W(cl, x, y, W3); emit(W3[0], W3[1], W3[2]);
        }
      }
      var mb = Math.round((xr - xl) * cl.s * dens * Q);
      for (var b = 0; b < mb; b++) {
        var xb = xl + (xr - xl) * (b + R()) / mb;
        if (dashed && (((xb - xl) * cl.s / 0.75) % 1) > 0.5) continue;
        CL2W(cl, xb, inset, W3); emit(W3[0], W3[1], W3[2]);
      }
    }
    // the second copy: dim until the box's contents arrive, then lit
    set(6, 0, 1, 1.0, tlDelay(CLOUD_ON));
    cloudOutline(CLOUD, 0, 150, false);
    set(6, 0, 1, 0.65, tlDelay(CLOUD_ON + 0.004));
    cloudOutline(CLOUD, 0.28, 60, false);
    set(6, 1, 1, 0.4);
    var mF = Math.round(2200 * Q) + 40;
    for (i = 0; i < mF; i++) {
      var fxl = -4 + 8 * R(), fyl = R() * 4;
      if (!insideCloud(fxl, fyl, 0.3) || fyl < 0.2) continue;
      CL2W(CLOUD, fxl, fyl, W3); emit(W3[0], W3[1], W3[2]);
    }
    // the row's copy in the cloud: dim until the row's copy has risen, then amber
    set(6, 2, 1, 1.0, tlDelay(CLOUD_AMBER));
    CL2W(CLOUD, 0.35, 1.25, W3); blob(W3[0], W3[1], W3[2], 0.2, 260);
    // the planned copy: a fainter, smaller, dashed outline that never lights
    set(3, 1, 1, 0.75);
    cloudOutline(PLAN, 0, 90, true);

    // ================================================================ dust (group 7), thin, and none right in front of the views
    var RESTS = [[-26.5, 8.2, 10, 6], [-10.5, 8.2, 21, 6], [7, 11.5, 21, 7], [VIEW4[0], VIEW4[1], VIEW4[2], 6], [VIEW4[0], VIEW4[1], VIEW4[2] - 3.3, 5]];
    var guard = 0;
    while (n < N && guard < N * 6) {
      guard++;
      var ddx = -105 + R() * 210, ddz = -100 + R() * 170, ddy = 0.15 + Math.pow(R(), 2.0) * 38;
      if (ddx * ddx + ddy * ddy + ddz * ddz > 116 * 116) continue;
      var near = false;
      for (var c2 = 0; c2 < RESTS.length; c2++) {
        var ex = ddx - RESTS[c2][0], ey = ddy - RESTS[c2][1], ez = ddz - RESTS[c2][2];
        if (ex * ex + ey * ey + ez * ez < RESTS[c2][3] * RESTS[c2][3]) { near = true; break; }
      }
      if (near) continue;
      var bright = R() < 0.03;
      set(7, bright ? 0 : 1, bright ? 0 : 1, bright ? 0.5 : 0.35 + 0.5 * R());
      emit(ddx, ddy, ddz);
    }
    set(7, 1, 1, 0.4);
    while (n < N) emit(-60 + R() * 120, 1 + R() * 20, -80 + R() * 60);

    // ================================================================ shared shader pieces
    var core = ctx.core, cu = core.uniforms;
    var VIG = 'uniform float uVig; uniform vec2 uScreen; float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }';
    var OUT = '  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}';
    // a flat quad; its image under the wet floor is drawn dimmer (vU)
    var QUAD_VS = 'varying vec2 vUv; varying float vU; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vU = w.y < -0.01 ? 0.1 : 1.0; gl_Position = projectionMatrix * viewMatrix * w; }';
    function addMat(uniforms, fs, vs) {
      uniforms.uScreen = cu.uScreen; uniforms.uVig = cu.uVig;
      return new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: vs || QUAD_VS, fragmentShader: fs,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
    }
    var lights = new THREE.Group();
    var solids = new THREE.Group();
    // on low detail a few soft extras are left out, to keep the number of draw calls down
    var LOW = ctx.quality === 'low';
    var ICE = new THREE.Color(0.62, 0.78, 1.0), AMBER = new THREE.Color(0.89, 0.40, 0.045);

    // ================================================================ the six pages (lights, one draw call)
    var PGW = 512, PGH = Math.round(512 * PH / PW);
    function drawPages() {
      var cv = document.createElement('canvas');
      cv.width = PGW * NP; cv.height = PGH;
      var g = cv.getContext('2d');
      // black is no light at all on an additive page
      g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
      // one cool tint for every page, each page at its own brightness; the solid buttons carry the one accent
      var COOLT = [226, 234, 255], ACCENT = [140, 124, 255];
      var LEVELS = [1.0, 0.7, 0.88, 0.62, 0.94, 0.78];
      var TINTS = [];
      for (var lv = 0; lv < NP; lv++) TINTS.push([Math.round(COOLT[0] * LEVELS[lv]), Math.round(COOLT[1] * LEVELS[lv]), Math.round(COOLT[2] * LEVELS[lv])]);
      function rr(x, y, w, h, r) {
        g.beginPath();
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
      }
      var T;
      function c(a) { return 'rgba(' + T[0] + ',' + T[1] + ',' + T[2] + ',' + a + ')'; }
      function box(x, y, w, h, r, fa, sa, lw) { rr(x, y, w, h, r); if (fa) { g.fillStyle = c(fa); g.fill(); } if (sa) { g.strokeStyle = c(sa); g.lineWidth = lw || 2.5; g.stroke(); } }
      function picture(x, y, w, h) {
        var gr = g.createLinearGradient(x, y, x + w, y + h);
        gr.addColorStop(0, c(0.30)); gr.addColorStop(1, c(0.07));
        rr(x, y, w, h, 10); g.fillStyle = gr; g.fill();
        g.strokeStyle = c(0.85); g.lineWidth = 3; g.stroke();
        // a placeholder picture: a round sun and two hills, plain shapes
        g.save(); rr(x, y, w, h, 10); g.clip();
        g.beginPath(); g.arc(x + w * 0.72, y + h * 0.3, Math.min(w, h) * 0.1, 0, TAU); g.fillStyle = c(0.55); g.fill();
        g.beginPath(); g.moveTo(x, y + h * 0.86); g.lineTo(x + w * 0.32, y + h * 0.46); g.lineTo(x + w * 0.56, y + h * 0.74);
        g.lineTo(x + w * 0.72, y + h * 0.58); g.lineTo(x + w, y + h * 0.9); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
        g.fillStyle = c(0.24); g.fill(); g.strokeStyle = c(0.6); g.lineWidth = 2; g.stroke();
        g.restore();
      }
      function lines(x, y, w, count, gap, a, hgt) {
        for (var q = 0; q < count; q++) {
          var lw2 = q === count - 1 ? w * (0.45 + 0.2 * ((q * 7) % 3) / 2) : w * (0.82 + 0.18 * (((q * 5) % 4) / 3));
          box(x, y + q * gap, lw2, hgt || 9, (hgt || 9) / 2, a, 0);
        }
      }
      function button(x, y, w, h, solid) {
        if (solid) { var keep = T; T = ACCENT; g.save(); g.shadowColor = c(0.7); g.shadowBlur = 16; box(x, y, w, h, h / 2, 0.8, 0); g.restore(); T = keep; }
        else box(x, y, w, h, h / 2, 0.06, 0.8, 2.5);
      }
      function header(x, y, w, h, pills, centre) {
        box(x, y, w, h, 8, 0.12, 0.55, 2);
        box(x + 14, y + h / 2 - 9, 60, 18, 5, 0.7, 0);
        for (var q = 0; q < pills; q++) {
          var pw = 44;
          var px = centre ? x + w / 2 - (pills * (pw + 12)) / 2 + q * (pw + 12) + 60 : x + w - 14 - (q + 1) * (pw + 12) + 12;
          box(px, y + h / 2 - 5, pw, 10, 5, 0.5, 0);
        }
      }
      for (var p = 0; p < NP; p++) {
        T = TINTS[p];
        g.save();
        g.translate(p * PGW, 0);
        var W = PGW, H = PGH, M = 30;
        g.beginPath(); g.rect(0, 0, W, H); g.clip();
        // a faint glass body, brighter towards the top
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, c(0.07)); bg.addColorStop(1, c(0.025));
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        if (p === 0) {
          // classic: header, wide picture, a headline, lines, two buttons, three cards
          header(M, M, W - 2 * M, 48, 4);
          picture(M, 100, W - 2 * M, 250);
          box(M, 378, 300, 22, 11, 0.8, 0); lines(M, 418, 380, 3, 22, 0.42);
          button(M, 500, 150, 42, true); button(M + 166, 500, 130, 42, false);
          for (var q = 0; q < 3; q++) { var cw = (W - 2 * M - 2 * 18) / 3; box(M + q * (cw + 18), 570, cw, 120, 10, 0.08, 0.6); box(M + q * (cw + 18) + 14, 590, cw * 0.5, 12, 6, 0.6, 0); lines(M + q * (cw + 18) + 14, 620, cw - 28, 3, 18, 0.35, 7); }
        } else if (p === 1) {
          // split: text and a button on the left, picture on the right, then a grid of four tiles
          header(M, M, W - 2 * M, 44, 3);
          box(M, 120, 190, 20, 10, 0.85, 0); box(M, 152, 150, 20, 10, 0.85, 0); lines(M, 196, 200, 4, 20, 0.4);
          button(M, 296, 140, 40, true);
          picture(W / 2 + 6, 104, W / 2 - M - 6, 250);
          for (q = 0; q < 4; q++) { var tx = M + (q % 2) * ((W - 2 * M) / 2 + 8), ty = 390 + Math.floor(q / 2) * 150; box(tx, ty, (W - 2 * M) / 2 - 8, 134, 12, 0.07, 0.55); box(tx + 16, ty + 18, 34, 34, 17, 0.55, 0); lines(tx + 16, ty + 70, (W - 2 * M) / 2 - 50, 2, 20, 0.35, 8); }
        } else if (p === 2) {
          // centred: a centred header, a big title, one wide button, a picture below, two text columns
          header(M, M, W - 2 * M, 44, 4, true);
          box(W / 2 - 170, 116, 340, 26, 13, 0.85, 0); box(W / 2 - 120, 154, 240, 26, 13, 0.85, 0);
          lines(W / 2 - 150, 200, 300, 2, 20, 0.4);
          button(W / 2 - 110, 256, 220, 46, true);
          picture(M + 20, 336, W - 2 * M - 40, 200);
          lines(M, 566, (W - 2 * M) / 2 - 14, 5, 20, 0.36); lines(W / 2 + 7, 566, (W - 2 * M) / 2 - 14, 5, 20, 0.36);
        } else if (p === 3) {
          // side menu: a column of menu bars on the left, the page beside it
          box(M, M, 110, H - 2 * M, 12, 0.1, 0.55);
          box(M + 18, M + 20, 70, 20, 6, 0.7, 0);
          for (q = 0; q < 7; q++) box(M + 18, M + 76 + q * 34, q === 1 ? 74 : 56 + (q * 13) % 20, 10, 5, q === 1 ? 0.8 : 0.4, 0);
          var X2 = M + 130, W2 = W - X2 - M;
          box(X2, M, W2, 40, 8, 0.1, 0.5);
          picture(X2, 92, W2, 220);
          box(X2, 336, 220, 20, 10, 0.8, 0); lines(X2, 372, W2, 4, 20, 0.4);
          button(X2, 466, 130, 40, true);
          for (q = 0; q < 2; q++) { box(X2 + q * (W2 / 2 + 6), 530, W2 / 2 - 6, 160, 10, 0.07, 0.5); lines(X2 + q * (W2 / 2 + 6) + 14, 552, W2 / 2 - 34, 5, 22, 0.32, 8); }
        } else if (p === 4) {
          // magazine: a large picture and a column of three small ones, a headline, lines below
          header(M, M, W - 2 * M, 44, 5);
          picture(M, 100, (W - 2 * M) * 0.64, 300);
          for (q = 0; q < 3; q++) picture(M + (W - 2 * M) * 0.64 + 14, 100 + q * 104, (W - 2 * M) * 0.36 - 14, 92);
          box(M, 428, 330, 24, 12, 0.85, 0); lines(M, 470, W - 2 * M, 5, 22, 0.38);
          button(M, 596, 130, 40, false); button(M + 146, 596, 130, 40, true);
        } else {
          // full picture: the picture fills the page top, a headline and buttons sit on it, three bars below
          picture(0, 0, W, 430);
          header(M, M, W - 2 * M, 44, 3);
          box(M + 10, 190, 280, 26, 13, 0.9, 0); box(M + 10, 228, 200, 26, 13, 0.9, 0);
          lines(M + 10, 274, 260, 2, 20, 0.45);
          button(M + 10, 334, 150, 44, true); button(M + 176, 334, 130, 44, false);
          for (q = 0; q < 3; q++) { box(M, 470 + q * 74, W - 2 * M, 60, 10, 0.07, 0.5); box(M + 16, 488 + q * 74, 24, 24, 12, 0.55, 0); lines(M + 56, 490 + q * 74, 260, 2, 16, 0.35, 7); }
        }
        g.restore();
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    }
    var pageTex = drawPages();
    // all six pages in one geometry; each turns about the spine in the vertex shader by its own angle
    var pgPos = [], pgUv = [], pgIdx = [], pgId = [];
    var SEGX = 16, SEGY = 2;
    for (k = 0; k < NP; k++) {
      var base = pgPos.length / 3;
      for (j = 0; j <= SEGY; j++) for (i = 0; i <= SEGX; i++) {
        pgPos.push(PW * i / SEGX, PH * j / SEGY, 0); pgUv.push(i / SEGX, j / SEGY); pgId.push(k);
      }
      for (j = 0; j < SEGY; j++) for (i = 0; i < SEGX; i++) {
        var a0 = base + j * (SEGX + 1) + i;
        pgIdx.push(a0, a0 + 1, a0 + SEGX + 2, a0, a0 + SEGX + 2, a0 + SEGX + 1);
      }
    }
    var pageGeo = new THREE.BufferGeometry();
    pageGeo.setAttribute('position', new THREE.Float32BufferAttribute(pgPos, 3));
    pageGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pgUv, 2));
    pageGeo.setAttribute('aPage', new THREE.Float32BufferAttribute(pgId, 1));
    pageGeo.setIndex(pgIdx);
    pageGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(SPX, PY0 + PH / 2, SPZ), 12);
    var pageUni = {
      uMap: { value: pageTex }, uTh: { value: new Float32Array(NP) }, uBend: { value: new Float32Array(NP) },
      uLit: { value: new Float32Array(NP) }, uAmt: { value: 0 }, uFocus: cu.uFocus, uBlurK: cu.uBlurK
    };
    var pageMat = addMat(pageUni, [VIG,
      'uniform sampler2D uMap; uniform float uAmt; uniform float uFocus; uniform float uBlurK;',
      'varying vec2 vUv; varying float vU; varying float vPage; varying float vLit; varying vec3 vW;',
      'void main() {',
      '  float dist = length(vW - cameraPosition);',
      '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
      '  float bias = clamp(log2(max(coc, 1.0)) * 1.1, 0.0, 4.0);',
      '  vec3 c = texture2D(uMap, vec2((vPage + vUv.x) / ' + NP.toFixed(1) + ', vUv.y), bias).rgb;',
      // a thin bright frame round the page and a soft glow just inside it
      '  vec2 e = min(vUv, 1.0 - vUv) * vec2(' + PW.toFixed(2) + ', ' + PH.toFixed(2) + ');',
      '  float ed = min(e.x, e.y);',
      '  vec3 tint = vec3(0.62, 0.8, 1.0);',
      '  c += tint * (exp(-ed * ed * 2500.0) * 1.3 + exp(-ed * ed * 18.0) * 0.06);',
      '  c *= gl_FrontFacing ? 1.0 : 0.42;',
      '  gl_FragColor = vec4(c * vLit * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'), [
      'uniform float uTh[' + NP + ']; uniform float uBend[' + NP + ']; uniform float uLit[' + NP + '];',
      'attribute float aPage;',
      'varying vec2 vUv; varying float vU; varying float vPage; varying float vLit; varying vec3 vW;',
      'void main() {',
      '  int k = int(aPage + 0.5);',
      '  float x = position.x / ' + PW.toFixed(2) + ';',
      // a page that is turning lags a little at its free edge, like paper
      '  float th = uTh[k] - uBend[k] * x * x;',
      '  vec3 p = vec3(' + SPX.toFixed(2) + ' + position.x * cos(th), ' + PY0.toFixed(2) + ' + position.y, ' + SPZ.toFixed(2) + ' + position.x * sin(th));',
      '  vec4 w = modelMatrix * vec4(p, 1.0);',
      '  vW = w.xyz; vU = w.y < -0.01 ? 0.1 : 1.0;',
      '  vUv = uv; vPage = aPage; vLit = uLit[k];',
      '  gl_Position = projectionMatrix * viewMatrix * w;',
      '}'].join('\n'));
    var pages = new THREE.Mesh(pageGeo, pageMat);
    lights.add(pages);

    // ================================================================ the app's screen (a solid with a canvas)
    function drawApp() {
      var cv = document.createElement('canvas');
      cv.width = CVW; cv.height = CVH;
      var g = cv.getContext('2d'), F = '"Segoe UI", system-ui, sans-serif';
      function rr(x, y, w, h, r, fill, stroke, lw) {
        g.beginPath();
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
      }
      var bg = g.createLinearGradient(0, 0, 0, CVH);
      bg.addColorStop(0, '#0e1824'); bg.addColorStop(1, '#070b11');
      g.fillStyle = bg; g.fillRect(0, 0, CVW, CVH);
      var gl = g.createRadialGradient(CVW * 0.62, -60, 0, CVW * 0.62, -60, 900);
      gl.addColorStop(0, 'rgba(150,200,255,0.10)'); gl.addColorStop(1, 'rgba(150,200,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, CVW, CVH);
      // title bar: three round buttons, a plain title bar and the tag
      g.fillStyle = 'rgba(160,200,240,0.06)'; g.fillRect(0, 0, CVW, 72);
      var dots = ['#5c6b7c', '#7c8a9a', '#a6b4c4'];
      for (var q = 0; q < 3; q++) { g.beginPath(); g.arc(40 + q * 34, 36, 10, 0, TAU); g.fillStyle = dots[q]; g.fill(); }
      rr(CVW / 2 - 130, 28, 260, 16, 8, 'rgba(190,215,240,0.35)');
      g.font = '600 26px ' + F;
      var tg = 'example', tgw = g.measureText(tg).width + 36;
      // the tag in the window's cool grey-blue: amber belongs to the row alone
      rr(CVW - 40 - tgw, 16, tgw, 40, 20, 'rgba(190,215,240,0.08)', '#C3D6EC', 2);
      g.fillStyle = '#C3D6EC'; g.textBaseline = 'middle'; g.fillText(tg, CVW - 40 - tgw + 18, 37);
      // the side list's panel (its rows and the ring are drawn live by the shader)
      g.fillStyle = 'rgba(160,200,240,0.035)'; g.fillRect(0, 72, 300, CVH - 72);
      rr(26, 96, 150, 18, 9, 'rgba(200,225,250,0.55)');
      // the three columns, each with a header bar and a round count
      for (q = 0; q < 3; q++) {
        var x0 = COLX[q] - COLW / 2;
        rr(x0, COLTOP, COLW, COLBOT - COLTOP, 22, 'rgba(120,170,220,0.06)', 'rgba(150,200,240,0.32)', 2.5);
        rr(x0 + 22, COLTOP + 26, 120 + q * 30, 16, 8, 'rgba(210,230,250,0.6)');
        g.beginPath(); g.arc(x0 + COLW - 40, COLTOP + 34, 15, 0, TAU); g.strokeStyle = 'rgba(160,205,245,0.6)'; g.lineWidth = 2.5; g.stroke();
        // faint slots where cards rest
        for (var s = 0; s < 6; s++) rr(x0 + 18, SLOTY0 + s * SLOTP - 52, COLW - 36, 104, 14, null, 'rgba(150,200,240,0.07)', 1.5);
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    }
    var appTex = drawApp();
    var appUni = {
      uMap: { value: appTex }, uList: { value: 0 }, uRing: { value: 0 }, uDim: { value: 1 }, uSink: { value: 1e5 },
      uFocus: cu.uFocus, uBlurK: cu.uBlurK, uPresence: cu.uPresence, uVig: cu.uVig, uScreen: cu.uScreen
    };
    var appFS = [
      'uniform sampler2D uMap; uniform float uList; uniform float uRing; uniform float uDim; uniform float uSink;',
      'uniform float uFocus; uniform float uBlurK; uniform float uPresence; uniform float uVig; uniform vec2 uScreen;',
      'varying vec2 vUv; varying vec3 vW;',
      'float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }',
      'float hash(float x) { return fract(sin(x * 91.17) * 43758.5453); }',
      'float box(vec2 p, vec2 c, vec2 h, float r) { vec2 d = abs(p - c) - h + r; return length(max(d, 0.0)) - r + min(max(d.x, d.y), 0.0); }',
      'void main() {',
      '  float dist = length(vW - cameraPosition);',
      '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
      '  float bias = clamp(log2(max(coc, 1.0)) * 1.2, 0.0, 4.0);',
      '  vec2 fc = floor(gl_FragCoord.xy);',
      '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  if (dith > uPresence) discard;',
      // once its screen is over the window sinks away, cut by a level line that runs down it
      '  if (abs(vW.y) > uSink) discard;',
      '  vec3 c = texture2D(uMap, vUv, bias).rgb;',
      '  vec2 p = vec2(vUv.x * ' + CVW.toFixed(1) + ', (1.0 - vUv.y) * ' + CVH.toFixed(1) + ');',
      '  float aa = 1.6 + bias * 2.0;',
      // the side list: rows that scroll up, fading at the panel's top and bottom
      '  if (p.x < 300.0 && p.y > 136.0 && p.y < 720.0) {',
      '    float y = p.y - 136.0 + uList * 64.0;',
      '    float row = floor(y / 64.0), yy = mod(y, 64.0);',
      '    float h = hash(row + 3.0);',
      '    float fade = smoothstep(136.0, 190.0, p.y) * smoothstep(720.0, 650.0, p.y);',
      '    float sel = step(abs(row - (6.0 + floor(uList))), 0.5);',
      '    float bg = 1.0 - smoothstep(-aa, aa, box(vec2(p.x, yy), vec2(150.0, 32.0), vec2(128.0, 26.0), 12.0));',
      '    float dot1 = 1.0 - smoothstep(-aa, aa, length(vec2(p.x, yy) - vec2(48.0, 32.0)) - 9.0);',
      '    float bar = 1.0 - smoothstep(-aa, aa, box(vec2(p.x, yy), vec2(76.0 + 50.0 + h * 40.0, 26.0), vec2(50.0 + h * 40.0, 5.0), 5.0));',
      '    float bar2 = 1.0 - smoothstep(-aa, aa, box(vec2(p.x, yy), vec2(76.0 + 30.0 + h * 20.0, 41.0), vec2(30.0 + h * 20.0, 4.0), 4.0));',
      '    vec3 lc = vec3(0.75, 0.86, 1.0);',
      '    c += (lc * (bar * 0.55 + bar2 * 0.25 + dot1 * 0.45) + lc * bg * (0.04 + 0.1 * sel)) * fade;',
      '  }',
      // the ring at the foot of the side list: a track and the part that is filled
      '  vec2 rp = p - vec2(150.0, 850.0);',
      '  float rr = length(rp);',
      '  float ring = 1.0 - smoothstep(-aa, aa, abs(rr - 70.0) - 9.0);',
      '  float ang = fract(atan(rp.x, -rp.y) / 6.28318 + 1.0);',
      '  float filled = step(ang, uRing);',
      '  c += vec3(0.62, 0.8, 1.0) * ring * (0.12 + 0.9 * filled);',
      '  float inner = 1.0 - smoothstep(-aa, aa, box(p, vec2(150.0, 850.0), vec2(28.0, 6.0), 6.0));',
      '  c += vec3(0.8, 0.9, 1.0) * inner * 0.5;',
      '  c *= uDim;',
      '  gl_FragColor = vec4(c * vignette(), 1.0);',
      OUT].join('\n');
    var screenVS = 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
    var appMat = new THREE.ShaderMaterial({ uniforms: appUni, vertexShader: screenVS, fragmentShader: appFS, side: THREE.DoubleSide });
    var appScreen = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH), appMat);
    A2W(0, 0, -0.06, W3);
    appScreen.position.set(W3[0], W3[1], W3[2]);
    appScreen.rotation.y = PSI;
    solids.add(appScreen);
    // a dark back behind the screen, a little larger, so the window has thickness
    // (its own copy of the dark core, so that it can sink away with the screen)
    var appCoreUni = {};
    for (var uk in cu) appCoreUni[uk] = cu[uk];
    appCoreUni.uCut = { value: 1e5 };
    var appCore = new THREE.ShaderMaterial({ uniforms: appCoreUni, vertexShader: core.vertexShader, fragmentShader: core.fragmentShader, side: core.side });
    var appBack = new THREE.Mesh(new THREE.BoxGeometry(AW + 0.3, AH + 0.3, 0.25), appCore);
    A2W(0, 0, -0.22, W3);
    appBack.position.set(W3[0], W3[1], W3[2]);
    appBack.rotation.y = PSI;
    if (!LOW) solids.add(appBack);

    // ================================================================ the box and plinth (solids)
    // the box and its plinth in one mesh
    (function () {
      var ga = new THREE.BoxGeometry(2 * BXW - 0.08, BY1 - BY0 - 0.06, 2 * BXD - 0.08).translate(NX, (BY0 + BY1) / 2, NZ);
      var gb = new THREE.BoxGeometry(2 * PLR - 0.08, PLH - 0.04, 2 * PLR - 0.08).translate(NX, PLH / 2, NZ);
      var P = [], Nn = [], I = [], gs = [ga, gb];
      for (var q = 0; q < 2; q++) {
        var base = P.length / 3, pa = gs[q].attributes.position.array, na = gs[q].attributes.normal.array, ia = gs[q].index.array;
        for (var t = 0; t < pa.length; t++) { P.push(pa[t]); Nn.push(na[t]); }
        for (t = 0; t < ia.length; t++) I.push(ia[t] + base);
        gs[q].dispose();
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
      g.setIndex(I);
      solids.add(new THREE.Mesh(g, core));
    })();

    // ================================================================ lights: the box's glow
    // through the glass front: a soft glow behind the bays and a brighter seam round each bay
    var glowUni = { uAmt: { value: 0 }, uFill: { value: new THREE.Vector4() }, uCalm: { value: 0 }, uTime: { value: 0 } };
    var GW = 2 * BXW, GH = BY1 - BY0;
    var glowMat = addMat(glowUni, [VIG,
      'uniform float uAmt; uniform vec4 uFill; uniform float uCalm; uniform float uTime; varying vec2 vUv; varying float vU;',
      'float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }',
      'void main() {',
      '  vec2 p = vec2((vUv.x - 0.5) * ' + GW.toFixed(2) + ', vUv.y * ' + GH.toFixed(2) + ' + ' + BY0.toFixed(2) + ');',
      '  float g = 0.0;',
      '  for (int i = 0; i < 4; i++) {',
      '    float bx = ' + BAYX[0].toFixed(2) + ' + float(i) * 1.1;',
      '    float f = i == 0 ? uFill.x : i == 1 ? uFill.y : i == 2 ? uFill.z : uFill.w;',
      '    float d = box(p, vec2(bx, ' + ((BAYY0 + BAYY1) / 2).toFixed(2) + '), vec2(' + (BAYW / 2).toFixed(2) + ', ' + ((BAYY1 - BAYY0) / 2).toFixed(2) + '));',
      '    g += (0.25 + 0.75 * f) * (exp(-max(d, 0.0) * max(d, 0.0) * 300.0) * 0.5 + exp(-max(d, 0.0) * 6.0) * 0.08);',
      '    g += f * step(d, 0.0) * 0.16;',
      '  }',
      // a slow, soft breath while the box works; calm and steady once the row is in
      '  float breath = 1.0 + 0.12 * (1.0 - uCalm) * sin(uTime * 0.9);',
      '  vec3 c = vec3(0.6, 0.78, 1.0) * g * breath;',
      '  gl_FragColor = vec4(c * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'));
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), glowMat);
    glow.position.set(NX, (BY0 + BY1) / 2, FZ + 0.02);
    lights.add(glow);
    // light spilling onto the floor in front of the plinth
    var spillMat = addMat({ uAmt: { value: 0 } }, [VIG,
      'uniform float uAmt; varying vec2 vUv; varying float vU;',
      'void main() { vec2 q = (vUv - vec2(0.5, 0.75)) * vec2(1.0, 1.6); float g = exp(-dot(q, q) * 9.0);',
      '  gl_FragColor = vec4(vec3(0.55, 0.72, 1.0) * g * 0.22 * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'));
    var spill = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), spillMat);
    spill.rotation.x = -PI / 2;
    spill.position.set(NX, 0.04, NZ + PLR + 1.5);
    if (!LOW) lights.add(spill);

    // ================================================================ lights: the ring with the circular arrow
    // A thin ring, and on it a circular arrow: a long arc with a pointed head, the sign for "runs by itself".
    // uTurn (0..1) turns the arrow once round; uDone lets the ring settle a little brighter afterwards.
    var ringUni = { uTurn: { value: 0 }, uAmt: { value: 0 }, uDone: { value: 0 } };
    var RQ = RINGR + 0.6;
    var ringMat = addMat(ringUni, [VIG,
      'uniform float uTurn; uniform float uAmt; uniform float uDone; varying vec2 vUv; varying float vU;',
      'void main() {',
      '  vec2 p = (vUv * 2.0 - 1.0) * ' + RQ.toFixed(2) + ';',
      '  float r = length(p);',
      // angle round the ring, 0 at the top and growing clockwise
      '  float ang = fract(atan(p.x, p.y) / 6.28318 + 1.0);',
      '  float R0 = ' + RINGR.toFixed(2) + ';',
      '  float dr = r - R0;',
      // the faint track the arrow runs on
      '  float track = exp(-dr * dr / 0.0004) * 0.3 + exp(-dr * dr / 0.0625) * 0.04;',
      // the arrow in its own turning frame: a body from its tail (0) to its head (HA), fading in at the tail
      '  float a = fract(ang - uTurn);',
      '  float HA = 0.76, HL = 0.075;',
      '  float body = exp(-dr * dr / 0.0045) * smoothstep(0.0, 0.18, a) * step(a, HA);',
      '  float bodyGlow = exp(-dr * dr / 0.05) * 0.08 * smoothstep(0.0, 0.18, a) * step(a, HA);',
      // the head: a triangle pointing along the turn, widest where the body ends
      '  float t = (a - HA) / HL;',
      '  float hw = 0.42 * (1.0 - t);',
      '  float head = step(0.0, t) * step(t, 1.0) * (1.0 - smoothstep(hw - 0.03, hw + 0.03, abs(dr)));',
      '  float v = track * (0.6 + 0.4 * uDone) + (body + bodyGlow) * (0.9 + 0.2 * uDone) + head * 1.1;',
      '  gl_FragColor = vec4(vec3(0.66, 0.82, 1.0) * v * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'));
    var ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * RQ, 2 * RQ), ringMat);
    ringMesh.position.set(RINGC[0], RINGC[1], RINGC[2]);
    ringMesh.rotation.y = -0.12;
    lights.add(ringMesh);

    // ================================================================ lights: ribbons (lines of light)
    var RIB_VS = [
      'uniform float uW; uniform float uPx; uniform vec2 uScreen;',
      'attribute vec3 aTan; attribute float aSide; attribute float aS; attribute float aK;',
      'varying float vS; varying float vSide; varying float vThin; varying float vU; varying float vK;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vU = wp.y < -0.01 ? 0.12 : 1.0;',
      '  vec3 t = normalize(mat3(modelMatrix) * aTan);',
      '  vec3 toC = cameraPosition - wp.xyz; float d = length(toC);',
      '  vec3 sd = cross(t, toC / d); float sl = length(sd);',
      '  sd = sl > 1e-4 ? sd / sl : vec3(0.0, 1.0, 0.0);',
      '  float minW = uPx * 2.0 * d / (projectionMatrix[1][1] * uScreen.y);',
      '  float w = max(uW, minW);',
      '  vThin = uW / w;',
      '  wp.xyz += sd * aSide * w;',
      '  vS = aS; vSide = aSide; vK = aK;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'].join('\n');
    // lit from the start up to uHead; uFlow moves faint dashes along it; strip k is lit by uOn[k]
    var RIB_FS = [VIG,
      'uniform float uHead; uniform float uTail; uniform float uAmt; uniform float uHeadK; uniform vec3 uCol; uniform float uFlow; uniform float uDash;',
      'uniform float uOn[5];',
      'varying float vS; varying float vSide; varying float vThin; varying float vU; varying float vK;',
      'void main() {',
      '  float x = vSide;',
      '  float core = exp(-x * x * 16.0), glow = exp(-x * x * 2.2);',
      '  float lit = smoothstep(uHead + 0.0015, uHead - 0.0005, vS);',
      '  float tail = smoothstep(uTail, uHead, vS);',
      '  float head = exp(-(uHead - vS) * (uHead - vS) * uHeadK * uHeadK) * lit;',
      '  float dash = mix(1.0, 0.35 + 0.65 * smoothstep(0.3, 0.9, sin((vS * uDash - uFlow) * 6.28318) * 0.5 + 0.5), step(0.5, uDash));',
      '  float on = uOn[int(vK + 0.5)];',
      '  float k = lit * tail * (0.55 + 0.45 * vThin) * dash;',
      '  vec3 c = uCol * ((core * 1.5 + glow * 0.22) * k + head * (core * 3.0 + glow * 0.8));',
      '  gl_FragColor = vec4(c * on * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n');
    // several strips in one geometry: strips is a list of Float32Arrays of points
    function ribbon(strips, w, px, col, headK, dashN) {
      var total = 0, s, q;
      for (s = 0; s < strips.length; s++) total += strips[s].length / 3;
      var P = new Float32Array(total * 6), T = new Float32Array(total * 6), S = new Float32Array(total * 2), A = new Float32Array(total * 2), K = new Float32Array(total * 2);
      var idx = [], v0 = 0;
      for (s = 0; s < strips.length; s++) {
        var arr = strips[s], cnt = arr.length / 3, len = 0, cum = new Float32Array(cnt);
        for (q = 1; q < cnt; q++) {
          var ax = arr[q * 3] - arr[q * 3 - 3], ay = arr[q * 3 + 1] - arr[q * 3 - 2], az = arr[q * 3 + 2] - arr[q * 3 - 1];
          len += Math.sqrt(ax * ax + ay * ay + az * az); cum[q] = len;
        }
        for (q = 0; q < cnt; q++) {
          var qa = Math.max(0, q - 1), qb = Math.min(cnt - 1, q + 1);
          for (var sd = 0; sd < 2; sd++) {
            var v = (v0 + q) * 2 + sd;
            P[v * 3] = arr[q * 3]; P[v * 3 + 1] = arr[q * 3 + 1]; P[v * 3 + 2] = arr[q * 3 + 2];
            T[v * 3] = arr[qb * 3] - arr[qa * 3]; T[v * 3 + 1] = arr[qb * 3 + 1] - arr[qa * 3 + 1]; T[v * 3 + 2] = arr[qb * 3 + 2] - arr[qa * 3 + 2];
            S[v] = sd ? 1 : -1; A[v] = len > 0 ? cum[q] / len : 0; K[v] = s;
          }
          if (q < cnt - 1) { var b0 = (v0 + q) * 2; idx.push(b0, b0 + 1, b0 + 3, b0, b0 + 3, b0 + 2); }
        }
        v0 += cnt;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('aTan', new THREE.BufferAttribute(T, 3));
      g.setAttribute('aSide', new THREE.BufferAttribute(S, 1));
      g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
      g.setAttribute('aK', new THREE.BufferAttribute(K, 1));
      g.setIndex(idx);
      var on = new Float32Array(5); for (q = 0; q < 5; q++) on[q] = 1;
      var mat = new THREE.ShaderMaterial({
        uniforms: { uW: { value: w }, uPx: { value: px }, uScreen: cu.uScreen, uVig: cu.uVig,
          uHead: { value: 0 }, uTail: { value: -10 }, uAmt: { value: 0 }, uHeadK: { value: headK }, uCol: { value: col },
          uFlow: { value: 0 }, uDash: { value: dashN || 0 }, uOn: { value: on } },
        vertexShader: RIB_VS, fragmentShader: RIB_FS,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      var mesh = new THREE.Mesh(g, mat);
      return mesh;
    }
    // the lines the files flow along: from each computer's screen into the box, on the same arc as the marks
    var flowStrips = [];
    for (i = 0; i < PCS.length; i++) {
      pc = PCS[i];
      P2W(pc, 0, CSY, 0.1, W3);
      var tx2 = NX + BAYX[i % 4], ty2 = (BAYY0 + BAYY1) / 2, tz2 = FZ + 0.05;
      var ddx2 = tx2 - W3[0], ddy2 = ty2 - W3[1], ddz2 = tz2 - W3[2];
      var lift = Math.min(0.1 * Math.sqrt(ddx2 * ddx2 + ddz2 * ddz2), 2.5);
      var SN = 90, arr = new Float32Array(SN * 3);
      for (j = 0; j < SN; j++) {
        var cc = j / (SN - 1), ch = cc * cc * (3 - 2 * cc), cv = ddy2 < 0 ? cc * cc : 1 - (1 - cc) * (1 - cc);
        arr[j * 3] = W3[0] + ddx2 * ch; arr[j * 3 + 1] = W3[1] + ddy2 * cv + Math.sin(cc * PI) * lift; arr[j * 3 + 2] = W3[2] + ddz2 * ch;
      }
      flowStrips.push(arr);
    }
    var flowLines = ribbon(flowStrips, 0.03, 1.9, ICE, 40, 14);
    lights.add(flowLines);
    // the recording line: out of the camera's back, in a low arc and into the box's left side;
    // pulses run along it towards the box (what the camera records), brighter where something moved
    var recPts = [];
    (function () {
      var p3 = [NX - BXW, 5.0, NZ + 0.8];
      var p0 = TL0, p1 = [TL0[0] + 1.5, TL0[1] + 0.4, TL0[2] - 3.0];
      var p2 = [p3[0] - 2.5, p3[1] + 0.9, p3[2] + 2.5];
      for (var q = 0; q < 160; q++) {
        var t = q / 159, s = 1 - t, a1 = s * s * s, b1 = 3 * s * s * t, c1 = 3 * s * t * t, d1 = t * t * t;
        recPts.push(a1 * p0[0] + b1 * p1[0] + c1 * p2[0] + d1 * p3[0], a1 * p0[1] + b1 * p1[1] + c1 * p2[1] + d1 * p3[1], a1 * p0[2] + b1 * p1[2] + c1 * p2[2] + d1 * p3[2]);
      }
    })();
    var linkLine = ribbon([new Float32Array(recPts)], 0.05, 3.0, ICE, 30, 22);
    lights.add(linkLine);
    // the row's way from the app to the box, lit behind it in amber, then fading
    var RA = [0, 0, 0], RB = [NX + BAYX[0], SPOTY, FZ + 0.35];
    cardAt(rowCard, 1, RA);
    RA = [RA[0] + 1.85, RA[1], RA[2]];
    var R1 = [RA[0] + 6, RA[1] + 7, RA[2] + 3], R2 = [RB[0] - 4, RB[1] + 9, RB[2] + 9];
    function rowWay(t, out) {
      var s = 1 - t, a1 = s * s * s, b1 = 3 * s * s * t, c1 = 3 * s * t * t, d1 = t * t * t;
      out[0] = a1 * RA[0] + b1 * R1[0] + c1 * R2[0] + d1 * RB[0];
      out[1] = a1 * RA[1] + b1 * R1[1] + c1 * R2[1] + d1 * RB[1];
      out[2] = a1 * RA[2] + b1 * R1[2] + c1 * R2[2] + d1 * RB[2];
      return out;
    }
    var wayPts = new Float32Array(160 * 3);
    for (i = 0; i < 160; i++) { rowWay(i / 159, W3); wayPts[i * 3] = W3[0]; wayPts[i * 3 + 1] = W3[1]; wayPts[i * 3 + 2] = W3[2]; }
    var wayLine = ribbon([wayPts], 0.03, 2.0, AMBER, 50, 0);
    lights.add(wayLine);

    // the line that rises from the box, through the ring, up to the cloud
    var upPts = new Float32Array(220 * 3);
    var U0 = [NX, BY1 + 0.1, RINGC[2]], U1 = [NX, 16, RINGC[2]], U2 = [0, 0, 0], U3 = [0, 0, 0];
    CL2W(CLOUD, 0.35, -5, U2); U2[2] += 16;
    CL2W(CLOUD, 0.35, 0.05, U3);
    for (i = 0; i < 220; i++) {
      var tu = i / 219, su = 1 - tu, w0 = su * su * su, w1 = 3 * su * su * tu, w2 = 3 * su * tu * tu, w3 = tu * tu * tu;
      upPts[i * 3] = w0 * U0[0] + w1 * U1[0] + w2 * U2[0] + w3 * U3[0];
      upPts[i * 3 + 1] = w0 * U0[1] + w1 * U1[1] + w2 * U2[1] + w3 * U3[1];
      upPts[i * 3 + 2] = w0 * U0[2] + w1 * U1[2] + w2 * U2[2] + w3 * U3[2];
    }
    var upLine = ribbon([upPts], 0.04, 2.2, ICE, 30, 0);
    lights.add(upLine);
    var upAmber = ribbon([upPts], 0.04, 2.4, AMBER, 26, 0);
    lights.add(upAmber);
    // the cloud's own glow once it holds the copy
    var cgMat = addMat({ uAmt: { value: 0 } }, [VIG,
      'uniform float uAmt; varying vec2 vUv; varying float vU;',
      'void main() { vec2 q = (vUv - vec2(0.5, 0.42)) * vec2(1.0, 1.7); float g = exp(-dot(q, q) * 7.0);',
      '  gl_FragColor = vec4(vec3(0.6, 0.78, 1.0) * g * 0.28 * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'));
    var cloudGlow = new THREE.Mesh(new THREE.PlaneGeometry(9.5 * CLOUD.s, 6 * CLOUD.s), cgMat);
    CL2W(CLOUD, 0.2, 1.4, W3);
    cloudGlow.position.set(W3[0], W3[1], W3[2] - 0.3);
    cloudGlow.rotation.y = CLOUD.yaw;
    if (!LOW) lights.add(cloudGlow);

    // the row's card wears an amber frame while the row is on it; the frame follows the card
    var rfMat = addMat({ uAmt: { value: 0 } }, [VIG,
      'uniform float uAmt; varying vec2 vUv; varying float vU;',
      'float box(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) - r + min(max(d.x, d.y), 0.0); }',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * vec2(' + (CARD_W + 0.8).toFixed(2) + ', ' + (CARD_H + 0.8).toFixed(2) + ');',
      '  float d = box(p, vec2(' + (CARD_W / 2).toFixed(2) + ', ' + (CARD_H / 2).toFixed(2) + '), 0.16);',
      '  float g = exp(-d * d / 0.0012) * 1.1 + exp(-max(d, 0.0) * 9.0) * 0.12 * step(0.0, d) + step(d, 0.0) * 0.07;',
      '  gl_FragColor = vec4(vec3(0.89, 0.40, 0.045) * 1.6 * g * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'));
    var rowFrame = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W + 0.8, CARD_H + 0.8), rfMat);
    rowFrame.rotation.y = PSI;
    lights.add(rowFrame);

    // ================================================================ lights: the computers' screens, softly lit
    var pcPos = [], pcUv = [], pcIdx = [], pcId = [];
    for (i = 0; i < PCS.length; i++) {
      pc = PCS[i];
      var b2 = pcPos.length / 3;
      var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (j = 0; j < 4; j++) {
        P2W(pc, corners[j][0] * (CSW / 2 - 0.05), CSY + corners[j][1] * (CSH / 2 - 0.05), 0.02, W3);
        pcPos.push(W3[0], W3[1], W3[2]); pcUv.push(corners[j][0] * 0.5 + 0.5, corners[j][1] * 0.5 + 0.5); pcId.push(i);
      }
      pcIdx.push(b2, b2 + 1, b2 + 2, b2, b2 + 2, b2 + 3);
    }
    var pcGeo = new THREE.BufferGeometry();
    pcGeo.setAttribute('position', new THREE.Float32BufferAttribute(pcPos, 3));
    pcGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pcUv, 2));
    pcGeo.setAttribute('aK', new THREE.Float32BufferAttribute(pcId, 1));
    pcGeo.setIndex(pcIdx);
    var pcUni = { uOn: { value: new Float32Array(5) }, uAmt: { value: 0 } };
    var pcMat = addMat(pcUni, [VIG,
      'uniform float uOn[5]; uniform float uAmt; varying vec2 vUv; varying float vU; varying float vK;',
      'void main() {',
      '  vec2 q = vUv - 0.5;',
      '  float g = 0.16 * (1.0 - smoothstep(0.2, 0.75, length(q * vec2(1.0, 1.4)))) + 0.05;',
      '  float on = uOn[int(vK + 0.5)];',
      '  gl_FragColor = vec4(vec3(0.6, 0.78, 1.0) * g * on * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'),
      'attribute float aK; varying vec2 vUv; varying float vU; varying float vK; void main() { vUv = uv; vK = aK; vec4 w = modelMatrix * vec4(position, 1.0); vU = w.y < -0.01 ? 0.1 : 1.0; gl_Position = projectionMatrix * viewMatrix * w; }');
    var pcGlow = new THREE.Mesh(pcGeo, pcMat);
    if (!LOW) lights.add(pcGlow);

    // ================================================================ lights: the camera's cone of view
    var CONE_L = 4.8, CONE_A = 0.24;
    var coneGeo = new THREE.ConeGeometry(Math.tan(CONE_A) * CONE_L, CONE_L, 40, 1, true);
    coneGeo.translate(0, -CONE_L / 2, 0);
    var coneMat = addMat({ uAmt: { value: 0 } }, [VIG,
      'uniform float uAmt; varying float vT; varying vec3 vN; varying vec3 vW; varying float vU;',
      'void main() {',
      '  vec3 v = normalize(vW - cameraPosition);',
      '  float rim = pow(clamp(1.0 - abs(dot(normalize(vN), v)), 0.0, 1.0), 2.5);',
      '  float along = (1.0 - vT);',
      '  float g = (0.05 + 0.5 * rim) * pow(clamp(along, 0.0, 1.0), 0.6) * smoothstep(0.0, 0.08, vT) + exp(-(vT - 0.985) * (vT - 0.985) * 10000.0) * 0.25;',
      '  gl_FragColor = vec4(vec3(0.62, 0.8, 1.0) * g * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n'),
      'varying float vT; varying vec3 vN; varying vec3 vW; varying float vU; void main() { vT = -position.y / ' + CONE_L.toFixed(2) + '; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vU = w.y < -0.01 ? 0.1 : 1.0; gl_Position = projectionMatrix * viewMatrix * w; }');
    var cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(CAMP[0] + fx * 0.05, CAMP[1] + fy * 0.05, CAMP[2] + fz * 0.05);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(fx, fy, fz));
    lights.add(cone);

    // ================================================================ lights: rings that widen once
    var pulseMats = [], pulseMeshes = [];
    function pulse(px, py, pz, rx, ry, radius) {
      var mat = addMat({ uR: { value: 0 }, uAmt: { value: 0 }, uCol: { value: ICE } }, [VIG,
        'uniform float uR; uniform float uAmt; uniform vec3 uCol; varying vec2 vUv; varying float vU;',
        'void main() {',
        '  float r = length(vUv * 2.0 - 1.0);',
        '  float d = (r - uR) / 0.012;',
        '  float g = exp(-d * d) * 1.4 + exp(-d * d * 0.04) * 0.1;',
        '  gl_FragColor = vec4(uCol * g * uAmt * vU * vignette(), 1.0);',
        OUT].join('\n'));
      var m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      m.position.set(px, py, pz);
      m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.x = rx;
      m.scale.set(radius, radius, radius);
      m.frustumCulled = false;
      lights.add(m);
      pulseMats.push(mat); pulseMeshes.push(m);
      return mat;
    }
    // on the floor round the box when all the copies are in; on the box's face when the row is in
    var pulseFloor = pulse(NX, 0.08, NZ, -PI / 2, 0, 11);
    var pulseRow = pulse(NX + BAYX[0], SPOTY, FZ + 0.1, 0, 0, 2.2);
    pulseRow.uniforms.uCol.value = AMBER;
    CL2W(CLOUD, 0.2, 1.3, W3);
    var pulseCloud = pulse(W3[0], W3[1], W3[2] + 0.2, 0, CLOUD.yaw, 8);

    // ================================================================ the story, worked out from u
    var rTmp = [0, 0, 0], fOut = [0, 0, 0];
    var Msp = new THREE.Matrix4(), Mtmp = new THREE.Matrix4();
    var BOOKMARK = [SPX, PY0 + PH + 1.05, SPZ];
    var CARD_ROW_OFF = 1.85;
    function rowAt(u, time, out) {
      if (u < 0.205) {
        // waiting at the top of the book's spine, like a bookmark
        out[0] = BOOKMARK[0]; out[1] = BOOKMARK[1] + 0.06 * Math.sin(time * 0.9); out[2] = BOOKMARK[2];
        // and from 0.18 it crosses over to the app's first card
        var t = sm((u - 0.17) / 0.04);
        if (t > 0) {
          cardAt(rowCard, u, rTmp);
          var tx = rTmp[0] + CARD_ROW_OFF * EXA[0], ty = rTmp[1], tz = rTmp[2] + CARD_ROW_OFF * EXA[2] + 0.1;
          out[0] += (tx - out[0]) * t; out[1] += (ty - out[1]) * t + Math.sin(t * PI) * 3.0; out[2] += (tz - out[2]) * t;
        }
        return out;
      }
      if (u < ROW_FLY0) {
        // riding the amber card at its right end
        cardAt(rowCard, u, out);
        out[0] += CARD_ROW_OFF * EXA[0]; out[2] += CARD_ROW_OFF * EXA[2] + 0.1;
        return out;
      }
      // across to the box and into the first drive
      var w = (u - ROW_FLY0) / (ROW_IN - ROW_FLY0);
      rowWay(sm(w), out);
      if (u > ROW_IN) out[1] += 0.03 * Math.sin(time * 0.7);
      return out;
    }
    // where the camera is sharp: the book, the app, the box, then the surveillance camera
    var FOC = [[SPX + 2.5, 4.8, SPZ + 1.5], [AX, AY - 0.5, AZ], [NX, 4.5, NZ + 2], [CAMP[0] - CAMD[0] * 0.8, CAMP[1] - CAMD[1] * 0.8, CAMP[2] - CAMD[2] * 0.8]];
    var FOCU = [0.15, 0.36, 0.59, 0.69];
    function focusAt(u, out) {
      var q = 0;
      while (q < FOCU.length - 2 && u > FOCU[q + 1]) q++;
      var t = sm((u - FOCU[q]) / (FOCU[q + 1] - FOCU[q]));
      for (var c = 0; c < 3; c++) out[c] = FOC[q][c] + (FOC[q + 1][c] - FOC[q][c]) * t;
      return out;
    }

    return {
      camera: [
        { u: 0.15, pos: [-26.5, 8.2, 10.0], look: [-36.2, 4.8, -3.5], tall: [-32.5, 3.0, -3.5], fov: 44, blur: 8 },
        { u: 0.36, pos: [-10.5, 8.2, 21], look: [-16.5, 7.0, -8], tall: [-10, 4.6, -8], fov: 42, blur: 8 },
        { u: 0.59, pos: [7, 11.5, 21], look: [11.5, 5.5, -16], tall: [15, 3.5, -16], fov: 46, blur: 7 },
        // close to the camera, which stands large right of centre with its cone falling to the lower left and its
        // recording line running back into the box; the box and the cloud stand small and soft behind it at
        // the right. The view arrives before the row does, and holds while the row comes home
        { u: 0.69, pos: VIEW4, look: [7.74, 5.6, 12.54], tall: [10.48, 4.21, 12.11], fov: 46, blur: 9 },
        { u: 0.785, pos: VIEW4, look: [7.74, 5.6, 12.54], tall: [10.48, 4.21, 12.11], fov: 46, blur: 9 }
      ],
      row: function (u, time, out) { return rowAt(u, time, out); },
      anchors: {
        sites: [SPX + 2.6, PY0 + PH + 0.7, SPZ + 0.8],
        app: function (u, time, out) { return A2W(2.5, AH / 2 + 0.3, 0, out); },
        nas: [NX, BY1 + 0.5, FRONT],
        copy: CL2W(CLOUD, -0.6, 4.0, [0, 0, 0]),
        cams: [CAMP[0], CAMP[1] + 0.6, CAMP[2]]
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        // from END_U0 everything fades; by END_U1 the lights and the solids are dark and the shapes are dust
        var end = sm((u - END_U0) / (END_U1 - END_U0));
        var pr = api.presence * (1 - end);
        var keepF = 1 - 0.8 * end;
        // ---- 1 the pages turn
        for (var q = 0; q < NP; q++) {
          var tp = turnP(q, u);
          pageUni.uTh.value[q] = pageAngle(q, u);
          pageUni.uBend.value[q] = 0.45 * Math.sin(tp * PI);
        }
        // the page at the front of the waiting ones and the page turning shine; the others are quieter
        var turned = 0;
        for (q = 0; q < NP - 1; q++) turned += turnP(q, u);
        for (q = 0; q < NP; q++) {
          var place = q - turned;                       // 0: at the front of the right-hand side
          var lit = place > -0.02 ? 0.22 + 1.0 * sm(1 - place) : 0.26 + 0.96 * sm(1 + place * 1.6);
          pageUni.uLit.value[q] = lit;
        }
        // once their screen is over (by u 0.30) the pages go out and the spine and its floor marks turn to dim dust
        var later = sm((u - 0.22) / 0.08);
        pageUni.uAmt.value = pr * (1 - later);
        pages.visible = pageUni.uAmt.value > 0.002;
        api.setFormed(0, (1 - 0.88 * later) * keepF);
        api.setBlend(0, 1);
        // ---- 2 the app, which turns to dim dust and sinks away once its screen is over
        var appIn = sm((u - 0.15) / 0.1), appGone = sm((u - 0.40) / 0.07);
        var appF = (0.15 + 0.85 * appIn) * (1 - appGone) + 0.1 * appGone;
        api.setFormed(1, appF);
        api.setFormed(2, appF);
        // for the camera's screen the app's dust drifts off to the left and thins out (its place stands in the
        // left of that view), so that it does not hang there as a grey cloud
        var away = sm((u - 0.6) / 0.07);
        Msp.makeTranslation(AX - 34 * away, AY, AZ); Mtmp.makeScale(1 + 0.6 * away, 1 + 0.2 * away, 1 + 0.6 * away); Msp.multiply(Mtmp);
        Mtmp.makeTranslation(-AX, -AY, -AZ); Msp.multiply(Mtmp);
        api.setGroup(1, Msp); api.setGroup(2, Msp);
        api.setBlend(1, 1);
        api.setBlend(2, cardV(u), CARD_SOFT);
        appUni.uList.value = 6 * sm((u - 0.2) / 0.16) + 0.25 * Math.sin(time * 0.15);
        appUni.uRing.value = 0.08 + 0.75 * cardV(u);
        appUni.uDim.value = 1 - 0.6 * appGone;
        var sink = appGone > 0 ? AY + AH / 2 + 0.4 - (AH + 0.8) * appGone : 1e5;
        appUni.uSink.value = Math.min(cu.uCut.value, sink);
        appCoreUni.uCut.value = Math.min(cu.uCut.value, sink);
        appScreen.visible = appGone < 0.999;
        appBack.visible = appGone < 0.999;
        cardAt(rowCard, u, rTmp);
        rowFrame.position.set(rTmp[0] + EXA[0] * 0.02, rTmp[1], rTmp[2] + 0.03);
        rfMat.uniforms.uAmt.value = pr * appIn * (1 - appGone);
        rowFrame.visible = rfMat.uniforms.uAmt.value > 0.002;
        // ---- 3 the box, the files flowing in by themselves, the copy in the cloud
        var boxIn = sm((u - 0.34) / 0.1);
        // on the camera's screen the box steps back: its points and its glow a little quieter
        var back4 = sm((u - 0.6) / 0.06);
        api.setFormed(3, (0.15 + 0.85 * boxIn) * (1 - 0.2 * back4) * keepF);
        api.setBlend(3, 1);
        api.setFormed(4, (0.2 + 0.8 * sm((u - 0.38) / 0.08)) * keepF);
        api.setBlend(4, markV(u), MARK_SOFT);
        api.setFormed(6, (0.15 + 0.85 * boxIn) * keepF);
        // group 6 follows u; at the end it steps back a little, so the two amber places turn cool again while
        // the drive lights and the cloud stay as they are
        api.setBlend(6, u <= END_U0 ? u : END_U0 - 0.1 * sm((u - END_U0) / 0.02), TL_SOFT);
        // the box sinks into the floor as the scene ends
        if (end > 0) cu.uCut.value = Math.min(cu.uCut.value, BY1 + 0.3 - (BY1 + 0.6) * end);
        // the arrow makes one turn while the files flow in
        var turn = clamp01((u - RING_U0) / (RING_U1 - RING_U0));
        ringUni.uTurn.value = turn < 1 ? sm(turn) : 0;
        // and goes out once the camera's screen comes, so that it stays out of that picture
        ringUni.uDone.value = sm((u - RING_U1) / 0.02);
        ringUni.uAmt.value = pr * sm((u - 0.42) / 0.04) * (1 - sm((u - 0.6) / 0.06));
        ringMesh.visible = ringUni.uAmt.value > 0.002;
        // each drive fills as its copies arrive
        var fl = glowUni.uFill.value;
        fl.set(sm((u - DRIVE_ON[0] + 0.03) / 0.04), sm((u - DRIVE_ON[1] + 0.03) / 0.04), sm((u - DRIVE_ON[2] + 0.03) / 0.04), sm((u - DRIVE_ON[3] + 0.03) / 0.04));
        glowUni.uCalm.value = sm((u - ROW_IN) / 0.03);
        glowUni.uTime.value = time;
        // kept a good deal below white, so the drive bays and the amber row inside them can be read
        glowUni.uAmt.value = pr * boxIn * 0.68 * (1 - 0.6 * back4);
        glow.visible = glowUni.uAmt.value > 0.002;
        spillMat.uniforms.uAmt.value = pr * boxIn * (0.4 + 0.35 * sm((u - 0.5) / 0.06)) * (1 - 0.6 * back4);
        spill.visible = spillMat.uniforms.uAmt.value > 0.002;
        // the computers' screens keep a soft glow; nobody has to be there for the copies to be made
        for (q = 0; q < PCS.length; q++) pcUni.uOn.value[q] = 1;
        pcUni.uAmt.value = pr * boxIn;
        pcGlow.visible = pcUni.uAmt.value > 0.002;
        // the lines the files flow along: drawn out from each computer just before the files leave, fading
        // once the files are in
        var fu = flowLines.material.uniforms;
        fu.uHead.value = sm((u - (MARK_U0 - 0.03)) / 0.03);
        fu.uTail.value = -1;
        fu.uFlow.value = time * 0.25 + u * 40;
        fu.uAmt.value = pr * sm((u - MARK_U0 + 0.035) / 0.01) * (1 - 0.85 * sm((u - 0.552) / 0.03));
        flowLines.visible = fu.uAmt.value > 0.002;
        // all the copies are in: a ring widens once on the floor
        var a1 = (u - 0.548) / 0.036;
        pulseFloor.uniforms.uR.value = 0.15 + 0.8 * sm(a1);
        pulseFloor.uniforms.uAmt.value = pr * (a1 > 0 && a1 < 1 ? Math.sin(PI * a1) : 0);
        // the box's contents rise to the cloud, and the cloud lights up
        var uu = upLine.material.uniforms;
        uu.uHead.value = sm((u - UP_U0) / (UP_U1 - UP_U0));
        uu.uAmt.value = pr * (u > UP_U0 ? 1 : 0) * (1 - 0.6 * sm((u - CLOUD_ON - 0.005) / 0.03));
        upLine.visible = uu.uAmt.value > 0.002;
        cgMat.uniforms.uAmt.value = pr * sm((u - CLOUD_ON + 0.004) / 0.015);
        cloudGlow.visible = cgMat.uniforms.uAmt.value > 0.002;
        var a3 = (u - CLOUD_ON) / 0.05;
        pulseCloud.uniforms.uR.value = 0.15 + 0.8 * sm(a3);
        pulseCloud.uniforms.uAmt.value = pr * (a3 > 0 && a3 < 1 ? Math.sin(PI * a3) : 0);
        // later the row's copy rises the same way, in amber
        var au = upAmber.material.uniforms;
        var at = sm((u - AMB_U0) / (AMB_U1 - AMB_U0));
        au.uHead.value = at; au.uTail.value = at - 0.3;
        au.uAmt.value = pr * (u > AMB_U0 ? 1 : 0) * (1 - sm((u - CLOUD_AMBER) / 0.02));
        upAmber.visible = au.uAmt.value > 0.002;
        // ---- 4 the camera, its recording, the row coming home
        api.setFormed(5, keepF);
        api.setBlend(5, sm((u - CAM_U0 + 0.02) / 0.08), 0.3);
        coneMat.uniforms.uAmt.value = pr * sm((u - CAM_U0 - 0.04) / 0.05);
        cone.visible = coneMat.uniforms.uAmt.value > 0.002;
        // the recording line is drawn out from the camera to the box, then pulses keep running along it
        var lu = linkLine.material.uniforms;
        lu.uHead.value = sm((u - CAM_U0 - 0.02) / 0.09);
        lu.uFlow.value = time * 0.3 + u * 20;
        lu.uAmt.value = pr * sm((u - CAM_U0 - 0.02) / 0.02);
        linkLine.visible = lu.uAmt.value > 0.002;
        // the row's way, lit behind it while it flies, then gone
        var wu = wayLine.material.uniforms;
        var wt = sm((u - ROW_FLY0) / (ROW_IN - ROW_FLY0));
        wu.uHead.value = wt; wu.uTail.value = wt - 0.35;
        wu.uAmt.value = pr * (u > ROW_FLY0 ? 1 : 0) * (1 - sm((u - ROW_IN) / 0.03));
        wayLine.visible = wu.uAmt.value > 0.002;
        var a2 = (u - ROW_IN) / 0.05;
        pulseRow.uniforms.uR.value = 0.15 + 0.8 * sm(a2);
        pulseRow.uniforms.uAmt.value = pr * (a2 > 0 && a2 < 1 ? Math.sin(PI * a2) : 0);
        for (q = 0; q < pulseMeshes.length; q++) pulseMeshes[q].visible = pulseMats[q].uniforms.uAmt.value > 0.002;
        // ---- dust
        api.setFormed(7, 0.15);
        api.setBlend(7, 1);
        focusAt(u, fOut);
        api.setFocus(fOut[0], fOut[1], fOut[2]);
      },
      dispose: function () {
        pageTex.dispose(); appTex.dispose(); appMat.dispose(); appCore.dispose();
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        lights.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      }
    };
  }
});
