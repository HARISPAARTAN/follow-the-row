// Scene 10, "All of it": the finale. The journey ends in the city at night, seen from above. Nine districts,
// one for each kind of work, stand around the tallest tower; each district is a few dark towers with windows of
// light around a landmark (a table with its wave of order, a stack of pages with a stamp, slabs and a test gate,
// a ridge with a turbine, bars and a ring, a building frame with a crane, pages with a beam, islands of pixels,
// a storage box with drives). On a roof of each district stands one beacon per project, faint from the first
// moment. The row comes down the avenue, rides the streets through the nine districts in story order and leaves
// a line of light on the ground; as it passes, each district's windows, landmark and beacons switch on. At the
// end of its route it climbs the tallest tower and rests on its top, the brightest light of the city; the last
// windows of the city come on while it climbs.
//
// What each part of the scene does here:
//   pos / kind      windows and landmarks lit, the beacons risen out of their roofs, dust
//   alt / kindAlt   the same places dim (some windows still inside their tower), the beacons inside their roofs
//   delay           the moment the row passes each tower, landmark and beacon
//   group           0 windows, 1 landmarks, 2 beacons, 3 dust, 4 the turbine's rotor
//   setBlend        one number for the whole ride: windows, landmarks and beacons light up as the row passes
//   setGroup        the rotor turns slowly
//   row / anchors   the ride; centre (the tower), name (above its top) and p0 .. p25, one per project
//   solids          every tower as a dark block
//   lights          the edges of the towers, flat window panes on their faces near the camera (about one in
//                   ten lit), the line the row leaves on the ground and up the tower, a crisp
//                   point and a glow for every beacon, a soft glow behind every landmark
//
// The last picture is laid out as a picture: where each beacon sits in the last view is given in pixels of a
// reference view together with the depth of its tower, and the build casts those places back into the city from
// the last camera, so that every beacon lands where its name has room. A wide view gets a ring of districts
// round the tower; an upright view gets two columns of districts with the tower between them.
SHOW.scenes.push({
  id: 'wall', order: 10,
  touch: 0.6,
  // the long rows of towers beside the route stay quiet here, so the sky over the tall tower is calm
  city: 0.1,
  mood: { top: '#03050b', bottom: '#010205', horizon: '#0b1428', cool: '#cdd9ff', neon: '#9a5cff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var aspect = ctx.aspect > 0.2 ? ctx.aspect : 1.6;
    var TALL = aspect < 1;
    var n = 0;
    var G_WIN = 0, G_LAND = 1, G_BEAC = 2, G_DUST = 3, G_ROTOR = 4;
    var i, j, k, q;

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
    function gauss() { return (R() + R() + R() - 1.5) * 2; }

    // ---------------- the projects: which district each beacon stands in, and which beacon is which project
    var DIST = ['cleanup', 'inbox', 'model', 'grid', 'report', 'site', 'answer', 'eye', 'systems'];
    var FALLBACK = [3, 4, 2, 3, 3, 3, 2, 3, 3];
    var ND = 9;
    var list = SHOW.content && SHOW.content.projects;
    var beacDist = [];
    var fits = !!(list && list.length && list.length <= 38);
    if (fits) {
      for (j = 0; j < list.length; j++) {
        k = DIST.indexOf(list[j] && list[j].scene);
        if (k < 0) { fits = false; break; }
        beacDist.push(k);
      }
    }
    if (!fits) {
      // the page's list does not name the nine districts: the beacons follow the districts in order
      beacDist = [];
      for (k = 0; k < ND; k++) for (j = 0; j < FALLBACK[k]; j++) beacDist.push(k);
    }
    var NB = beacDist.length;
    var perDist = [0, 0, 0, 0, 0, 0, 0, 0, 0], beacSlot = [];
    for (j = 0; j < NB; j++) beacSlot.push(perDist[beacDist[j]]++);

    // ---------------- the last picture
    // cam: the last view; l: per district, its beacons as [x px, y px, height of the roof in metres] in the
    // reference view; lm: where the middle of its floating landmark appears [x px, y px]; tower: the tallest tower
    // [x, z, height, width]; entry: where the avenue begins; bw: a beacon tower's width; ls: a landmark's scale.
    var LAY = TALL ? {
      ref: [390, 844],
      cam: { pos: [0, 95, 50], look: [0, 0, -40], fov: 30 },
      tower: [0, -94, 24, 7],
      entry: [-8, 58],
      bw: 5, ls: 1.0,
      // two columns of districts in the upper part of the view: up the left one, down the right one; a number
      // fits beside every beacon and a short caption above every district
      d: [
        { l: [[40, 488, 8], [95, 476, 8], [150, 486, 7]], lm: [95, 512] },
        { l: [[30, 418, 8], [75, 410, 7], [120, 422, 8], [165, 412, 7]], lm: [98, 444] },
        { l: [[60, 345, 8], [130, 353, 7]], lm: [95, 378] },
        { l: [[40, 284, 8], [95, 274, 9], [150, 282, 8]], lm: [95, 306] },
        { l: [[40, 214, 9], [95, 222, 8], [140, 210, 9]], lm: [92, 242] },
        { l: [[250, 210, 9], [295, 222, 8], [350, 214, 9]], lm: [298, 242] },
        { l: [[260, 284, 8], [330, 274, 9]], lm: [295, 306] },
        { l: [[240, 353, 7], [295, 345, 8], [350, 351, 8]], lm: [295, 378] },
        { l: [[240, 422, 8], [295, 412, 8], [350, 418, 7]], lm: [295, 444] }
      ]
    } : {
      ref: [1440, 900],
      cam: { pos: [0, 50, 98], look: [0, 8, -25], fov: 46 },
      tower: [0, -20, 40, 12],
      entry: [6, 64],
      bw: 7, ls: 1.4,
      // a ring of districts round the tower: in from the front, along the right, across the back, down the left
      // and back to the front; every name fits beside its beacon
      d: [
        { l: [[720, 770, 10], [902, 640, 12], [1000, 745, 10]], lm: [830, 800] },
        { l: [[1136, 610, 13], [1253, 700, 10], [1290, 580, 13], [1136, 770, 9]], lm: [1300, 720] },
        { l: [[1370, 480, 14], [1253, 425, 16]], lm: [1300, 490] },
        { l: [[1370, 360, 18], [1253, 320, 20], [1136, 380, 16]], lm: [1190, 385] },
        { l: [[1019, 300, 22], [902, 360, 16], [1019, 420, 10]], lm: [975, 405] },
        { l: [[523, 300, 22], [406, 355, 16], [523, 420, 10]], lm: [460, 405] },
        { l: [[289, 320, 20], [172, 380, 16]], lm: [232, 395] },
        { l: [[55, 470, 14], [172, 500, 12], [55, 395, 18]], lm: [360, 470] },
        { l: [[590, 560, 12], [720, 600, 12], [640, 660, 11]], lm: [830, 540] }
      ]
    };

    // ---------------- casting the reference view back into the city
    var CP = LAY.cam.pos, CL = LAY.cam.look;
    var fov = LAY.cam.fov;
    if (aspect < 1.6) {
      // the engine widens an upright view in the same way
      var grow = 1 + (1.6 / aspect - 1) * 0.5;
      fov = Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * grow) * 180 / Math.PI);
    }
    // a very wide window keeps the city inside its bounds: the picture then simply sits narrower
    var tanV = Math.tan(fov * Math.PI / 360), tanH = tanV * Math.min(aspect, 1.85);
    var cf = [CL[0] - CP[0], CL[1] - CP[1], CL[2] - CP[2]];
    var cfl = Math.sqrt(cf[0] * cf[0] + cf[1] * cf[1] + cf[2] * cf[2]);
    cf[0] /= cfl; cf[1] /= cfl; cf[2] /= cfl;
    var cr = [-cf[2], 0, cf[0]];
    var crl = Math.sqrt(cr[0] * cr[0] + cr[2] * cr[2]);
    cr[0] /= crl; cr[2] /= crl;
    var cu = [cr[1] * cf[2] - cr[2] * cf[1], cr[2] * cf[0] - cr[0] * cf[2], cr[0] * cf[1] - cr[1] * cf[0]];
    var RAY = [0, 0, 0];
    function ray(px) {
      var nx = 2 * px[0] / LAY.ref[0] - 1, ny = 1 - 2 * px[1] / LAY.ref[1];
      for (var a = 0; a < 3; a++) RAY[a] = cf[a] + cr[a] * nx * tanH + cu[a] * ny * tanV;
      return RAY;
    }
    // where the line of sight through a place of the picture comes down to the height h
    function atHeight(px, h) {
      var r = ray(px), t = (h - CP[1]) / r[1];
      return [CP[0] + r[0] * t, h, CP[2] + r[2] * t];
    }
    // where a place of the city appears in the last picture, in pixels of the reference view
    var PJ = [0, 0];
    function proj(x, y, z) {
      var dx = x - CP[0], dy = y - CP[1], dz = z - CP[2];
      var zz = dx * cf[0] + dy * cf[1] + dz * cf[2];
      if (zz < 0.1) { PJ[0] = -1e4; PJ[1] = -1e4; return PJ; }
      PJ[0] = ((dx * cr[0] + dy * cr[1] + dz * cr[2]) / (zz * tanH) * 0.5 + 0.5) * LAY.ref[0];
      PJ[1] = (0.5 - (dx * cu[0] + dy * cu[1] + dz * cu[2]) / (zz * tanV) * 0.5) * LAY.ref[1];
      return PJ;
    }

    // ---------------- the beacons, in the order of the projects; a district with more beacons than places
    // continues its row of beacons outwards
    var BW = LAY.bw;
    function slotOf(k2, slot) {
      var s = LAY.d[k2].l;
      if (slot < s.length) return s[slot];
      var last = s[s.length - 1], step = slot - s.length + 1;
      return [last[0] + (TALL ? 0 : 117 * (k2 < 4 ? -1 : 1)) * step, last[1] + (TALL ? -30 : 56) * step, last[2]];
    }
    var BEAC = [];
    for (j = 0; j < NB; j++) {
      var sl = slotOf(beacDist[j], beacSlot[j]);
      BEAC.push(atHeight(sl, sl[2]));
    }
    // the landmarks, floating at the height LCY over their districts, and the square in front of each, where
    // the ride passes under the landmark
    var LCY = (TALL ? 4.6 : 5.4) * LAY.ls / 0.78 + (TALL ? 1.6 : 2.2);
    var SQ = [], LM = [];
    for (k = 0; k < ND; k++) {
      var lmw = atHeight(LAY.d[k].lm, LCY);
      LM.push([lmw[0], lmw[2]]);
      SQ.push([lmw[0], lmw[2] + (TALL ? 4.5 : 6.5)]);
    }
    var TW = { x: LAY.tower[0], z: LAY.tower[1], h: LAY.tower[2], w: LAY.tower[3] };
    TW.h1 = TW.h * 0.72; TW.w2 = TW.w * 0.72; TW.top = TW.h + 3.5;
    // the place for the name: over the tall tower, where the line of sight through the top of the picture
    // passes above it, so the name stands in the dark sky and the light on the tower sits below it
    var NAMEP = (function () {
      var r = ray([LAY.ref[0] / 2, TALL ? 88 : 100]), t = (TW.z - CP[2]) / r[2];
      return [CP[0] + r[0] * t, Math.max(TW.top + 3, CP[1] + r[1] * t), TW.z];
    })();

    // ---------------- the streets: a grid of cells, 2 m each, with the beacons' towers, the landmarks and the
    // tall tower blocked; the ride is found from square to square along it, with as few turns as it can
    var GS = 2, GX0 = -112, GN = 113;
    var block = new Uint8Array(GN * GN), used = new Uint8Array(GN * GN);
    function cx(x) { return Math.max(0, Math.min(GN - 1, Math.round((x - GX0) / GS))); }
    function markRect(x0, z0, x1, z1, grid, v) {
      for (var a = cx(x0); a <= cx(x1); a++) for (var b = cx(z0); b <= cx(z1); b++) grid[b * GN + a] = v;
    }
    for (var gz = 0; gz < GN; gz++) for (var gx = 0; gx < GN; gx++) {
      var wx = GX0 + gx * GS, wz = GX0 + gz * GS;
      if (Math.sqrt(wx * wx + wz * wz) > 104) block[gz * GN + gx] = 1;
      // the bottom corners of the last picture stay free of the ride, so no stray piece of its line shows there
      if (!TALL) {
        proj(wx, 0, wz);
        if (PJ[1] > 835 && (PJ[0] < 120 || PJ[0] > 1320)) block[gz * GN + gx] = 1;
      }
    }
    for (j = 0; j < NB; j++) markRect(BEAC[j][0] - BW / 2 - 1.5, BEAC[j][2] - BW / 2 - 1.5, BEAC[j][0] + BW / 2 + 1.5, BEAC[j][2] + BW / 2 + 1.5, block, 1);
    var LMR = TALL ? 3.2 : 4.6;
    for (k = 0; k < ND; k++) markRect(LM[k][0] - LMR, LM[k][1] - LMR * 0.6, LM[k][0] + LMR, LM[k][1] + LMR * 0.6, block, 1);
    markRect(TW.x - TW.w / 2 - 1, TW.z - TW.w / 2 - 1, TW.x + TW.w / 2 + 1, TW.z + TW.w / 2 + 1, block, 1);

    // ---------------- the districts' ground plates: a rectangle round each district's beacon towers, its landmark
    // and its square. Its outline lights first as the row comes; no tower stands on the outline, and every tower
    // inside belongs to the district and lights with it.
    var PLATE = [], PM = TALL ? 2.2 : 3;
    var noLot = new Uint8Array(GN * GN), plateIn = new Int8Array(GN * GN);
    for (k = 0; k < ND; k++) {
      var p0x = Math.min(LM[k][0] - LMR, SQ[k][0] - 2), p1x = Math.max(LM[k][0] + LMR, SQ[k][0] + 2);
      var p0z = Math.min(LM[k][1] - LMR * 0.6, SQ[k][1] - 2), p1z = Math.max(LM[k][1] + LMR * 0.6, SQ[k][1] + 2);
      for (j = 0; j < NB; j++) {
        if (beacDist[j] !== k) continue;
        p0x = Math.min(p0x, BEAC[j][0] - BW / 2); p1x = Math.max(p1x, BEAC[j][0] + BW / 2);
        p0z = Math.min(p0z, BEAC[j][2] - BW / 2); p1z = Math.max(p1z, BEAC[j][2] + BW / 2);
      }
      var PLk = [p0x - PM, p0z - PM, p1x + PM, p1z + PM];
      PLATE.push(PLk);
      markRect(PLk[0], PLk[1], PLk[2], PLk[3], plateIn, k + 1);
    }
    for (k = 0; k < ND; k++) {
      var PLr = PLATE[k], rw = 1.6;
      markRect(PLr[0] - rw, PLr[1] - rw, PLr[2] + rw, PLr[1] + rw, noLot, 1);
      markRect(PLr[0] - rw, PLr[3] - rw, PLr[2] + rw, PLr[3] + rw, noLot, 1);
      markRect(PLr[0] - rw, PLr[1] - rw, PLr[0] + rw, PLr[3] + rw, noLot, 1);
      markRect(PLr[2] - rw, PLr[1] - rw, PLr[2] + rw, PLr[3] + rw, noLot, 1);
      // nothing rises into a landmark floating over its district
      markRect(LM[k][0] - 5.6 * LAY.ls, LM[k][1] - 2.6 * LAY.ls, LM[k][0] + 5.6 * LAY.ls, LM[k][1] + 2.6 * LAY.ls, noLot, 1);
    }

    // a small search over cells and headings: a step costs 1, a turn 5, a cell already ridden 3
    var NS4 = GN * GN * 4;
    var gCost = new Float32Array(NS4), from = new Int32Array(NS4);
    var heapI = new Int32Array(NS4), heapF = new Float32Array(NS4);
    var DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
    function freeNear(a, b) {
      if (!block[b * GN + a]) return b * GN + a;
      for (var r = 1; r < 8; r++) for (var u2 = -r; u2 <= r; u2++) for (var v2 = -r; v2 <= r; v2++) {
        var aa = a + u2, bb = b + v2;
        if (aa >= 0 && bb >= 0 && aa < GN && bb < GN && !block[bb * GN + aa]) return bb * GN + aa;
      }
      return b * GN + a;
    }
    function findWay(x0, z0, x1, z1) {
      var s = freeNear(cx(x0), cx(z0)), e = freeNear(cx(x1), cx(z1));
      var ea = e % GN, eb = (e - ea) / GN;
      gCost.fill(1e9);
      var hn = 0;
      function push(st, f) {
        var c = hn++;
        while (c > 0) { var p = (c - 1) >> 1; if (heapF[p] <= f) break; heapI[c] = heapI[p]; heapF[c] = heapF[p]; c = p; }
        heapI[c] = st; heapF[c] = f;
      }
      function pop() {
        var top = heapI[0], lastI = heapI[--hn], lastF = heapF[hn], c = 0;
        while (true) {
          var l = 2 * c + 1; if (l >= hn) break;
          var r2 = l + 1, m = (r2 < hn && heapF[r2] < heapF[l]) ? r2 : l;
          if (heapF[m] >= lastF) break;
          heapI[c] = heapI[m]; heapF[c] = heapF[m]; c = m;
        }
        heapI[c] = lastI; heapF[c] = lastF;
        return top;
      }
      for (var d0 = 0; d0 < 4; d0++) { gCost[s * 4 + d0] = 0; from[s * 4 + d0] = -1; push(s * 4 + d0, 0); }
      var found = -1;
      while (hn > 0) {
        var st = pop(), cell = st >> 2, dir = st & 3;
        if (cell === e) { found = st; break; }
        var ca = cell % GN, cb = (cell - ca) / GN, g0 = gCost[st];
        for (var nd = 0; nd < 4; nd++) {
          if (nd === ((dir + 2) & 3)) continue;
          var na = ca + DX[nd], nb = cb + DZ[nd];
          if (na < 0 || nb < 0 || na >= GN || nb >= GN) continue;
          var nc = nb * GN + na;
          if (block[nc] && nc !== e) continue;
          var g1 = g0 + 1 + (nd !== dir ? 5 : 0) + (used[nc] ? 3 : 0);
          var ns = nc * 4 + nd;
          if (g1 < gCost[ns]) {
            gCost[ns] = g1; from[ns] = st;
            push(ns, g1 + Math.abs(na - ea) + Math.abs(nb - eb));
          }
        }
      }
      var cells = [];
      if (found < 0) {
        // no way round: straight along x, then along z
        var sa = s % GN, sb = (s - sa) / GN, a2 = sa, b2 = sb;
        cells.push(s);
        while (a2 !== ea) { a2 += a2 < ea ? 1 : -1; cells.push(b2 * GN + a2); }
        while (b2 !== eb) { b2 += b2 < eb ? 1 : -1; cells.push(b2 * GN + a2); }
      } else {
        for (var w = found; w >= 0; w = from[w]) cells.push(w >> 2);
        cells.reverse();
      }
      for (var c2 = 0; c2 < cells.length; c2++) used[cells[c2]] = 1;
      return cells;
    }
    // the ride: down the avenue, through every square in turn, to the foot of the tower
    var WAY = [[LAY.entry[0], LAY.entry[1]]];
    for (k = 0; k < ND; k++) WAY.push(SQ[k]);
    WAY.push([TW.x, TW.z + TW.w / 2 + 3]);
    var RT = [];          // the ride's corners: x, y, z and the square reached there (or -1)
    var cellsAll = [];
    for (q = 1; q < WAY.length; q++) {
      var cs = findWay(WAY[q - 1][0], WAY[q - 1][1], WAY[q][0], WAY[q][1]);
      for (var c3 = 0; c3 < cs.length; c3++) {
        if (q > 1 && c3 === 0) continue;
        cellsAll.push(cs[c3]);
      }
      cellsAll.push(-1 - (q - 1));
    }
    // the avenue starts outside the grid's corner cell: begin at the entry itself
    var YR = 0.22;
    RT.push({ p: [LAY.entry[0], YR, LAY.entry[1] + 6], sq: -1 });
    var lastDir = -1, prevCell = -1;
    for (q = 0; q < cellsAll.length; q++) {
      var cc = cellsAll[q];
      if (cc < 0) { if (RT.length) RT[RT.length - 1].sq = -cc - 1; continue; }
      var ca = cc % GN, cb = (cc - ca) / GN;
      var px2 = GX0 + ca * GS, pz2 = GX0 + cb * GS;
      if (prevCell >= 0) {
        var pa = prevCell % GN, pb = (prevCell - pa) / GN;
        var dirNow = (ca - pa) + 3 * (cb - pb);
        if (dirNow === lastDir && RT.length > 1 && RT[RT.length - 1].sq < 0) { RT[RT.length - 1].p[0] = px2; RT[RT.length - 1].p[2] = pz2; }
        else RT.push({ p: [px2, YR, pz2], sq: -1 });
        lastDir = dirNow;
      } else RT.push({ p: [px2, YR, pz2], sq: -1 });
      prevCell = cc;
    }
    // the climb: up the front of the tower, over its shoulder, up its upper part and its mast
    var zf1 = TW.z + TW.w / 2 + 0.35, zf2 = TW.z + TW.w2 / 2 + 0.35;
    var GROUND = RT.length;
    RT.push({ p: [TW.x, YR, zf1], sq: -1 });
    RT.push({ p: [TW.x, TW.h1, zf1], sq: -1 });
    RT.push({ p: [TW.x, TW.h1 + 0.3, zf2], sq: -1 });
    RT.push({ p: [TW.x, TW.h + 0.3, zf2], sq: -1 });
    RT.push({ p: [TW.x, TW.h + 0.6, TW.z], sq: -1 });
    RT.push({ p: [TW.x, TW.top, TW.z], sq: -1 });

    // timing: the ground ride takes RG of the route, the climb the rest. On the ground each way from square to
    // square takes a time that grows with the root of its length, so a long way is ridden faster than a short
    // one and every district gets its moment; along one way the speed is even.
    var RG = 0.86;
    (function timeRoute() {
      var a, b, Lc = 0, L = [0], hopW = [], hopL = [], hop = 0, acc = 0;
      for (a = 1; a < RT.length; a++) {
        var p0 = RT[a - 1].p, p1 = RT[a].p;
        var d = Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]) + Math.abs(p1[2] - p0[2]);
        L.push(d);
        if (a < GROUND) {
          acc += d;
          if (RT[a].sq >= 0 || a === GROUND - 1) { hopL.push(acc); hopW.push(Math.sqrt(acc) + 4); acc = 0; }
        } else Lc += d;
      }
      var wsum = 0;
      for (b = 0; b < hopW.length; b++) wsum += hopW[b];
      var t = 0, inHop = 0;
      hop = 0;
      RT[0].t = 0;
      for (a = 1; a < GROUND; a++) {
        inHop += L[a];
        RT[a].t = t + RG * hopW[hop] / wsum * inHop / Math.max(1e-6, hopL[hop]);
        if (RT[a].sq >= 0 || a === GROUND - 1) { t += RG * hopW[hop] / wsum; hop = Math.min(hopW.length - 1, hop + 1); inHop = 0; }
      }
      var s2 = 0;
      for (a = GROUND; a < RT.length; a++) { s2 += L[a]; RT[a].t = RG + (1 - RG) * s2 / Lc; }
    })();
    var sqT = new Float32Array(ND);
    for (q = 0; q < RT.length; q++) if (RT[q].sq >= 0 && RT[q].sq < ND) sqT[RT[q].sq] = RT[q].t;
    function routeAt(r, out) {
      if (r <= 0) { out[0] = RT[0].p[0]; out[1] = RT[0].p[1]; out[2] = RT[0].p[2]; return out; }
      var a = 1;
      while (a < RT.length - 1 && RT[a].t < r) a++;
      var A = RT[a - 1], B = RT[a], f = clamp01((r - A.t) / Math.max(1e-6, B.t - A.t));
      out[0] = A.p[0] + (B.p[0] - A.p[0]) * f; out[1] = A.p[1] + (B.p[1] - A.p[1]) * f; out[2] = A.p[2] + (B.p[2] - A.p[2]) * f;
      return out;
    }
    // the moment the ride passes nearest to a place on the ground, and how far it then is
    var SAMP = [];
    (function sample() {
      var P = [0, 0, 0];
      for (var a = 0; a <= 600; a++) { routeAt(RG * a / 600, P); SAMP.push(P[0], P[2], RG * a / 600); }
    })();
    var nearD = 0;
    function passTime(x, z) {
      var best = 1e9, bt = 0;
      for (var a = 0; a < SAMP.length; a += 3) {
        var dx = SAMP[a] - x, dz = SAMP[a + 1] - z, d = dx * dx + dz * dz;
        if (d < best) { best = d; bt = SAMP[a + 2]; }
      }
      nearD = Math.sqrt(best);
      return bt;
    }
    // The story, driven by u: the row waits on the avenue until u 0.16, rides the streets until u 0.54, climbs
    // the tower until u 0.65 and rests on its top. The picture is complete by u 0.68, then drifts slowly.
    var R0 = 0.16, R1 = 0.54, R2 = 0.65;
    function rOf(u) {
      if (u <= R0) return 0;
      if (u < R1) { var s = (u - R0) / (R1 - R0); return RG * (0.82 * s + 0.18 * s * s * (3 - 2 * s)); }
      var c = clamp01((u - R1) / (R2 - R1));
      return RG + (1 - RG) * (1 - (1 - c) * (1 - c));
    }
    // each district in turn: its plate's outline as the row comes near, then its windows, its landmark as the row
    // reaches its square, then its project lights one after the other
    var tPl = new Float32Array(ND), tWn = new Float32Array(ND);
    for (k = 0; k < ND; k++) { tPl[k] = sqT[k] - 0.034; tWn[k] = sqT[k] - 0.02; }
    var beacT = new Float32Array(NB);
    for (j = 0; j < NB; j++) beacT[j] = sqT[beacDist[j]] + 0.008 + 0.007 * beacSlot[j];

    // ---------------- the towers: the beacons' towers, the tall tower, then the rest of the city around them
    // x0, z0, x1, z1, height, time it lights up, window style, 1 when it stands in a district (else 0),
    // then the window grid chosen for it: floor height, column width
    var BOX = [];
    function addBox(x0, z0, x1, z1, h, t, style, inDist) { BOX.push([x0, z0, x1, z1, h, t, style, inDist, 2.6, 1.2]); }
    for (j = 0; j < NB; j++) {
      addBox(BEAC[j][0] - BW / 2, BEAC[j][2] - BW / 2, BEAC[j][0] + BW / 2, BEAC[j][2] + BW / 2, BEAC[j][1] - 1.1, tWn[beacDist[j]], j % 3, 1);
    }
    var NBOX_BEAC = BOX.length;
    // the city between them, lot by lot; nothing stands on the ride's streets or round a landmark
    var corridor = new Uint8Array(GN * GN);
    for (q = 0; q < cellsAll.length; q++) {
      var c4 = cellsAll[q];
      if (c4 < 0) continue;
      var a4 = c4 % GN, b4 = (c4 - a4) / GN;
      for (var da = -1; da <= 1; da++) for (var db = -1; db <= 1; db++) {
        var aa2 = a4 + da, bb2 = b4 + db;
        if (aa2 >= 0 && bb2 >= 0 && aa2 < GN && bb2 < GN) corridor[bb2 * GN + aa2] = 1;
      }
    }
    // the avenue outside the grid's reach
    markRect(LAY.entry[0] - 6, LAY.entry[1] - 4, LAY.entry[0] + 6, 112, corridor, 1);
    function clearOf(x0, z0, x1, z1) {
      for (var a = cx(x0); a <= cx(x1); a++) for (var b = cx(z0); b <= cx(z1); b++) {
        if (corridor[b * GN + a] || block[b * GN + a] || noLot[b * GN + a]) return false;
      }
      return true;
    }
    var LOT = TALL ? 9.5 : 11.5;
    for (var lz = -104; lz <= 104; lz += LOT) {
      for (var lx = -104; lx <= 104; lx += LOT) {
        var w0 = LOT * (0.52 + 0.24 * R()), d0w = LOT * (0.52 + 0.24 * R());
        var ox = lx + (LOT - w0) * (R() - 0.5) * 0.8, oz = lz + (LOT - d0w) * (R() - 0.5) * 0.8;
        var x0 = ox - w0 / 2, x1 = ox + w0 / 2, z0 = oz - d0w / 2, z1 = oz + d0w / 2;
        var far = Math.max(Math.sqrt(x0 * x0 + z0 * z0), Math.sqrt(x1 * x1 + z0 * z0), Math.sqrt(x0 * x0 + z1 * z1), Math.sqrt(x1 * x1 + z1 * z1));
        if (far > 108) continue;
        if (!clearOf(x0 - 1.2, z0 - 1.2, x1 + 1.2, z1 + 1.2)) continue;
        var dT = Math.sqrt((ox - TW.x) * (ox - TW.x) + (oz - TW.z) * (oz - TW.z));
        if (dT < TW.w / 2 + 6) continue;
        // taller towards the tall tower, lower at the edge of the city; never as tall as the tall tower
        var hh = (5 + 14 * Math.exp(-dT * dT / (2 * 48 * 48))) * (0.6 + 0.6 * R());
        if (R() < 0.12) hh *= 1.3;
        hh = Math.max(4, Math.min(TW.h * 0.5, hh));
        // low by the avenue's mouth, so the arriving view looks over lit roofs into the city
        var dS = Math.sqrt((ox - LAY.entry[0]) * (ox - LAY.entry[0]) + (oz - LAY.entry[1] - 20) * (oz - LAY.entry[1] - 20));
        if (dS < 40) hh = Math.min(hh, 4 + 5 * dS / 40);
        var t0 = passTime(ox, oz);
        // what lies away from the ride lights up last, while the row climbs; a tower on a plate lights with its district
        if (nearD > 24) t0 = RG + (1 - RG) * (0.15 + 0.8 * R());
        var inP = plateIn[cx(oz) * GN + cx(ox)];
        if (inP > 0) t0 = tWn[inP - 1] + 0.006 * R();
        addBox(x0, z0, x1, z1, hh, t0, Math.floor(R() * 3), inP > 0 ? 1 : 0);
      }
    }
    // nothing in front of a beacon, a landmark or the foot of the tall tower hides it from the last view
    var KEEP = [];
    for (j = 0; j < NB; j++) KEEP.push([BEAC[j][0], BEAC[j][1] + 0.4, BEAC[j][2]]);
    for (k = 0; k < ND; k++) { KEEP.push([LM[k][0], LCY, LM[k][1]]); KEEP.push([LM[k][0], LCY + 2.5, LM[k][1]]); }
    KEEP.push([TW.x, 3, TW.z + TW.w / 2]);
    function lowerFor(b) {
      for (var e = 0; e < KEEP.length; e++) {
        var P = KEEP[e];
        // where the line from the last camera to the place crosses the block's footprint
        var dx = P[0] - CP[0], dz = P[2] - CP[2], t0 = 0, t1 = 1, ok = true;
        var lo = [b[0], b[1]], hi = [b[2], b[3]], o = [CP[0], CP[2]], dd = [dx, dz];
        for (var ax = 0; ax < 2 && ok; ax++) {
          if (Math.abs(dd[ax]) < 1e-6) { if (o[ax] < lo[ax] || o[ax] > hi[ax]) ok = false; continue; }
          var ta = (lo[ax] - o[ax]) / dd[ax], tb = (hi[ax] - o[ax]) / dd[ax];
          if (ta > tb) { var tt = ta; ta = tb; tb = tt; }
          t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
          if (t0 > t1) ok = false;
        }
        if (!ok || t1 > 0.995) continue;
        var yAt = CP[1] + (P[1] - CP[1]) * t1;
        if (b[4] > yAt - 0.6) b[4] = yAt - 0.6;
      }
    }
    // the skyline of the last picture stays low: no tower but the tall one rises into the sky round the name,
    // and the corners stay quiet
    function capFor(b) {
      for (var g = 0; g < 40; g++) {
        var ok = true;
        for (var c = 0; c < 4 && ok; c++) {
          proj(c & 1 ? b[2] : b[0], b[4], c & 2 ? b[3] : b[1]);
          var lim = TALL ? 205 : (PJ[0] > 330 && PJ[0] < 1110 ? 318 : 290);
          if (PJ[1] < lim) ok = false;
        }
        if (ok) return;
        b[4] -= 0.6;
      }
    }
    for (q = BOX.length - 1; q >= NBOX_BEAC; q--) {
      lowerFor(BOX[q]);
      capFor(BOX[q]);
      if (BOX[q][4] < 3) BOX.splice(q, 1);
    }

    // ---------------- writing points
    var W3 = [0, 0, 0], A3 = [0, 0, 0], S3 = [0, 0, 0];
    function put(home, second, k1, k2, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = home[0]; pos[i3 + 1] = home[1]; pos[i3 + 2] = home[2];
      alt[i3] = second[0]; alt[i3 + 1] = second[1]; alt[i3 + 2] = second[2];
      kind[n] = k1; kindAlt[n] = k2; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    var WSOFT = 0.02, LSOFT = 0.03, BSOFT = 0.03;

    // ---------------- landmarks: strokes in an upright plane facing the last view (x right, y up, z towards the
    // viewer), a little tilted back on an upright view; each lights up as the row reaches its square
    var F = null, dry = false, clock = 0, total = 1;
    var LS = LAY.ls;
    var tiltA = TALL ? 0.55 : 0.12;
    var ctl = Math.cos(tiltA), stl = Math.sin(tiltA);
    function frameAt(k2) {
      var x = LM[k2][0], z = LM[k2][1];
      var yaw = Math.atan2(CP[0] - x, CP[2] - z);
      return { k: k2, x: x, y: LCY, z: z, c: Math.cos(yaw), s: Math.sin(yaw), g: G_LAND };
    }
    function toWorld(Fr, lx, ly, lz, out) {
      lx *= LS; ly *= LS; lz *= LS;
      var y2 = ly * ctl + lz * stl, z2 = lz * ctl - ly * stl;
      out[0] = Fr.x + lx * Fr.c + z2 * Fr.s; out[1] = Fr.y + y2; out[2] = Fr.z - lx * Fr.s + z2 * Fr.c;
      return out;
    }
    function dot(lx, ly, lz, k1, s, dl) {
      toWorld(F, lx, ly, lz, W3);
      // the landmark switches on in the order it was drawn, quickly, as the row arrives
      var d = clamp01((sqT[F.k] - 0.012 + 0.03 * clamp01(dl)) / (1 - LSOFT));
      put(W3, W3, k1, 1, s, F.g, d);
    }
    function seg(ax, ay, az, bx, by, bz, dens, s, k1) {
      var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dry) { clock += L; return; }
      var m = Math.max(2, Math.round(L * dens * QL));
      for (var p = 0; p < m; p++) {
        var t = (p + R()) / m;
        dot(ax + dx * t + (R() - 0.5) * 0.03, ay + dy * t + (R() - 0.5) * 0.03, az + dz * t + (R() - 0.5) * 0.03,
          k1, s * (0.85 + 0.3 * R()), (clock + L * t) / total);
      }
      clock += L;
    }
    function line(ax, ay, bx, by, z, dens, s, k1) { seg(ax, ay, z, bx, by, z, dens, s, k1); }
    function arc(acx, acy, z, r, a0, a1, dens, s, k1) {
      var L = Math.abs(a1 - a0) * r;
      if (dry) { clock += L; return; }
      var m = Math.max(3, Math.round(L * dens * QL));
      for (var p = 0; p < m; p++) {
        var t = (p + R()) / m, a = a0 + (a1 - a0) * t, rr = r + (R() - 0.5) * 0.03;
        dot(acx + Math.cos(a) * rr, acy + Math.sin(a) * rr, z, k1, s * (0.85 + 0.3 * R()), (clock + L * t) / total);
      }
      clock += L;
    }
    function rect(x0, y0, x1, y1, z, dens, s, k1) {
      line(x0, y0, x1, y0, z, dens, s, k1); line(x1, y0, x1, y1, z, dens, s, k1);
      line(x1, y1, x0, y1, z, dens, s, k1); line(x0, y1, x0, y0, z, dens, s, k1);
    }
    function rectRot(rcx, rcy, w, h, rot, z, dens, s, k1) {
      var c = Math.cos(rot), sn = Math.sin(rot), hx = w / 2, hy = h / 2;
      var px = [-hx, hx, hx, -hx], py = [-hy, -hy, hy, hy];
      for (var p = 0; p < 4; p++) {
        var a = p, b = (p + 1) % 4;
        line(rcx + px[a] * c - py[a] * sn, rcy + px[a] * sn + py[a] * c, rcx + px[b] * c - py[b] * sn, rcy + px[b] * sn + py[b] * c, z, dens, s, k1);
      }
    }
    // a sparse, dim face: these points come last
    function face(x0, y0, x1, y1, z, per, s, k1) {
      if (dry) return;
      var m = Math.round((x1 - x0) * (y1 - y0) * per * QL);
      for (var p = 0; p < m; p++) dot(x0 + (x1 - x0) * R(), y0 + (y1 - y0) * R(), z + (R() - 0.5) * 0.05, k1, s, 0.55 + 0.45 * R());
    }
    var D1 = 118, D2 = 92, D3 = 70;               // points per unit of drawing: outlines, details, quiet lines
    var QL = Q * (TALL ? 0.6 : 0.8);              // a landmark is drawn smaller than a sign, so with fewer points
    var S1 = 0.62, S2 = 0.52;

    // ---- the mess: a table, its left part still crooked, a wave of order running down between the parts
    function landCleanup() {
      var cw = 1.92, rh = 1.62, x0 = -4.8, y0 = -3.3, COLS = 5, ROWS = 4;
      var c, r;
      for (c = 0; c < 2; c++) {
        for (r = 0; r < ROWS; r++) {
          var h = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453; h -= Math.floor(h);
          var h2 = Math.sin(c * 39.34 + r * 11.135) * 23421.631; h2 -= Math.floor(h2);
          var ccx = x0 + (c + 0.5) * cw + (h - 0.5) * 0.5, ccy = y0 + (r + 0.5) * rh + (h2 - 0.5) * 0.36;
          var rot = (h - 0.5) * 0.42 + (h2 - 0.5) * 0.2;
          rectRot(ccx, ccy, cw - 0.32, rh - 0.3, rot, (h2 - 0.5) * 0.8, D2, S2, 0);
          if (c === 0 && r === 2) rectRot(ccx + 0.3, ccy - 0.22, cw - 0.32, rh - 0.3, rot + 0.08, 0.3, D3, S2 * 0.9, 1);
          if (r !== 1 || c !== 1) line(ccx - 0.5, ccy, ccx + 0.1 + 0.3 * h2, ccy + 0.08 * (h - 0.5), (h2 - 0.5) * 0.8, D1, S1, 0);
        }
      }
      var xw = x0 + 2 * cw - 0.16, ya = y0 - 0.9, yb = y0 + ROWS * rh + 0.9;
      var steps = 26, py = ya, px = xw + 0.22 * Math.sin(ya * 2.3);
      for (var p = 1; p <= steps; p++) {
        var yy = ya + (yb - ya) * p / steps, xx = xw + 0.22 * Math.sin(yy * 2.3);
        line(px, py, xx, yy, 0.25, D1, 0.56, 3);
        px = xx; py = yy;
      }
      var xa = x0 + 2 * cw + 0.12, xb = x0 + COLS * cw;
      for (r = 0; r <= ROWS; r++) line(xa, y0 + r * rh, xb, y0 + r * rh, 0, D1, S1, 0);
      for (c = 2; c <= COLS; c++) line(x0 + c * cw + (c === 2 ? 0.12 : 0), y0, x0 + c * cw + (c === 2 ? 0.12 : 0), y0 + ROWS * rh, 0, D1, S1, 0);
      for (c = 2; c < COLS; c++) {
        for (r = 0; r < ROWS - 1; r++) {
          var len = 0.45 + 0.8 * ((c * 7 + r * 3) % 5) / 4;
          var xe = x0 + (c + 1) * cw - 0.3, yc = y0 + (r + 0.5) * rh;
          line(xe - len, yc, xe, yc, 0, D1 * 1.1, S1, 0);
        }
        line(x0 + (c + 0.5) * cw - 0.35, y0 + (ROWS - 0.5) * rh, x0 + (c + 0.5) * cw + 0.35, y0 + (ROWS - 0.5) * rh, 0, D1 * 1.2, 0.6, 3);
      }
      face(xa, y0 + (ROWS - 1) * rh, xb, y0 + ROWS * rh, -0.02, 95, 0.32, 0);
      face(xa, y0, xb, y0 + (ROWS - 1) * rh, -0.02, 14, 0.28, 1);
    }

    // ---- the inbox: a stack of pages, the top one read line by line, with a round stamp on it
    function landInbox() {
      var pw = 4.4, ph = 6.0;
      var ST = [[-2.6, -0.9, -0.9, -0.16], [-1.4, -0.4, -0.6, -0.07], [-0.2, 0.05, -0.3, 0.03], [1.0, 0.5, 0, 0.1]];
      for (var p = 0; p < 4; p++) {
        var P = ST[p], top = p === 3;
        rectRot(P[0], P[1], pw, ph, P[3], P[2], top ? D1 : D2, top ? S1 : S2, 0);
        if (!top) face(P[0] - pw / 2 + 0.2, P[1] - ph / 2 + 0.2, P[0] + pw / 2 - 0.2, P[1] + ph / 2 - 0.2, P[2] - 0.02, 5, 0.26, 1);
      }
      // the lines of the top page; two of them lifted out as fields
      var T = ST[3], c = Math.cos(T[3]), s = Math.sin(T[3]);
      for (var l = 0; l < 8; l++) {
        var ly = ph / 2 - 0.7 - l * 0.6, lx0 = -pw / 2 + 0.45, len = (l === 0 ? 1.8 : l % 3 === 2 ? 2.2 : 3.2);
        var hot = l === 2 || l === 3;
        line(T[0] + lx0 * c - ly * s, T[1] + lx0 * s + ly * c, T[0] + (lx0 + len) * c - ly * s, T[1] + (lx0 + len) * s + ly * c,
          T[2] + 0.03, hot ? D1 * 1.2 : D2, hot ? 0.6 : S2, hot ? 3 : 0);
      }
      face(T[0] - pw / 2 + 0.15, T[1] - ph / 2 + 0.15, T[0] + pw / 2 - 0.15, T[1] + ph / 2 - 0.15, T[2] - 0.03, 8, 0.26, 1);
      // the stamp: two rings and a tick, a little crooked over the lower corner
      var sx = T[0] + 1.1, sy = T[1] - 1.9, sz = T[2] + 0.12;
      arc(sx, sy, sz, 1.15, 0, Math.PI * 2, D1, 0.6, 3);
      arc(sx, sy, sz, 0.86, 0.3, Math.PI * 2 - 0.3, D2, 0.52, 3);
      line(sx - 0.45, sy + 0.02, sx - 0.1, sy - 0.32, sz, D1, 0.58, 3);
      line(sx - 0.1, sy - 0.32, sx + 0.5, sy + 0.42, sz, D1, 0.58, 3);
    }

    // ---- the model: three slabs joined by flowing lines, one test gate on the way
    function landModel() {
      var TILT = 0.5, ct = Math.cos(TILT), st = Math.sin(TILT);
      var SL = [[-3.7, -2.0, 0.2], [0, 1.2, -0.4], [3.7, -1.2, 0.2]];
      var w = 3.0, h = 0.42, d = 2.1;
      function slabPt(sl2, x, y, z, out) {
        out[0] = sl2[0] + x; out[1] = sl2[1] + y * ct - z * st; out[2] = sl2[2] + y * st + z * ct;
        return out;
      }
      var A = [0, 0, 0], B = [0, 0, 0];
      function sline(sl2, ax, ay, az, bx, by, bz, dens, s, k1) {
        slabPt(sl2, ax, ay, az, A); slabPt(sl2, bx, by, bz, B);
        seg(A[0], A[1], A[2], B[0], B[1], B[2], dens, s, k1);
      }
      for (var p = 0; p < 3; p++) {
        var sl2 = SL[p], hx = w / 2, hy = h / 2, hz = d / 2;
        for (var yy = -1; yy <= 1; yy += 2) {
          sline(sl2, -hx, yy * hy, -hz, hx, yy * hy, -hz, D1, S1, 0); sline(sl2, -hx, yy * hy, hz, hx, yy * hy, hz, D1, S1, 0);
          sline(sl2, -hx, yy * hy, -hz, -hx, yy * hy, hz, D1, S1, 0); sline(sl2, hx, yy * hy, -hz, hx, yy * hy, hz, D1, S1, 0);
        }
        sline(sl2, -hx, -hy, -hz, -hx, hy, -hz, D1, S1, 0); sline(sl2, hx, -hy, -hz, hx, hy, -hz, D1, S1, 0);
        sline(sl2, -hx, -hy, hz, -hx, hy, hz, D1, S1, 0); sline(sl2, hx, -hy, hz, hx, hy, hz, D1, S1, 0);
        sline(sl2, -hx, hy, -hz / 3, hx, hy, -hz / 3, D2, S2, 0); sline(sl2, -hx, hy, hz / 3, hx, hy, hz / 3, D2, S2, 0);
        sline(sl2, -hx / 3, hy, -hz, -hx / 3, hy, hz, D3, S2, 0); sline(sl2, hx / 3, hy, -hz, hx / 3, hy, hz, D3, S2, 0);
        if (!dry) {
          var m = Math.round(w * d * 22 * QL);
          for (var f = 0; f < m; f++) {
            slabPt(sl2, (R() - 0.5) * w, hy, (R() - 0.5) * d, A);
            dot(A[0], A[1], A[2], 1, 0.3, 0.6 + 0.4 * R());
          }
        }
      }
      function flow(a, b, lift, gateAt) {
        var P0 = [0, 0, 0], P3 = [0, 0, 0];
        slabPt(a, w / 2, h / 2, 0, P0); slabPt(b, -w / 2, h / 2, 0, P3);
        for (var strand = -1; strand <= 1; strand += 2) {
          var off = strand * 0.13;
          var px = P0[0], py = P0[1] + off, pz = P0[2];
          for (var q2 = 1; q2 <= 18; q2++) {
            var t = q2 / 18, s1 = 1 - t;
            var c1x = P0[0] + 1.6, c1y = P0[1] + lift, c2x = P3[0] - 1.6, c2y = P3[1] + lift * 0.4;
            var x = s1 * s1 * s1 * P0[0] + 3 * s1 * s1 * t * c1x + 3 * s1 * t * t * c2x + t * t * t * P3[0];
            var y = s1 * s1 * s1 * P0[1] + 3 * s1 * s1 * t * c1y + 3 * s1 * t * t * c2y + t * t * t * P3[1] + off;
            var z = P0[2] + (P3[2] - P0[2]) * t;
            seg(px, py, pz, x, y, z, D2, S2, 0);
            px = x; py = y; pz = z;
          }
        }
        if (gateAt) {
          var gx = (P0[0] + P3[0]) / 2 + 0.2, gy = (P0[1] + P3[1]) / 2 + lift * 0.55, gz = (P0[2] + P3[2]) / 2;
          var gw = 0.75, gh = 1.1;
          seg(gx - gw, gy - gh, gz, gx - gw, gy + gh, gz, D1, 0.58, 3);
          seg(gx + gw, gy - gh, gz, gx + gw, gy + gh, gz, D1, 0.58, 3);
          seg(gx - gw - 0.15, gy + gh, gz, gx + gw + 0.15, gy + gh, gz, D1, 0.58, 3);
          seg(gx - gw, gy - gh, gz, gx + gw, gy - gh, gz, D2, 0.5, 0);
          seg(gx - 0.28, gy + gh + 0.5, gz, gx - 0.06, gy + gh + 0.28, gz, D1, 0.56, 3);
          seg(gx - 0.06, gy + gh + 0.28, gz, gx + 0.36, gy + gh + 0.78, gz, D1, 0.56, 3);
        }
      }
      flow(SL[0], SL[1], 1.4, false);
      flow(SL[1], SL[2], 0.4, true);
    }

    // ---- the grid: a ridge shaped like a day of demand, a turbine on it, a forecast band ahead of the curve
    var HUB = [0, 0, 0], HUBAX = [0, 0, 1];
    function landGrid() {
      var xa = -5.2, xb = 5.2, base = -3.6, H = 4.0, NOW = 0.64;
      function f(t) {
        return 0.22 + 0.36 * Math.exp(-Math.pow((t - 0.33) / 0.1, 2)) + 0.18 * sm((t - 0.2) / 0.3) * (1 - sm((t - 0.7) / 0.3))
          + 0.62 * Math.exp(-Math.pow((t - 0.78) / 0.085, 2));
      }
      function X(t) { return xa + (xb - xa) * t; }
      function Y(t) { return base + H * f(t); }
      var STEPS = 60, p, t0, t1;
      for (p = 0; p < STEPS; p++) {
        t0 = p / STEPS * NOW; t1 = (p + 1) / STEPS * NOW;
        line(X(t0), Y(t0), X(t1), Y(t1), 0.45, D1 * 1.1, S1, 0);
        line(X(t0), Y(t0) - 0.12, X(t1), Y(t1) - 0.12, -0.55, D3, S2, 0);
      }
      for (p = 0; p <= 22; p++) {
        var tr = p / 22 * NOW;
        seg(X(tr), Y(tr), 0.45, X(tr), Y(tr) - 0.12, -0.55, D3, 0.42, 0);
      }
      line(xa, base, xb, base, 0, D3, S2, 1);
      if (!dry) {
        var m = Math.round(900 * QL);
        for (p = 0; p < m; p++) {
          var tt = R() * NOW, yy = base + (Y(tt) - base) * Math.pow(R(), 0.7);
          dot(X(tt), yy, 0, 1, 0.3, 0.6 + 0.4 * R());
        }
      }
      line(X(NOW), base, X(NOW), Y(NOW) + 1.1, 0, D2, S2, 0);
      for (p = 0; p < 24; p++) {
        t0 = NOW + (1 - NOW) * p / 24; t1 = NOW + (1 - NOW) * (p + 1) / 24;
        var w0 = 0.12 + 1.25 * (t0 - NOW) / (1 - NOW), w1 = 0.12 + 1.25 * (t1 - NOW) / (1 - NOW);
        line(X(t0), Y(t0) + w0, X(t1), Y(t1) + w1, 0.2, D1, 0.55, 3);
        line(X(t0), Y(t0) - w0, X(t1), Y(t1) - w1, 0.2, D1, 0.55, 3);
        if (p % 2 === 0) line(X(t0), Y(t0), X(t1), Y(t1), 0.2, D1, S2, 0);
        if (!dry) {
          var mf = Math.round((w0 + w1) * 0.5 * 2 * (X(t1) - X(t0)) * 60 * QL);
          for (var fq = 0; fq < mf; fq++) {
            var tf = t0 + (t1 - t0) * R(), wf = 0.12 + 1.25 * (tf - NOW) / (1 - NOW);
            dot(X(tf), Y(tf) + (R() * 2 - 1) * wf, 0.2, 1, 0.3, 0.6 + 0.4 * R());
          }
        }
      }
      // the turbine on the morning shoulder; its rotor is its own group and turns
      var tt0 = 0.15, gx = X(tt0), gy = Y(tt0), hy = 3.5;
      line(gx - 0.16, gy, gx - 0.05, hy, 0.5, D1, S1, 0);
      line(gx + 0.16, gy, gx + 0.05, hy, 0.5, D1, S1, 0);
      rect(gx - 0.18, hy - 0.12, gx + 0.55, hy + 0.2, 0.5, D1, S2, 0);
      toWorld(F, gx, hy + 0.04, 0.9, HUB);
      var nrm = [0, 0, 0], org = [0, 0, 0];
      toWorld(F, 0, 0, 0, org); toWorld(F, 0, 0, 1, nrm);
      HUBAX[0] = nrm[0] - org[0]; HUBAX[1] = nrm[1] - org[1]; HUBAX[2] = nrm[2] - org[2];
      var gSave = F.g;
      F.g = G_ROTOR;
      arc(gx, hy + 0.04, 0.9, 0.16, 0, Math.PI * 2, D1, 0.6, 3);
      for (var bl = 0; bl < 3; bl++) {
        var a = 1.2 + bl * Math.PI * 2 / 3, ca = Math.cos(a), sa = Math.sin(a), L = 2.5;
        var rx = gx + ca * 0.18, ry = hy + 0.04 + sa * 0.18;
        var tx = gx + ca * L, ty = hy + 0.04 + sa * L;
        var nx = -sa, ny = ca;
        line(rx + nx * 0.15, ry + ny * 0.15, tx, ty, 0.9, D1, 0.56, 0);
        line(rx - nx * 0.06, ry - ny * 0.06, tx, ty, 0.9, D1, 0.56, 0);
      }
      F.g = gSave;
    }

    // ---- the report: a tile of glass with two number tiles, a slicer, five bars and a ring
    function landReport() {
      var X0 = -5.2, X1 = 5.2, Y0 = -4.0, Y1 = 4.0, cr0 = 0.5;
      line(X0 + cr0, Y0, X1 - cr0, Y0, -0.2, D2, S2, 0); line(X0 + cr0, Y1, X1 - cr0, Y1, -0.2, D2, S2, 0);
      line(X0, Y0 + cr0, X0, Y1 - cr0, -0.2, D2, S2, 0); line(X1, Y0 + cr0, X1, Y1 - cr0, -0.2, D2, S2, 0);
      arc(X1 - cr0, Y1 - cr0, -0.2, cr0, 0, Math.PI / 2, D2, S2, 0);
      arc(X0 + cr0, Y1 - cr0, -0.2, cr0, Math.PI / 2, Math.PI, D2, S2, 0);
      arc(X0 + cr0, Y0 + cr0, -0.2, cr0, Math.PI, Math.PI * 1.5, D2, S2, 0);
      arc(X1 - cr0, Y0 + cr0, -0.2, cr0, Math.PI * 1.5, Math.PI * 2, D2, S2, 0);
      face(X0 + 0.2, Y0 + 0.2, X1 - 0.2, Y1 - 0.2, -0.25, 6, 0.28, 1);
      rect(-4.6, 1.75, -1.85, 3.4, 0, D1, S1, 0);
      line(-4.25, 2.5, -2.7, 2.5, 0, D1 * 1.4, 0.66, 3); line(-4.25, 2.62, -2.7, 2.62, 0, D1 * 1.4, 0.66, 3);
      line(-4.25, 3.0, -3.4, 3.0, 0, D2, S2, 0);
      rect(-1.5, 1.75, 1.25, 3.4, 0, D1, S1, 0);
      line(-1.15, 2.5, 0.2, 2.5, 0, D1 * 1.2, 0.6, 0); line(-1.15, 3.0, -0.3, 3.0, 0, D2, S2, 0);
      for (var b = 0; b < 3; b++) {
        var bx = 1.75 + b * 0.98;
        rect(bx, 2.35, bx + 0.8, 2.95, 0, D1, S2, b === 1 ? 3 : 0);
        if (b === 1) face(bx, 2.35, bx + 0.8, 2.95, 0.02, 700, 0.4, 3);
      }
      var HB = [1.7, 2.9, 2.2, 3.8, 3.1], base = -3.2;
      line(-4.75, base, -0.35, base, 0, D2, S2, 0);
      for (var p = 0; p < 5; p++) {
        var x0 = -4.55 + p * 0.86, x1 = x0 + 0.56, top = base + HB[p];
        line(x0, base, x0, top, 0.1, D1, S1, 0); line(x1, base, x1, top, 0.1, D1, S1, 0);
        line(x0, top, x1, top, 0.1, D1, S1, p === 3 ? 3 : 0);
        face(x0, base, x1, top, 0.08, 60, 0.3, 0);
      }
      var rcx = 2.75, rcy = -0.95, ro = 2.0, ri = 1.3, gap = 0.07;
      var parts = [[0.25, 2.65], [2.65, 4.35], [4.35, 6.53]];
      for (p = 0; p < 3; p++) {
        var a0 = parts[p][0] + gap, a1 = parts[p][1] - gap, kk = p === 0 ? 3 : 0;
        arc(rcx, rcy, 0.1, ro, a0, a1, D1, S1, kk);
        arc(rcx, rcy, 0.1, ri, a0, a1, D1, S1, kk);
        line(rcx + Math.cos(a0) * ri, rcy + Math.sin(a0) * ri, rcx + Math.cos(a0) * ro, rcy + Math.sin(a0) * ro, 0.1, D1, S1, kk);
        line(rcx + Math.cos(a1) * ri, rcy + Math.sin(a1) * ri, rcx + Math.cos(a1) * ro, rcy + Math.sin(a1) * ro, 0.1, D1, S1, kk);
      }
    }

    // ---- the site: a building frame going up, a tower crane lowering the next floor
    function landSite() {
      var bx = [-5.0, -3.47, -1.94, -0.41], fy = [-4.3, -2.7, -1.1, 0.5, 2.1], zf = 0.6, zb = -0.6;
      var c, f;
      for (c = 0; c < 4; c++) line(bx[c], fy[0], bx[c], c === 3 ? fy[3] : fy[4], zf, D1, S1, 0);
      for (f = 0; f < 5; f++) line(bx[0], fy[f], f === 4 ? bx[2] : bx[3], fy[f], zf, D1, S1, 0);
      for (c = 0; c < 4; c++) line(bx[c], fy[0], bx[c], c === 3 ? fy[3] : fy[4], zb, D3, S2, 0);
      for (f = 0; f < 5; f++) line(bx[0], fy[f], f === 4 ? bx[2] : bx[3], fy[f], zb, D3, S2, 0);
      for (c = 0; c < 4; c++) for (f = 0; f < 5; f++) {
        if (f === 4 && c === 3) continue;
        seg(bx[c], fy[f], zf, bx[c], fy[f], zb, D3, S2, 0);
      }
      face(bx[0], fy[0], bx[3], fy[3], zf - 0.05, 10, 0.28, 1);
      var mx0 = 1.45, mx1 = 1.95, my0 = -4.3, my1 = 3.7, jy0 = 3.7, jy1 = 4.1, jx0 = -3.9, jx1 = 5.3;
      line(mx0, my0, mx0, my1, 0, D1, S1, 0); line(mx1, my0, mx1, my1, 0, D1, S1, 0);
      var p;
      for (p = 0; p < 12; p++) {
        var ya = my0 + (my1 - my0) * p / 12, yb = my0 + (my1 - my0) * (p + 1) / 12;
        line(p % 2 ? mx0 : mx1, ya, p % 2 ? mx1 : mx0, yb, 0, D2, S2, 0);
      }
      line(jx0, jy0, jx1, jy0, 0, D1, S1, 0); line(jx0, jy1, jx1, jy1, 0, D1, S1, 0);
      line(jx0, jy0, jx0, jy1, 0, D1, S1, 0); line(jx1, jy0, jx1, jy1, 0, D1, S1, 0);
      for (p = 0; p < 18; p++) {
        var xa = jx0 + (jx1 - jx0) * p / 18, xb2 = jx0 + (jx1 - jx0) * (p + 1) / 18;
        line(xa, p % 2 ? jy0 : jy1, xb2, p % 2 ? jy1 : jy0, 0, D3, S2, 0);
      }
      var apx = (mx0 + mx1) / 2, apy = 5.2;
      line(mx0, jy1, apx, apy, 0, D1, S2, 0); line(mx1, jy1, apx, apy, 0, D1, S2, 0);
      line(apx, apy, jx0 + 0.6, jy1, 0, D2, 0.45, 0); line(apx, apy, jx1 - 0.3, jy1, 0, D2, 0.45, 0);
      rect(4.35, 3.05, 5.2, 3.65, 0, D1, S2, 0);
      face(4.35, 3.05, 5.2, 3.65, 0.02, 300, 0.32, 0);
      var hx = -1.2;
      rect(hx - 0.25, jy0 - 0.2, hx + 0.25, jy0, 0, D1, S2, 0);
      line(hx, jy0 - 0.2, hx, 2.95, 0, D1, 0.5, 0);
      line(hx, 2.95, hx - 0.65, 2.62, 0, D2, 0.5, 0); line(hx, 2.95, hx + 0.65, 2.62, 0, D2, 0.5, 0);
      rect(hx - 0.8, 2.42, hx + 0.8, 2.62, 0, D1 * 1.2, 0.58, 3);
    }

    // ---- the answer: pages hanging side by side, a beam from above settling on one passage
    function landAnswer() {
      var PG = [[-3.4, -0.9, -0.3, 0.12], [-0.2, -0.3, 0.15, -0.03], [3.0, -1.0, -0.15, -0.14]];
      var pw = 2.7, ph = 3.8, p, l;
      for (p = 0; p < 3; p++) {
        var P = PG[p], c = Math.cos(P[3]), s = Math.sin(P[3]);
        rectRot(P[0], P[1], pw, ph, P[3], P[2], D1, S1, 0);
        for (l = 0; l < 7; l++) {
          var ly = ph / 2 - 0.55 - l * 0.45, lx0 = -pw / 2 + 0.3, len = (l === 6 ? 0.9 : 1.7 + 0.3 * Math.sin(p * 3 + l * 1.7));
          var hot = p === 1 && (l === 2 || l === 3);
          line(P[0] + lx0 * c - ly * s, P[1] + lx0 * s + ly * c, P[0] + (lx0 + len) * c - ly * s, P[1] + (lx0 + len) * s + ly * c,
            P[2] + 0.02, hot ? D1 * 1.3 : D2, hot ? 0.62 : S2, hot ? 3 : 0);
        }
        face(P[0] - pw / 2 + 0.1, P[1] - ph / 2 + 0.1, P[0] + pw / 2 - 0.1, P[1] + ph / 2 - 0.1, P[2] - 0.03, 9, 0.26, 1);
      }
      var mp = PG[1], pyc = mp[1] + ph / 2 - 0.55 - 2.5 * 0.45;
      rectRot(mp[0] - 0.05, pyc, pw - 0.25, 0.9, mp[3], mp[2] + 0.05, D1, 0.5, 3);
      // the beam: from a small source above, two edges narrowing onto the passage
      var sx = mp[0] - 0.4, sy = 4.6;
      arc(sx, sy, 0.2, 0.2, 0, Math.PI * 2, D1 * 1.5, 0.6, 3);
      line(sx, sy, mp[0] - 1.1, pyc + 0.4, 0.15, D3, 0.5, 0);
      line(sx, sy, mp[0] + 1.0, pyc + 0.45, 0.15, D3, 0.5, 0);
      if (!dry) {
        var mb = Math.round(700 * QL);
        for (p = 0; p < mb; p++) {
          var t = Math.sqrt(R()), wd = R();
          var ex = mp[0] - 1.1 + 2.1 * wd, ey = pyc + 0.4 + 0.05 * wd;
          dot(sx + (ex - sx) * t, sy + (ey - sy) * t, 0.15, 1, 0.3, 0.6 + 0.4 * R());
        }
      }
    }

    // ---- the eye: a picture made of pixels, broken apart into separate islands
    function landEye() {
      var cell = 0.92, x0 = -4.6, y0 = -3.6;
      var MASK = [
        '..##.....##',
        '.####...###',
        '#####..####',
        '.###....##.',
        '..#...#....',
        '.....###...',
        '....#####..',
        '.....###...'
      ];
      for (var r = 0; r < MASK.length; r++) {
        for (var c = 0; c < MASK[r].length; c++) {
          var x = x0 + c * cell, y = y0 + (MASK.length - 1 - r) * cell;
          if (MASK[r][c] !== '#') {
            // the empty part of the picture: a faint grid
            if ((r + c) % 2 === 0) face(x + 0.3, y + 0.3, x + cell - 0.3, y + cell - 0.3, 0, 40, 0.26, 1);
            continue;
          }
          // three islands: the one at the bottom is lit
          var isl = r >= 4 && c >= 4 && c <= 8;
          rect(x + 0.05, y + 0.05, x + cell - 0.05, y + cell - 0.05, 0.1, D1, 0.5, isl ? 3 : 0);
          face(x + 0.08, y + 0.08, x + cell - 0.08, y + cell - 0.08, 0.1, isl ? 200 : 90, 0.32, isl ? 0 : 1);
        }
      }
    }

    // ---- the systems: a storage box with its drives, and the second copy it sends to every night
    function landSystems() {
      var X0 = -4.0, X1 = 2.0, Y0 = -4.0, Y1 = 3.6, zf = 0.5, zb = -1.2;
      rect(X0, Y0, X1, Y1, zf, D1, S1, 0);
      seg(X0, Y1, zf, X0 + 0.6, Y1 + 0.5, zb, D2, S2, 0); seg(X1, Y1, zf, X1 + 0.6, Y1 + 0.5, zb, D2, S2, 0);
      seg(X1, Y0, zf, X1 + 0.6, Y0 + 0.5, zb, D2, S2, 0);
      line(X0 + 0.6, Y1 + 0.5, X1 + 0.6, Y1 + 0.5, zb, D2, S2, 0); line(X1 + 0.6, Y0 + 0.5, X1 + 0.6, Y1 + 0.5, zb, D2, S2, 0);
      // four drive bays, each with its light
      for (var b = 0; b < 4; b++) {
        var y0 = Y0 + 0.6 + b * 1.45;
        rect(X0 + 0.5, y0, X1 - 0.5, y0 + 1.05, zf + 0.05, D1, S2, 0);
        line(X0 + 0.9, y0 + 0.52, X0 + 2.6, y0 + 0.52, zf + 0.06, D2, 0.46, 0);
        arc(X1 - 1.0, y0 + 0.52, zf + 0.08, 0.13, 0, Math.PI * 2, D1 * 1.6, 0.58, b === 1 ? 0 : 3);
      }
      for (var v = 0; v < 5; v++) line(X0 + 0.7 + v * 1.1, Y1 - 0.55, X0 + 1.3 + v * 1.1, Y1 - 0.55, zf + 0.05, D2, 0.44, 0);
      face(X0 + 0.1, Y0 + 0.1, X1 - 0.1, Y1 - 0.1, zf - 0.04, 12, 0.26, 1);
      // the second place: a smaller box above, joined by a dashed line the copies run along
      var cx0 = 3.0, cx1 = 5.4, cy0 = 1.2, cy1 = 3.4;
      rect(cx0, cy0, cx1, cy1, 0, D1, S2, 0);
      line(cx0 + 0.4, cy0 + 0.75, cx1 - 0.4, cy0 + 0.75, 0.04, D2, 0.46, 0);
      arc(cx1 - 0.55, cy1 - 0.5, 0.06, 0.12, 0, Math.PI * 2, D1 * 1.6, 0.56, 3);
      for (var dsh = 0; dsh < 5; dsh++) {
        var t0 = dsh / 5, t1 = t0 + 0.11;
        line(X1 + 0.2 + (cx0 - X1 - 0.4) * t0, -0.6 + (cy0 + 0.6 - 0.5) * t0, X1 + 0.2 + (cx0 - X1 - 0.4) * t1, -0.6 + (cy0 + 0.6 - 0.5) * t1, 0.1, D1, 0.5, 3);
      }
    }

    var DRAW = [landCleanup, landInbox, landModel, landGrid, landReport, landSite, landAnswer, landEye, landSystems];
    var FR = [];
    for (k = 0; k < ND; k++) {
      F = frameAt(k);
      FR.push(F);
      dry = true; clock = 0; DRAW[k](); total = Math.max(1, clock);
      dry = false; clock = 0; DRAW[k]();
    }

    // ---------------- the beacons: a short mast on the roof and the light on top. Until the row passes, the
    // light's points rest inside the roof and only its crisp dim point (drawn with the glows) shows; then they
    // rise out of the roof into a white-hot core in a cool halo.
    for (j = 0; j < NB; j++) {
      var B = BEAC[j], dB = clamp01(beacT[j] / (1 - BSOFT));
      var mc = Math.round(26 * Q) + 6, mh = Math.round(150 * Q) + 10, mm = Math.round(60 * Q) + 6;
      for (q = 0; q < mc; q++) {
        var rr = 0.14 * Math.pow(R(), 1.2), th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1);
        W3[0] = B[0] + rr * Math.sin(ph) * Math.cos(th); W3[1] = B[1] + rr * Math.cos(ph); W3[2] = B[2] + rr * Math.sin(ph) * Math.sin(th);
        A3[0] = B[0] + (R() - 0.5) * BW * 0.6; A3[1] = B[1] - 2.2 - R() * 2; A3[2] = B[2] + (R() - 0.5) * BW * 0.6;
        put(W3, A3, 3, 1, 1.3 + 0.6 * R(), G_BEAC, dB);
      }
      for (q = 0; q < mh; q++) {
        var rh = 0.26 + 0.42 * Math.abs(gauss()) * 0.6;
        th = R() * Math.PI * 2; ph = Math.acos(2 * R() - 1);
        W3[0] = B[0] + rh * Math.sin(ph) * Math.cos(th); W3[1] = B[1] + rh * Math.cos(ph); W3[2] = B[2] + rh * Math.sin(ph) * Math.sin(th);
        A3[0] = B[0] + (R() - 0.5) * BW * 0.6; A3[1] = B[1] - 2.2 - R() * 2; A3[2] = B[2] + (R() - 0.5) * BW * 0.6;
        put(W3, A3, 0, 1, 0.55 + 0.4 * R(), G_BEAC, dB);
      }
      // the mast from the roof to the light: dim, then lit
      for (q = 0; q < mm; q++) {
        var tm = R();
        W3[0] = B[0]; W3[1] = B[1] - 1.1 + 0.95 * tm; W3[2] = B[2];
        put(W3, W3, 0, 1, 0.42, G_BEAC, dB);
      }
    }

    // ---------------- the plates' floors: a faint grid of points that lights with the outline
    var PG2 = TALL ? 1.5 : 1.8;
    for (k = 0; k < ND; k++) {
      var PLd = PLATE[k], dP = clamp01((tPl[k] + 0.006) / (1 - WSOFT));
      for (var gx2 = PLd[0] + 1.2; gx2 < PLd[2] - 1.0; gx2 += PG2) {
        for (var gz2 = PLd[1] + 1.2; gz2 < PLd[3] - 1.0; gz2 += PG2) {
          W3[0] = gx2; W3[1] = 0.12; W3[2] = gz2;
          put(W3, W3, 0, 1, 0.34, G_WIN, dP);
        }
      }
    }

    // ---------------- windows: every face of every tower, floor by floor; a tower lights up as the row passes,
    // from the ground floor upwards. Some windows glow faintly before (dim), the rest are dark until then (their
    // points wait inside the tower, where the dark block hides them).
    var est = 0, flLen = 0, b2;
    for (q = 0; q < BOX.length; q++) {
      b2 = BOX[q];
      est += 2 * ((b2[2] - b2[0]) + (b2[3] - b2[1])) * Math.max(0, b2[4] - 2) / (2.65 * 1.22);
      flLen += 2 * ((b2[2] - b2[0]) + (b2[3] - b2[1])) * Math.max(1, b2[4] / 2.65);
    }
    // the tall tower is lit like the rest and more densely
    est += 4 * TW.w * TW.h / (2.3 * 0.95);
    // the windows take what the other parts leave, except a little dust: first more lit windows, then more
    // points to each, so that a small window count still fills the night
    var spare = Math.max(N * 0.25, N - n - N * 0.11);
    var winBudget = spare * 0.62;
    // the rest draws every floor of every tower as a faint line, so that the towers read as stacks of floors
    var flDens = Math.min(9, spare * 0.38 / Math.max(1, flLen));
    var litF = Math.min(0.82, winBudget / Math.max(1, est * 2.2));
    var perWin = Math.max(1, Math.min(4, winBudget / Math.max(1, est * litF)));
    function windows(x0, z0, x1, z1, y0, h, t0, style, dense) {
      // the towers by the avenue's mouth are lit from the first moment: the city is awake when the row arrives
      var early = t0 < 0.025;
      var fp = dense ? 2.3 : 2.4 + 0.5 * R(), cp = dense ? 0.95 : 1.0 + 0.45 * R();
      var litP = dense ? Math.min(0.9, litF * 1.15) : early ? 0.85 : Math.min(0.95, litF * (0.7 + 0.6 * R()));
      var faces = [[x0, z1, x1, z1, 0, 1], [x1, z1, x1, z0, 1, 0], [x1, z0, x0, z0, 0, -1], [x0, z0, x0, z1, -1, 0]];
      for (var fc = 0; fc < 4; fc++) {
        var Fc = faces[fc], ax = Fc[0], az = Fc[1], bx = Fc[2], bz = Fc[3], nx = Fc[4], nz = Fc[5];
        var L = Math.abs(bx - ax) + Math.abs(bz - az);
        var cols = Math.max(1, Math.floor((L - 1.0) / cp)), floors = Math.max(1, Math.floor((h - 2.2) / fp));
        // the floor lines: faint before, cool once the tower is lit
        var mf = Math.round(L * flDens);
        var dF = clamp01((t0 + 0.004) / (1 - WSOFT));
        for (var fl2 = 0; fl2 <= floors && mf > 0; fl2++) {
          var yf = y0 + 0.9 + fl2 * fp;
          if (yf > y0 + h - 0.3) yf = y0 + h - 0.3;
          for (var pf = 0; pf < mf; pf++) {
            var uf = (pf + R()) / mf;
            W3[0] = ax + (bx - ax) * uf + nx * 0.1; W3[1] = yf; W3[2] = az + (bz - az) * uf + nz * 0.1;
            put(W3, W3, fl2 === floors ? 0 : 1, early && fl2 === floors ? 0 : 1, fl2 === floors ? 0.3 : 0.26, G_WIN, dF);
          }
        }
        for (var fl = 0; fl < floors; fl++) {
          var y = y0 + 1.8 + fl * fp;
          var band = style === 1 && R() < 0.55;
          var d = clamp01((t0 + fl * 0.0015 + 0.003 * R()) / (1 - WSOFT));
          for (var cl = 0; cl < cols; cl++) {
            if (R() > (band ? Math.min(1, litP * 1.4) : litP)) continue;
            var u0 = (0.5 + (cl + 0.5) * (L - 1.0) / cols) / L;
            var wx0 = ax + (bx - ax) * u0, wz0 = az + (bz - az) * u0;
            var m = Math.max(1, Math.round(perWin * (band ? 1.6 : style === 2 ? 0.7 : 1) * (early ? 1.8 : 1) + R() - 0.5));
            var before = early || R() < 0.55;
            var kk = R() < 0.12 ? 1 : 0;
            // about half of the windows already lit are lit fully before the row passes: the city is awake
            var kb = early || (before && R() < 0.5) ? kk : 1;
            for (var pw = 0; pw < m; pw++) {
              var off = (m > 1 ? pw / (m - 1) - 0.5 : 0) * (band ? cp * 0.9 : 0.5);
              W3[0] = wx0 + (bx - ax) / L * off + nx * 0.12; W3[1] = y + (R() - 0.5) * 0.05; W3[2] = wz0 + (bz - az) / L * off + nz * 0.12;
              if (before) { A3[0] = W3[0]; A3[1] = W3[1]; A3[2] = W3[2]; }
              else { A3[0] = W3[0] - nx * 0.6; A3[1] = W3[1]; A3[2] = W3[2] - nz * 0.6; }
              put(W3, A3, kk, kb, (band ? 1.3 : 1.7) * (0.8 + 0.4 * R()) * (dense ? 0.9 : 1), G_WIN, d);
            }
          }
        }
      }
      return [fp, cp];
    }
    for (q = 0; q < BOX.length; q++) {
      b2 = BOX[q];
      // keep the tower's window grid, so its lit panes (below) sit on the same floors as its window points
      var grid = windows(b2[0], b2[1], b2[2], b2[3], 0, b2[4], b2[5], b2[6], false);
      b2[8] = grid[0]; b2[9] = grid[1];
    }
    var tT = RG - 0.002;
    windows(TW.x - TW.w / 2, TW.z - TW.w / 2, TW.x + TW.w / 2, TW.z + TW.w / 2, 0, TW.h1, tT, 0, true);
    windows(TW.x - TW.w2 / 2, TW.z - TW.w2 / 2, TW.x + TW.w2 / 2, TW.z + TW.w2 / 2, TW.h1, TW.h - TW.h1, RG + 0.06, 0, true);

    // ---------------- dust: mist along the floor and a thin haze over the city, with no edge where it ends
    var left = N - n;
    var nMist = Math.round(left * 0.45);
    for (i = 0; i < nMist && n < N; i++) {
      var ma = R() * Math.PI * 2, mr = 100 * Math.sqrt(R());
      S3[0] = Math.cos(ma) * mr; S3[1] = 0.05 + Math.pow(R(), 2) * 1.6; S3[2] = Math.sin(ma) * mr;
      put(S3, S3, 1, 1, 0.22 + 0.3 * R(), G_DUST, 0);
    }
    while (n < N) {
      var da2 = R() * Math.PI * 2, dr = 104 * Math.sqrt(R());
      S3[0] = Math.cos(da2) * dr; S3[1] = 0.4 + Math.pow(R(), 2.6) * 38; S3[2] = Math.sin(da2) * dr;
      var br = R() < 0.03;
      put(S3, S3, br ? 0 : 1, br ? 0 : 1, br ? 0.38 : 0.2 + 0.32 * R(), G_DUST, 0);
    }

    // ---------------- solids: every tower as one dark block (the tall tower in two parts and its mast)
    var SOL = BOX.slice();
    SOL.push([TW.x - TW.w / 2, TW.z - TW.w / 2, TW.x + TW.w / 2, TW.z + TW.w / 2, TW.h1, 0, 0, 0]);
    var NSOL = SOL.length + 2;
    var sp = new Float32Array(NSOL * 36 * 3), sn = new Float32Array(NSOL * 36 * 3), so = 0;
    function quad(ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz, nx, ny, nz) {
      var P = [ax, ay, az, bx, by, bz, cx2, cy2, cz2, ax, ay, az, cx2, cy2, cz2, dx, dy, dz];
      for (var v = 0; v < 6; v++) {
        sp[so] = P[v * 3]; sp[so + 1] = P[v * 3 + 1]; sp[so + 2] = P[v * 3 + 2];
        sn[so] = nx; sn[so + 1] = ny; sn[so + 2] = nz; so += 3;
      }
    }
    function block3(x0, y0, z0, x1, y1, z1) {
      quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1);
      quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1);
      quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0);
      quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0);
      quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0);
      quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0);
    }
    for (q = 0; q < SOL.length; q++) block3(SOL[q][0], 0, SOL[q][1], SOL[q][2], SOL[q][4], SOL[q][3]);
    block3(TW.x - TW.w2 / 2, TW.h1, TW.z - TW.w2 / 2, TW.x + TW.w2 / 2, TW.h, TW.z + TW.w2 / 2);
    block3(TW.x - 0.35, TW.h, TW.z - 0.35, TW.x + 0.35, TW.top - 0.6, TW.z + 0.35);
    var solGeo = new THREE.BufferGeometry();
    solGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    solGeo.setAttribute('normal', new THREE.BufferAttribute(sn, 3));
    var solids = new THREE.Group();
    var solMesh = new THREE.Mesh(solGeo, ctx.core);
    solids.add(solMesh);

    // ---------------- lights: the towers' edges and the row's line in one set of ribbons
    var SEGS = [];   // ax, ay, az, bx, by, bz, time, style (0 edge, 1 the row's line, 2 a plate's outline), brightness
    function edgeBox(x0, z0, x1, z1, y0, y1, t, br) {
      var o = 0.07;
      x0 -= o; z0 -= o; x1 += o; z1 += o;
      var C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (var e = 0; e < 4; e++) {
        var A = C[e], Bc = C[(e + 1) % 4];
        SEGS.push([A[0], y0, A[1], A[0], y1 + o, A[1], t, 0, br]);
        SEGS.push([A[0], y1 + o, A[1], Bc[0], y1 + o, Bc[1], t, 0, br]);
      }
    }
    for (q = 0; q < BOX.length; q++) {
      b2 = BOX[q];
      edgeBox(b2[0], b2[1], b2[2], b2[3], 0, b2[4], b2[5], q < NBOX_BEAC ? 1.25 : 1);
    }
    edgeBox(TW.x - TW.w / 2, TW.z - TW.w / 2, TW.x + TW.w / 2, TW.z + TW.w / 2, 0, TW.h1, tT, 1.5);
    // the plates' outlines, an outer line and a fainter inner one
    function ring(x0, z0, x1, z1, y, t, br) {
      SEGS.push([x0, y, z0, x1, y, z0, t, 2, br]); SEGS.push([x1, y, z0, x1, y, z1, t, 2, br]);
      SEGS.push([x1, y, z1, x0, y, z1, t, 2, br]); SEGS.push([x0, y, z1, x0, y, z0, t, 2, br]);
    }
    for (k = 0; k < ND; k++) {
      var Pq = PLATE[k];
      ring(Pq[0], Pq[1], Pq[2], Pq[3], 0.14, tPl[k], 1);
      ring(Pq[0] + 0.9, Pq[1] + 0.9, Pq[2] - 0.9, Pq[3] - 0.9, 0.14, tPl[k] + 0.004, 0.45);
    }
    // the amber street leading in along the avenue to where the row waits: lit from the first moment
    var LEAD = Math.max(1, Math.ceil((114 - RT[0].p[2]) / 3));
    for (q = 0; q < LEAD; q++) {
      var za = 114 - (114 - RT[0].p[2]) * q / LEAD, zb3 = 114 - (114 - RT[0].p[2]) * (q + 1) / LEAD;
      SEGS.push([RT[0].p[0], YR, za, RT[0].p[0], YR, zb3, -0.03, 1, 1]);
    }
    edgeBox(TW.x - TW.w2 / 2, TW.z - TW.w2 / 2, TW.x + TW.w2 / 2, TW.z + TW.w2 / 2, TW.h1, TW.h, RG + 0.06, 1.5);
    // the row's line: the ride cut into short pieces whose times follow the row, so the line is drawn right behind it.
    // On the tall tower the line ends a little under the top of its upper part: the last metres up to the light
    // stay dark, so the line does not run through the words under the name.
    var LINE_TOP = TW.h - 1.2;
    for (q = 1; q < RT.length; q++) {
      var Pa = RT[q - 1], Pb = RT[q];
      if (q >= GROUND + 3) {
        if (Pa.p[1] >= LINE_TOP) continue;
        if (Pb.p[1] > LINE_TOP) {
          var fT = (LINE_TOP - Pa.p[1]) / (Pb.p[1] - Pa.p[1]);
          Pb = { p: [Pa.p[0] + (Pb.p[0] - Pa.p[0]) * fT, LINE_TOP, Pa.p[2] + (Pb.p[2] - Pa.p[2]) * fT], t: Pa.t + (Pb.t - Pa.t) * fT };
        }
      }
      var Lseg = Math.abs(Pb.p[0] - Pa.p[0]) + Math.abs(Pb.p[1] - Pa.p[1]) + Math.abs(Pb.p[2] - Pa.p[2]);
      var parts = Math.max(1, Math.ceil(Lseg / 3));
      for (var pc = 0; pc < parts; pc++) {
        var s0 = pc / parts, s1 = (pc + 1) / parts;
        SEGS.push([Pa.p[0] + (Pb.p[0] - Pa.p[0]) * s0, Pa.p[1] + (Pb.p[1] - Pa.p[1]) * s0, Pa.p[2] + (Pb.p[2] - Pa.p[2]) * s0,
          Pa.p[0] + (Pb.p[0] - Pa.p[0]) * s1, Pa.p[1] + (Pb.p[1] - Pa.p[1]) * s1, Pa.p[2] + (Pb.p[2] - Pa.p[2]) * s1,
          Pa.t + (Pb.t - Pa.t) * s0, 1, 1]);
      }
    }
    // window panes, drawn with the ribbons as clean flat rectangles in the cool tint: every window of every tower is
    // a faint pane, and about one in ten is lit from the first moment, so the ride in passes lit towers. A district's
    // towers light about one more in ten when the row reaches the district. The panes show near the camera, where
    // the window points are too small to read as windows, and are gone before the high views.
    function paneHash(a, b, c) { var h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); }
    var PANES = [];   // per pane: four corners (x, y, z each), time it lights, brightness once lit (0: stays faint)
    for (q = 0; q < BOX.length; q++) {
      b2 = BOX[q];
      var fpP = b2[8], cpP = b2[9];
      var facesP = [[b2[0], b2[3], b2[2], b2[3], 0, 1], [b2[2], b2[3], b2[2], b2[1], 1, 0], [b2[2], b2[1], b2[0], b2[1], 0, -1], [b2[0], b2[1], b2[0], b2[3], -1, 0]];
      for (var fP = 0; fP < 4; fP++) {
        var FP = facesP[fP], LP = Math.abs(FP[2] - FP[0]) + Math.abs(FP[3] - FP[1]);
        var tx = (FP[2] - FP[0]) / LP, tz = (FP[3] - FP[1]) / LP;
        // the floors reach up to just under the roof, so no blank band is left at the top of a face
        var hwP = Math.min(0.4, cpP * 0.34), hhP = Math.min(0.5, fpP * 0.19);
        var colsP = Math.max(1, Math.floor((LP - 1.0) / cpP)), floorsP = Math.max(1, Math.floor((b2[4] - 0.5 - hhP - 1.8) / fpP) + 1);
        for (var flP = 0; flP < floorsP; flP++) {
          for (var clP = 0; clP < colsP; clP++) {
            var hP = paneHash(q * 4 + fP, flP, clP), tP = -0.05, bP = 0;
            if (hP < (b2[7] ? 0.06 : 0.11)) bP = 0.7 + 0.3 * paneHash(flP, q, clP + 3);
            else if (b2[7] && hP < 0.13) { tP = b2[5] + 0.002 * flP; bP = 0.7 + 0.3 * paneHash(flP, q, clP + 3); }
            var uP = (0.5 + (clP + 0.5) * (LP - 1.0) / colsP);
            var mx = FP[0] + tx * uP + FP[4] * 0.06, mz = FP[1] + tz * uP + FP[5] * 0.06, my = 1.8 + flP * fpP;
            PANES.push([mx - tx * hwP, my - hhP, mz - tz * hwP, mx + tx * hwP, my - hhP, mz + tz * hwP,
              mx + tx * hwP, my + hhP, mz + tz * hwP, mx - tx * hwP, my + hhP, mz - tz * hwP, tP, bP]);
          }
        }
      }
    }
    var NSEG = SEGS.length, NPANE = PANES.length, NQ = NSEG + NPANE;
    var lp = new Float32Array(NQ * 12), lo = new Float32Array(NQ * 12), li = new Float32Array(NQ * 16);
    var lidx = new Uint32Array(NQ * 6);
    var sides = [1, -1, -1, 1];
    for (q = 0; q < NSEG; q++) {
      var sg = SEGS[q];
      for (var v = 0; v < 4; v++) {
        var me = v < 2 ? 0 : 3, other = v < 2 ? 3 : 0, o3 = (q * 4 + v) * 3, o4 = (q * 4 + v) * 4;
        lp[o3] = sg[me]; lp[o3 + 1] = sg[me + 1]; lp[o3 + 2] = sg[me + 2];
        lo[o3] = sg[other]; lo[o3 + 1] = sg[other + 1]; lo[o3 + 2] = sg[other + 2];
        li[o4] = sides[v]; li[o4 + 1] = sg[6]; li[o4 + 2] = sg[7] + (v < 2 ? 0 : 0.5); li[o4 + 3] = sg[8];
      }
      lidx[q * 6] = q * 4; lidx[q * 6 + 1] = q * 4 + 1; lidx[q * 6 + 2] = q * 4 + 2;
      lidx[q * 6 + 3] = q * 4; lidx[q * 6 + 4] = q * 4 + 2; lidx[q * 6 + 5] = q * 4 + 3;
    }
    // the panes: each corner stays where it is (style 3 has no width), so the pane is drawn as it stands in the city
    for (var pq = 0; pq < NPANE; pq++) {
      var PN = PANES[pq], qq = NSEG + pq;
      for (var v3 = 0; v3 < 4; v3++) {
        var o3p = (qq * 4 + v3) * 3, o4p = (qq * 4 + v3) * 4;
        lp[o3p] = lo[o3p] = PN[v3 * 3]; lp[o3p + 1] = lo[o3p + 1] = PN[v3 * 3 + 1]; lp[o3p + 2] = lo[o3p + 2] = PN[v3 * 3 + 2];
        li[o4p] = 0; li[o4p + 1] = PN[12]; li[o4p + 2] = 3; li[o4p + 3] = PN[13];
      }
      lidx[qq * 6] = qq * 4; lidx[qq * 6 + 1] = qq * 4 + 1; lidx[qq * 6 + 2] = qq * 4 + 2;
      lidx[qq * 6 + 3] = qq * 4; lidx[qq * 6 + 4] = qq * 4 + 2; lidx[qq * 6 + 5] = qq * 4 + 3;
    }
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lineGeo.setAttribute('aOther', new THREE.BufferAttribute(lo, 3));
    lineGeo.setAttribute('aLine', new THREE.BufferAttribute(li, 4));
    lineGeo.setIndex(new THREE.BufferAttribute(lidx, 1));
    lineGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 10, 0), 200);
    var lineMat = new THREE.ShaderMaterial({
      uniforms: { uR: { value: 0 }, uAmt: { value: 0 }, uTime: { value: 0 }, uPulse: { value: 0 }, uPx: { value: 1 / 900 }, uWin: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'uniform float uPx;',
        'attribute vec3 aOther; attribute vec4 aLine;',
        'varying float vX; varying float vT; varying float vS; varying float vB; varying float vDim; varying float vFar; varying float vNear;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vec4 wo = modelMatrix * vec4(aOther, 1.0);',
        // drawn a little towards the camera, so a line on the edge of a block is not hidden by the block
        '  vec3 tc = cameraPosition - wp.xyz; float dc = length(tc);',
        '  wp.xyz += tc / max(dc, 0.001) * 0.16; wo.xyz += normalize(cameraPosition - wo.xyz) * 0.16;',
        // the mirror image under the floor is quieter and fades with depth; far lines melt into the night
        '  vDim = wp.y < 0.0 ? 0.36 * (1.0 - smoothstep(0.0, 30.0, -wp.y)) : 1.0;',
        '  vFar = 1.0 - 0.75 * smoothstep(90.0, 260.0, dc);',
        // the lit panes show near the camera only; further away the window points carry the city
        '  vNear = 1.0 - smoothstep(45.0, 85.0, dc);',
        '  vec4 cp = projectionMatrix * viewMatrix * wp;',
        '  vec4 co = projectionMatrix * viewMatrix * wo;',
        '  float asp = projectionMatrix[1][1] / projectionMatrix[0][0];',
        '  vec2 a = cp.xy / max(cp.w, 0.01), b = co.xy / max(co.w, 0.01);',
        '  vec2 d = (b - a) * vec2(asp, 1.0);',
        '  float l = length(d);',
        '  d = l > 1e-6 ? d / l : vec2(1.0, 0.0);',
        '  float st = floor(aLine.z + 0.25);',
        '  float side = fract(aLine.z) > 0.25 ? -aLine.x : aLine.x;',
        // edges about one pixel either side, the row's line about three, a plate's outline two; a pane has no width
        '  float hw = st > 2.5 ? 0.0 : st > 1.5 ? 1.9 : st > 0.5 ? 3.2 : 1.05;',
        '  cp.xy += vec2(-d.y / asp, d.x) * side * hw * uPx * 2.0 * cp.w;',
        '  vX = aLine.x; vT = aLine.y; vS = st; vB = aLine.w;',
        '  if (cp.w < 0.4 || co.w < 0.4) cp = vec4(2.0, 2.0, 2.0, 1.0);',
        '  gl_Position = cp;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uR; uniform float uAmt; uniform float uTime; uniform float uPulse; uniform float uWin;',
        'varying float vX; varying float vT; varying float vS; varying float vB; varying float vDim; varying float vFar; varying float vNear;',
        'void main() {',
        '  float on = smoothstep(vT, vT + 0.004, uR);',
        '  float core = exp(-vX * vX * 16.0), glow = exp(-vX * vX * 2.6);',
        '  vec3 c;',
        '  if (vS > 2.5) {',
        // a pane: one flat cool colour, faint until lit, near the camera only
        '    c = vec3(0.4, 0.58, 1.0) * 0.55 * max(0.12, on * vB) * vNear * uWin;',
        '  } else if (vS < 0.5) {',
        // an edge of a tower: clear before the row passes, brighter after
        '    float lit = 0.55 + 0.75 * on;',
        '    c = vec3(0.42, 0.58, 1.0) * (core * 0.5 + glow * 0.05) * lit * vB * vFar;',
        '  } else if (vS > 1.5) {',
        // a plate's outline: a faint neon line, lit with a short flare as its district's turn comes
        '    float fl = on * exp(-pow((uR - vT) / 0.02, 2.0));',
        '    c = vec3(0.6, 0.42, 1.0) * (core * 0.8 + glow * 0.12) * (0.22 + 1.0 * on + 1.2 * fl) * vB * vFar;',
        '  } else {',
        // the row's line: drawn up to where the row has come, with a brighter head right behind it
        '    float head = on * exp(-pow((uR - vT) / 0.01, 2.0)) * (1.0 - smoothstep(0.985, 1.0, uR));',
        '    float pulse = uPulse * exp(-pow((fract(uTime * 0.03) * 1.3 - 0.15 - vT) * 12.0, 2.0));',
        '    c = vec3(0.89, 0.40, 0.045) * (core * 0.9 + glow * 0.12) * on * (1.0 + 2.2 * head + 1.4 * pulse);',
        '  }',
        '  gl_FragColor = vec4(c * vDim * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var lineMesh = new THREE.Mesh(lineGeo, lineMat);
    lineMesh.frustumCulled = false;
    var lights = new THREE.Group();
    lights.add(lineMesh);

    // glows: one per beacon (a crisp point always, a white glow once lit), one soft neon glow per landmark
    var NBG = Math.min(NB, 38);
    var NG = NBG + ND + 2;
    var LIT = new Float32Array(52);
    var gp = new Float32Array(NG * 12), gc = new Float32Array(NG * 8), ginf = new Float32Array(NG * 16);
    var gidx = new Uint16Array(NG * 6);
    function glow(g, p, sizeM, style, minFrac) {
      var corners = [-1, -1, 1, -1, 1, 1, -1, 1];
      for (var v2 = 0; v2 < 4; v2++) {
        var o = g * 4 + v2;
        gp[o * 3] = p[0]; gp[o * 3 + 1] = p[1]; gp[o * 3 + 2] = p[2];
        gc[o * 2] = corners[v2 * 2]; gc[o * 2 + 1] = corners[v2 * 2 + 1];
        ginf[o * 4] = sizeM; ginf[o * 4 + 1] = g; ginf[o * 4 + 2] = style; ginf[o * 4 + 3] = minFrac;
      }
      gidx[g * 6] = g * 4; gidx[g * 6 + 1] = g * 4 + 1; gidx[g * 6 + 2] = g * 4 + 2;
      gidx[g * 6 + 3] = g * 4; gidx[g * 6 + 4] = g * 4 + 2; gidx[g * 6 + 5] = g * 4 + 3;
    }
    for (j = 0; j < NBG; j++) glow(j, BEAC[j], 1.7, 0, 0.018);
    var back = [0, 0, 0];
    for (k = 0; k < ND; k++) {
      toWorld(FR[k], 0, 0, -1.2, back);
      glow(NBG + k, back, 9 * LS, 1, 0);
    }
    // over the tall tower: a soft cool column of light rising behind the name, and the row's light at the top
    var GCOL = NBG + ND, GTOP = NBG + ND + 1;
    var colH = TALL ? 10 : 14;
    glow(GCOL, [TW.x, TW.top + colH * 0.85, TW.z - 0.5], colH, 2, 0);
    glow(GTOP, [TW.x, TW.top + 0.3, TW.z], TALL ? 2.2 : 2.8, 3, 0.012);
    var glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
    glowGeo.setAttribute('aCorner', new THREE.BufferAttribute(gc, 2));
    glowGeo.setAttribute('aGlow', new THREE.BufferAttribute(ginf, 4));
    glowGeo.setIndex(new THREE.BufferAttribute(gidx, 1));
    glowGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 10, 0), 200);
    var glowMat = new THREE.ShaderMaterial({
      uniforms: { uLit: { value: LIT }, uAmt: { value: 0 }, uDot: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: [
        'uniform float uLit[52]; uniform float uDot;',
        'attribute vec2 aCorner; attribute vec4 aGlow;',
        'varying vec2 vC; varying float vL; varying float vS; varying float vDim;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vDim = wp.y < 0.0 ? 0.42 * (1.0 - smoothstep(0.0, 30.0, -wp.y)) : 1.0;',
        '  vec3 tc = cameraPosition - wp.xyz;',
        '  wp.xyz += tc / max(length(tc), 0.001) * (aGlow.z < 0.5 ? 0.5 : 0.0);',
        '  vec4 cp = projectionMatrix * viewMatrix * wp;',
        '  float asp = projectionMatrix[1][1] / projectionMatrix[0][0];',
        '  float s = max(aGlow.x * projectionMatrix[1][1], aGlow.w * cp.w);',
        // the column over the tall tower is narrow and tall
        '  cp.xy += aCorner * s * vec2((aGlow.z > 1.5 && aGlow.z < 2.5 ? 0.24 : 1.0) / asp, 1.0);',
        '  vC = aCorner; vS = aGlow.z;',
        '  vL = uLit[int(aGlow.y + 0.5)];',
        '  if (cp.w < 0.4 || (vL < 0.001 && (aGlow.z > 0.5 || uDot < 0.001))) cp = vec4(2.0, 2.0, 2.0, 1.0);',
        '  gl_Position = cp;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uAmt; uniform float uDot;',
        'varying vec2 vC; varying float vL; varying float vS; varying float vDim;',
        'void main() {',
        '  float r2 = dot(vC, vC);',
        '  if (r2 > 1.0) discard;',
        '  vec3 c;',
        '  if (vS < 0.5) {',
        // a beacon: a cool glow round a white-hot core once lit
        '    vec3 ice = vec3(0.55, 0.7, 1.0);',
        '    c = ice * (exp(-r2 * 5.0) * 0.26 + exp(-r2 * 22.0) * 0.5) + vec3(1.0, 0.98, 0.95) * exp(-r2 * 70.0) * 0.9;',
        '    c *= (1.0 - smoothstep(0.7, 1.0, sqrt(r2))) * vL;',
        // the beacon itself: a crisp point of about two pixels, dim until lit, then white-hot
        '    float px = length(vC) / max(fwidth(vC.x), 1e-5);',
        '    float pt = 1.0 - smoothstep(0.9, 1.8, px);',
        '    c += mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.98, 0.95), min(vL, 1.0)) * pt * (uDot * 1.0 + 1.4 * min(vL, 1.6));',
        '  } else if (vS < 1.5) {',
        // behind a landmark: a soft neon glow once its district is lit
        '    c = vec3(0.6, 0.36, 1.0) * exp(-r2 * 3.2) * 0.16 * (1.0 - smoothstep(0.6, 1.0, sqrt(r2))) * vL;',
        '  } else if (vS < 2.5) {',
        // the column: brightest just over the tower's top, fading upwards and to the sides
        '    float up = (vC.y + 1.0) * 0.5;',
        '    c = vec3(0.5, 0.66, 1.0) * exp(-vC.x * vC.x * 4.0) * smoothstep(0.0, 0.12, up) * pow(1.0 - up, 1.6) * 0.16 * vL;',
        '  } else {',
        // the row's light at the top of the tall tower: a warm white core in a wide amber glow
        '    c = vec3(0.89, 0.40, 0.045) * (exp(-r2 * 3.0) * 0.32 + exp(-r2 * 12.0) * 0.8) + vec3(1.0, 0.86, 0.62) * exp(-r2 * 55.0) * 0.9;',
        '    c *= (1.0 - smoothstep(0.75, 1.0, sqrt(r2))) * vL;',
        '  }',
        '  gl_FragColor = vec4(c * vDim * uAmt, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.frustumCulled = false;
    lights.add(glowMesh);

    // ---------------- the camera: on the avenue, rising over the first districts, beside the row in a street,
    // high over the whole city, then the last picture and a slow drift
    var RV = [0, 0, 0], RB = [0, 0, 0];
    // a place on the ride some metres before the row's place at r (or after, for a negative distance)
    function behind(r, metres, out) {
      var step = 0.0015 * (metres > 0 ? -1 : 1), want = Math.abs(metres), rr = r, got = 0;
      routeAt(rr, RV);
      var px = RV[0], pz = RV[2];
      for (var g = 0; g < 400 && got < want; g++) {
        rr = Math.max(0, Math.min(RG, rr + step));
        routeAt(rr, out);
        got += Math.abs(out[0] - px) + Math.abs(out[2] - pz);
        px = out[0]; pz = out[2];
        if (rr <= 0 || rr >= RG) break;
      }
      if (rr <= 0 && metres > 0) { out[0] = RT[0].p[0]; out[2] = RT[0].p[2] + (want - got); }
      return out;
    }
    var U0 = 0.15, U1 = 0.36, U2 = 0.57, U3 = 0.72;
    var mxs = 0, mzs = 0;
    for (k = 0; k < ND; k++) { mxs += SQ[k][0]; mzs += SQ[k][1]; }
    mxs /= ND; mzs /= ND;
    // 1: low over the avenue behind the waiting row, the amber street leading on into the lit towers
    var A0 = [0, 0, 0], A0L = [0, 0, 0];
    behind(0, TALL ? 30 : 26, A0);
    var k0 = { u: U0, pos: [A0[0], TALL ? 14 : 12, A0[2]], look: [A0[0] * 0.7 + SQ[0][0] * 0.3, 2, A0[2] - 50], fov: TALL ? 50 : 54, blur: 4 };
    // 2: above the first districts, looking across the city: the districts switch on one after the other in
    // front of the camera, the ones still to come waiting dark beyond them
    var c01x = (SQ[0][0] + SQ[1][0] + SQ[2][0]) / 3, c01z = (SQ[0][1] + SQ[1][1] + SQ[2][1]) / 3;
    var ox1 = c01x - mxs, oz1 = c01z - mzs, ol1 = Math.max(1, Math.sqrt(ox1 * ox1 + oz1 * oz1));
    var k1P = [c01x + ox1 / ol1 * (TALL ? 34 : 44), TALL ? 70 : 52, c01z + oz1 / ol1 * (TALL ? 34 : 44)];
    var k1r = Math.sqrt(k1P[0] * k1P[0] + k1P[2] * k1P[2]);
    if (k1r > 112) { k1P[0] *= 112 / k1r; k1P[2] *= 112 / k1r; }
    var k1L = [mxs * 0.6 + c01x * 0.4, 0, mzs * 0.6 + c01z * 0.4];
    // an upright view looks up its two columns of districts from behind the first ones
    if (TALL) { k1P = [0, 82, 24]; k1L = [0, 0, -50]; }
    var k1 = { u: U1, pos: k1P, look: k1L, fov: TALL ? 40 : 54, blur: 5 };
    // 3: high above the whole city, every district and light on, the line of the ride through it
    var k2 = TALL ? { u: U2, pos: [mxs, 165, mzs + 30], look: [mxs, 0, mzs - 10], fov: 30, blur: 4 }
      : { u: U2, pos: [mxs, 125, mzs + 66], look: [mxs, 0, mzs - 8], fov: 46, blur: 4 };
    // 4: the last picture; then a slow drift back and up while it rests under the closing part of the page
    var k3 = { u: U3, pos: CP.slice(), look: CL.slice(), fov: LAY.cam.fov, blur: 4 };
    var k4 = { u: 1.0, pos: [CP[0] + (CP[0] - CL[0]) * 0.06, CP[1] + 2, CP[2] + (CP[2] - CL[2]) * 0.06], look: CL.slice(), fov: LAY.cam.fov, blur: 4 };
    var rests = [k0, k1, k2, k3, k4];
    for (i = 0; i < rests.length; i++) rests[i].tall = rests[i].look;

    // ---------------- the story, worked out from u
    var M = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Mt = new THREE.Matrix4();
    var AX = new THREE.Vector3(HUBAX[0], HUBAX[1], HUBAX[2]).normalize();
    var FOC = [0, 0, 0];
    var FINAL_FOCUS = [TW.x, TW.h * 0.45, TW.z];
    var START = RT[0].p;
    function rowAt(u, time, out) {
      if (u < R0) {
        out[0] = START[0]; out[1] = 1.0 + 0.2 * Math.sin(time * 0.8); out[2] = START[2];
        return out;
      }
      routeAt(rOf(u), out);
      // on the ground the row rides a little above the street
      out[1] = Math.max(out[1], 1.0);
      if (u > R2) out[1] += 0.25 + 0.12 * Math.sin(time * 0.7) * sm((u - R2) / 0.04);
      return out;
    }

    var anchors = {
      centre: [TW.x, TW.h * 0.5, TW.z + TW.w / 2],
      name: NAMEP
    };
    for (j = 0; j < NB; j++) anchors['p' + j] = BEAC[j].slice();
    // a page with fewer projects than beacons still finds p0 .. p25
    for (j = NB; j < 26; j++) anchors['p' + j] = BEAC[j % NB].slice();

    return {
      camera: rests,
      row: function (u, time, out) { return rowAt(u, time, out); },
      anchors: anchors,
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var r = rOf(u);
        api.setBlend(G_WIN, r, WSOFT);
        api.setBlend(G_LAND, r, LSOFT);
        api.setBlend(G_ROTOR, r, LSOFT);
        api.setBlend(G_BEAC, r, BSOFT);
        api.setFormed(G_WIN, 1);
        api.setFormed(G_LAND, 0.9 + 0.1 * sm(u / 0.1));
        api.setFormed(G_ROTOR, 0.9 + 0.1 * sm(u / 0.1));
        api.setFormed(G_BEAC, 1);
        api.setFormed(G_DUST, 0.16);
        // the rotor turns slowly round its hub
        var ang = (api.reducedMotion ? 0 : time * 0.45) + u * 5;
        Mt.makeTranslation(HUB[0], HUB[1], HUB[2]);
        Mr.makeRotationAxis(AX, -ang);
        M.multiplyMatrices(Mt, Mr);
        Mt.makeTranslation(-HUB[0], -HUB[1], -HUB[2]);
        M.multiply(Mt);
        api.setGroup(G_ROTOR, M);

        // a beacon flares as it is lit, then burns steadily; a landmark's glow comes on with its district
        var tw = api.reducedMotion ? 0 : 1;
        for (var q2 = 0; q2 < NBG; q2++) {
          var x = (r - beacT[q2]) / 0.006;
          var on = clamp01(x + 1);
          LIT[q2] = on * (1 + 1.4 * Math.exp(-x * x / 8)) * (1 + 0.06 * tw * Math.sin(time * 0.9 + q2 * 1.7));
        }
        for (var k3 = 0; k3 < ND; k3++) LIT[NBG + k3] = sm((r - sqT[k3] + 0.004) / 0.02) * (1 + 0.8 * Math.exp(-Math.pow((r - sqT[k3]) / 0.02, 2)));
        LIT[GTOP] = sm((r - 0.975) / 0.02);
        LIT[GCOL] = sm((u - 0.63) / 0.06);
        glowMat.uniforms.uAmt.value = api.presence;
        glowMat.uniforms.uDot.value = 1;
        lineMat.uniforms.uAmt.value = api.presence;
        lineMat.uniforms.uR.value = r;
        lineMat.uniforms.uTime.value = time;
        lineMat.uniforms.uPulse.value = api.reducedMotion ? 0 : sm((u - 0.68) / 0.08);
        // the lit panes leave while the camera climbs to the high view
        lineMat.uniforms.uWin.value = 1 - sm((u - 0.40) / 0.10);

        // sharp where the row is, then on the tall tower
        rowAt(u, time, FOC);
        var w = sm((u - 0.58) / 0.12);
        FOC[0] += (FINAL_FOCUS[0] - FOC[0]) * w;
        FOC[1] += (FINAL_FOCUS[1] - FOC[1]) * w;
        FOC[2] += (FINAL_FOCUS[2] - FOC[2]) * w;
        api.setFocus(FOC[0], FOC[1], FOC[2]);
      },
      dispose: function () {
        lineGeo.dispose(); lineMat.dispose(); glowGeo.dispose(); glowMat.dispose(); solGeo.dispose();
      }
    };
  }
});
