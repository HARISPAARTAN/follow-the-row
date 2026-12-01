// Scene 6, "The site": a building site at blue hour, a plot in the city. Four screens.
// 1 A frame of five floors goes up floor by floor under a tower crane: the points of every floor wait in a
//   stack of slowly turning rings of light above the plot and stream down into place, the floor being built
//   marked by an amber line.
// 2 A marker lights up on the top floor (a finding); a line of light runs from it down the building and along
//   the ground to a phone in a clamp on a site table (the finding is recorded on the phone).
// 3 The light runs on to a filing station at the site container (it is filed) and an envelope about as wide
//   as the phone lifts off, pauses high on the right and flies away to the far end of the square (the report
//   goes out); the camera is close on the phone, and the frame behind it steps back to a softer light.
// 4 Beside the containers (which fall apart into dust as this screen comes) stands a glass board of leads:
//   six stage columns of cards. Two cards slide one stage to the right; the row's card, an amber frame,
//   travels stage by stage to the last one and lights up.
//
// What each part of the scene does here:
//   pos / kind      the finished frame, the crane, the site, the phone, the board; for the path: dim dust round
//                   its place; for the three moving cards: the column they end in
//   alt / kindAlt   for the floors: their place in the rings above the plot; for the path: its place, amber;
//                   for the moving cards: the column they start in
//   delay           floors: around the building and from the bottom up; path: how far along the path;
//                   moving cards: one after the other
//   group           0..4 the five floors (0 also holds the board, its cards and the two containers), 5 the
//                   crane's turning top, 6 hook and load, 7 everything else
//   setBlend        floors stream down one after another (u 0.02 .. 0.28); group 7 gathers the path behind the
//                   row and lets it go back to cool dust from u 0.60; group 0, once its floor stands, turns the
//                   containers to dust, lights the board and moves the cards (u 0.63 .. 0.68)
//   setGroup        the rings turn while they wait; the crane's top turns; the hook follows the floor being built
//   row / anchors   the row rides up with the floor being built, waits at the marker, runs the path to the
//                   filing station, then hops to the board and rides the last card; floor, crane, phone, filed
//                   and board for the page's labels
//   solids          a dark inner volume that grows with the frame, the containers, the table, the board's back,
//                   the phone and its screen (a canvas drawn once, four states side by side)
//   lights          the line of light, the amber line of the floor being built, the crane's cable, rings that
//                   widen once at each station, the envelope and its fading streak, the board's glass
SHOW.scenes.push({
  id: 'site', order: 6,
  leave: 'swirl',
  touch: 1,
  mood: { top: '#0d1e23', bottom: '#061013', horizon: '#1a3236', cool: '#eef7f6' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var tallF = clamp01((1.3 - (ctx.aspect || 1.6)) / 0.6);   // 1 on an upright screen
    var n = 0;
    var PI = Math.PI, TAU = Math.PI * 2;

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = clamp01(v); return v * v * (3 - 2 * v); }

    // ---------------- layout (metres, scene-local)
    var BX = 0, BZ = -21, BW = 18, BD = 12, FH = 3.6, NF = 5;
    var bx0 = BX - BW / 2, bx1 = BX + BW / 2, bz0 = BZ - BD / 2, bz1 = BZ + BD / 2;   // bz1: the front face
    var COLX = [-9, -4.5, 0, 4.5, 9], COLZ = [-27, -23, -19, -15];
    var CORE = { x0: -2, x1: 2, z0: -26, z1: -22 };
    var RING_R = 8.2, RING_Y0 = 20.2, RING_DY = 1.25, DASHES = 44, RING_LEAD = 0.55;
    var SWEEP0 = 1.9;                                    // where around the building each floor starts filling
    // the crane
    var MX = -16, MZ = -30, MH = 33, JY = 33.6, JIB = 31, CJIB = 11;
    // the phone on its table, and the filing station at the container
    var TX = -1.12, TZ = 34.1, TOP = 0.95;
    var PW = 0.77, PHh = 1.68, PD = 0.075, PY = 1.98, PSI = 0.04, PTILT = -0.12;
    var SX = -6.6, SZ = 10.4;
    var CA = { x: -11.3, z: 11.2, l: 6.06, w: 2.44, h: 2.59 };     // container A, long side along x
    var CB = { x: -12.2, z: 7.3, l: 6.06, w: 2.44, h: 2.59 };     // container B, behind it
    var MARK = { x: 2.25, y: 16.2, z: bz1 + 0.32 };              // the marker on the top floor's front

    // ---------------- the story's clock, all from u
    var F0 = 0.02, FS = 0.04, FD = 0.10;                // floor f streams down from F0 + f * FS for FD
    function floorP(f, u) { return clamp01((u - (F0 + f * FS)) / FD); }
    function builtF(u) { var s = 0; for (var f = 0; f < NF; f++) s += floorP(f, u); return s; }
    var U_MARK = 0.295, U_RUN = 0.31, U_PHONE = 0.35, U_FILE = 0.44, U_SEND0 = 0.455, U_SEND1 = 0.70;
    var U_HOP0 = 0.60, U_HOP1 = 0.645;                 // the row hops from the filing station to the board
    var U_COOL = 0.60;                                  // from here the path goes back to cool dust

    // ---------------- writing points
    // mode 0: a still point (second place = home); mode 1: a floor point (second place on its ring);
    // mode 3: a path point (home is dust round it, its second place is on the path); mode 4: a moving card;
    // mode 5: a container point (second place on the container, home is dust round it)
    var mode = 0, eK = 0, eKA = 0, eS = 1, eG = 7, eD = 0, eF = 0, eR = 3, eDX = 0;
    // group 0: its floor uses the lower part of the blend (delays times F0D), the cards the upper part
    // CONT_D: the containers cross (into dust) just as the board lights up; with group 0 held at 0.5 and a soft
    // of 0.15 or 0.07 it stays beyond every point's crossing until the board's screen comes
    var F0D = 0.4, CARD_D = [0.72, 0.81], CARD_SOFT = 0.07, CONT_D = 0.62;
    var DASH_P = TAU / DASHES;
    function emit(x, y, z) {
      if (n >= N) return;
      var i3 = n * 3;
      pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
      if (mode === 1) {
        var th = Math.atan2(z - BZ, x - BX);
        var dir = (eF % 2 === 0) ? 1 : -1;
        var a = th + RING_LEAD * dir;
        var di = Math.floor(a / DASH_P);
        var ar = (di + 0.1 + 0.66 * R()) * DASH_P;
        var rr = RING_R + eF * 0.2 + (R() - 0.5) * 0.45;
        alt[i3] = BX + Math.cos(ar) * rr;
        alt[i3 + 1] = RING_Y0 + eF * RING_DY + (R() - 0.5) * 0.28;
        alt[i3 + 2] = BZ + Math.sin(ar) * rr;
        var sw = (th - SWEEP0) / TAU; sw -= Math.floor(sw);
        var sub = clamp01((y - eF * FH) / (FH + 0.4));
        delay[n] = Math.min(1, 0.02 + 0.32 * sw + 0.16 * sub + 0.16 * R()) * (eF === 0 ? F0D : 1);
        kindAlt[n] = R() < 0.05 ? 3 : 0;
      } else if (mode === 3) {
        // a path point: at home it is loose dust round its place, the place itself is its second place
        var ca3 = R() * TAU, cr3 = eR * Math.sqrt(R()), cy3 = (R() - 0.35) * eR;
        alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
        pos[i3] = x + Math.cos(ca3) * cr3; pos[i3 + 1] = Math.max(0.15, y + cy3); pos[i3 + 2] = z + Math.sin(ca3) * cr3;
        kindAlt[n] = eKA; delay[n] = eD;
      } else if (mode === 4) {
        // a moving card: it starts at x (its second place) and ends eDX further right (home)
        alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
        pos[i3] = x + eDX;
        kindAlt[n] = eKA; delay[n] = eD;
      } else if (mode === 5) {
        // a container point: its second place is on the container (in its colour), at home it is dim dust
        // round it, so the containers fall apart into dust when the board's screen comes
        alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
        var ca5 = R() * TAU, cr5 = 3.2 * Math.sqrt(R());
        pos[i3] = x + Math.cos(ca5) * cr5; pos[i3 + 1] = Math.max(0.15, y + (R() - 0.3) * 2.6); pos[i3 + 2] = z + Math.sin(ca5) * cr5;
        kindAlt[n] = eK; delay[n] = eD;
      } else {
        alt[i3] = x; alt[i3 + 1] = y; alt[i3 + 2] = z;
        kindAlt[n] = eKA; delay[n] = eD;
      }
      kind[n] = mode === 5 ? 1 : eK; size[n] = eS * (0.85 + 0.3 * R()); group[n] = eG;
      n++;
    }
    function set(m, g, k, ka, s, d) { mode = m; eG = g; eK = k; eKA = ka === undefined ? k : ka; eS = s; eD = d || 0; }
    // a line of points; dens is points per metre on high detail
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
    function rectXZ(x0, z0, x1, z1, y, dens, jit) {
      line(x0, y, z0, x1, y, z0, dens, jit); line(x0, y, z1, x1, y, z1, dens, jit);
      line(x0, y, z0, x0, y, z1, dens, jit); line(x1, y, z0, x1, y, z1, dens, jit);
    }
    function circleXZ(cx, cz, y, r, dens, jit) {
      var m = Math.max(8, Math.round(TAU * r * dens * Q));
      for (var i = 0; i < m; i++) {
        var a = (i + R()) / m * TAU;
        emit(cx + Math.cos(a) * r + (R() - 0.5) * jit, y, cz + Math.sin(a) * r + (R() - 0.5) * jit);
      }
    }
    function faceFill(x0, y0, z0, ux, uy, uz, vx, vy, vz, count) {
      var m = Math.round(count * Q);
      for (var i = 0; i < m; i++) { var a = R(), b = R(); emit(x0 + ux * a + vx * b, y0 + uy * a + vy * b, z0 + uz * a + vz * b); }
    }

    // ---------------- the frame: five floors, each its own group, waiting on its ring until it streams down
    var f, i, j, x, z;
    function isEdgeCol(cx, cz) { return cx === COLX[0] || cx === COLX[4] || cz === COLZ[0] || cz === COLZ[3]; }
    for (f = 0; f < NF; f++) {
      eF = f;
      var y0 = f * FH, y1 = (f + 1) * FH;
      // columns: four corner lines each, the outer ones dense
      for (i = 0; i < COLX.length; i++) {
        for (j = 0; j < COLZ.length; j++) {
          var cx = COLX[i], cz = COLZ[j], edge = isEdgeCol(cx, cz), h = 0.22;
          set(1, f, 0, 0, edge ? 0.85 : 0.6);
          var dc = edge ? 34 : 10;
          line(cx - h, y0, cz - h, cx - h, y1 - 0.3, cz - h, dc); line(cx + h, y0, cz - h, cx + h, y1 - 0.3, cz - h, dc);
          line(cx - h, y0, cz + h, cx - h, y1 - 0.3, cz + h, dc); line(cx + h, y0, cz + h, cx + h, y1 - 0.3, cz + h, dc);
        }
      }
      // the slab edge: two bright lines round the floor, a little outside the columns
      var o = 0.3;
      set(1, f, 0, 0, 0.95);
      rectXZ(bx0 - o, bz0 - o, bx1 + o, bz1 + o, y1, 62, 0.03);
      set(1, f, 0, 0, 0.7);
      rectXZ(bx0 - o, bz0 - o, bx1 + o, bz1 + o, y1 - 0.32, 40, 0.03);
      // beams between the columns, quieter
      set(1, f, 1, 1, 0.55);
      for (j = 1; j < COLZ.length - 1; j++) line(bx0, y1 - 0.3, COLZ[j], bx1, y1 - 0.3, COLZ[j], 18);
      for (i = 1; i < COLX.length - 1; i++) line(COLX[i], y1 - 0.3, bz0, COLX[i], y1 - 0.3, bz1, 18);
      // the slab itself, a sparse dim face
      set(1, f, 1, 1, 0.38);
      faceFill(bx0, y1, bz0, BW, 0, 0, 0, 0, BD, 1500);
      // the core: four corner lines and its outline at the slab
      set(1, f, 0, 0, 0.6);
      line(CORE.x0, y0, CORE.z0, CORE.x0, y1, CORE.z0, 22); line(CORE.x1, y0, CORE.z0, CORE.x1, y1, CORE.z0, 22);
      line(CORE.x0, y0, CORE.z1, CORE.x0, y1, CORE.z1, 22); line(CORE.x1, y0, CORE.z1, CORE.x1, y1, CORE.z1, 22);
      rectXZ(CORE.x0, CORE.z0, CORE.x1, CORE.z1, y1 + 0.02, 30);
      // scaffolding on the west face: standards, ledgers, a deck and braces on the outer plane
      var sxO = bx0 - 1.55, sxI = bx0 - 0.65;
      set(1, f, 0, 1, 0.5);
      for (z = bz0 - 0.4; z <= bz1 + 0.45; z += 2.15) { line(sxO, y0, z, sxO, y1, z, 16); line(sxI, y0, z, sxI, y1, z, 12); }
      set(1, f, 1, 1, 0.48);
      line(sxO, y0 + 1.8, bz0 - 0.4, sxO, y0 + 1.8, bz1 + 0.5, 14); line(sxI, y0 + 1.8, bz0 - 0.4, sxI, y0 + 1.8, bz1 + 0.5, 10);
      set(1, f, 0, 1, 0.5);
      line(sxO, y1 - 0.05, bz0 - 0.4, sxO, y1 - 0.05, bz1 + 0.5, 18); line(sxI, y1 - 0.05, bz0 - 0.4, sxI, y1 - 0.05, bz1 + 0.5, 14);
      set(1, f, 1, 1, 0.42);
      for (z = bz0 - 0.4; z < bz1; z += 4.3) line(sxO, y0, z, sxO, y1, Math.min(bz1 + 0.45, z + 4.3), 9);
      // the top floor gets a parapet rail
      if (f === NF - 1) {
        set(1, f, 0, 0, 0.7);
        rectXZ(bx0 - o, bz0 - o, bx1 + o, bz1 + o, y1 + 1.05, 34, 0.02);
        for (x = bx0; x <= bx1 + 0.01; x += 2.25) { line(x - o * 0 , y1, bz1 + o, x, y1 + 1.05, bz1 + o, 14); line(x, y1, bz0 - o, x, y1 + 1.05, bz0 - o, 10); }
      }
    }
    mode = 0;

    // ---------------- the ground slab the frame stands on (still)
    set(0, 7, 0, 0, 0.75);
    rectXZ(bx0 - 0.6, bz0 - 0.6, bx1 + 0.6, bz1 + 0.6, 0.05, 40, 0.03);
    set(0, 7, 1, 1, 0.5);
    rectXZ(bx0 - 0.3, bz0 - 0.3, bx1 + 0.3, bz1 + 0.3, 0.3, 20, 0.02);

    // ---------------- the crane: the mast stands still, its top turns (group 5)
    var mh = 0.9;
    set(0, 7, 0, 0, 0.7);
    line(MX - mh, 0.6, MZ - mh, MX - mh, MH, MZ - mh, 34); line(MX + mh, 0.6, MZ - mh, MX + mh, MH, MZ - mh, 34);
    line(MX - mh, 0.6, MZ + mh, MX - mh, MH, MZ + mh, 34); line(MX + mh, 0.6, MZ + mh, MX + mh, MH, MZ + mh, 34);
    set(0, 7, 0, 1, 0.5);
    var step = 1.8, yy;
    for (yy = 0.6; yy < MH - 0.1; yy += step) {
      var y2 = Math.min(MH, yy + step);
      line(MX - mh, yy, MZ + mh, MX + mh, y2, MZ + mh, 12); line(MX + mh, yy, MZ - mh, MX - mh, y2, MZ - mh, 12);
      line(MX - mh, yy, MZ - mh, MX - mh, y2, MZ + mh, 12); line(MX + mh, yy, MZ + mh, MX + mh, y2, MZ - mh, 12);
      rectXZ(MX - mh, MZ - mh, MX + mh, MZ + mh, y2, 8);
    }
    set(0, 7, 0, 0, 0.6);
    boxEdges(MX - 2.2, 0.02, MZ - 2.2, MX + 2.2, 0.6, MZ + 2.2, 26);
    // the turning top, built pointing along +x
    set(0, 5, 0, 0, 0.75);
    var jz = 0.75, jx0 = MX + mh, jx1 = MX + JIB, jtop = JY + 1.6;
    line(jx0, JY, MZ - jz, jx1, JY, MZ - jz, 36); line(jx0, JY, MZ + jz, jx1, JY, MZ + jz, 36);
    line(jx0, jtop, MZ, jx1 - 1, JY + 0.3, MZ, 36);
    set(0, 5, 0, 1, 0.5);
    for (x = jx0; x < jx1 - 0.5; x += 1.6) {
      var tt = (x - jx0) / (jx1 - jx0), ht = jtop + (JY + 0.3 - jtop) * tt, x2 = Math.min(jx1, x + 1.6);
      var ht2 = jtop + (JY + 0.3 - jtop) * ((x2 - jx0) / (jx1 - jx0));
      line(x, JY, MZ - jz, x2, ht2, MZ, 10); line(x, JY, MZ + jz, x2, ht2, MZ, 10);
      line(x, JY, MZ - jz, x, JY, MZ + jz, 8);
      line(x, ht, MZ, x2, JY, MZ - jz, 6);
    }
    // counter-jib, its rail and the counterweights
    set(0, 5, 0, 0, 0.7);
    var cx0 = MX - mh, cx1 = MX - CJIB;
    line(cx0, JY, MZ - 1, cx1, JY, MZ - 1, 30); line(cx0, JY, MZ + 1, cx1, JY, MZ + 1, 30);
    set(0, 5, 0, 1, 0.5);
    line(cx0, JY + 1.0, MZ - 1, cx1 + 2, JY + 1.0, MZ - 1, 14); line(cx0, JY + 1.0, MZ + 1, cx1 + 2, JY + 1.0, MZ + 1, 14);
    for (x = cx0; x > cx1; x -= 1.8) line(x, JY, MZ - 1, x, JY, MZ + 1, 10);
    set(0, 5, 0, 0, 0.6);
    for (i = 0; i < 3; i++) boxEdges(cx1 + 0.3 + i * 0.85, JY - 2.4, MZ - 1.1, cx1 + 1.0 + i * 0.85, JY - 0.1, MZ + 1.1, 18);
    // tower head and the ties from its apex
    var AX = MX, AY = JY + 7.5;
    set(0, 5, 0, 0, 0.7);
    line(MX - mh, JY + 0.2, MZ - mh, AX, AY, MZ, 26); line(MX + mh, JY + 0.2, MZ - mh, AX, AY, MZ, 26);
    line(MX - mh, JY + 0.2, MZ + mh, AX, AY, MZ, 26); line(MX + mh, JY + 0.2, MZ + mh, AX, AY, MZ, 26);
    set(0, 5, 0, 1, 0.45);
    line(AX, AY, MZ, MX + 19, JY + 1.0, MZ, 9); line(AX, AY, MZ, MX + 29, JY + 0.4, MZ, 8);
    line(AX, AY, MZ, cx1 + 1, JY + 1.0, MZ - 0.8, 9); line(AX, AY, MZ, cx1 + 1, JY + 1.0, MZ + 0.8, 9);
    // the cab, with its window
    set(0, 5, 0, 0, 0.6);
    boxEdges(MX + 1.0, JY - 2.4, MZ + 1.0, MX + 2.7, JY - 0.2, MZ + 2.8, 26);
    set(0, 5, 3, 3, 0.45);
    rectXZ(MX + 1.15, MZ + 2.82, MX + 2.55, MZ + 2.82, JY - 0.9, 30);
    faceFill(MX + 1.15, JY - 2.0, MZ + 2.82, 1.4, 0, 0, 0, 1.2, 0, 140);
    set(0, 5, 0, 1, 0.5);
    circleXZ(MX, MZ, JY - 0.15, 1.4, 18, 0.02);
    // a lamp at the jib tip, white-hot
    set(0, 5, 3, 3, 0.8);
    for (i = 0; i < Math.round(60 * Q) + 6; i++) emit(jx1 - 0.2 + (R() - 0.5) * 0.25, JY + 0.1 + (R() - 0.5) * 0.25, MZ + (R() - 0.5) * 0.25);
    for (i = 0; i < Math.round(60 * Q) + 6; i++) emit(AX + (R() - 0.5) * 0.25, AY + 0.2 + (R() - 0.5) * 0.25, MZ + (R() - 0.5) * 0.25);

    // ---------------- hook and load (group 6, built round the hook's top at the origin)
    set(0, 6, 0, 0, 0.7);
    boxEdges(-0.3, -0.95, -0.22, 0.3, 0, 0.22, 60);
    set(0, 6, 0, 1, 0.45);
    line(0, -1.0, 0, -1.7, -2.9, -0.6, 14); line(0, -1.0, 0, 1.7, -2.9, -0.6, 14);
    line(0, -1.0, 0, -1.7, -2.9, 0.6, 14); line(0, -1.0, 0, 1.7, -2.9, 0.6, 14);
    set(0, 6, 0, 0, 0.75);
    boxEdges(-1.9, -3.45, -0.7, 1.9, -2.9, 0.7, 50);
    set(0, 6, 1, 1, 0.4);
    faceFill(-1.9, -2.9, -0.7, 3.8, 0, 0, 0, 0, 1.4, 500);

    // ---------------- the site: fence, two containers, a stack of slabs, a floodlight mast
    set(0, 7, 1, 1, 0.55);
    function fence(ax, az, bx, bz) {
      var dx = bx - ax, dz = bz - az, L = Math.sqrt(dx * dx + dz * dz), m = Math.ceil(L / 3.4);
      set(0, 7, 0, 0, 0.5); line(ax, 2.0, az, bx, 2.0, bz, 10);
      set(0, 7, 1, 1, 0.45); line(ax, 0.15, az, bx, 0.15, bz, 6); line(ax, 1.05, az, bx, 1.05, bz, 4);
      set(0, 7, 0, 1, 0.45);
      for (var q = 0; q <= m; q++) { var t = q / m; line(ax + dx * t, 0, az + dz * t, ax + dx * t, 2.0, az + dz * t, 14); }
    }
    fence(-52, -46, 48, -46); fence(-52, -46, -52, 30); fence(48, -46, 48, 22);
    fence(-52, 30, -30, 30);
    // the containers stand beside the board's screen as a dark block, so they belong to group 0 and turn to
    // dust (CONT_D, just as the board lights up) when that screen comes; until then they stand
    function cset(k, s) { set(5, 0, k, k, s, CONT_D); }
    function container(c, alongX) {
      var hx = alongX ? c.l / 2 : c.w / 2, hz = alongX ? c.w / 2 : c.l / 2;
      cset(0, 0.75);
      boxEdges(c.x - hx, 0.02, c.z - hz, c.x + hx, c.h, c.z + hz, 46, 0.02);
      // ribs on the long sides
      cset(1, 0.45);
      var L2 = alongX ? c.l : c.l;
      for (var s = 0.3; s < L2 - 0.2; s += 0.32) {
        if (alongX) { line(c.x - hx + s, 0.1, c.z + hz, c.x - hx + s, c.h - 0.1, c.z + hz, 5); line(c.x - hx + s, 0.1, c.z - hz, c.x - hx + s, c.h - 0.1, c.z - hz, 3); }
        else { line(c.x + hx, 0.1, c.z - hz + s, c.x + hx, c.h - 0.1, c.z - hz + s, 5); }
      }
      // a lit window on the long side facing the viewer
      cset(3, 0.5);
      var wx = c.x - hx + 1.2, wz = c.z + hz + 0.02;
      if (alongX) {
        line(wx, 1.1, wz, wx + 1.3, 1.1, wz, 40); line(wx, 2.0, wz, wx + 1.3, 2.0, wz, 40);
        line(wx, 1.1, wz, wx, 2.0, wz, 40); line(wx + 1.3, 1.1, wz, wx + 1.3, 2.0, wz, 40);
        cset(0, 0.35); faceFill(wx, 1.1, wz, 1.3, 0, 0, 0, 0.9, 0, 260);
      }
      // the doors on the end
      cset(0, 0.55);
      var ex = alongX ? c.x + hx + 0.02 : c.x;
      if (alongX) { line(ex, 0.1, c.z, ex, c.h - 0.1, c.z, 30); line(ex, 0.4, c.z - hz + 0.3, ex, 0.4, c.z + hz - 0.3, 20); }
    }
    container(CA, true);
    container(CB, true);
    mode = 0;
    // a stack of precast slabs on timbers
    set(0, 7, 0, 0, 0.6);
    var SLX = -28, SLZ = -12;
    for (i = 0; i < 5; i++) {
      var sy = 0.12 + i * 0.36;
      boxEdges(SLX - 2.1, sy, SLZ - 0.65, SLX + 2.1, sy + 0.24, SLZ + 0.65, 30);
    }
    set(0, 7, 1, 1, 0.45);
    for (i = 0; i < 5; i++) { line(SLX - 1.4, i * 0.36, SLZ - 0.7, SLX - 1.4, i * 0.36, SLZ + 0.7, 20); line(SLX + 1.4, i * 0.36, SLZ - 0.7, SLX + 1.4, i * 0.36, SLZ + 0.7, 20); }
    // a floodlight mast with four lamps, white-hot
    var LX = -34, LZ = -8;
    set(0, 7, 0, 1, 0.55);
    line(LX, 0, LZ, LX, 11, LZ, 26);
    line(LX - 1.2, 11, LZ, LX + 1.2, 11, LZ, 30);
    set(0, 7, 3, 3, 0.75);
    for (i = 0; i < 4; i++) {
      var lx = LX - 1.05 + i * 0.7;
      for (j = 0; j < Math.round(70 * Q) + 8; j++) emit(lx + (R() - 0.5) * 0.35, 11.4 + (R() - 0.5) * 0.25, LZ + 0.1 + (R() - 0.5) * 0.06);
    }
    // a faint setting-out grid on the ground in front of the frame
    set(0, 7, 1, 1, 0.4);
    for (x = -12; x <= 12; x += 6) line(x, 0.04, -8, x, 0.04, 2, 3);
    for (z = -8; z <= 2; z += 5) line(-12, 0.04, z, 12, 0.04, z, 3);

    // ---------------- the site table and the phone in its clamp
    var tw = 1.1, td = 0.48;
    set(0, 7, 0, 0, 0.7);
    rectXZ(TX - tw, TZ - td, TX + tw, TZ + td, TOP, 70, 0.01);
    rectXZ(TX - tw, TZ - td, TX + tw, TZ + td, TOP - 0.05, 40, 0.01);
    set(0, 7, 0, 1, 0.55);
    // two trestles
    for (var sgn = -1; sgn <= 1; sgn += 2) {
      var lxp = TX + sgn * (tw - 0.2);
      line(lxp, TOP - 0.05, TZ - 0.05, lxp, 0, TZ - td + 0.02, 40); line(lxp, TOP - 0.05, TZ + 0.05, lxp, 0, TZ + td - 0.02, 40);
      line(lxp, 0.35, TZ - td + 0.22, lxp, 0.35, TZ + td - 0.22, 30);
    }
    // a drawing lying on the table, with a few faint lines
    set(0, 7, 1, 1, 0.4);
    rectXZ(TX - 0.95, TZ - 0.38, TX - 0.25, TZ + 0.1, TOP + 0.01, 50);
    for (i = 0; i < 4; i++) line(TX - 0.9, TOP + 0.01, TZ - 0.3 + i * 0.1, TX - 0.4, TOP + 0.01, TZ - 0.3 + i * 0.1, 40);

    // the phone's place: local x right, y up, z out of the screen
    var cT = Math.cos(PTILT), sT = Math.sin(PTILT), cY = Math.cos(PSI), sY = Math.sin(PSI);
    function phoneW(lx, ly, lz, out) {
      var y = ly * cT - lz * sT, zz = ly * sT + lz * cT;
      out[0] = TX + lx * cY + zz * sY;
      out[1] = PY + y;
      out[2] = TZ - lx * sY + zz * cY;
      return out;
    }
    var W3 = [0, 0, 0], W4 = [0, 0, 0];
    function phoneLine(ax, ay, az, bx, by, bz, dens) {
      phoneW(ax, ay, az, W3); phoneW(bx, by, bz, W4);
      line(W3[0], W3[1], W3[2], W4[0], W4[1], W4[2], dens, 0.004);
    }
    // a rounded outline of the phone, at depth lz
    function phoneLoop(lz, inset, dens) {
      var hw = PW / 2 - inset, hh = PHh / 2 - inset, rc = 0.085, L = 4 * (hw + hh), m = Math.round(L * dens * Q);
      for (var q = 0; q < m; q++) {
        var t = R() * (2 * (hw - rc) * 2 + 2 * (hh - rc) * 2 + TAU * rc), lx, ly;
        var sA = 2 * (hw - rc), sB = 2 * (hh - rc), arc = TAU * rc / 4;
        if (t < sA) { lx = -hw + rc + t; ly = hh; }
        else if ((t -= sA) < sA) { lx = -hw + rc + t; ly = -hh; }
        else if ((t -= sA) < sB) { lx = hw; ly = -hh + rc + t; }
        else if ((t -= sB) < sB) { lx = -hw; ly = -hh + rc + t; }
        else {
          t -= sB;
          var c = Math.floor(t / arc), a = (t - c * arc) / rc;
          var ccx = c === 0 || c === 3 ? hw - rc : -hw + rc, ccy = c < 2 ? hh - rc : -hh + rc;
          var a0 = c === 0 ? 0 : c === 1 ? PI / 2 : c === 2 ? PI : 1.5 * PI;
          lx = ccx + Math.cos(a0 + a) * rc; ly = ccy + Math.sin(a0 + a) * rc;
        }
        phoneW(lx, ly, lz, W3);
        emit(W3[0], W3[1], W3[2]);
      }
    }

    // ---------------- the path of light: from the marker down the frame, to the phone, to the filing station
    var pts = [];
    function addLine(ax, ay, az, bx, by, bz) {
      var L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az)), m = Math.max(2, Math.ceil(L / 0.2));
      for (var q = pts.length ? 1 : 0; q <= m; q++) { var t = q / m; pts.push(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t); }
    }
    function addCubic(p0, p1, p2, p3) {
      var m = 90;
      for (var q = 1; q <= m; q++) {
        var t = q / m, s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
        pts.push(a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1], a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2]);
      }
    }
    var GY = 0.05;
    addLine(MARK.x, MARK.y - 0.75, MARK.z, MARK.x, 0.7, MARK.z);
    addCubic([MARK.x, 0.7, MARK.z], [MARK.x, GY, MARK.z], [MARK.x, GY, MARK.z + 0.4], [MARK.x, GY, MARK.z + 1.2]);
    var BK = TZ - td - 0.1, PX = TX + 0.06;
    // out to the table along one track, and back along the same track as far as the turn to the folder (J)
    var J = [1.0, GY, 11.5], JA = [1.6, GY, 6.5], JB = [0.4, GY, 16.5];
    var T0 = [PX + 0.3, GY, BK - 0.7], T1 = [PX + 0.6, GY, BK - 6];
    addCubic([MARK.x, GY, MARK.z + 1.2], [MARK.x, GY, -1], JA, J);
    addCubic(J, JB, T1, T0);
    addCubic(T0, [PX + 0.05, GY, BK - 0.3], [PX, GY, BK], [PX, 0.3, BK]);
    addLine(PX, 0.3, BK, PX, TOP + 0.02, BK);
    addLine(PX, TOP + 0.02, BK, PX, TOP + 0.02, TZ + 0.3);
    var phoneIdx = pts.length / 3 - 1;
    addLine(PX, TOP + 0.02, TZ + 0.3, PX, TOP + 0.02, BK);
    addLine(PX, TOP + 0.02, BK, PX, 0.3, BK);
    addCubic([PX, 0.3, BK], [PX, GY, BK], [PX + 0.05, GY, BK - 0.3], T0);
    addCubic(T0, T1, JB, J);
    addCubic(J, [0.8, GY, 9.5], [SX, GY, SZ + 3.2], [SX, GY, SZ + 1.1]);
    addLine(SX, GY, SZ + 1.1, SX, GY, SZ + 0.25);
    addCubic([SX, GY, SZ + 0.25], [SX, GY + 0.2, SZ + 0.2], [SX, 0.3, SZ + 0.18], [SX, 0.9, SZ + 0.18]);
    // resampled evenly by length, so a fraction of the way is a fraction of the length
    var nRaw = pts.length / 3, cum = new Float64Array(nRaw);
    for (i = 1; i < nRaw; i++) {
      var ddx = pts[i * 3] - pts[i * 3 - 3], ddy = pts[i * 3 + 1] - pts[i * 3 - 2], ddz = pts[i * 3 + 2] - pts[i * 3 - 1];
      cum[i] = cum[i - 1] + Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
    }
    var PLEN = cum[nRaw - 1], LAM_PHONE = cum[phoneIdx] / PLEN;
    var PS = 1400, PP = new Float32Array(PS * 3);
    (function () {
      var k = 0;
      for (var q = 0; q < PS; q++) {
        var target = q / (PS - 1) * PLEN;
        while (k < nRaw - 2 && cum[k + 1] < target) k++;
        var t = (target - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]);
        t = clamp01(t);
        PP[q * 3] = pts[k * 3] + (pts[k * 3 + 3] - pts[k * 3]) * t;
        PP[q * 3 + 1] = pts[k * 3 + 1] + (pts[k * 3 + 4] - pts[k * 3 + 1]) * t;
        PP[q * 3 + 2] = pts[k * 3 + 2] + (pts[k * 3 + 5] - pts[k * 3 + 2]) * t;
      }
    })();
    function pathAt(lam, out) {
      var f2 = clamp01(lam) * (PS - 1), q = Math.min(PS - 2, Math.floor(f2)), t = f2 - q;
      out[0] = PP[q * 3] + (PP[q * 3 + 3] - PP[q * 3]) * t;
      out[1] = PP[q * 3 + 1] + (PP[q * 3 + 4] - PP[q * 3 + 1]) * t;
      out[2] = PP[q * 3 + 2] + (PP[q * 3 + 5] - PP[q * 3 + 2]) * t;
      return out;
    }
    // how far along the path the light is at u
    function ease(t) { t = clamp01(t); return 0.35 * t + 0.65 * t * t * (3 - 2 * t); }
    function lamAt(u) {
      if (u <= U_RUN) return 0;
      if (u < U_PHONE) return LAM_PHONE * ease((u - U_RUN) / (U_PHONE - U_RUN));
      return LAM_PHONE + (1 - LAM_PHONE) * ease((u - U_PHONE) / (U_FILE - U_PHONE));
    }
    // group 7 blend: 1 keeps everything at home (path points as dust); falling, it gathers the path behind the
    // light; still points have no delay and stay put as long as it is above PSOFT. From 0.79 it climbs back to 1,
    // so the path turns back into cool dust before the points leave.
    var PSOFT = 0.03;
    function pathStart(lam) { return 0.94 - 0.9 * lam; }   // where along the blend a path point crosses
    function pathBlend(u) {
      var v = 1 - 0.03 * sm((u - U_MARK) / 0.012) - 0.03 * sm((u - U_RUN + 0.008) / 0.008) - 0.9 * lamAt(u);
      return v + (1 - v) * sm((u - U_COOL) / 0.035);
    }

    // the lit path as points: dim before the light, amber behind it
    var nPath = Math.round(PLEN * 110 * Q);
    for (i = 0; i < nPath; i++) {
      var lam = (i + R()) / nPath;
      pathAt(lam, W3);
      set(3, 7, 1, 2, 0.75 + 0.3 * R(), pathStart(lam) / (1 - PSOFT));
      eR = 4.5;
      emit(W3[0] + (R() - 0.5) * 0.06, W3[1] + (R() - 0.5) * 0.04, W3[2] + (R() - 0.5) * 0.06);
    }
    // the marker on the top floor: a diamond with a bright centre, amber once lit
    set(3, 7, 1, 2, 0.95, 1.0);
    eR = 2.5;
    var md = 0.85;
    line(MARK.x - md, MARK.y, MARK.z, MARK.x, MARK.y + md, MARK.z, 120); line(MARK.x, MARK.y + md, MARK.z, MARK.x + md, MARK.y, MARK.z, 120);
    line(MARK.x + md, MARK.y, MARK.z, MARK.x, MARK.y - md, MARK.z, 120); line(MARK.x, MARK.y - md, MARK.z, MARK.x - md, MARK.y, MARK.z, 120);
    set(3, 7, 1, 3, 0.8, 1.0);
    for (i = 0; i < Math.round(260 * Q) + 10; i++) { var ra = R() * TAU, rr2 = Math.sqrt(R()) * 0.22; emit(MARK.x + Math.cos(ra) * rr2, MARK.y + Math.sin(ra) * rr2, MARK.z + 0.02); }
    // the phone: its edge and the clamp; the front edge flares white when the light arrives
    var dPhone = (pathStart(LAM_PHONE) + 0.004) / (1 - PSOFT);
    set(0, 7, 0, 3, 0.62, dPhone);
    phoneLoop(PD / 2, 0.0, 200);
    set(0, 7, 0, 0, 0.62);
    phoneLoop(PD / 2, 0.0, 320);
    set(0, 7, 0, 0, 0.5);
    phoneLoop(-PD / 2, 0.0, 300);
    set(0, 7, 1, 1, 0.4);
    phoneLoop(0, 0.0, 200);
    set(0, 7, 0, 1, 0.55);
    // camera bump on the back
    phoneLine(-0.25, 0.62, -PD / 2 - 0.01, -0.05, 0.62, -PD / 2 - 0.01, 120); phoneLine(-0.25, 0.75, -PD / 2 - 0.01, -0.05, 0.75, -PD / 2 - 0.01, 120);
    // the clamp: two jaws at the sides, an arm behind, a foot on the table
    set(0, 7, 0, 0, 0.6);
    phoneLine(-PW / 2 - 0.03, -0.15, 0.05, -PW / 2 - 0.03, 0.15, 0.05, 160); phoneLine(PW / 2 + 0.03, -0.15, 0.05, PW / 2 + 0.03, 0.15, 0.05, 160);
    phoneLine(-PW / 2 - 0.03, 0, -0.06, PW / 2 + 0.03, 0, -0.06, 120);
    phoneLine(-PW / 2 - 0.03, -0.15, 0.05, -PW / 2 - 0.03, -0.15, -0.06, 160); phoneLine(PW / 2 + 0.03, -0.15, 0.05, PW / 2 + 0.03, -0.15, -0.06, 160);
    phoneW(0, 0, -0.08, W3);
    line(W3[0], W3[1], W3[2], TX, TOP + 0.04, TZ - 0.12, 120);
    set(0, 7, 0, 0, 0.55);
    rectXZ(TX - 0.22, TZ - 0.26, TX + 0.22, TZ + 0.06, TOP + 0.03, 120);
    // the filing station: an upright folder of cards, lit when the light arrives
    var dFile = 0.06 / (1 - PSOFT);
    var fw = 0.68, fh = 1.75, fb = 0.12, tabW = 0.42;
    function folder(zOff, k, s, dens) {
      set(0, 7, 1, k, s, dFile);
      line(SX - fw, fb, SZ + zOff, SX + fw, fb, SZ + zOff, dens); line(SX - fw, fb, SZ + zOff, SX - fw, fh, SZ + zOff, dens);
      line(SX + fw, fb, SZ + zOff, SX + fw, fh, SZ + zOff, dens);
      line(SX - fw, fh, SZ + zOff, SX - fw + 0.1, fh + 0.18, SZ + zOff, dens); line(SX - fw + 0.1, fh + 0.18, SZ + zOff, SX - fw + tabW, fh + 0.18, SZ + zOff, dens);
      line(SX - fw + tabW, fh + 0.18, SZ + zOff, SX - fw + tabW + 0.1, fh, SZ + zOff, dens); line(SX - fw + tabW + 0.1, fh, SZ + zOff, SX + fw, fh, SZ + zOff, dens);
    }
    folder(0.0, 3, 0.8, 150);
    folder(-0.22, 0, 0.55, 80);
    set(0, 7, 1, 0, 0.55, dFile);
    for (i = 0; i < 4; i++) line(SX - fw + 0.18, 0.5 + i * 0.3, SZ + 0.01, SX + fw - 0.18 - (i === 3 ? 0.4 : 0), 0.5 + i * 0.3, SZ + 0.01, 70);
    set(0, 7, 1, 0, 0.6, dFile);
    circleXZ(SX, SZ + 0.1, 0.05, 1.25, 70, 0.02);
    set(0, 7, 1, 1, 0.5);
    line(SX - fw, 0, SZ, SX - fw, fb, SZ, 60); line(SX + fw, 0, SZ, SX + fw, fb, SZ, 60);

    // ---------------- the board of leads: a wide glass board on two legs beside the site container
    var BDX = -19.6, BDZ = 11.6, BDW = 7.6, BDB = 0.75, BDT = 3.55, BDY = (BDB + BDT) / 2, NCOL = 6;
    var COLW2 = (BDW - 0.5) / NCOL, CARD_HW = 0.47, CARD_HH = 0.19, CZ = BDZ + 0.22;   // the cards stand in front of the glass
    function colX(c) { return BDX - BDW / 2 + 0.25 + COLW2 / 2 + c * COLW2; }
    function rowY(r) { return BDT - 0.75 - 0.52 * r; }
    // the board is dim until its screen comes, then lights up (group 0, above the floor's part of the blend)
    var BOARD_D = 0.6;
    // the glass: a dense rim, two slim legs, column heads as short bars, faint column lines
    set(0, 0, 0, 1, 0.7, BOARD_D);
    line(BDX - BDW / 2, BDB, BDZ, BDX + BDW / 2, BDB, BDZ, 120); line(BDX - BDW / 2, BDT, BDZ, BDX + BDW / 2, BDT, BDZ, 120);
    line(BDX - BDW / 2, BDB, BDZ, BDX - BDW / 2, BDT, BDZ, 120); line(BDX + BDW / 2, BDB, BDZ, BDX + BDW / 2, BDT, BDZ, 120);
    set(0, 0, 1, 1, 0.5, BOARD_D);
    for (i = -1; i <= 1; i += 2) {
      line(BDX + i * (BDW / 2 - 0.7), 0, BDZ - 0.03, BDX + i * (BDW / 2 - 0.7), BDB, BDZ - 0.03, 70);
      line(BDX + i * (BDW / 2 - 0.7), 0.02, BDZ - 0.4, BDX + i * (BDW / 2 - 0.7), 0.02, BDZ + 0.35, 50);
    }
    set(0, 0, 1, 1, 0.45, BOARD_D);
    for (i = 1; i < NCOL; i++) line(BDX - BDW / 2 + 0.25 + i * COLW2, BDB + 0.18, BDZ + 0.01, BDX - BDW / 2 + 0.25 + i * COLW2, BDT - 0.2, BDZ + 0.01, 45);
    faceFill(BDX - BDW / 2, BDB, BDZ - 0.01, BDW, 0, 0, 0, BDT - BDB, 0, 900);
    for (i = 0; i < NCOL; i++) {
      set(0, 0, i === NCOL - 1 ? 3 : 0, 1, 0.75, BOARD_D);
      for (j = 0; j < 3; j++) line(colX(i) - 0.36, BDT - 0.3 + j * 0.025, CZ, colX(i) + 0.36, BDT - 0.3 + j * 0.025, CZ, 140);
    }
    // a card: an outline, a title line, a fainter second line and a dot
    function card(cx, cy, k, ka, kIn, kInA) {
      var x0 = cx - CARD_HW, x1 = cx + CARD_HW, y0 = cy - CARD_HH, y1 = cy + CARD_HH;
      eK = k; eKA = ka;
      line(x0, y0, CZ, x1, y0, CZ, 220); line(x0, y1, CZ, x1, y1, CZ, 220);
      line(x0, y0, CZ, x0, y1, CZ, 220); line(x1, y0, CZ, x1, y1, CZ, 220);
      eK = kIn; eKA = kInA;
      line(x0 + 0.1, cy + 0.06, CZ, cx + 0.1, cy + 0.06, CZ, 160);
      eK = 1; eKA = 1;
      line(x0 + 0.1, cy - 0.07, CZ, cx - 0.08, cy - 0.07, CZ, 120);
      eK = kIn; eKA = kInA;
      for (var q = 0; q < Math.round(40 * Q) + 4; q++) { var a = R() * TAU, rd = Math.sqrt(R()) * 0.045; emit(x1 - 0.12 + Math.cos(a) * rd, cy + Math.sin(a) * rd, CZ); }
    }
    // the cards that stay, spread over the six stages
    var STAY = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [3, 0], [3, 3], [4, 0], [5, 0]];
    set(0, 0, 0, 1, 0.6, BOARD_D);
    for (i = 0; i < STAY.length; i++) card(colX(STAY[i][0]), rowY(STAY[i][1]), 0, 1, 0, 1);
    // two that move one stage to the right, one after the other, lighting up as they go
    var MOVE = [[0, 3], [2, 2]];
    eDX = COLW2;
    for (i = 0; i < 2; i++) {
      set(4, 0, 0, 0, 0.62, CARD_D[i]);
      card(colX(MOVE[i][0]), rowY(MOVE[i][1]), 0, 1, 0, 1);
    }
    eDX = 0;
    // the row's own card (a light, amber) travels along row 1 from the second stage to the last, one stage at a time
    var LEAD_ROW = rowY(1), HOP_T = [0.676, 0.696, 0.716, 0.736], HOP_D = 0.014;
    function leadS(u) { var v = 0; for (var k = 0; k < 4; k++) v += sm((u - HOP_T[k]) / HOP_D); return v; }
    // the camera at the board; an upright view stands a little further back
    var BOARD_CAM = [BDX + 2.4 + 1.0 * tallF, 2.5 - 0.3 * tallF, BDZ + 11.3 + 0.6 * tallF];

    // ---------------- dust over the site, thin, and none right in front of the near views
    var CAMS = [[-2.1, 2.1, 38.7, 7], [20, 2.0, 34, 7], [BOARD_CAM[0], BOARD_CAM[1], BOARD_CAM[2], 6], [-6, 8, 52, 7]];
    var guard = 0;
    while (n < N && guard < N * 6) {
      guard++;
      var dx = -100 + R() * 200, dz = -95 + R() * 165, dy = 0.15 + Math.pow(R(), 2.1) * 40;
      if (dx * dx + dy * dy + dz * dz > 117 * 117) continue;
      var near = false;
      for (var c = 0; c < CAMS.length; c++) {
        var ex = dx - CAMS[c][0], ey = dy - CAMS[c][1], ez = dz - CAMS[c][2];
        if (ex * ex + ey * ey + ez * ez < CAMS[c][3] * CAMS[c][3]) { near = true; break; }
      }
      if (near) continue;
      var bright = R() < 0.035;
      set(0, 7, bright ? 0 : 1, bright ? 0 : 1, bright ? 0.5 : 0.35 + 0.5 * R());
      emit(dx, dy, dz);
    }
    set(0, 7, 1, 1, 0.4);
    while (n < N) emit(-60 + R() * 120, 1 + R() * 20, -80 + R() * 60);

    // ---------------- solids
    var core = ctx.core;
    var solids = new THREE.Group();
    // the inner volume of the frame, growing with the floors (kept just under the slab being built)
    var innerGeo = new THREE.BoxGeometry(BW - 0.9, 1, BD - 0.9).translate(0, 0.5, 0);
    var inner = new THREE.Mesh(innerGeo, core);
    inner.position.set(BX, 0, BZ);
    solids.add(inner);
    // the still dark boxes: the table top and the slab stack share one mesh, the two containers another (it
    // sinks into the floor when the containers turn to dust)
    function boxMesh(list) {
      var P = [], Nn = [], I = [];
      for (var b = 0; b < list.length; b++) {
        var x0 = list[b][0], y0 = list[b][1], z0 = list[b][2], x1 = list[b][3], y1 = list[b][4], z1 = list[b][5];
        var g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        var base = P.length / 3, pa = g.attributes.position.array, na = g.attributes.normal.array, ia = g.index.array;
        for (var q = 0; q < pa.length; q++) { P.push(pa[q]); Nn.push(na[q]); }
        for (q = 0; q < ia.length; q++) I.push(ia[q] + base);
        g.dispose();
      }
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
      bg.setIndex(I);
      return new THREE.Mesh(bg, core);
    }
    solids.add(boxMesh([
      [TX - tw + 0.02, TOP - 0.05, TZ - td + 0.02, TX + tw - 0.02, TOP - 0.005, TZ + td - 0.02],
      [SLX - 2.05, 0.12, SLZ - 0.6, SLX + 2.05, 1.78, SLZ + 0.6]
    ]));
    var contSolid = boxMesh([
      [CA.x - CA.l / 2 + 0.05, 0.03, CA.z - CA.w / 2 + 0.05, CA.x + CA.l / 2 - 0.05, CA.h - 0.05, CA.z + CA.w / 2 - 0.05],
      [CB.x - CB.l / 2 + 0.05, 0.03, CB.z - CB.w / 2 + 0.05, CB.x + CB.l / 2 - 0.05, CB.h - 0.05, CB.z + CB.w / 2 - 0.05]
    ]);
    solids.add(contSolid);
    // the board's dark backing, on its own so it can sink away before the scene leaves
    var backing = new THREE.Mesh(new THREE.BoxGeometry(BDW, BDT - BDB, 0.04).translate(0, (BDT - BDB) / 2, 0), core);
    backing.position.set(BDX, BDB, BDZ - 0.05);
    solids.add(backing);

    // the phone's screen: one canvas with four states side by side
    var SCR_COLS = 4, COLW = 512, CANH = 1136, PADX = 10;
    var SCR_W = PW - 0.06, SCR_H = SCR_W * CANH / (COLW - 2 * PADX);
    function drawScreens() {
      var cv = document.createElement('canvas');
      cv.width = COLW * SCR_COLS; cv.height = CANH;
      var g = cv.getContext('2d'), F = '"Segoe UI", system-ui, sans-serif';
      function rr(x, y, w, h, r, fill, stroke, lw) {
        g.beginPath();
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
      }
      function tick(x, y, s, col, lw) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.38, y + s * 0.38); g.lineTo(x + s, y - s * 0.45);
        g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
      }
      var AMB = '#F2A93B', BLUE = '#8CCBFF', MUTE = '#93A3B5', TXT = '#EAF0F6';
      var tiles = [['Open', [3, 2, 2, 2]], ['Saved', [12, 13, 12, 12]], ['Filed', [9, 9, 10, 10]]];
      var rows = [
        ['Slab edge, level 5', 'just now · 2 photos', ['new', 'saved', 'filed', 'filed']],
        ['Rebar cover, level 4', '07:58 · 1 photo', ['saved', 'saved', 'saved', 'saved']],
        ['Column 3, level 3', 'yesterday', ['filed', 'filed', 'filed', 'filed']],
        ['Cable route, level 2', 'yesterday', ['filed', 'filed', 'filed', 'filed']]
      ];
      for (var s = 0; s < SCR_COLS; s++) {
        g.save();
        g.translate(s * COLW + PADX, 0);
        var W = COLW - 2 * PADX, H = CANH, P = 30;
        g.beginPath(); g.rect(0, 0, W, H); g.clip();
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f1a27'); bg.addColorStop(1, '#070b11');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        var gl = g.createRadialGradient(W * 0.2, -40, 0, W * 0.2, -40, 620);
        gl.addColorStop(0, 'rgba(150,205,255,0.13)'); gl.addColorStop(1, 'rgba(150,205,255,0)');
        g.fillStyle = gl; g.fillRect(0, 0, W, H);
        g.textBaseline = 'alphabetic';
        // status bar
        g.fillStyle = '#D4DCE6'; g.font = '600 24px ' + F; g.fillText('07:42', P, 50);
        g.font = '500 22px ' + F; g.fillStyle = MUTE;
        var net = s < 2 ? 'offline' : 'online', ow = g.measureText(net).width;
        g.fillStyle = s < 2 ? MUTE : BLUE;
        g.fillText(net, W - P - 56 - ow, 50);
        rr(W - P - 44, 32, 40, 20, 5, null, '#B8C4D2', 2); g.fillStyle = '#B8C4D2'; g.fillRect(W - P - 40, 36, 26, 12);
        // title, place and tag
        g.fillStyle = TXT; g.font = '600 56px ' + F; g.fillText('Inspection', P, 140);
        g.fillStyle = MUTE; g.font = '500 25px ' + F; g.fillText('Level 5 · east side', P, 180);
        g.font = '600 21px ' + F;
        var tg = 'example data', tgw = g.measureText(tg).width + 30;
        // the tag in the canvas's cool blue: amber belongs to the row alone
        rr(W - P - tgw, 152, tgw, 38, 19, 'rgba(140,203,255,0.10)', BLUE, 2);
        g.fillStyle = BLUE; g.fillText(tg, W - P - tgw + 15, 178);
        // three number tiles
        var ty = 214, th = 136, gap = 12, tw3 = (W - 2 * P - 2 * gap) / 3;
        for (var t = 0; t < 3; t++) {
          var xx = P + t * (tw3 + gap);
          rr(xx, ty, tw3, th, 16, '#111d2a', 'rgba(150,200,240,0.18)', 2);
          g.fillStyle = t === 0 ? AMB : BLUE; g.fillRect(xx + 16, ty + 22, 5, th - 44);
          g.fillStyle = MUTE; g.font = '500 23px ' + F; g.fillText(tiles[t][0], xx + 32, ty + 46);
          g.fillStyle = t === 0 ? '#F7B850' : '#F4F8FB'; g.font = '600 60px ' + F; g.fillText(String(tiles[t][1][s]), xx + 30, ty + 114);
        }
        // the findings
        g.fillStyle = TXT; g.font = '600 28px ' + F; g.fillText('Findings', P, 406);
        var ry = 426, rh = 104;
        for (var q = 0; q < rows.length; q++) {
          var y = ry + q * rh, st = rows[q][2][s];
          var col = st === 'new' ? AMB : st === 'saved' ? BLUE : '#DCE5EE';
          if (q === 0) {
            rr(P - 8, y + 6, W - 2 * P + 16, rh - 12, 16, s === 0 ? 'rgba(242,169,59,0.11)' : 'rgba(140,203,255,0.08)', s === 0 ? 'rgba(242,169,59,0.65)' : 'rgba(140,203,255,0.35)', 2);
          } else { g.fillStyle = 'rgba(150,200,240,0.12)'; g.fillRect(P, y + 2, W - 2 * P, 2); }
          if (st === 'new') {
            var dg = g.createRadialGradient(P + 20, y + rh / 2, 0, P + 20, y + rh / 2, 30);
            dg.addColorStop(0, 'rgba(242,169,59,0.5)'); dg.addColorStop(1, 'rgba(242,169,59,0)');
            g.fillStyle = dg; g.fillRect(P - 12, y + rh / 2 - 32, 64, 64);
          }
          g.fillStyle = col; g.beginPath(); g.arc(P + 20, y + rh / 2, 10, 0, TAU); g.fill();
          g.fillStyle = TXT; g.font = '500 27px ' + F; g.fillText(rows[q][0], P + 46, y + rh / 2 - 4);
          g.fillStyle = MUTE; g.font = '400 21px ' + F; g.fillText(rows[q][1], P + 46, y + rh / 2 + 28);
          g.font = '600 21px ' + F;
          var cw2 = g.measureText(st).width + 24;
          rr(W - P - cw2, y + rh / 2 - 34, cw2, 32, 16, null, col, 1.6);
          g.fillStyle = col; g.fillText(st, W - P - cw2 + 12, y + rh / 2 - 11);
        }
        // the line under the findings (saved on the phone while offline, synced once filed), then the button
        var oy = 900;
        g.fillStyle = '#9FB0C2'; g.font = '500 23px ' + F;
        var ol = s < 2 ? 'offline · saved on this phone' : 'synced', olw = g.measureText(ol).width;
        g.beginPath(); g.arc((W - olw) / 2 - 18, oy - 8, 6, 0, TAU); g.fillStyle = s === 0 ? '#9FB0C2' : BLUE; g.fill();
        g.fillStyle = '#9FB0C2'; g.fillText(ol, (W - olw) / 2, oy);
        var by = 930, bh = 98;
        g.textAlign = 'center';
        if (s === 0) {
          g.save(); g.shadowColor = 'rgba(242,169,59,0.75)'; g.shadowBlur = 40;
          var bgr = g.createLinearGradient(0, by, 0, by + bh); bgr.addColorStop(0, '#FBC064'); bgr.addColorStop(1, '#E3962A');
          rr(P, by, W - 2 * P, bh, 24, bgr); g.restore();
          g.fillStyle = '#1B1206'; g.font = '700 40px ' + F; g.fillText('Save', W / 2, by + 63);
        } else {
          var lab = s === 1 ? 'Saved' : s === 2 ? 'Filed' : 'Report sent';
          rr(P, by, W - 2 * P, bh, 24, 'rgba(140,203,255,0.10)', 'rgba(140,203,255,0.6)', 2.5);
          g.fillStyle = '#DCEFFF'; g.font = '600 36px ' + F;
          var lw2 = g.measureText(lab).width;
          g.fillText(lab, W / 2 + 22, by + 61);
          tick(W / 2 - lw2 / 2 - 22, by + 50, 26, BLUE, 5);
          if (s === 3) { g.fillStyle = MUTE; g.font = '500 21px ' + F; g.fillText('by email', W / 2, by + bh + 34); }
        }
        g.textAlign = 'left';
        rr(W / 2 - 70, H - 30, 140, 7, 4, '#5A6878');
        g.restore();
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    }
    var screenTex = drawScreens();
    var cu = core.uniforms;
    var screenUniforms = {
      uMap: { value: screenTex }, uState: { value: 0 }, uDim: { value: 1 }, uDark: { value: 0 },
      uFocus: cu.uFocus, uBlurK: cu.uBlurK, uPresence: cu.uPresence, uVig: cu.uVig, uScreen: cu.uScreen
    };
    var screenFS = [
      'uniform sampler2D uMap; uniform float uState; uniform float uDim; uniform float uDark;',
      'uniform float uFocus; uniform float uBlurK; uniform float uPresence; uniform float uVig; uniform vec2 uScreen;',
      'varying vec2 vUv; varying vec3 vW;',
      'float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }',
      'vec3 col(float s, float bias) {',
      '  float x = (s * ' + COLW.toFixed(1) + ' + ' + PADX.toFixed(1) + ' + vUv.x * ' + (COLW - 2 * PADX).toFixed(1) + ') / ' + (COLW * SCR_COLS).toFixed(1) + ';',
      '  return texture2D(uMap, vec2(x, vUv.y), bias).rgb;',
      '}',
      'void main() {',
      '  float dist = length(vW - cameraPosition);',
      '  float coc = uBlurK * abs(uFocus / dist - 1.0);',
      '  float bias = clamp(log2(max(coc, 1.0)) * 1.2, 0.0, 4.0);',
      '  vec2 fc = floor(gl_FragCoord.xy);',
      '  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  if (dith > uPresence * 2.0) discard;',
      '  float s0 = floor(uState), t = uState - s0;',
      '  vec3 c = mix(col(s0, bias), col(min(s0 + 1.0, 3.0), bias), smoothstep(0.0, 1.0, t));',
      // a faint sheen across the glass
      '  float band = exp(-pow((vUv.x * 0.7 + vUv.y * 0.5 - 0.95) * 5.0, 2.0));',
      '  c += vec3(0.55, 0.68, 0.85) * band * 0.035;',
      '  c *= 1.05 * uDim * smoothstep(0.5, 1.0, uPresence) * (1.0 - uDark);',
      '  gl_FragColor = vec4(c * vignette(), 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    var screenVS = 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
    var screenMat = new THREE.ShaderMaterial({ uniforms: screenUniforms, vertexShader: screenVS, fragmentShader: screenFS, side: THREE.DoubleSide });
    var mirrorUniforms = {};
    for (var key in screenUniforms) mirrorUniforms[key] = screenUniforms[key];
    mirrorUniforms.uDim = { value: 0.3 };
    var screenMirMat = new THREE.ShaderMaterial({ uniforms: mirrorUniforms, vertexShader: screenVS, fragmentShader: screenFS, side: THREE.DoubleSide });
    var phoneBodyGeo = new THREE.BoxGeometry(PW - 0.01, PHh - 0.01, PD - 0.01);
    var screenGeo = new THREE.PlaneGeometry(SCR_W, SCR_H);
    function phoneSolid(mat) {
      var head = new THREE.Group();
      head.position.set(TX, PY, TZ);
      head.rotation.order = 'YXZ'; head.rotation.y = PSI; head.rotation.x = PTILT;
      head.add(new THREE.Mesh(phoneBodyGeo, core));
      var scr = new THREE.Mesh(screenGeo, mat);
      scr.position.set(0, 0.012, PD / 2 + 0.002);
      head.add(scr);
      return head;
    }
    solids.add(phoneSolid(screenMat));
    // its image in the wet floor
    var phoneMirror = new THREE.Group();
    phoneMirror.scale.set(1, -1, 1);
    phoneMirror.add(phoneSolid(screenMirMat));
    solids.add(phoneMirror);

    // ---------------- lights
    var lights = new THREE.Group();
    // a flat quad; its image under the wet floor is drawn dimmer (vU)
    var QUAD_VS = 'varying vec2 vUv; varying float vU; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vU = w.y < -0.01 ? 0.08 : 1.0; gl_Position = projectionMatrix * viewMatrix * w; }';
    var SHARED = { uScreen: cu.uScreen, uVig: cu.uVig };
    var VIG = 'uniform float uVig; uniform vec2 uScreen; float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }';
    var OUT = '  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}';
    // a ribbon that always faces the camera, laid along a curve; lit from its start up to uHead
    var RIB_VS = [
      'uniform float uW; uniform float uPx; uniform vec2 uScreen;',
      'attribute vec3 aTan; attribute float aSide; attribute float aS;',
      'varying float vS; varying float vSide; varying float vThin; varying float vU;',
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
      '  vS = aS; vSide = aSide;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'].join('\n');
    var RIB_FS = [VIG,
      'uniform float uHead; uniform float uTail; uniform float uAmt; uniform float uHeadK; uniform vec3 uCol;',
      'varying float vS; varying float vSide; varying float vThin; varying float vU;',
      'void main() {',
      '  float x = vSide;',
      '  float core = exp(-x * x * 16.0), glow = exp(-x * x * 2.2);',
      '  float lit = smoothstep(uHead + 0.0015, uHead - 0.0005, vS);',
      '  float tail = smoothstep(uTail, uHead, vS);',
      '  float head = exp(-pow((uHead - vS) * uHeadK, 2.0)) * lit;',
      '  float k = lit * tail * (0.55 + 0.45 * vThin);',
      '  vec3 c = uCol * ((core * 1.5 + glow * 0.22) * k + head * (core * 3.0 + glow * 0.8));',
      '  gl_FragColor = vec4(c * uAmt * vU * vignette(), 1.0);',
      OUT].join('\n');
    function ribbon(arr, count, w, px, col, headK) {
      var g = new THREE.BufferGeometry();
      var P = new Float32Array(count * 6), T = new Float32Array(count * 6), S = new Float32Array(count * 2), A = new Float32Array(count * 2);
      var total = 0, cumL = new Float32Array(count);
      for (var q = 1; q < count; q++) {
        var ax = arr[q * 3] - arr[q * 3 - 3], ay = arr[q * 3 + 1] - arr[q * 3 - 2], az = arr[q * 3 + 2] - arr[q * 3 - 1];
        total += Math.sqrt(ax * ax + ay * ay + az * az); cumL[q] = total;
      }
      var idx = [];
      for (q = 0; q < count; q++) {
        var qa = Math.max(0, q - 1), qb = Math.min(count - 1, q + 1);
        var tx = arr[qb * 3] - arr[qa * 3], ty = arr[qb * 3 + 1] - arr[qa * 3 + 1], tz = arr[qb * 3 + 2] - arr[qa * 3 + 2];
        for (var sd = 0; sd < 2; sd++) {
          var v = q * 2 + sd;
          P[v * 3] = arr[q * 3]; P[v * 3 + 1] = arr[q * 3 + 1]; P[v * 3 + 2] = arr[q * 3 + 2];
          T[v * 3] = tx; T[v * 3 + 1] = ty; T[v * 3 + 2] = tz;
          S[v] = sd ? 1 : -1; A[v] = total > 0 ? cumL[q] / total : 0;
        }
        if (q < count - 1) idx.push(q * 2, q * 2 + 1, q * 2 + 3, q * 2, q * 2 + 3, q * 2 + 2);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('aTan', new THREE.BufferAttribute(T, 3));
      g.setAttribute('aSide', new THREE.BufferAttribute(S, 1));
      g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
      g.setIndex(idx);
      var mat = new THREE.ShaderMaterial({
        uniforms: { uW: { value: w }, uPx: { value: px }, uScreen: SHARED.uScreen, uVig: SHARED.uVig,
          uHead: { value: 0 }, uTail: { value: -10 }, uAmt: { value: 0 }, uHeadK: { value: headK }, uCol: { value: col } },
        vertexShader: RIB_VS, fragmentShader: RIB_FS,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      var mesh = new THREE.Mesh(g, mat);
      mesh.frustumCulled = false;
      return mesh;
    }
    var AMBER = new THREE.Color(0.89, 0.40, 0.045), ICE = new THREE.Color(0.6, 0.86, 0.92);
    // the line of light along the path
    var PSR = 700, PR = new Float32Array(PSR * 3);
    for (i = 0; i < PSR; i++) { pathAt(i / (PSR - 1), W3); PR[i * 3] = W3[0]; PR[i * 3 + 1] = W3[1] + 0.03; PR[i * 3 + 2] = W3[2]; }
    var pathLine = ribbon(PR, PSR, 0.035, 2.4, AMBER, 60);
    lights.add(pathLine);
    // the envelope's way out, in two pieces: up off the folder to the place where it pauses at the third rest
    // (high on the right, above the phone, clear of the building), then away to the far right end of the
    // square, ever smaller. et runs 0..1 from U_SEND0 to U_SEND1; ET_REST is the third rest.
    var ET_REST = (0.57 - U_SEND0) / (U_SEND1 - U_SEND0);
    var E0 = [SX, fh + 0.9, SZ], EP = [6.6 - 4.8 * tallF, 11.1 - 1.1 * tallF, 6.0 + 1.7 * tallF], E3 = [50, 30, -90];
    var ET = [E3[0] - EP[0], E3[1] - EP[1], E3[2] - EP[2]], ETL = Math.sqrt(ET[0] * ET[0] + ET[1] * ET[1] + ET[2] * ET[2]);
    ET[0] /= ETL; ET[1] /= ETL; ET[2] /= ETL;
    var EA1 = [E0[0], E0[1] + 4, E0[2]], EA2 = [EP[0] - ET[0] * 5, EP[1] - ET[1] * 5, EP[2] - ET[2] * 5];
    var EB1 = [EP[0] + ET[0] * 22, EP[1] + ET[1] * 22, EP[2] + ET[2] * 22], EB2 = [E3[0] - ET[0] * 25, E3[1] - ET[1] * 25, E3[2] - ET[2] * 25];
    function bez(p0, p1, p2, p3, t, out) {
      var s = 1 - t, a = s * s * s, b = 3 * s * s * t, c2 = 3 * s * t * t, d = t * t * t;
      out[0] = a * p0[0] + b * p1[0] + c2 * p2[0] + d * p3[0];
      out[1] = a * p0[1] + b * p1[1] + c2 * p2[1] + d * p3[1];
      out[2] = a * p0[2] + b * p1[2] + c2 * p2[2] + d * p3[2];
      return out;
    }
    // it slows into the pause and speeds up out of it
    function envAt(et, out) {
      if (et <= ET_REST) { var x = clamp01(et / ET_REST); return bez(E0, EA1, EA2, EP, 1 - (1 - x) * (1 - x), out); }
      var y = clamp01((et - ET_REST) / (1 - ET_REST));
      return bez(EP, EB1, EB2, E3, y * y, out);
    }
    var ESN = 400, ER = new Float32Array(ESN * 3), ECUM = new Float32Array(ESN);
    for (i = 0; i < ESN; i++) {
      envAt(i / (ESN - 1), W3); ER[i * 3] = W3[0]; ER[i * 3 + 1] = W3[1]; ER[i * 3 + 2] = W3[2];
      if (i > 0) ECUM[i] = ECUM[i - 1] + Math.sqrt((ER[i * 3] - ER[i * 3 - 3]) * (ER[i * 3] - ER[i * 3 - 3]) + (ER[i * 3 + 1] - ER[i * 3 - 2]) * (ER[i * 3 + 1] - ER[i * 3 - 2]) + (ER[i * 3 + 2] - ER[i * 3 - 1]) * (ER[i * 3 + 2] - ER[i * 3 - 1]));
    }
    // how far along the streak (as a share of its length) the envelope is at et
    function envFrac(et) {
      var f = clamp01(et) * (ESN - 1), q = Math.min(ESN - 2, Math.floor(f));
      return (ECUM[q] + (ECUM[q + 1] - ECUM[q]) * (f - q)) / ECUM[ESN - 1];
    }
    var streak = ribbon(ER, ESN, 0.03, 2.0, ICE, 30);
    lights.add(streak);
    // the crane's cable: a short vertical ribbon, stretched each frame
    var cable = ribbon(new Float32Array([0, 0, 0, 0, -0.5, 0, 0, -1, 0]), 3, 0.025, 1.1, new THREE.Color(0.5, 0.66, 0.7), 0);
    cable.material.uniforms.uHead.value = 2; cable.material.uniforms.uAmt.value = 1;
    lights.add(cable);
    // the amber band round the floor being built: a square tube, bright in its middle
    var bandGeo = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(PI / 4);
    var bandMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uScreen: SHARED.uScreen, uVig: SHARED.uVig },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: QUAD_VS,
      fragmentShader: [VIG, 'uniform float uAmt; varying vec2 vUv; varying float vU;',
        'void main() {',
        '  float d = vUv.y - 0.86;',
        '  float g = exp(-d * d * 1400.0) * 0.6 + exp(-d * d * 60.0) * 0.05 + (d < 0.0 ? pow(vUv.y / 0.86, 4.0) * 0.06 : 0.0);',
        '  gl_FragColor = vec4(vec3(0.89, 0.40, 0.045) * g * uAmt * vU * vignette(), 1.0);',
        OUT].join('\n')
    });
    var band = new THREE.Mesh(bandGeo, bandMat);
    band.scale.set(BW + 1.0, FH * 1.1, BD + 1.0);
    band.position.set(BX, 2, BZ);
    lights.add(band);
    // rings that widen once: on the facade at the marker, round the phone, on the ground at the folder
    var ringMats = [], ringMeshes = [];
    function pulse(px, py, pz, rx, ry, radius) {
      var mat = new THREE.ShaderMaterial({
        uniforms: { uR: { value: 0 }, uAmt: { value: 0 }, uCol: { value: ICE }, uScreen: SHARED.uScreen, uVig: SHARED.uVig },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: QUAD_VS,
        fragmentShader: [VIG, 'uniform float uR; uniform float uAmt; uniform vec3 uCol; varying vec2 vUv; varying float vU;',
          'void main() {',
          '  float r = length(vUv * 2.0 - 1.0);',
          '  float d = (r - uR) / 0.012;',
          '  float g = exp(-d * d) * 1.6 + exp(-d * d * 0.04) * 0.12;',
          '  gl_FragColor = vec4(uCol * g * uAmt * vU * vignette(), 1.0);',
          OUT].join('\n')
      });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      m.position.set(px, py, pz);
      m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.x = rx;
      m.scale.set(radius, radius, radius);
      m.frustumCulled = false;
      lights.add(m);
      ringMats.push(mat); ringMeshes.push(m);
      return mat;
    }
    var pulseMark = pulse(MARK.x, MARK.y, MARK.z + 0.05, 0, 0, 4.5);
    phoneW(0, 0, PD / 2 + 0.02, W3);
    var pulsePhone = pulse(W3[0], W3[1], W3[2], PTILT, PSI, 2.6);
    var pulseFile = pulse(SX, 0.08, SZ + 0.1, -PI / 2, 0, 5.5);
    // the board's glass: faint, brighter at its rim, switched on when the board's screen comes
    var glassMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uScreen: SHARED.uScreen, uVig: SHARED.uVig },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      // its image in the wet floor stays soft but visible
      vertexShader: 'varying vec2 vUv; varying float vU; varying float vG; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vU = 1.0; vG = w.y < -0.01 ? 0.35 : 1.0; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: [VIG, 'uniform float uAmt; varying vec2 vUv; varying float vU; varying float vG;',
        'void main() {',
        '  vec2 e = min(vUv, 1.0 - vUv) * vec2(' + BDW.toFixed(2) + ', ' + (BDT - BDB).toFixed(2) + ');',
        '  float rim = exp(-min(e.x, e.y) * 14.0);',
        '  float sheen = exp(-pow((vUv.x * 0.8 + vUv.y * 0.6 - 0.75) * 3.0, 2.0));',
        '  float g = 0.018 + 0.16 * rim + 0.03 * sheen;',
        '  gl_FragColor = vec4(vec3(0.55, 0.82, 0.86) * g * uAmt * vG * vignette(), 1.0);',
        OUT].join('\n')
    });
    var glass = new THREE.Mesh(new THREE.PlaneGeometry(BDW, BDT - BDB), glassMat);
    glass.position.set(BDX, BDY, BDZ + 0.02);
    glass.frustumCulled = false;
    lights.add(glass);
    // the envelope: a large outline with its flap, facing the viewer, glowing cool, on a dark backing (a solid
    // that follows it) so that it stands out against the building; at the third rest it is about as wide as
    // the phone
    var EW = 5.1, EH = 3.36;
    var envMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uCol: { value: ICE }, uScreen: SHARED.uScreen, uVig: SHARED.uVig },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: QUAD_VS,
      fragmentShader: [VIG, 'uniform float uAmt; uniform vec3 uCol; varying vec2 vUv; varying float vU;',
        'float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }',
        'void main() {',
        '  vec2 hs = vec2(' + (EW / 2).toFixed(3) + ', ' + (EH / 2).toFixed(3) + ');',
        '  vec2 p = (vUv - 0.5) * hs * 2.0 * 1.12;',
        '  vec2 q = abs(p) - hs;',
        '  float box = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));',
        '  float flap = min(seg(p, vec2(-hs.x, hs.y), vec2(0.0, -0.12 * hs.y)), seg(p, vec2(hs.x, hs.y), vec2(0.0, -0.12 * hs.y)));',
        '  float lower = min(seg(p, vec2(-hs.x, -hs.y), vec2(-0.25 * hs.x, 0.12 * hs.y)), seg(p, vec2(hs.x, -hs.y), vec2(0.25 * hs.x, 0.12 * hs.y)));',
        '  float d = min(box, flap);',
        '  float inside = step(max(q.x, q.y), 0.0);',
        '  float g = exp(-pow(d / 0.055, 2.0)) * 1.8 + exp(-pow(d / 0.34, 2.0)) * 0.2 + exp(-pow(lower / 0.04, 2.0)) * 0.6 + inside * 0.09;',
        '  gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.45) * g * uAmt * vU * (vU < 0.5 ? 0.35 : 1.0) * vignette(), 1.0);',
        OUT].join('\n')
    });
    var envelope = new THREE.Mesh(new THREE.PlaneGeometry(EW * 1.12, EH * 1.12), envMat);
    envelope.frustumCulled = false;
    lights.add(envelope);
    // its dark backing, a thin slab just behind it
    var envBack = new THREE.Mesh(new THREE.BoxGeometry(EW * 1.04, EH * 1.04, 0.04), core);
    envBack.frustumCulled = false;
    solids.add(envBack);
    // the row's card on the board: an amber frame, lit full when it reaches the last stage
    var leadMat = new THREE.ShaderMaterial({
      uniforms: { uAmt: { value: 0 }, uLit: { value: 0 }, uScreen: SHARED.uScreen, uVig: SHARED.uVig },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: QUAD_VS,
      fragmentShader: [VIG, 'uniform float uAmt; uniform float uLit; varying vec2 vUv; varying float vU;',
        'void main() {',
        '  vec2 hs = vec2(' + CARD_HW.toFixed(3) + ', ' + CARD_HH.toFixed(3) + ');',
        '  vec2 p = (vUv - 0.5) * (hs * 2.0 + 0.3);',
        '  vec2 q = abs(p) - hs + 0.04;',
        '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04;',
        '  float frame = exp(-pow(sd / 0.016, 2.0)) * 2.2 + exp(-pow(sd / 0.08, 2.0)) * 0.3;',
        '  float fill = sd < 0.0 ? 0.07 + 0.22 * uLit : 0.0;',
        '  float line1 = sd < 0.0 ? exp(-pow((p.y - 0.06) / 0.012, 2.0)) * step(p.x, 0.1) * step(-hs.x + 0.1, p.x) * 0.9 : 0.0;',
        '  vec3 amber = vec3(0.89, 0.40, 0.045);',
        '  vec3 c = amber * (frame * (1.0 + 0.6 * uLit) + fill + line1) + vec3(1.0, 0.85, 0.6) * frame * 0.25 * uLit;',
        '  gl_FragColor = vec4(c * uAmt * vU * vignette(), 1.0);',
        OUT].join('\n')
    });
    var lead = new THREE.Mesh(new THREE.PlaneGeometry(CARD_HW * 2 + 0.3, CARD_HH * 2 + 0.3), leadMat);
    lead.frustumCulled = false;
    lights.add(lead);
    // its short trail across the stages
    var TRN = 120, TR = new Float32Array(TRN * 3);
    for (i = 0; i < TRN; i++) { TR[i * 3] = colX(1) + (colX(5) - colX(1)) * i / (TRN - 1); TR[i * 3 + 1] = LEAD_ROW; TR[i * 3 + 2] = CZ + 0.02; }
    var trail = ribbon(TR, TRN, 0.03, 1.6, AMBER, 0);
    lights.add(trail);

    // ---------------- the story, worked out from u
    var Mg = new THREE.Matrix4(), Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4();
    var crane = { th: 0, r: 20, hy: 10, tx: 0, tz: 0 };
    function craneAt(u, time) {
      var fp = builtF(u);
      // over the floor being built the hook wanders a little; once the frame stands it swings aside
      var bxT = BX - 2 + 5 * Math.sin(u * 13 + 0.4), bzT = BZ + 1.5 * Math.cos(u * 9);
      var w = sm((u - 0.29) / 0.1);
      var tx = bxT + (MX + 4 - bxT) * w, tz = bzT + (MZ + 22 - bzT) * w;
      var dx = tx - MX, dz = tz - MZ;
      crane.th = Math.atan2(-dz, dx) + 0.012 * Math.sin(time * 0.37);
      crane.r = Math.min(JIB - 1.5, Math.max(4, Math.sqrt(dx * dx + dz * dz)));
      var hyB = FH * Math.min(NF, fp) + 5.4;
      crane.hy = hyB + (JY - 3 - hyB) * w * 0.6;
      crane.tx = MX + Math.cos(crane.th) * crane.r; crane.tz = MZ - Math.sin(crane.th) * crane.r;
    }
    // group 0's blend: the floor streams down, then (from u 0.63) the board lights and two cards move
    function g0Blend(u) { return u < 0.4 ? 0.5 * floorP(0, u) : 0.5 + 0.42 * clamp01((u - 0.63) / 0.05); }
    function g0Soft(u) { return u < 0.4 ? 0.15 : CARD_SOFT; }
    var hopA = [0, 0, 0];
    function rowAt(u, time, out) {
      if (u >= U_HOP0) {
        // from the filing station over to its card on the board, then along with it from stage to stage
        pathAt(1, hopA); hopA[1] += 0.28;
        var ls = leadS(u), hop = ls - Math.floor(ls);
        var bx = colX(1) + COLW2 * ls, by = LEAD_ROW + Math.sin(PI * hop) * 0.12, bz = CZ + 0.12;
        var t = sm((u - U_HOP0) / (U_HOP1 - U_HOP0));
        out[0] = hopA[0] + (bx - hopA[0]) * t;
        out[1] = hopA[1] + (by - hopA[1]) * t + Math.sin(PI * t) * 2.2;
        out[2] = hopA[2] + (bz - hopA[2]) * t;
        out[1] += 0.04 * Math.sin(time * 1.1) * t;
        return out;
      }
      if (u >= U_RUN) {
        pathAt(lamAt(u), out);
        out[1] += 0.28;
        if (u > U_FILE) out[1] += 0.06 * Math.sin(time * 1.1) * sm((u - U_FILE) / 0.03);
        return out;
      }
      // riding up the front of the frame with the floor being built, then waiting at the marker
      var fp = builtF(u);
      var yRide = Math.max(0.6, FH * fp - 1.8);
      var w = sm((u - U_MARK + 0.02) / 0.03);
      out[0] = MARK.x; out[1] = yRide + (MARK.y - yRide) * w + 0.05 * Math.sin(time * 0.9); out[2] = MARK.z + 0.35;
      return out;
    }
    var fOut = [0, 0, 0], rOut = [0, 0, 0];
    // the phone close-up: on an upright screen the camera comes closer and higher, so the phone is large
    // and the frame with its lit line stands above it
    var POS72 = [-2.1 + 0.75 * tallF, 2.1 + 0.8 * tallF, 38.7 - 1.1 * tallF];
    var focusPhone = [0, 0, 0];
    phoneW(0, 0, PD / 2, focusPhone);

    return {
      camera: [
        { u: 0.15, pos: [20, 2.0, 34], look: [-7, 13.5, -22], tall: [-4, 10, -21], fov: 50, blur: 7 },
        { u: 0.36, pos: [-6, 8, 52], look: [-7, 4, 13], tall: [-2.5, -6, 13], fov: 44, blur: 7 },
        { u: 0.57, pos: POS72, look: [-2.59, 2.35, 34.03], tall: [-0.6, 0.5, 30], fov: 38, blur: 13 },
        { u: 0.77, pos: BOARD_CAM, look: [BDX - 1.0, BDY - 0.2, BDZ], tall: [BDX + 0.2, BDY - 1.6, BDZ], fov: 40, blur: 10 }
      ],
      row: function (u, time, out) { return rowAt(u, time, out); },
      anchors: {
        floor: function (u, time, out) { out[0] = BX; out[1] = FH * Math.min(NF, Math.max(1, builtF(u) + 0.6)); out[2] = bz1 + 0.3; return out; },
        crane: function (u, time, out) { craneAt(u, time); out[0] = crane.tx; out[1] = crane.hy; out[2] = crane.tz; return out; },
        phone: function (u, time, out) { return phoneW(0, 0.3, PD / 2, out); },
        filed: [SX, fh + 0.4, SZ],
        board: [BDX, BDT + 0.15, BDZ + 0.1]
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        // everything of light fades quickly once the points leave for the next scene
        var pr = api.presence * (1 - sm((u - 0.8) / 0.05));
        // at the phone's rest the frame behind the phone steps back to about 60 % of its light (a lower formed
        // value dims the points), so that the phone and the envelope are the subject; it is back by the board
        var bDim = 1 - 0.35 * sm((u - 0.44) / 0.05) * (1 - sm((u - 0.6) / 0.035));
        // the floors: each ring turns while it waits, then streams down into the frame
        for (var f2 = 0; f2 < NF; f2++) {
          var st = F0 + f2 * FS, wait = Math.max(0, st - u), dirF = f2 % 2 === 0 ? 1 : -1;
          var phi = dirF * (wait * 2.4 + 0.22 * Math.sin(time * 0.11 + f2 * 1.3) * sm(wait / 0.05));
          Mt.makeTranslation(BX, 0, BZ); Mr.makeRotationY(phi); Mg.multiplyMatrices(Mt, Mr);
          Mt.makeTranslation(-BX, 0, -BZ); Mg.multiply(Mt);
          if (f2 === 0) Mg.identity();
          api.setGroup(f2, Mg);
          if (f2 === 0) api.setBlend(0, g0Blend(u), g0Soft(u));
          else api.setBlend(f2, floorP(f2, u), 0.4);
          api.setFormed(f2, (u < st ? 0.96 : 1) * bDim);
        }
        // the crane's top and its hook
        craneAt(u, time);
        Mt.makeTranslation(MX, 0, MZ); Mr.makeRotationY(crane.th); Mg.multiplyMatrices(Mt, Mr);
        Mt.makeTranslation(-MX, 0, -MZ); Mg.multiply(Mt);
        api.setGroup(5, Mg);
        Mt.makeTranslation(MX, 0, MZ); Mr.makeRotationY(crane.th); Mg.multiplyMatrices(Mt, Mr);
        Mt.makeTranslation(crane.r, crane.hy, 0); Mg.multiply(Mt);
        api.setGroup(6, Mg);
        api.setFormed(5, 1); api.setFormed(6, 1);
        cable.position.set(crane.tx, JY - 0.1, crane.tz);
        cable.scale.set(1, Math.max(0.1, JY - 0.1 - crane.hy), 1);
        cable.material.uniforms.uAmt.value = pr;
        cable.visible = pr > 0.002;
        // the path lights up behind the row
        api.setBlend(7, pathBlend(u), PSOFT);
        api.setFormed(7, 1);
        var lam = lamAt(u);
        pathLine.material.uniforms.uHead.value = u < U_RUN ? -0.01 : lam;
        pathLine.material.uniforms.uAmt.value = pr * sm((u - U_RUN + 0.004) / 0.006) * (1 - sm((u - U_COOL + 0.005) / 0.03));
        pathLine.visible = pathLine.material.uniforms.uAmt.value > 0.002;
        // the inner volume grows just under the floor being built
        var fp = builtF(u);
        var hIn = FH * Math.floor(fp + 0.02) - 0.4;
        inner.visible = hIn > 0.2;
        // before the light leaves: the phone's screen goes dark, the board's backing sinks away, then every solid is gone
        screenUniforms.uDark.value = sm((u - 0.7) / 0.05);
        var bk = 1 - sm((u - 0.775) / 0.022);
        backing.scale.y = Math.max(0.001, bk);
        // the containers' dark block sinks into the floor as their points turn to dust (u 0.637 .. 0.65)
        contSolid.scale.y = Math.max(0.001, 1 - sm((u - 0.637) / 0.013));
        var solidOn = u < 0.797;
        for (var sc = 0; sc < solids.children.length; sc++) if (solids.children[sc] !== inner) solids.children[sc].visible = solidOn;
        if (!solidOn) inner.visible = false;
        inner.scale.y = Math.max(0.2, hIn);
        // the amber band on the floor being built
        var slabY = FH;
        for (f2 = 0; f2 < NF - 1; f2++) slabY += FH * sm((floorP(f2, u) - 0.8) / 0.2);
        band.position.y = slabY - 0.36 * band.scale.y;
        bandMat.uniforms.uAmt.value = pr * sm((u - F0 + 0.03) / 0.03) * (1 - sm((u - (F0 + (NF - 1) * FS + FD) + 0.01) / 0.025));
        band.visible = bandMat.uniforms.uAmt.value > 0.002;
        // rings that widen once
        var a1 = (u - U_MARK) / 0.05, a2 = (u - U_PHONE) / 0.05, a3 = (u - U_FILE) / 0.06;
        pulseMark.uniforms.uR.value = 0.12 + 0.85 * sm(a1); pulseMark.uniforms.uAmt.value = pr * (a1 > 0 && a1 < 1 ? Math.sin(PI * a1) : 0);
        pulsePhone.uniforms.uR.value = 0.3 + 0.65 * sm(a2); pulsePhone.uniforms.uAmt.value = pr * (a2 > 0 && a2 < 1 ? Math.sin(PI * a2) : 0);
        pulseFile.uniforms.uR.value = 0.2 + 0.75 * sm(a3); pulseFile.uniforms.uAmt.value = pr * (a3 > 0 && a3 < 1 ? Math.sin(PI * a3) : 0);
        // the row's card on the board, its trail while it crosses a stage, and its light when it arrives
        var ls = leadS(u), lmove = 0;
        for (var hk = 0; hk < 4; hk++) lmove = Math.max(lmove, sm((u - HOP_T[hk] + 0.003) / 0.004) * (1 - sm((u - HOP_T[hk] - HOP_D) / 0.01)));
        lead.position.set(colX(1) + COLW2 * ls, LEAD_ROW + Math.sin(PI * (ls - Math.floor(ls))) * 0.12, CZ + 0.03);
        leadMat.uniforms.uAmt.value = pr * sm((u - 0.635) / 0.012) * (1 - sm((u - 0.797) / 0.012));
        leadMat.uniforms.uLit.value = sm((u - HOP_T[3] - HOP_D) / 0.01);
        lead.visible = leadMat.uniforms.uAmt.value > 0.002;
        var th = ls / 4 - (CARD_HW + 0.05) / (colX(5) - colX(1));
        trail.material.uniforms.uHead.value = th;
        trail.material.uniforms.uTail.value = th - 0.2;
        trail.material.uniforms.uAmt.value = pr * lmove * 0.9;
        trail.visible = trail.material.uniforms.uAmt.value > 0.002;
        glassMat.uniforms.uAmt.value = pr * (0.25 + 0.75 * sm((u - 0.6) / 0.04));
        for (var pm = 0; pm < ringMeshes.length; pm++) ringMeshes[pm].visible = ringMats[pm].uniforms.uAmt.value > 0.002;
        // the phone's screen: saved when the light arrives, filed, then the report goes out
        screenUniforms.uState.value = sm((u - U_PHONE) / 0.012) + sm((u - U_FILE) / 0.012) + sm((u - (U_SEND0 + 0.03)) / 0.015);
        // the envelope lifts off and flies away, leaving a fading streak
        var et = clamp01((u - U_SEND0) / (U_SEND1 - U_SEND0));
        envAt(et, rOut);
        envelope.position.set(rOut[0], rOut[1], rOut[2]);
        envelope.rotation.order = 'YXZ';
        envelope.rotation.z = 0.12 * Math.sin(et * 5.0) + 0.03 * Math.sin(time * 0.8);
        envelope.rotation.y = -0.25 + 0.15 * et;
        envelope.rotation.x = 0.18;
        var esc = 0.35 + 0.65 * sm(et / 0.25);
        envelope.scale.set(esc, esc, esc);
        var eon = sm(et / 0.06) * (1 - sm((et - 0.85) / 0.15)) * (u > U_SEND0 ? 1 : 0);
        envMat.uniforms.uAmt.value = pr * eon;
        var ef = envFrac(et);
        streak.material.uniforms.uHead.value = ef;
        streak.material.uniforms.uTail.value = ef - 0.45;
        streak.material.uniforms.uAmt.value = pr * (u > U_SEND0 ? 1 : 0) * (1 - sm((u - U_SEND1 + 0.02) / 0.06));
        streak.visible = streak.material.uniforms.uAmt.value > 0.002;
        envelope.visible = envMat.uniforms.uAmt.value > 0.002;
        // the dark backing follows the envelope a little behind it and shrinks away as the envelope fades
        envBack.position.copy(envelope.position);
        envBack.rotation.copy(envelope.rotation);
        var ebs = Math.max(0.001, esc * eon);
        envBack.scale.set(ebs, ebs, 1);
        envBack.translateZ(-0.12);
        envBack.visible = solidOn && eon > 0.01;
        // sharp where the story is: the frame, the floor being built, the running light, the phone, the board
        if (u < U_MARK - 0.01) {
          fOut[0] = BX; fOut[1] = Math.max(4, FH * Math.min(NF, fp)); fOut[2] = bz1;
        } else {
          rowAt(u, time, rOut);
          var wp = sm((u - 0.42) / 0.08), wb = sm((u - 0.6) / 0.06);
          fOut[0] = rOut[0] + (focusPhone[0] - rOut[0]) * wp; fOut[0] += (BDX + 0.4 - fOut[0]) * wb;
          fOut[1] = rOut[1] + (focusPhone[1] - rOut[1]) * wp; fOut[1] += (BDY - fOut[1]) * wb;
          fOut[2] = rOut[2] + (focusPhone[2] - rOut[2]) * wp; fOut[2] += (BDZ - fOut[2]) * wb;
        }
        api.setFocus(fOut[0], fOut[1], fOut[2]);
      },
      dispose: function () {
        screenTex.dispose(); screenMat.dispose(); screenMirMat.dispose();
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        lights.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      }
    };
  }
});
