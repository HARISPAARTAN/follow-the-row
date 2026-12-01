// Scene "The system": the journey seen once more from far away, as an orrery of light over a square of the
// night city. Four pictures:
//   1  the whole machine: nine planets, one for each kind of work, circle a star that is the data; far out at the
//      upper right the row falls in as a comet
//   2  the first swing-by: the comet whips around the planet of sheets, its crooked sheets snap into even rows
//      and its moons light; the tail always points away from the star
//   3  close on the planet of documents with its four moons on their small orbits, one moon for each project of
//      that kind, so they can be counted
//   4  from above: nine orbits, nine planets, 26 moons and the comet's whole way as one amber line
//
// Every place on an orbit is worked out from u alone, so scrolling back turns the machine backwards; time only
// spins the planets a little, runs light along the star's field lines and stirs the belts. From u 0.70 the
// machine slows and stands still by u 0.78, so the picture from above is the one that leaves.
//
// What each part of the scene does here:
//   engine points
//     group 0  the stand: a stepped plinth, the column, a collar for every arm, the cradle under the star
//     group 1  the nine orbit rings (dim until their planet wakes, then lit) and a scale ring on the floor
//     group 2  the large gear at the foot of the column and the gear under the star, turned by u
//     group 3  the small gear that meshes with the large one
//     group 4  the picture from above, drawn again in points: the planets as discs, the moons and their small
//              orbits, the star's core. Until u 0.62 these points lie on the orbit rings; then they gather into
//              their places
//     group 5  the comet's whole way as an amber line; it too lies on the orbit rings until u 0.62 and is then
//              drawn out of them in the order the comet flew it
//     group 6  faint stars around the square
//     group 7  dust
//   lights (points with their own shader, one draw for all of them; faded in with the scene and out by u 0.84)
//     the nine planets' bodies, the 26 moons and their small orbits, a glow that runs along each orbit just
//     behind its planet, two belts of dust, the star's field lines and core, three rings of test gates, the
//     arms that hold every planet, the comet's tail and head and the fresh part of its way
SHOW.scenes.push({
  id: 'orbit', order: 10,
  leave: 'stream',
  touch: 0.8,
  city: 0.3,
  // a deep blue zenith over a cold petrol-cyan horizon, like the sky over an observatory
  mood: { top: '#050c1e', bottom: '#02060a', horizon: '#174660', cool: '#d4f3ff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var high = ctx.quality !== 'low';
    var Q = N / 300000, QL = high ? 1 : 0.24;
    var TAU = Math.PI * 2, D2R = Math.PI / 180;
    function sm(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    // ---------------- the machine slows to a stand for the view from above
    var FZ_A = 0.70, FZ_B = 0.78;
    function ueff(u) {
      if (u <= FZ_A) return u;
      var x = (u - FZ_A) / (FZ_B - FZ_A);
      if (x >= 1) return FZ_A + 0.5 * (FZ_B - FZ_A);
      return FZ_A + (FZ_B - FZ_A) * (x - x * x * x + 0.5 * x * x * x * x);
    }

    // ---------------- the machine
    var S = [0, 18, -14];                       // the star, in the middle of every orbit
    // the nine kinds of work, from the star outwards: orbit radius, body radius, moons (one for each project of
    // that kind), the angle on the orbit when the comet passes (degrees) and the u of that moment, the tilt of
    // the orbit and the line it is tilted about, the tilt of the body
    var PL = [
      { id: 'model', r: 7, R: 1.45, moons: 2, th: 345, ue: 0.50, inc: 3.5, node: 20, ax: 0.3, az: 0.25 },
      { id: 'cleanup', r: 11.5, R: 2.3, moons: 3, th: 40, ue: 0.335, inc: 2.0, node: 110, ax: 0.1, az: -0.08 },
      { id: 'inbox', r: 16, R: 2.0, moons: 4, th: -30, ue: 0.45, inc: 4.0, node: 200, ax: -0.2, az: 0.3 },
      { id: 'grid', r: 20.5, R: 2.3, moons: 3, th: -100, ue: 0.545, inc: 2.5, node: 70, ax: 0.15, az: 0.1 },
      { id: 'report', r: 27, R: 2.6, moons: 3, th: 160, ue: 0.585, inc: 3.0, node: 300, ax: -0.3, az: 0.54 },
      { id: 'site', r: 32, R: 1.9, moons: 3, th: 20, ue: 0.62, inc: 1.5, node: 150, ax: 0.35, az: 0.4 },
      { id: 'answer', r: 36, R: 1.7, moons: 2, th: -60, ue: 0.65, inc: 3.2, node: 10, ax: -0.1, az: 0.2 },
      { id: 'eye', r: 40, R: 2.0, moons: 3, th: 200, ue: 0.675, inc: 2.2, node: 240, ax: 0.2, az: -0.3 },
      { id: 'systems', r: 44, R: 2.2, moons: 3, th: 110, ue: 0.72, inc: 1.8, node: 330, ax: -0.25, az: 0.15 }
    ];
    var NP = PL.length, i, j, k;
    for (i = 0; i < NP; i++) {
      var P = PL[i];
      // inner planets turn faster, as in a real orrery
      P.w = 2.6 * Math.pow(P.r / 11.5, -1.5);
      P.th0 = P.th * D2R; P.incR = P.inc * D2R; P.nodeR = P.node * D2R;
      P.armH = 12.6 - i * 1.0;
      P.nx = Math.cos(P.nodeR); P.nz = Math.sin(P.nodeR); P.ci = Math.cos(P.incR); P.si = Math.sin(P.incR);
    }
    // the angle of a planet on its orbit, from the slowed clock
    function thetaE(P2, ue) { return P2.th0 + P2.w * (ue - P2.ue); }
    // a place on a planet's orbit at a given angle
    function orbitPoint(P2, th, out, o) {
      var x = P2.r * Math.cos(th), z = P2.r * Math.sin(th);
      var a = x * P2.nx + z * P2.nz, b = -x * P2.nz + z * P2.nx;
      out[o] = S[0] + a * P2.nx - b * P2.ci * P2.nz;
      out[o + 1] = S[1] + b * P2.si;
      out[o + 2] = S[2] + a * P2.nz + b * P2.ci * P2.nx;
      return out;
    }
    function planetAt(i2, u, out) { return orbitPoint(PL[i2], thetaE(PL[i2], ueff(u)), out, 0); }
    function wakeOf(i2, u) { return sm((u - (PL[i2].ue - 0.02)) / 0.034); }

    // ---------------- the comet's way: a chain of swing-bys
    // Each pass is a piece of a hyperbola around the planet (or the star), laid in the plane of the way in and the
    // way out, so the comet falls in, whips around close and fast and is thrown on. Between passes a smooth curve
    // joins the end of one pass to the start of the next. The pieces are laid out on a running clock whose
    // stretches are chosen so the speed flows on from one piece into the next; u is then mapped onto that clock
    // so that each pass is closest exactly at its own u.
    var ENC = [
      { pl: 1, Rp: 4.4 }, { pl: 2, Rp: 3.8 }, { pl: -1, Rp: 4.6, u: 0.50 }, { pl: 3, Rp: 4.1 }, { pl: 4, Rp: 4.3 },
      { pl: 5, Rp: 3.6 }, { pl: 6, Rp: 3.3 }, { pl: 7, Rp: 3.7 }, { pl: 8, Rp: 4.0 }
    ];
    var NE = ENC.length;
    var START = [-94, 40, -22], EXIT = [56, 28, 44];
    var T15 = Math.tanh(1.5);
    function centreAt(e, u, out) {
      if (e.pl < 0) { out[0] = S[0]; out[1] = S[1]; out[2] = S[2]; return out; }
      return planetAt(e.pl, u, out);
    }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
    function nrm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var e;
    for (k = 0; k < NE; k++) {
      e = ENC[k];
      if (e.pl >= 0) e.u = PL[e.pl].ue;
      e.C = centreAt(e, e.u, [0, 0, 0]);
    }
    for (k = 0; k < NE; k++) {
      e = ENC[k];
      var prev = k ? ENC[k - 1].C : START, next = k < NE - 1 ? ENC[k + 1].C : EXIT;
      var din = nrm(sub(e.C, prev)), dout = nrm(sub(next, e.C));
      // the pass is laid nearly level, like the orbits, even where the way in falls steeply
      din = nrm([din[0], din[1] * 0.2, din[2]]); dout = nrm([dout[0], dout[1] * 0.2, dout[2]]);
      var nn = cross(din, dout);
      e.n = len(nn) > 1e-3 ? nrm(nn) : [0, 1, 0];
      var beta = Math.acos(Math.max(-0.999, Math.min(0.999, dot(din, dout))));
      e.ecc = 1 / Math.sin(Math.max(0.2, beta) / 2);
      e.vp = nrm([din[0] + dout[0], din[1] + dout[1], din[2] + dout[2]]);
      e.rp = nrm(cross(e.vp, e.n));
      var dist = Math.min(len(sub(e.C, prev)), len(sub(next, e.C)));
      var rmax = Math.max(1.8 * e.Rp, Math.min(3.2 * e.Rp, 0.34 * dist));
      e.pm = Math.acos(Math.max(-1, Math.min(1, ((1 + e.ecc) * e.Rp / rmax - 1) / e.ecc)));
    }
    // the offset from the centre of a pass at s (-1 at its start, 0 closest, 1 at its end)
    function offset(e2, s, out) {
      var phi = e2.pm * Math.tanh(1.5 * s) / T15;
      var r = e2.Rp * (1 + e2.ecc) / (1 + e2.ecc * Math.cos(phi));
      var c = Math.cos(phi), sn = Math.sin(phi);
      out[0] = r * (e2.rp[0] * c + e2.vp[0] * sn);
      out[1] = r * (e2.rp[1] * c + e2.vp[1] * sn);
      out[2] = r * (e2.rp[2] * c + e2.vp[2] * sn);
      return out;
    }
    var OA = [0, 0, 0], OB = [0, 0, 0];
    for (k = 0; k < NE; k++) {
      e = ENC[k];
      e.offIn = offset(e, -1, [0, 0, 0]); e.offOut = offset(e, 1, [0, 0, 0]);
      offset(e, -0.999, OA); e.vIn = [(OA[0] - e.offIn[0]) / 0.001, (OA[1] - e.offIn[1]) / 0.001, (OA[2] - e.offIn[2]) / 0.001];
      offset(e, 0.999, OB); e.vOut = [(e.offOut[0] - OB[0]) / 0.001, (e.offOut[1] - OB[1]) / 0.001, (e.offOut[2] - OB[2]) / 0.001];
    }
    // the running clock: a joining curve before every pass and one after the last, each pass two units long
    var pieces = [], clock = 0;
    for (k = 0; k <= NE; k++) {
      var P0 = k ? [ENC[k - 1].C[0] + ENC[k - 1].offOut[0], ENC[k - 1].C[1] + ENC[k - 1].offOut[1], ENC[k - 1].C[2] + ENC[k - 1].offOut[2]] : START;
      var P1 = k < NE ? [ENC[k].C[0] + ENC[k].offIn[0], ENC[k].C[1] + ENC[k].offIn[1], ENC[k].C[2] + ENC[k].offIn[2]] : EXIT;
      var L = len(sub(P1, P0));
      var va = k ? len(ENC[k - 1].vOut) : 0, vb = k < NE ? len(ENC[k].vIn) : 0;
      if (!k) va = 0.45 * vb;
      if (k === NE) vb = 0.7 * va;
      var T = Math.max(0.25, L / (0.5 * (va + vb)));
      var dirSeg = nrm(sub(P1, P0));
      pieces.push({ seg: true, k: k, t0: clock, t1: clock + T,
        V0: k ? ENC[k - 1].vOut : [dirSeg[0] * va, dirSeg[1] * va, dirSeg[2] * va],
        V1: k < NE ? ENC[k].vIn : [dirSeg[0] * vb, dirSeg[1] * vb, dirSeg[2] * vb] });
      clock += T;
      if (k < NE) { ENC[k].tc = clock + 1; pieces.push({ seg: false, k: k, t0: clock, t1: clock + 2 }); clock += 2; }
    }
    var CLOCK_END = clock;
    // u to the clock and back, straight between the moments of closest passage
    var KU = [0], KT = [0];
    for (k = 0; k < NE; k++) { KU.push(ENC[k].u); KT.push(ENC[k].tc); }
    KU.push(1); KT.push(CLOCK_END);
    function clockOf(u) {
      if (u <= 0) return 0;
      for (var q = 1; q < KU.length; q++) if (u <= KU[q]) return KT[q - 1] + (KT[q] - KT[q - 1]) * (u - KU[q - 1]) / (KU[q] - KU[q - 1]);
      return CLOCK_END;
    }
    function uOfClock(t) {
      for (var q = 1; q < KT.length; q++) if (t <= KT[q]) return KU[q - 1] + (KU[q] - KU[q - 1]) * (t - KT[q - 1]) / (KT[q] - KT[q - 1]);
      return 1;
    }
    for (k = 0; k < pieces.length; k++) { pieces[k].u0 = uOfClock(pieces[k].t0); pieces[k].u1 = uOfClock(pieces[k].t1); }
    var CA = [0, 0, 0], CB = [0, 0, 0];
    function pathAt(u, out) {
      u = cl(u);
      var t = clockOf(u), pc = pieces[pieces.length - 1];
      for (var q = 0; q < pieces.length; q++) if (t <= pieces[q].t1) { pc = pieces[q]; break; }
      var a;
      if (!pc.seg) {
        var e3 = ENC[pc.k];
        centreAt(e3, u, out);
        offset(e3, t - e3.tc, CA);
        out[0] += CA[0]; out[1] += CA[1]; out[2] += CA[2];
        return out;
      }
      // a joining curve: from the end of the pass before (or the start) to the start of the next (or the exit)
      var T2 = pc.t1 - pc.t0, f = cl((t - pc.t0) / T2);
      if (pc.k) { var eb = ENC[pc.k - 1]; centreAt(eb, pc.u0, CA); for (a = 0; a < 3; a++) CA[a] += eb.offOut[a]; }
      else { CA[0] = START[0]; CA[1] = START[1]; CA[2] = START[2]; }
      if (pc.k < NE) { var en = ENC[pc.k]; centreAt(en, pc.u1, CB); for (a = 0; a < 3; a++) CB[a] += en.offIn[a]; }
      else { CB[0] = EXIT[0]; CB[1] = EXIT[1]; CB[2] = EXIT[2]; }
      var f2 = f * f, f3 = f2 * f;
      var h00 = 2 * f3 - 3 * f2 + 1, h10 = f3 - 2 * f2 + f, h01 = -2 * f3 + 3 * f2, h11 = f3 - f2;
      for (a = 0; a < 3; a++) out[a] = h00 * CA[a] + h10 * T2 * pc.V0[a] + h01 * CB[a] + h11 * T2 * pc.V1[a];
      return out;
    }
    function rowAt(u, time, out) { return pathAt(u, out); }

    // ---------------- the camera: four rests, each subject right of centre (upper part on an upright screen)
    // A rest looking at subj from the direction dir at a distance; xf is how far right of centre the subject
    // stands on a wide screen (part of half the width), yf how far above centre on an upright one, yw how far
    // above centre on a wide one.
    function restAt(u, subj, dir, dist, fov, xf, yf, blur, yw) {
      var d = nrm(dir);
      var pos = [subj[0] + d[0] * dist, subj[1] + d[1] * dist, subj[2] + d[2] * dist];
      var f = [-d[0], -d[1], -d[2]];
      var rt = nrm(cross(f, [0, 1, 0])), up = cross(rt, f);
      var tw = Math.tan(fov * D2R / 2) * 1.6 * dist * xf;
      var tv = Math.min(Math.tan(39 * D2R), Math.tan(fov * D2R / 2) * 2.24) * dist * yf;
      var th = Math.tan(fov * D2R / 2) * dist * (yw || 0);
      return { u: u, pos: pos, look: [subj[0] - rt[0] * tw - up[0] * th, subj[1] - rt[1] * tw - up[1] * th, subj[2] - rt[2] * tw - up[2] * th],
        tall: [subj[0] - up[0] * tv, subj[1] - up[1] * tv, subj[2] - up[2] * tv], fov: fov, blur: blur };
    }
    var RU = [0.15, 0.36, 0.57, 0.77];
    // 1: the whole machine from the front left and a little above, so the nine orbits open into ellipses and
    // the planets stand apart; the comet far out at the upper left
    var R1 = restAt(RU[0], [S[0] + 4, S[1] - 2, S[2]], [-0.5, 0.23, 0.86], 158, 34, 0.27, 0.3, 3, 0.15);
    // 2: the swing-by, close: the planet of sheets, the comet just past it, the star glowing at the left
    var PA = planetAt(1, RU[1], [0, 0, 0]), CMA = pathAt(RU[1], [0, 0, 0]);
    var SUB2 = [PA[0] * 0.72 + CMA[0] * 0.28, PA[1] * 0.72 + CMA[1] * 0.28, PA[2] * 0.72 + CMA[2] * 0.28];
    var R2 = restAt(RU[1], SUB2, [-21.8, 4.5, 12.1], 25, 42, 0.3, 0.32, 7);
    // 3: close on the planet of documents and its four moons, seen from a little above and ahead of it
    var PB = planetAt(2, RU[2], [0, 0, 0]);
    var thB = thetaE(PL[2], ueff(RU[2]));
    var tanB = [-Math.sin(thB), 0, Math.cos(thB)], radB = [Math.cos(thB), 0, Math.sin(thB)];
    var DIR3 = nrm([tanB[0] * 0.85 + radB[0] * 0.35, 0.62, tanB[2] * 0.85 + radB[2] * 0.35]);
    var R3 = restAt(RU[2], PB, DIR3, 19, 40, 0.3, 0.34, 3.5);
    // 4: high above the machine, looking down on the whole system
    var R4 = restAt(RU[3], [S[0], S[1] - 2, S[2]], [-0.08, 1, 0.4], 152, 42, 0.25, 0.26, 2, 0.4);
    var camera = [R1, R2, R3, R4];
    // the engine also builds every scene once with very few points, only to learn its rests
    if (N < 5000) return { camera: camera, row: rowAt, update: function () {} };

    // ---------------- engine points
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var n = 0;
    function put2(hx, hy, hz, ax, ay, az, k0, k1, s, g, d) {
      if (n >= N) return;
      var i3 = n * 3;
      pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz;
      alt[i3] = ax; alt[i3 + 1] = ay; alt[i3 + 2] = az;
      kind[n] = k0; kindAlt[n] = k1; size[n] = s; group[n] = g; delay[n] = d;
      n++;
    }
    function put(x, y, z, k0, k1, s, g, d) { put2(x, y, z, x, y, z, k0, k1, s, g, d); }
    function eLine(ax, ay, az, bx, by, bz, dens, k0, s, g) {
      var Ln = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
      var m = Math.max(2, Math.round(Ln * dens * Q));
      for (var q = 0; q < m; q++) { var t = (q + R()) / m; put(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, k0, k0, s, g, 0); }
    }
    function eCircle(cx, cy, cz, r, dens, k0, k1, s, g, d) {
      var m = Math.max(8, Math.round(TAU * r * dens * Q));
      for (var q = 0; q < m; q++) {
        var a = (q + R()) / m * TAU;
        put(cx + r * Math.cos(a), cy, cz + r * Math.sin(a), k0, k1, s, g, d);
      }
    }
    // a place on the orbit ring nearest to a point, a little to either side of it: where the points of the
    // picture from above wait until they are needed
    var RA = [0, 0, 0];
    function ringAlt(x, z, spread) {
      var dx = x - S[0], dz = z - S[2], rho = Math.sqrt(dx * dx + dz * dz), best = 0;
      for (var q = 1; q < NP; q++) if (Math.abs(PL[q].r - rho) < Math.abs(PL[best].r - rho)) best = q;
      return orbitPoint(PL[best], Math.atan2(dz, dx) + (R() - 0.5) * spread, RA, 0);
    }
    var SX = S[0], SZ = S[2];

    // group 0: the stand. A stepped round plinth, the column, a collar where each arm leaves it, the cradle
    var STEPS = [[0.02, 0.75, 7.2], [0.75, 1.45, 5.7], [1.45, 2.1, 4.2]];
    for (k = 0; k < STEPS.length; k++) {
      var st = STEPS[k];
      eCircle(SX, st[0] + 0.02, SZ, st[2], 85, 0, 0, 0.8, 0, 0);
      eCircle(SX, st[1], SZ, st[2], 95, 0, 0, 0.85, 0, 0);
      // its face: faint vertical hatching
      var mf = Math.round(TAU * st[2] * 30 * Q);
      for (j = 0; j < mf; j++) {
        var af = R() * TAU;
        put(SX + st[2] * Math.cos(af), st[0] + R() * (st[1] - st[0]), SZ + st[2] * Math.sin(af), 1, 1, 0.45, 0, 0);
      }
      // the top of each step, faint
      var mt = Math.round(st[2] * st[2] * 40 * Q);
      for (j = 0; j < mt; j++) {
        var at2 = R() * TAU, rt2 = Math.sqrt(R()) * st[2];
        put(SX + rt2 * Math.cos(at2), st[1], SZ + rt2 * Math.sin(at2), 1, 1, 0.35, 0, 0);
      }
    }
    var COL_TOP = 14.4;
    for (k = 0; k < 6; k++) {
      var ac = k / 6 * TAU;
      eLine(SX + 0.5 * Math.cos(ac), 2.1, SZ + 0.5 * Math.sin(ac), SX + 0.5 * Math.cos(ac), COL_TOP, SZ + 0.5 * Math.sin(ac), 70, 0, 0.75, 0);
    }
    for (i = 0; i < NP; i++) eCircle(SX, PL[i].armH, SZ, 0.8, 70, 0, 0, 0.6, 0, 0);
    // the cradle: a ring under the star on four short struts
    eCircle(SX, COL_TOP, SZ, 1.4, 120, 0, 0, 0.8, 0, 0);
    for (k = 0; k < 4; k++) {
      var as = k / 4 * TAU + 0.4;
      eLine(SX + 0.5 * Math.cos(as), COL_TOP - 0.6, SZ + 0.5 * Math.sin(as), SX + 1.4 * Math.cos(as), COL_TOP, SZ + 1.4 * Math.sin(as), 90, 0, 0.7, 0);
    }
    // When the scene is reached, the light of the burst lands on the square as a lit disc around the foot of
    // the stand, and the stand rises out of it from the bottom up: each point's second place lies on the floor,
    // spread over a disc, and its delay is its height. (No ctx.rand here, so the rest of the scene is unchanged.)
    var STAND_END = n;
    for (j = 0; j < STAND_END; j++) {
      var j3 = j * 3, sa0 = j * 2.39996, sr0 = 0.8 + 6.2 * Math.sqrt((j * 0.6180339) % 1);
      alt[j3] = SX + sr0 * Math.cos(sa0); alt[j3 + 1] = 0.06; alt[j3 + 2] = SZ + sr0 * Math.sin(sa0);
      delay[j] = 0.9 * cl(pos[j3 + 1] / (COL_TOP + 0.5));
    }

    // a gear: toothed outline, an inner rim and spokes, lying flat
    function gear(cx, cy, cz, rOut, teeth, g, dens) {
      var rIn = rOut - 0.38, m = Math.round(TAU * rOut * dens * 1.6 * Q);
      for (var q = 0; q < m; q++) {
        var t = (q + R()) / m, a = t * TAU, ph = (t * teeth) % 1, r;
        // tooth top, flank, root, flank
        if (ph < 0.35) r = rOut; else if (ph < 0.5) r = rOut - (ph - 0.35) / 0.15 * 0.38; else if (ph < 0.85) r = rIn; else r = rIn + (ph - 0.85) / 0.15 * 0.38;
        put(cx + r * Math.cos(a), cy, cz + r * Math.sin(a), 0, 0, 0.8, g, 0);
      }
      var rRim = rOut * 0.72;
      eCircle(cx, cy, cz, rRim, dens, 0, 0, 0.7, g, 0);
      eCircle(cx, cy, cz, 0.5, dens, 0, 0, 0.7, g, 0);
      for (var sp = 0; sp < 6; sp++) {
        var a2 = sp / 6 * TAU;
        eLine(cx + 0.5 * Math.cos(a2), cy, cz + 0.5 * Math.sin(a2), cx + rRim * Math.cos(a2), cy, cz + rRim * Math.sin(a2), dens * 0.8, 1, 0.6, g);
      }
    }
    var GEAR_Y = 2.45, BIG = 3.5, SMALL = 1.3, SMALL_X = SX + BIG + SMALL - 0.42;
    gear(SX, GEAR_Y, SZ, BIG, 36, 2, 95);
    gear(SMALL_X, GEAR_Y, SZ, SMALL, 13, 3, 110);
    eLine(SMALL_X, 0.75, SZ, SMALL_X, GEAR_Y, SZ, 80, 0, 0.7, 3);
    gear(SX, COL_TOP - 0.9, SZ, 2.1, 22, 2, 100);
    // the gears rise with the stand: second place on the floor right under them, delay by height
    for (j = STAND_END; j < n; j++) {
      alt[j * 3 + 1] = 0.06;
      delay[j] = 0.9 * cl(pos[j * 3 + 1] / (COL_TOP + 0.5));
    }

    // group 1: the nine orbit rings, many points each, so that they read from far and have body when the light
    // leaves; dim until their planet wakes (the order the planets wake in sets each ring's delay)
    // Two points in five of every ring are lit from the start and go to group 6 instead: they draw the rings
    // when the scene is reached. They land on the floor under the ring and rise into it in a sweep that starts
    // where the planet stands, the inner rings first.
    var ORDER = [2, 0, 1, 3, 4, 5, 6, 7, 8];
    var V = [0, 0, 0];
    for (i = 0; i < NP; i++) {
      var mo2 = Math.round(TAU * PL[i].r * 62 * Q), th00 = thetaE(PL[i], 0);
      for (j = 0; j < mo2; j++) {
        var th2 = (j + R()) / mo2 * TAU;
        orbitPoint(PL[i], th2, V, 0);
        var jr = (R() - 0.5) * 0.06, vy = V[1] + (R() - 0.5) * 0.04, sz2 = 0.55 + 0.2 * R();
        if (j % 5 < 2) {
          var sweep = (((th2 - th00) % TAU) + TAU) % TAU / TAU;
          put2(V[0] + jr, vy, V[2] - jr, V[0] + jr, 0.08, V[2] - jr, 0, 0, sz2, 6, 0.4 * i / (NP - 1) + 0.6 * sweep);
        } else put(V[0] + jr, vy, V[2] - jr, 0, 1, sz2, 1, ORDER[i] / 8);
      }
    }
    // a scale ring with ticks on the floor around the machine
    eCircle(SX, 0.04, SZ, 49, 30, 1, 1, 0.65, 1, 0);
    for (k = 0; k < 72; k++) {
      var at = k / 72 * TAU, tl = k % 6 === 0 ? 1.7 : 0.8;
      eLine(SX + 49 * Math.cos(at), 0.04, SZ + 49 * Math.sin(at), SX + (49 + tl) * Math.cos(at), 0.04, SZ + (49 + tl) * Math.sin(at), 60, k % 6 === 0 ? 0 : 1, 0.6, 1);
    }

    // ---------------- the moons: one for each project, each circling its planet on a small orbit of its own.
    // Moon k of a planet runs at its own speed; the four moons of the planet of documents are set so that at
    // the third rest they stand spread around it, away from its body, and can be counted.
    var MOONS = [];
    var phiC = Math.atan2(DIR3[2], DIR3[0]);
    // Moon 1 carries the label "one moon for each project". At the third rest it stands right of the planet and
    // a little behind it, high enough that its label clears the planet. It runs the other way round, at about the
    // pace at which the camera swings round the planet towards that rest, so it stays at the planet's right side
    // (not behind it) all the while the label is shown.
    var SPREAD = [70, -130, 125, -55];
    for (i = 0; i < NP; i++) {
      for (k = 0; k < PL[i].moons; k++) {
        var mr = PL[i].R + 1.1 + 0.75 * k, spd = 0.45 + 0.5 / (1 + k), inc, nod, ph;
        if (i === 2) {
          inc = 0.08 * (k - 1.5); nod = 0;
          if (k === 1) spd = -1.6;
          ph = phiC + SPREAD[k] * D2R - ueff(RU[2]) * spd * TAU;
        } else { inc = (R() - 0.5) * 0.8; nod = R() * TAU; ph = R() * TAU; }
        MOONS.push({ i: i, k: k, mr: mr, inc: inc, nod: nod, ph: ph, spd: spd, dl: 0.12 + k * 0.2 });
      }
    }
    // the moon that carries the label "one moon for each project": moon 1 of the planet of documents
    var LABEL_MOON = null;
    for (k = 0; k < MOONS.length; k++) if (MOONS[k].i === 2 && MOONS[k].k === 1) LABEL_MOON = MOONS[k];
    // where a moon (or a point of its small orbit at angle a) stands around a planet at P3
    function moonOffset(mo, a, out) {
      var x = Math.cos(a) * mo.mr, z = Math.sin(a) * mo.mr;
      var ci = Math.cos(mo.inc), si = Math.sin(mo.inc);
      var y2 = -z * si, z2 = z * ci;
      var c = Math.cos(mo.nod), s = Math.sin(mo.nod);
      out[0] = c * x - s * z2; out[1] = y2; out[2] = s * x + c * z2;
      return out;
    }

    // group 4: the picture from above, in points. The planets stand where they come to rest, as discs with a
    // faint shell; the moons as small bright lights on their small orbits; the star's core. Each point waits on
    // the nearest orbit ring and gathers into its place as the view rises.
    var UF = ueff(1), PF = [], MO = [0, 0, 0];
    for (i = 0; i < NP; i++) PF.push(planetAt(i, 1, [0, 0, 0]));
    for (i = 0; i < NP; i++) {
      var Pf = PF[i], Rb = PL[i].R;
      var me = Math.round(TAU * Rb * 120 * Q) + 20;
      for (j = 0; j < me; j++) {
        var ae = (j + R()) / me * TAU;
        var hx = Pf[0] + Rb * Math.cos(ae), hz = Pf[2] + Rb * Math.sin(ae);
        ringAlt(hx, hz, 0.25);
        put2(hx, Pf[1], hz, RA[0], RA[1], RA[2], 0, 1, 0.7, 4, R());
      }
      var ms = Math.round(Rb * Rb * 160 * Q) + 20;
      for (j = 0; j < ms; j++) {
        var yy0 = R() * 2 - 1, aa0 = R() * TAU, rr0 = Math.sqrt(1 - yy0 * yy0) * Rb;
        var sx0 = Pf[0] + rr0 * Math.cos(aa0), sz0 = Pf[2] + rr0 * Math.sin(aa0);
        ringAlt(sx0, sz0, 0.25);
        put2(sx0, Pf[1] + yy0 * Rb, sz0, RA[0], RA[1], RA[2], 1, 1, 0.5, 4, R());
      }
    }
    for (k = 0; k < MOONS.length; k++) {
      var mo = MOONS[k], Pm = PF[mo.i];
      moonOffset(mo, mo.ph + UF * mo.spd * TAU, MO);
      var mb0 = Math.round(220 * Q) + 12;
      for (j = 0; j < mb0; j++) {
        var yb = R() * 2 - 1, ab = R() * TAU, rb = Math.cbrt(R()) * 0.3, rxb = Math.sqrt(1 - yb * yb);
        var mx = Pm[0] + MO[0] + rb * rxb * Math.cos(ab), my = Pm[1] + MO[1] + rb * yb, mz = Pm[2] + MO[2] + rb * rxb * Math.sin(ab);
        ringAlt(mx, mz, 0.25);
        put2(mx, my, mz, RA[0], RA[1], RA[2], 3, 1, 0.85, 4, R());
      }
      var mso = Math.round(TAU * mo.mr * 40 * Q) + 12;
      for (j = 0; j < mso; j++) {
        moonOffset(mo, (j + R()) / mso * TAU, MO);
        var ox = Pm[0] + MO[0], oz = Pm[2] + MO[2];
        ringAlt(ox, oz, 0.25);
        put2(ox, Pm[1] + MO[1], oz, RA[0], RA[1], RA[2], 1, 1, 0.45, 4, R());
      }
    }
    var mcore = Math.round(600 * Q) + 20;
    for (j = 0; j < mcore; j++) {
      var yc = R() * 2 - 1, acr = R() * TAU, rcr = Math.pow(R(), 0.7) * 0.9, rxc = Math.sqrt(1 - yc * yc);
      put(S[0] + rcr * rxc * Math.cos(acr), S[1] + rcr * yc, S[2] + rcr * rxc * Math.sin(acr), 3, 3, 0.5, 4, 0);
    }

    // group 5: the comet's whole way as one amber line, from where it fell in to where it stands when the view
    // has risen. Each point waits on the nearest orbit ring; the delay is the comet's own order along the way,
    // so the line is drawn out of the orbits from its start to its end.
    var PATH_END = 0.78;
    var WAYS = 24000, Pp = [0, 0, 0], Pq = [0, 0, 0], wayLen = 0;
    var wayL = new Float32Array(WAYS + 1);
    pathAt(0, Pp);
    for (k = 1; k <= WAYS; k++) {
      pathAt(k / WAYS, Pq);
      wayLen += Math.sqrt((Pq[0] - Pp[0]) * (Pq[0] - Pp[0]) + (Pq[1] - Pp[1]) * (Pq[1] - Pp[1]) + (Pq[2] - Pp[2]) * (Pq[2] - Pp[2]));
      wayL[k] = wayLen;
      Pp[0] = Pq[0]; Pp[1] = Pq[1]; Pp[2] = Pq[2];
    }
    // the u at which the comet has gone a given length along its way
    function uAtLength(want, hint) {
      var qi = hint.q;
      while (qi < WAYS && wayL[qi + 1] < want) qi++;
      hint.q = qi;
      return (qi + (want - wayL[qi]) / Math.max(1e-6, wayL[qi + 1] - wayL[qi])) / WAYS;
    }
    var lenEnd = wayL[Math.round(PATH_END * WAYS)];
    var mwe = Math.round(lenEnd * 42 * Q), hintE = { q: 0 };
    for (k = 0; k < mwe; k++) {
      var uq0 = uAtLength((k + R()) / mwe * lenEnd, hintE);
      pathAt(uq0, Pq);
      var px = Pq[0] + (R() - 0.5) * 0.08, py = Pq[1] + (R() - 0.5) * 0.08, pz = Pq[2] + (R() - 0.5) * 0.08;
      ringAlt(px, pz, 0.12);
      put2(px, py, pz, RA[0], RA[1], RA[2], 2, 1, 0.7 + 0.25 * R(), 5, cl(uq0 / PATH_END));
    }

    // group 6: faint stars around the square, low over the city so they stay out of the view from above
    var nStars = Math.round(4000 * Q);
    for (k = 0; k < nStars; k++) {
      var sa = R() * TAU, rr = 86 + R() * 14;
      var bright = R() < 0.1;
      put(rr * Math.cos(sa), 14 + R() * 46, rr * Math.sin(sa) * 0.8 - 10, bright ? 0 : 1, bright ? 0 : 1, bright ? 0.55 : 0.4, 6, 0);
    }
    // group 7: dust, thin over the square and around the machine, none right in front of the close views
    var CLEAR = [[R2.pos, 7], [R3.pos, 7]];
    // and none in a cone of 30 m in front of the upright views of the two close rests, where near dust would
    // stand as large soft blobs in the lower half of a phone picture
    var CONES = [];
    [R2, R3].forEach(function (Rc) {
      var f = nrm(sub(Rc.tall, Rc.pos));
      CONES.push([Rc.pos, f]);
    });
    var CONE_L = 30, CONE_COS = Math.cos(48 * D2R);
    var guard = 0;
    while (n < N && guard < N * 6) {
      guard++;
      var dx, dy, dz;
      if (R() < 0.35) {
        var dr = Math.sqrt(R()) * 54, da = R() * TAU;
        dx = SX + dr * Math.cos(da); dz = SZ + dr * Math.sin(da); dy = 1 + R() * 30;
      } else { dx = -95 + R() * 190; dz = -85 + R() * 150; dy = 0.3 + Math.pow(R(), 1.6) * 34; }
      if (dx * dx + dy * dy + dz * dz > 115 * 115) continue;
      var near = false;
      for (var c2 = 0; c2 < CLEAR.length; c2++) {
        var ex = dx - CLEAR[c2][0][0], ey = dy - CLEAR[c2][0][1], ez = dz - CLEAR[c2][0][2];
        if (ex * ex + ey * ey + ez * ez < CLEAR[c2][1] * CLEAR[c2][1]) { near = true; break; }
      }
      for (c2 = 0; c2 < CONES.length && !near; c2++) {
        var cp0 = CONES[c2][0], cf = CONES[c2][1];
        var qx = dx - cp0[0], qy = dy - cp0[1], qz = dz - cp0[2], ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
        if (ql < CONE_L && qx * cf[0] + qy * cf[1] + qz * cf[2] > CONE_COS * ql) near = true;
      }
      if (near) continue;
      var br = R() < 0.03;
      put(dx, dy, dz, br ? 0 : 1, br ? 0 : 1, br ? 0.5 : 0.3 + 0.45 * R(), 7, 0);
    }
    while (n < N) put(-60 + R() * 120, 1 + R() * 20, -80 + R() * 60, 1, 1, 0.4, 7, 0);

    // ---------------- lights: the points that move on their own paths
    var MAXL = Math.round(260000 * QL) + 20000;
    var lPos = new Float32Array(MAXL * 3), lAlt = new Float32Array(MAXL * 3), lInfo = new Float32Array(MAXL * 4);
    var lExt = new Float32Array(MAXL * 4), lCol = new Float32Array(MAXL * 2);
    // Every point goes either to the front of the buffers or to the back. The mirror image in the wet floor draws
    // only the front part, a share of each kind of light (all of the comet), so the reflection stays cheap.
    var mF = 0, mB = MAXL;
    // (the small orbits of the moons are left out of the mirror: alone in the floor they read as loose rings)
    var SHARE = [0.22, 0.5, 0, 0.2, 0.1, 0.5, 0.3, 0.35, 1, 1];
    // one light point: its type, owner, size and seed; its home and second place; four values for its type;
    // its colour kind while asleep and once woken (0 cool, 1 dim, 2 amber, 3 white-hot, 4 faint, 5 half)
    function lp(ty, ow, hx, hy, hz, ax, ay, az, w, e0, e1, e2, e3, k0, k1) {
      if (mF >= mB) return;
      var at3 = R() < SHARE[ty] ? mF++ : --mB;
      var a3 = at3 * 3, a4 = at3 * 4;
      lPos[a3] = hx; lPos[a3 + 1] = hy; lPos[a3 + 2] = hz;
      lAlt[a3] = ax; lAlt[a3 + 1] = ay; lAlt[a3 + 2] = az;
      lInfo[a4] = ty; lInfo[a4 + 1] = ow; lInfo[a4 + 2] = w; lInfo[a4 + 3] = R();
      lExt[a4] = e0; lExt[a4 + 1] = e1; lExt[a4 + 2] = e2; lExt[a4 + 3] = e3;
      lCol[at3 * 2] = k0; lCol[at3 * 2 + 1] = k1;
    }
    // a body point of planet ow: home and second place in the planet's own frame
    function bp(ow, hx, hy, hz, ax, ay, az, w, d, k0, k1) { lp(0, ow, hx, hy, hz, ax, ay, az, w, d, 0, 0, 0, k0, k1); }
    function bpSame(ow, x, y, z, w, d, k0, k1) { lp(0, ow, x, y, z, x, y, z, w, d, 0, 0, 0, k0, k1); }
    // points along a segment, handed to fn(x, y, z, t)
    function walk(ax, ay, az, bx, by, bz, dens, fn) {
      var Ln = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
      var q2 = Math.max(2, Math.round(Ln * dens * QL));
      for (var q = 0; q < q2; q++) { var t = (q + R()) / q2; fn(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, t); }
    }
    function sphereShell(ow, r, cnt, w, k0, k1) {
      var c2 = Math.round(cnt * QL);
      for (var q = 0; q < c2; q++) {
        var yy = R() * 2 - 1, aa = R() * TAU, rr2 = Math.sqrt(1 - yy * yy);
        bpSame(ow, r * rr2 * Math.cos(aa), r * yy, r * rr2 * Math.sin(aa), w, R(), k0, k1);
      }
    }
    function latRing(ow, r, lat, dens, w, k0, k1) {
      var rr2 = r * Math.cos(lat), yy = r * Math.sin(lat), c2 = Math.max(10, Math.round(TAU * rr2 * dens * 2.2 * QL));
      for (var q = 0; q < c2; q++) {
        var aa = (q + R()) / c2 * TAU;
        bpSame(ow, rr2 * Math.cos(aa), yy, rr2 * Math.sin(aa), w, aa / TAU, k0, k1);
      }
    }
    function meridian(ow, r, lon, dens, w, k0, k1) {
      var c2 = Math.max(10, Math.round(Math.PI * r * dens * 2.2 * QL));
      for (var q = 0; q < c2; q++) {
        var la = -Math.PI / 2 + (q + R()) / c2 * Math.PI;
        bpSame(ow, r * Math.cos(la) * Math.cos(lon), r * Math.sin(la), r * Math.cos(la) * Math.sin(lon), w, R(), k0, k1);
      }
    }
    // a square outline of half size hs in two directions, handed to fn(a, b)
    function square(hs, cnt, fn) {
      for (var q = 0; q < cnt; q++) {
        var t = R() * 4, a, b;
        if (t < 1) { a = -hs + t * 2 * hs; b = -hs; } else if (t < 2) { a = hs; b = -hs + (t - 1) * 2 * hs; }
        else if (t < 3) { a = hs - (t - 2) * 2 * hs; b = hs; } else { a = -hs; b = hs - (t - 3) * 2 * hs; }
        fn(a, b);
      }
    }

    // planet 1, data cleaning and spreadsheets: a planet of stacked sheets. While asleep the sheets lie crooked,
    // turned and shifted; as the comet passes they snap into even rows, top first
    (function sheets() {
      var ow = 1, Rb2 = PL[ow].R, NS = 9;
      for (var s = 0; s < NS; s++) {
        var yk = -Rb2 * 0.8 + s * (1.6 * Rb2 / (NS - 1));
        var hw = Math.max(0.55, Math.sqrt(Math.max(0, Rb2 * Rb2 - yk * yk)) * 0.92);
        var yaw = (R() - 0.5) * 1.5, tx = (R() - 0.5) * 0.8, tz = (R() - 0.5) * 0.7;
        var ox2 = (R() - 0.5) * 1.5, oy2 = (R() - 0.5) * 0.7, oz2 = (R() - 0.5) * 1.5;
        var cyw = Math.cos(yaw), syw = Math.sin(yaw), ctx2 = Math.cos(tx), stx = Math.sin(tx), ctz = Math.cos(tz), stz = Math.sin(tz);
        var dk = (NS - 1 - s) / (NS - 1) * 0.86;
        var top = s === NS - 1;
        var sheetPt = function (lx, lz, w, k0, k1) {
          // crooked: turned about the vertical, tipped about two axes, shifted, the stack spread unevenly
          var x = lx * cyw - lz * syw, z = lx * syw + lz * cyw, y = 0;
          var y2 = y * ctx2 - z * stx, z2 = y * stx + z * ctx2;
          var x3 = x * ctz - y2 * stz, y3 = x * stz + y2 * ctz;
          bp(ow, lx, yk, lz, x3 + ox2, yk * 1.25 + y3 + oy2, z2 + oz2, w, dk + R() * 0.02, k0, k1);
        };
        var per = 8 * hw, mo = Math.round(per * 110 * QL);
        for (var q = 0; q < mo; q++) {
          var t = R() * per, lx, lz;
          if (t < 2 * hw) { lx = -hw + t; lz = -hw; } else if (t < 4 * hw) { lx = hw; lz = -hw + t - 2 * hw; }
          else if (t < 6 * hw) { lx = hw - (t - 4 * hw); lz = hw; } else { lx = -hw; lz = hw - (t - 6 * hw); }
          sheetPt(lx, lz, 0.85, 5, top ? 3 : 0);
        }
        // the cell lines: four each way, fainter
        for (var g2 = 1; g2 < 5; g2++) {
          var c3 = -hw + g2 * (2 * hw / 5), ml = Math.round(2 * hw * 34 * QL);
          for (q = 0; q < ml; q++) { var tt = -hw + R() * 2 * hw; sheetPt(c3, tt, 0.55, 4, 5); sheetPt(tt, c3, 0.55, 4, 5); }
        }
        // the header row of the top sheet is lit
        if (top) for (q = 0; q < Math.round(300 * QL); q++) sheetPt(-hw + R() * 2 * hw, -hw + 0.25 * R() * 2 * hw / 5 * 4, 0.7, 4, 0);
      }
    })();

    // planet 2, documents: a planet wrapped in pages. While asleep the pages hang loose around it; as the comet
    // passes they settle onto its surface, each with its lines of text
    (function pages() {
      var ow = 2, Rb2 = PL[ow].R, NPG = 30;
      sphereShell(ow, Rb2 * 0.72, 500, 0.4, 4, 4);
      for (var pg = 0; pg < NPG; pg++) {
        var yy = 1 - 2 * (pg + 0.5) / NPG, rr2 = Math.sqrt(1 - yy * yy), aa = pg * 2.39996;
        var nx = rr2 * Math.cos(aa), ny = yy, nz = rr2 * Math.sin(aa);
        var t1 = nrm(Math.abs(ny) > 0.95 ? [1, 0, 0] : cross([0, 1, 0], [nx, ny, nz])), t2 = cross([nx, ny, nz], t1);
        var ra = Rb2 * (1.45 + 0.5 * R()), ps = (R() - 0.5) * 2.4, tilt = (R() - 0.5) * 0.9;
        var cps = Math.cos(ps), sps = Math.sin(ps);
        var d = R() * 0.85;
        var pagePt = function (a, b, w, k0, k1) {
          var hx2 = nx * (Rb2 + 0.06) + t1[0] * a + t2[0] * b, hy2 = ny * (Rb2 + 0.06) + t1[1] * a + t2[1] * b, hz2 = nz * (Rb2 + 0.06) + t1[2] * a + t2[2] * b;
          var a2 = a * cps - b * sps, b2 = a * sps + b * cps, lift = a2 * tilt;
          var ax = nx * (ra + lift) + t1[0] * a2 + t2[0] * b2, ay = ny * (ra + lift) + t1[1] * a2 + t2[1] * b2, az = nz * (ra + lift) + t1[2] * a2 + t2[2] * b2;
          bp(ow, hx2, hy2, hz2, ax, ay, az, w, d, k0, k1);
        };
        var PW = 0.36, PH = 0.47, FC = 0.13, per = 2 * (2 * PW + 2 * PH), mo = Math.round(per * 95 * QL);
        for (var q = 0; q < mo; q++) {
          var t = R() * per, a, b;
          if (t < 2 * PW) { a = -PW + t; b = -PH; } else if (t < 2 * PW + 2 * PH) { a = PW; b = -PH + t - 2 * PW; }
          else if (t < 4 * PW + 2 * PH) { a = PW - (t - 2 * PW - 2 * PH); b = PH; } else { a = -PW; b = PH - (t - 4 * PW - 2 * PH); }
          // the folded corner at the top right
          if (a > PW - FC && b > PH - FC && a + b > PW + PH - FC) { a = PW - FC + (a - PW + FC) * 0.5; b = PH - (a - PW + FC); }
          pagePt(a, b, 0.75, 5, 0);
        }
        // a heading and three lines of text, drawn as plain dashes
        for (var ln = 0; ln < 4; ln++) {
          var bl = PH - 0.17 - ln * 0.19, ll = ln === 0 ? 0.32 : 0.5 + 0.12 * R();
          for (q = 0; q < Math.round(26 * QL) + 3; q++) pagePt(-PW + 0.1 + R() * ll, bl, 0.6, 4, ln === 0 ? 3 : 5);
        }
      }
    })();

    // planet 0, data pipelines and models: a small planet of joined nodes; its joins light as it wakes
    (function graph() {
      var ow = 0, Rb2 = PL[ow].R, tq = (1 + Math.sqrt(5)) / 2;
      var vs = [[-1, tq, 0], [1, tq, 0], [-1, -tq, 0], [1, -tq, 0], [0, -1, tq], [0, 1, tq], [0, -1, -tq], [0, 1, -tq], [tq, 0, -1], [tq, 0, 1], [-tq, 0, -1], [-tq, 0, 1]];
      var fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
      for (var q = 0; q < vs.length; q++) vs[q] = nrm(vs[q]);
      var mid = {};
      function mp(a, b) {
        var key = a < b ? a + '_' + b : b + '_' + a;
        if (mid[key] === undefined) { vs.push(nrm([vs[a][0] + vs[b][0], vs[a][1] + vs[b][1], vs[a][2] + vs[b][2]])); mid[key] = vs.length - 1; }
        return mid[key];
      }
      var fs2 = [];
      for (q = 0; q < fs.length; q++) {
        var a = fs[q][0], b = fs[q][1], c = fs[q][2], ab = mp(a, b), bc = mp(b, c), ca = mp(c, a);
        fs2.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      }
      var edges = {}, el = [];
      for (q = 0; q < fs2.length; q++) for (var e2 = 0; e2 < 3; e2++) {
        var p0 = fs2[q][e2], p1 = fs2[q][(e2 + 1) % 3], key = p0 < p1 ? p0 + '_' + p1 : p1 + '_' + p0;
        if (!edges[key]) { edges[key] = 1; el.push([p0, p1]); }
      }
      for (q = 0; q < el.length; q++) {
        var A = vs[el[q][0]], B = vs[el[q][1]], d = R() * 0.8;
        walk(A[0] * Rb2, A[1] * Rb2, A[2] * Rb2, B[0] * Rb2, B[1] * Rb2, B[2] * Rb2, 60, function (x, y, z) { bpSame(ow, x, y, z, 0.6, d, 5, 0); });
      }
      for (q = 0; q < vs.length; q++) {
        var hot = q % 5 === 0;
        for (var r2 = 0; r2 < Math.round(18 * QL) + 4; r2++) {
          bpSame(ow, vs[q][0] * Rb2 + (R() - 0.5) * 0.12, vs[q][1] * Rb2 + (R() - 0.5) * 0.12, vs[q][2] * Rb2 + (R() - 0.5) * 0.12, 0.9, R() * 0.8, 5, hot ? 3 : 0);
        }
      }
    })();

    // planet 3, energy data and forecasting: a planet with a ridge around its middle whose height follows one day
    // of electricity demand (example data), a low night and an evening peak, and a dashed forecast above it. The
    // ridge rises as the comet passes
    function load(f) {
      function g(c, s) { var d = Math.min(Math.abs(f - c), 1 - Math.abs(f - c)) / s; return Math.exp(-0.5 * d * d); }
      return 0.18 + 0.32 * g(0.33, 0.06) + 0.16 * g(0.52, 0.12) + 0.62 * g(0.79, 0.055) - 0.08 * g(0.12, 0.08);
    }
    (function ridge() {
      var ow = 3, Rb2 = PL[ow].R, rr = Rb2 + 0.05;
      var lats = [-1.05, -0.6, 0.62, 1.05];
      for (var q = 0; q < lats.length; q++) latRing(ow, Rb2, lats[q], 26, 0.5, 5, 0);
      for (q = 0; q < 6; q++) meridian(ow, Rb2, q / 6 * TAU, 12, 0.4, 4, 4);
      function sp2(f, lat, out) {
        var ph = f * TAU;
        out[0] = rr * Math.cos(lat) * Math.cos(ph); out[1] = rr * Math.sin(lat); out[2] = rr * Math.cos(lat) * Math.sin(ph);
        return out;
      }
      var Hm = [0, 0, 0], Am = [0, 0, 0];
      var mR = Math.round(1500 * QL);
      for (q = 0; q < mR; q++) {
        var f = (q + R()) / mR, lt = 0.05 + 0.95 * load(f);
        sp2(f, lt, Hm); sp2(f, 0.03, Am);
        var peak = Math.abs(f - 0.79) < 0.04;
        bp(ow, Hm[0], Hm[1], Hm[2], Am[0], Am[1], Am[2], 0.85, f * 0.7, 5, peak ? 3 : 0);
        // the forecast: dashed, a little above
        if ((f * 60) % 1 < 0.5 && R() < 0.5) { sp2(f, lt + 0.13, Hm); bp(ow, Hm[0], Hm[1], Hm[2], Am[0], Am[1], Am[2], 0.6, f * 0.7, 4, 5); }
        // the base line on the equator
        sp2(f, 0.0, Hm); bpSame(ow, Hm[0], Hm[1], Hm[2], 0.6, f * 0.7, 4, 5);
      }
      // the hatching under the curve, one line every few degrees
      for (q = 0; q < 90; q++) {
        var f2 = q / 90, lt2 = 0.05 + 0.95 * load(f2), mh = Math.round(14 * QL) + 3;
        for (var h = 0; h < mh; h++) {
          var tt = R();
          sp2(f2, lt2 * tt, Hm); sp2(f2, 0.03 * tt, Am);
          bp(ow, Hm[0], Hm[1], Hm[2], Am[0], Am[1], Am[2], 0.45, f2 * 0.7, 4, 5);
        }
      }
    })();

    // planet 4, reports: a big planet ringed like a chart. Its ring is a circle of bars (example data) that grow
    // as the comet passes, with an axis inside and a dashed guide outside
    var RING_IN = 4.9, RING_OUT = 8.0;
    (function chartRing() {
      var ow = 4, Rb2 = PL[ow].R;
      for (var q = -2; q <= 2; q++) latRing(ow, Rb2, q * 0.45, 30, 0.55, 5, 0);
      for (q = 0; q < 4; q++) meridian(ow, Rb2, q / 4 * TAU + 0.3, 18, 0.45, 4, 5);
      sphereShell(ow, Rb2, 700, 0.35, 4, 4);
      var NB = 60, bw = TAU / NB * 0.32;
      for (var b = 0; b < NB; b++) {
        var f = b / NB, a0 = f * TAU;
        var v = 0.5 + 0.3 * Math.sin(TAU * f * 2 + 0.6) + 0.14 * Math.sin(TAU * f * 5 + 1.3) + (R() - 0.5) * 0.12;
        v = Math.max(0.12, Math.min(1, v));
        var Lb = 0.3 + 2.6 * v, top3 = v > 0.86, d = f * 0.8;
        var mb = Math.round(Lb * 2 * 60 * QL) + 6;
        for (var q2 = 0; q2 < mb; q2++) {
          // the two long sides and the end of each bar, home at full length, second place folded down to the axis
          var pick = R(), rr2, aa;
          if (pick < 0.42) { rr2 = RING_IN + R() * Lb; aa = a0 - bw; }
          else if (pick < 0.84) { rr2 = RING_IN + R() * Lb; aa = a0 + bw; }
          else { rr2 = RING_IN + Lb; aa = a0 - bw + R() * 2 * bw; }
          var ra = RING_IN + (rr2 - RING_IN) * 0.04;
          bp(ow, rr2 * Math.cos(aa), 0, rr2 * Math.sin(aa), ra * Math.cos(aa), 0, ra * Math.sin(aa), 0.75, d, 5, top3 ? 3 : 0);
        }
        // a faint face on each bar
        for (q2 = 0; q2 < Math.round(Lb * 14 * QL) + 2; q2++) {
          var rf = RING_IN + R() * Lb, af2 = a0 - bw + R() * 2 * bw, raf = RING_IN + (rf - RING_IN) * 0.04;
          bp(ow, rf * Math.cos(af2), 0, rf * Math.sin(af2), raf * Math.cos(af2), 0, raf * Math.sin(af2), 0.35, d, 4, 5);
        }
      }
      var mA = Math.round(TAU * (RING_IN - 0.2) * 70 * QL);
      for (q = 0; q < mA; q++) { var aa2 = R() * TAU; bpSame(ow, (RING_IN - 0.2) * Math.cos(aa2), 0, (RING_IN - 0.2) * Math.sin(aa2), 0.8, aa2 / TAU * 0.8, 5, 0); }
      var mG = Math.round(TAU * RING_OUT * 24 * QL);
      for (q = 0; q < mG; q++) {
        var ag = R() * TAU;
        if ((ag * 40) % 1 > 0.5) continue;
        bpSame(ow, RING_OUT * Math.cos(ag), 0, RING_OUT * Math.sin(ag), 0.5, ag / TAU * 0.8, 4, 5);
      }
    })();

    // planet 5, business apps: a rounded block whose faces are grids of app tiles that light one by one
    (function tiles() {
      var ow = 5, h = PL[ow].R * 0.8, P3 = [0, 0, 0];
      var cs = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
      var es = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (var q = 0; q < es.length; q++) {
        var A = cs[es[q][0]], B = cs[es[q][1]];
        walk(A[0] * h, A[1] * h, A[2] * h, B[0] * h, B[1] * h, B[2] * h, 70, function (x, y, z) { bpSame(ow, x, y, z, 0.75, R() * 0.5, 5, 0); });
      }
      for (var f = 0; f < 6; f++) {
        var ax = f >> 1, sg = f & 1 ? 1 : -1;
        for (var ti = 0; ti < 9; ti++) {
          var cu = (ti % 3 - 1) * h * 0.62, cv = (Math.floor(ti / 3) - 1) * h * 0.62, th = h * 0.24;
          var hot = R() < 0.1, d = R() * 0.85;
          square(th, Math.round(46 * QL) + 6, function (a, b) {
            P3[ax] = sg * (h + 0.03); P3[(ax + 1) % 3] = cu + a; P3[(ax + 2) % 3] = cv + b;
            bpSame(ow, P3[0], P3[1], P3[2], 0.7, d, 5, hot ? 3 : 0);
          });
        }
      }
    })();

    // planet 6, assistants and search: a ringed sphere with a search beam that reaches out to one found page
    var BEAM = 4.4;
    (function beam() {
      var ow = 6, Rb2 = PL[ow].R;
      for (var q = -3; q <= 3; q++) latRing(ow, Rb2, q * 0.38, 32, 0.6, 5, 0);
      for (q = 0; q < 8; q++) {
        var a = q / 8 * TAU, r0 = 0.12, r1 = 0.85;
        walk(Rb2, r0 * Math.cos(a), r0 * Math.sin(a), Rb2 + BEAM, r1 * Math.cos(a), r1 * Math.sin(a), 46, function (x, y, z, t) {
          bp(ow, x, y, z, Rb2, y * 0.1, z * 0.1, 0.55, t * 0.8, 4, 5);
        });
      }
      for (q = 0; q < Math.round(160 * QL); q++) {
        var a2 = R() * TAU;
        bp(ow, Rb2 + BEAM, 0.85 * Math.cos(a2), 0.85 * Math.sin(a2), Rb2, 0, 0, 0.7, 0.8, 4, 0);
      }
      // the found page at the end of the beam
      var px2 = Rb2 + BEAM + 0.25, PW = 0.5, PH = 0.62;
      for (q = 0; q < Math.round(260 * QL); q++) {
        var t = R() * 4, y, z;
        if (t < 1) { y = -PH + t * 2 * PH; z = -PW; } else if (t < 2) { y = PH; z = -PW + (t - 1) * 2 * PW; }
        else if (t < 3) { y = PH - (t - 2) * 2 * PH; z = PW; } else { y = -PH; z = PW - (t - 3) * 2 * PW; }
        bp(ow, px2, y, z, Rb2, 0, 0, 0.8, 0.85, 4, 3);
      }
      for (q = 0; q < Math.round(90 * QL); q++) bp(ow, px2, PH - 0.25 - Math.floor(R() * 4) * 0.25, -PW + 0.12 + R() * 0.7, Rb2, 0, 0, 0.6, 0.85, 4, 0);
    })();

    // planet 7, vision and machine learning: a planet of pixels. Its square pixels sit jittered while asleep and
    // snap onto a clean grid as it wakes; two islands of pixels light up as objects found without labels
    (function pixels() {
      var ow = 7, Rb2 = PL[ow].R, stp = 0.4, nI = Math.ceil(Rb2 / stp) + 1, P3 = [0, 0, 0];
      var isl = [nrm([0.6, 0.5, 0.6]), nrm([-0.5, -0.2, 0.8])];
      for (var a = -nI; a <= nI; a++) for (var b = -nI; b <= nI; b++) for (var c = -nI; c <= nI; c++) {
        var cx = a * stp, cy = b * stp, cz = c * stp, rr2 = Math.sqrt(cx * cx + cy * cy + cz * cz);
        if (rr2 > Rb2 || rr2 < Rb2 - stp * 0.9) continue;
        // the outward face of the pixel
        var ax = Math.abs(cx) >= Math.abs(cy) && Math.abs(cx) >= Math.abs(cz) ? 0 : Math.abs(cy) >= Math.abs(cz) ? 1 : 2;
        var cc = [cx, cy, cz], sg = cc[ax] >= 0 ? 1 : -1;
        var dir = [cx / rr2, cy / rr2, cz / rr2];
        var inIsl = dot(dir, isl[0]) > 0.88 || dot(dir, isl[1]) > 0.9;
        var jx = (R() - 0.5) * 0.5, jy = (R() - 0.5) * 0.5, jz = (R() - 0.5) * 0.5, push = R() < 0.12 ? 1.35 : 1.0;
        var d = R() * 0.85, hs = stp * 0.42;
        (function (cx2, cy2, cz2, ax2, sg2, isl2, jx2, jy2, jz2, push2, d2) {
          square(hs, Math.round(22 * QL) + 4, function (u2, v2) {
            P3[0] = cx2; P3[1] = cy2; P3[2] = cz2;
            P3[ax2] += sg2 * stp * 0.5; P3[(ax2 + 1) % 3] += u2; P3[(ax2 + 2) % 3] += v2;
            bp(ow, P3[0], P3[1], P3[2], P3[0] * push2 + jx2, P3[1] * push2 + jy2, P3[2] * push2 + jz2, 0.6, d2, 5, isl2 ? 3 : 0);
          });
        })(cx, cy, cz, ax, sg, inIsl, jx, jy, jz, push, d);
      }
    })();

    // planet 8, websites and systems: a globe of meridians and parallels with a few nodes, joined by arcs that
    // draw themselves as it wakes
    (function web() {
      var ow = 8, Rb2 = PL[ow].R;
      for (var q = 0; q < 8; q++) meridian(ow, Rb2, q / 8 * TAU, 24, 0.5, 5, 0);
      for (q = -2; q <= 2; q++) latRing(ow, Rb2, q * 0.5, 24, 0.5, 5, 0);
      var nodes = [];
      for (q = 0; q < 7; q++) {
        var yy = R() * 1.6 - 0.8, aa = R() * TAU, rr2 = Math.sqrt(1 - yy * yy);
        nodes.push([rr2 * Math.cos(aa), yy, rr2 * Math.sin(aa)]);
      }
      for (q = 0; q < nodes.length; q++) {
        var nd = nodes[q], t1 = nrm(cross([0, 1, 0], nd)), t2 = cross(nd, t1);
        (function (nd2, t1b, t2b) {
          square(0.17, Math.round(60 * QL) + 8, function (a, b) {
            bpSame(ow, nd2[0] * (Rb2 + 0.05) + t1b[0] * a + t2b[0] * b, nd2[1] * (Rb2 + 0.05) + t1b[1] * a + t2b[1] * b, nd2[2] * (Rb2 + 0.05) + t1b[2] * a + t2b[2] * b, 0.8, 0.1, 5, 3);
          });
        })(nd, t1, t2);
      }
      var pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 4]];
      for (q = 0; q < pairs.length; q++) {
        var A = nodes[pairs[q][0]], B = nodes[pairs[q][1]], om = Math.acos(Math.max(-1, Math.min(1, dot(A, B)))), so = Math.sin(om) || 1;
        var ma = Math.round(om * Rb2 * 60 * QL) + 10, d0 = q / pairs.length * 0.5;
        for (var k2 = 0; k2 < ma; k2++) {
          var tt = (k2 + R()) / ma, wa = Math.sin((1 - tt) * om) / so, wb = Math.sin(tt * om) / so;
          var lift = Rb2 + 0.05 + 0.75 * Math.sin(Math.PI * tt);
          bp(ow, (A[0] * wa + B[0] * wb) * lift, (A[1] * wa + B[1] * wb) * lift, (A[2] * wa + B[2] * wb) * lift,
            A[0] * (Rb2 + 0.05), A[1] * (Rb2 + 0.05), A[2] * (Rb2 + 0.05), 0.65, d0 + tt * 0.45, 4, 0);
        }
      }
    })();

    // the moons: dim until their planet wakes, then lit one after another, each with a soft halo and its small
    // orbit drawn as a faint ring
    for (k = 0; k < MOONS.length; k++) {
      var mn = MOONS[k];
      var mb = Math.round(60 * QL) + 12;
      for (j = 0; j < mb; j++) {
        var yy = R() * 2 - 1, aa = R() * TAU, rr3 = Math.sqrt(1 - yy * yy) * 0.28 * Math.cbrt(R());
        lp(1, mn.i, rr3 * Math.cos(aa), yy * 0.28 * Math.cbrt(R()), rr3 * Math.sin(aa), mn.inc, mn.nod, 0, 0.95, mn.dl, mn.mr, mn.ph, mn.spd, 5, 3);
      }
      lp(1, mn.i, 0, 0, 0, mn.inc, mn.nod, 0, -2.2, mn.dl, mn.mr, mn.ph, mn.spd, 4, 0);
      var mo3 = Math.round(TAU * mn.mr * 30 * QL) + 20;
      for (j = 0; j < mo3; j++) lp(2, mn.i, 0, 0, 0, mn.inc, mn.nod, 0, 0.45, mn.dl, mn.mr, (j + R()) / mo3 * TAU, 0, 4, 5);
    }

    // a glow along each orbit ring, just behind its planet, so the ring shows the turning
    for (i = 0; i < NP; i++) {
      var mo4 = Math.round(TAU * PL[i].r * 18 * QL);
      for (j = 0; j < mo4; j++) {
        var th4 = (j + R()) / mo4 * TAU;
        orbitPoint(PL[i], th4, V, 0);
        lp(3, i, V[0], V[1], V[2], 0, 0, 0, 0.55, 0, th4, 0, 0, 5, 0);
      }
    }

    // two belts of dust between the orbits; inner dust turns faster than outer, so the streaks in a belt shear
    var BELTS = [[17.5, 19.3], [37.3, 38.7]];
    for (k = 0; k < BELTS.length; k++) {
      var r0 = BELTS[k][0], r1 = BELTS[k][1];
      for (j = 0; j < 46; j++) {
        var a0 = R() * TAU, ms2 = Math.round(150 * QL) + 6;
        for (var q = 0; q < ms2; q++) lp(4, k, 0, 0, 0, 0, (R() - 0.5) * 0.3, 0, 0.55, 0, r0 + R() * (r1 - r0), a0 + (R() - 0.5) * 0.012, 0, 5, 5);
      }
      var mf2 = Math.round(7000 * QL);
      for (q = 0; q < mf2; q++) lp(4, k, 0, 0, 0, 0, (R() - 0.5) * 0.45, 0, 0.4, 0, r0 + R() * (r1 - r0), R() * TAU, 0, 4, 4);
    }

    // the star: field lines that loop out of the core and back, with light flowing along them, a white-hot core
    // and a soft glow
    var nLines = 54;
    for (k = 0; k < nLines; k++) {
      var Lf = 2.0 + 1.8 * R(), lmax = Math.acos(Math.sqrt(0.75 / Lf)), psi = k / nLines * TAU + (R() - 0.5) * 0.1;
      var ml2 = Math.round(Lf * 70 * QL) + 10;
      for (j = 0; j < ml2; j++) {
        var lam = -lmax + (j + R()) / ml2 * 2 * lmax;
        lp(5, 0, 0, 0, 0, 0, 0, 0, 0.6, lam, Lf, psi, 0, 0, 0);
      }
    }
    var mc = Math.round(2400 * QL);
    for (j = 0; j < mc; j++) {
      var yy2 = R() * 2 - 1, aa3 = R() * TAU, rc = Math.pow(R(), 0.6) * 0.85, rx = Math.sqrt(1 - yy2 * yy2);
      lp(5, 0, rc * rx * Math.cos(aa3), rc * yy2, rc * rx * Math.sin(aa3), 0, 0, 0, 0.8, 0, 0, 0, 1, 3, 3);
    }
    lp(5, 0, 0, 0, 0, 0, 0, 0, -5.5, 0, 0, 0, 1, 0, 0);
    lp(5, 0, 0, 0, 0, 0, 0, 0, -9, 0, 0, 0, 1, 1, 1);

    // three rings of test gates around the star. The middle ring lies in the plane of the comet's pass, and one
    // of its gates stands exactly where the comet passes closest, so the comet threads it
    var STAR_U = ENC[2].u;
    var GR = [ENC[2].Rp, 3.4, 6.1], NG = [10, 7, 13];
    var gateB = [new THREE.Matrix3(), new THREE.Matrix3(), new THREE.Matrix3()];
    (function gates() {
      var e0 = ENC[2];
      var b0 = [e0.rp, e0.n, e0.vp];
      var b1 = [nrm([1, 0.5, 0.2]), null, null], b2 = [nrm([0.3, -0.35, 1]), null, null];
      b1[1] = nrm(cross(b1[0], [0.2, 0.1, 1])); b1[2] = cross(b1[1], b1[0]);
      b2[1] = nrm(cross(b2[0], [1, 0.3, 0.1])); b2[2] = cross(b2[1], b2[0]);
      var bs = [b0, b1, b2];
      for (var g = 0; g < 3; g++) {
        var B = bs[g];
        gateB[g].set(B[0][0], B[1][0], B[2][0], B[0][1], B[1][1], B[2][1], B[0][2], B[1][2], B[2][2]);
        var rg = GR[g], mr2 = Math.round(TAU * rg * 46 * QL);
        for (var q = 0; q < mr2; q++) {
          var a = (q + R()) / mr2 * TAU;
          if ((a * rg / 0.5) % 1 > 0.55) continue;
          lp(6, g, rg * Math.cos(a), 0, rg * Math.sin(a), 0, 0, 0, 0.5, -1, 0, 0, 0, 4, 5);
        }
        for (var gi = 0; gi < NG[g]; gi++) {
          var ag = gi / NG[g] * TAU, cr = Math.cos(ag), sr = Math.sin(ag), hs = g === 0 ? 1.0 : 0.42;
          (function (gi2, cr2, sr2, rg2, g2) {
            square(hs, Math.round((g2 === 0 ? 420 : 160) * QL) + 10, function (a1, b1v) {
              var rad = rg2 + a1;
              lp(6, g2, rad * cr2, b1v, rad * sr2, 0, 0, 0, 0.8, gi2, 0, 0, 0, 5, 0);
            });
          })(gi, cr, sr, rg, g);
        }
      }
    })();

    // the arms that hold each planet: out from the column at its own height, then straight up to the planet
    for (i = 0; i < NP; i++) {
      var ma2 = Math.round((PL[i].r + 6) * 2 * 48 * QL);
      for (j = 0; j < ma2; j++) {
        var two = j % 2;
        lp(7, i, 0, 0, 0, two ? 0 : (R() - 0.5) * 0.02, two ? -0.12 : 0, 0, two ? 0.45 : 0.6, 0, R(), 0, 0, two ? 4 : 5, two ? 5 : 0);
      }
    }

    // the comet's tail: always pointing away from the star, widening and fading towards its end
    var mt2 = Math.round(5200 * QL);
    for (j = 0; j < mt2; j++) {
      var s2 = Math.pow(R(), 0.8), yy3 = R() * 2 - 1, aa4 = R() * TAU, rx2 = Math.sqrt(1 - yy3 * yy3), rad2 = Math.sqrt(R());
      lp(8, 0, 0, 0, 0, rx2 * Math.cos(aa4) * rad2, yy3 * rad2, rx2 * Math.sin(aa4) * rad2, 0.55 + 0.4 * (1 - s2), 0, s2, R(), 0, 2, 2);
    }
    // the comet's head: a white-hot core and two soft amber halos around the row's own light
    for (j = 0; j < Math.round(120 * QL) + 20; j++) {
      var yh = R() * 2 - 1, ah = R() * TAU, rh = Math.sqrt(1 - yh * yh) * 0.16 * Math.cbrt(R());
      lp(8, 0, rh * Math.cos(ah), yh * 0.16 * Math.cbrt(R()), rh * Math.sin(ah), 0, 0, 0, 0.9, 0, -1, 0, 0, 3, 3);
    }
    lp(8, 0, 0, 0, 0, 0, 0, 0, -1.4, 0, -1, 0, 0, 2, 2);
    lp(8, 0, 0, 0, 0, 0, 0, 0, -4.2, 0, -1, 0, 0, 2, 2);

    // the fresh part of the comet's way: bright just behind the comet, fading back to nothing
    var mw = Math.round(wayL[WAYS] * 22 * QL), hintL = { q: 0 };
    for (k = 0; k < mw; k++) {
      var uq = uAtLength((k + R()) / mw * wayL[WAYS], hintL);
      pathAt(uq, Pq);
      lp(9, 0, Pq[0] + (R() - 0.5) * 0.08, Pq[1] + (R() - 0.5) * 0.08, Pq[2] + (R() - 0.5) * 0.08, 0, 0, 0, 0.7, 0, uq, 0, 0, 2, 2);
    }

    // close the gap between the front and the back part
    var nBack = MAXL - mB, nAll = mF + nBack;
    lPos.copyWithin(mF * 3, mB * 3); lAlt.copyWithin(mF * 3, mB * 3);
    lInfo.copyWithin(mF * 4, mB * 4); lExt.copyWithin(mF * 4, mB * 4); lCol.copyWithin(mF * 2, mB * 2);
    var lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
    lGeo.setAttribute('aAlt', new THREE.BufferAttribute(lAlt, 3));
    lGeo.setAttribute('aInfo', new THREE.BufferAttribute(lInfo, 4));
    lGeo.setAttribute('aExtra', new THREE.BufferAttribute(lExt, 4));
    lGeo.setAttribute('aCol', new THREE.BufferAttribute(lCol, 2));
    lGeo.setDrawRange(0, mF);
    lGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(S[0], S[1], S[2]), 140);

    var cu = ctx.core.uniforms;
    function arr4(nv) { var a = []; for (var q = 0; q < nv; q++) a.push(new THREE.Vector4()); return a; }
    var tilts = [];
    var Mtmp = new THREE.Matrix4(), Etmp = new THREE.Euler();
    for (i = 0; i < NP; i++) {
      Etmp.set(PL[i].ax, 0, PL[i].az, 'ZXY');
      Mtmp.makeRotationFromEuler(Etmp);
      tilts.push(new THREE.Matrix3().setFromMatrix4(Mtmp));
    }
    var LU = {
      uU: { value: 0 }, uUe: { value: 0 }, uTime: { value: 0 }, uPres: { value: 0 }, uChill: { value: 0 },
      uFocus: cu.uFocus, uBlurK: cu.uBlurK, uScreen: cu.uScreen, uVig: cu.uVig,
      uQ: { value: new THREE.Vector4(2.3, 48, 6.2, 1) },
      uCool: { value: new THREE.Color('#d4f3ff') },
      uPl: { value: arr4(NP) }, uPm: { value: arr4(NP) }, uTilt: { value: tilts },
      uStar: { value: new THREE.Vector3(S[0], S[1], S[2]) }, uStarWake: { value: 0 },
      uGateB: { value: gateB }, uGateRot: { value: new THREE.Vector3() }, uGateHit: { value: 0 },
      uCom: { value: new THREE.Vector3() }, uAway: { value: new THREE.Vector3(1, 0, 0) }, uTailL: { value: 10 },
      uWhole: { value: 0 }, uIn: { value: new THREE.Vector3(1, 1, 1) }
    };
    var lMat = new THREE.ShaderMaterial({
      uniforms: LU,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uU; uniform float uUe; uniform float uTime; uniform float uPres; uniform float uChill;',
        'uniform float uFocus; uniform float uBlurK; uniform vec2 uScreen; uniform vec4 uQ; uniform vec3 uCool;',
        'uniform vec4 uPl[9]; uniform vec4 uPm[9]; uniform mat3 uTilt[9];',
        'uniform vec3 uStar; uniform float uStarWake; uniform mat3 uGateB[3]; uniform vec3 uGateRot; uniform float uGateHit;',
        'uniform vec3 uCom; uniform vec3 uAway; uniform float uTailL; uniform float uWhole; uniform vec3 uIn;',
        'attribute vec3 aAlt; attribute vec4 aInfo; attribute vec4 aExtra; attribute vec2 aCol;',
        'varying vec3 vColor; varying float vBlur; varying float vMir; varying float vSoft;',
        'const vec3 AMBER = vec3(0.89, 0.40, 0.045);',
        'const float TAU = 6.2831853;',
        // colour of a kind: 0 cool, 1 dim, 2 amber (cool once the scene is left), 3 white-hot, 4 faint, 5 half
        'vec3 kcol(float k) {',
        '  vec3 ice = uCool * vec3(0.5, 0.74, 1.12);',
        '  if (k < 0.5) return mix(ice, uCool, 0.6);',
        '  if (k < 1.5) return ice * 0.34;',
        '  if (k < 2.5) return mix(AMBER * 1.6, ice * 0.9, uChill);',
        '  if (k < 3.5) return mix(uCool, vec3(1.0), 0.6) * 2.2;',
        '  if (k < 4.5) return ice * 0.2;',
        '  return ice * 0.55;',
        '}',
        'vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z); }',
        'void main() {',
        '  int ty = int(aInfo.x + 0.5);',
        '  int i = int(aInfo.y + 0.5);',
        '  float w = aInfo.z, seed = aInfo.w;',
        '  float c = 1.0, bright = 1.0;',
        '  vec3 p = position;',
        '  if (ty == 0) {',
        // a planet's body: between its second place and home as the planet wakes, turned by its spin and tilt
        '    vec4 P = uPl[i]; vec4 M = uPm[i];',
        '    float soft = 0.16;',
        '    c = clamp((P.w - aExtra.x * (1.0 - soft)) / soft, 0.0, 1.0);',
        '    float ce = c * c * (3.0 - 2.0 * c);',
        '    vec3 q = mix(aAlt, position, ce);',
        '    p = P.xyz + uTilt[i] * rotY(q, M.x);',
        '    bright = 1.0 + 0.6 * sin(3.14159 * c);',
        // the stacked sheets of the planet of sheets add up to a white blot when seen from above: dimmed there
        '    if (i == 1) bright *= 1.0 - 0.45 * uWhole;',
        '  } else if (ty == 1 || ty == 2) {',
        // a moon (1) or a point of its small orbit (2)
        '    vec4 P = uPl[i];',
        '    float a = ty == 1 ? aExtra.z + uUe * aExtra.w * TAU : aExtra.z;',
        '    vec3 o = vec3(cos(a), 0.0, sin(a)) * aExtra.y;',
        '    float ci = cos(aAlt.x), si = sin(aAlt.x);',
        '    o = vec3(o.x, -o.z * si, o.z * ci);',
        '    o = rotY(o, aAlt.y);',
        '    p = P.xyz + o + (ty == 1 ? position : vec3(0.0));',
        '    c = clamp((P.w - aExtra.x) / 0.2, 0.0, 1.0);',
        '    bright = ty == 2 ? 0.8 : 1.5;',
        '    if (w < 0.0) bright = 1.0 + 1.5 * uWhole;',
        '  } else if (ty == 3) {',
        // the glow along an orbit, just behind its planet
        '    float d = mod(uPm[i].y - aExtra.y, TAU);',
        '    c = uPl[i].w;',
        '    bright = (1.2 + 1.2 * c) * exp(-d * 2.6);',
        '  } else if (ty == 4) {',
        // a grain of a dust belt, turning at the speed of its own distance from the star
        '    float om = 2.6 * pow(aExtra.y / 11.5, -1.5);',
        '    float a = aExtra.z + om * (uUe + uTime * 0.012);',
        '    p = uStar + vec3(cos(a) * aExtra.y, aAlt.y, sin(a) * aExtra.y);',
        '    bright = 0.8;',
        '  } else if (ty == 5) {',
        // the star: field lines with light flowing along them, or the core
        '    float rot = uUe * 1.3 + uTime * 0.05;',
        '    if (aExtra.w > 0.5) {',
        '      p = uStar + rotY(position, rot);',
        '      bright = (0.75 + 0.5 * uStarWake) * (1.0 - (w < 0.0 ? 0.85 : 0.72) * uWhole);',
        '    } else {',
        '      float lam = aExtra.x, L = aExtra.y, ps = aExtra.z + rot;',
        '      float r = L * cos(lam) * cos(lam);',
        '      p = uStar + vec3(cos(lam) * cos(ps), sin(lam), cos(lam) * sin(ps)) * r;',
        '      float ph = fract(lam * 0.55 + ps * 0.21 - uTime * 0.3 - uU * 3.0);',
        '      bright = (0.45 + 2.4 * exp(-ph * 10.0) * (0.6 + 0.4 * uStarWake)) * (1.0 - 0.8 * uWhole);',
        '    }',
        '  } else if (ty == 6) {',
        // a test gate ring, turning in its own plane; the threaded gate flares when the comet passes it
        '    vec3 q = rotY(position, i == 0 ? uGateRot.x : (i == 1 ? uGateRot.y : uGateRot.z));',
        '    p = uStar + uGateB[i] * q;',
        '    c = uStarWake;',
        '    if (aExtra.x > -0.5) bright = 1.4;',
        '    if (i == 0 && aExtra.x > -0.5 && aExtra.x < 0.5) bright = 1.6 + 7.0 * uGateHit;',
        // seen from above, the gates around the star are dimmed with the star, so the inner orbits keep dark gaps
        '    bright *= 1.0 - 0.55 * uWhole;',
        '  } else if (ty == 7) {',
        // an arm: from the column out at its own height, then up to the planet
        '    vec4 P = uPl[i]; vec4 M = uPm[i];',
        '    vec3 hub = vec3(uStar.x, M.z, uStar.z) + vec3(0.0, aAlt.y, 0.0);',
        '    vec3 foot = vec3(P.x, M.z, P.z) + vec3(0.0, aAlt.y, 0.0);',
        '    vec3 top = vec3(P.x, P.y - M.w - 0.15, P.z);',
        '    float L1 = distance(hub, foot), L2 = max(0.0, top.y - foot.y), s = aExtra.y * (L1 + L2);',
        '    p = s < L1 ? mix(hub, foot, s / max(L1, 0.001)) : mix(foot, top, (s - L1) / max(L2, 0.001));',
        '    c = P.w;',
        '  } else if (ty == 8) {',
        // the tail: away from the star, widening and fading
        '    float s = aExtra.y;',
        '    if (s < 0.0) { p = uCom + position; bright = 1.0; } else {',
        '    vec3 side = aAlt * (0.06 + 1.5 * s * s + 0.4 * s);',
        '    side += aAlt * 0.12 * sin(uTime * 1.3 + aExtra.z * 30.0) * s;',
        '    p = uCom + uAway * (s * uTailL) + side;',
        '    bright = pow(1.0 - s, 1.6) * 1.1; }',
        '  } else {',
        // the comet's way: bright just behind the comet, fading back to nothing
        '    float back = uU - aExtra.y;',
        '    bright = back < 0.0 ? 0.0 : 1.6 * exp(-back / 0.022);',
        '  }',
        '  vec3 col = mix(kcol(aCol.x), kcol(aCol.y), smoothstep(0.0, 0.4, c)) * bright;',
        '  vec4 wp = modelMatrix * vec4(p, 1.0);',
        '  float mir = modelMatrix[1][1] < 0.0 ? 1.0 : 0.0;',
        '  vMir = mir;',
        '  vec4 mv = viewMatrix * wp;',
        '  float d = max(0.05, -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        '  float pxPerM = projectionMatrix[1][1] * uScreen.y / (2.0 * d);',
        '  float k = uScreen.y / 900.0;',
        '  float inten, sz;',
        '  if (w < 0.0) {',
        // a soft halo of a given size in metres
        '    sz = clamp(-w * pxPerM, 2.0 * k, 150.0 * k);',
        '    vBlur = 0.0; vSoft = 1.0;',
        '    inten = 0.2;',
        '  } else {',
        // camera blur as the engine does it: the further from the focus, the larger and dimmer the disc
        '    float base = uQ.x * clamp(pow(26.0 / d, 0.4), 0.72, 2.6) * (0.8 + 0.25 * min(w, 1.6));',
        '    float coc = uBlurK * abs(uFocus / d - 1.0) * k;',
        '    if (mir > 0.5) coc = coc * 1.3 + 3.0 * k;',
        '    sz = min(max(base, coc), uQ.y);',
        '    vBlur = clamp((sz - base) / (uQ.z * 1.4), 0.0, 1.0); vSoft = 0.0;',
        '    float keep = clamp((uQ.z * uQ.z) / (sz * sz), 0.015, 1.0);',
        '    float fade = clamp((keep - seed) / (0.35 * keep), 0.0, 1.0);',
        '    float energy = pow((base * base) / (sz * sz) / keep, 0.8);',
        '    inten = w * energy * fade * mix(1.0, 0.7, vBlur);',
        '  }',
        '  inten *= uQ.w * uPres;',
        // the arrival: the planets and their moons come first, then the star and its gates, then the rest
        '  inten *= ty <= 2 ? uIn.x : (ty == 5 || ty == 6) ? uIn.y : (ty >= 8 ? 1.0 : uIn.z);',
        // grains of the dust belts close to the eye would be large soft blobs: they fade out near the camera
        '  if (ty == 4) inten *= smoothstep(10.0, 24.0, d);',
        '  if (mir > 0.5) inten *= 0.75 * (1.0 - smoothstep(0.0, 34.0, p.y));',
        // the tilted ring of bars of the planet of reports is left out of the mirror: alone under the square it
        // reads as a loose ring lying on the floor
        '  if (mir > 0.5 && ty == 0 && i == 4 && length(position.xz) > 4.0) inten = 0.0;',
        '  vColor = col * inten;',
        '  gl_PointSize = sz;',
        '  if (inten * max(col.r, max(col.g, col.b)) < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uVig; uniform vec2 uScreen;',
        'float vignette() { vec2 q = gl_FragCoord.xy / uScreen - 0.5; return 1.0 - uVig * 0.62 * smoothstep(0.3, 0.85, length(q * vec2(1.0, 0.92))); }',
        'varying vec3 vColor; varying float vBlur; varying float vMir; varying float vSoft;',
        'void main() {',
        '  vec2 c = gl_PointCoord * 2.0 - 1.0;',
        '  if (vMir > 0.5) c.x *= 1.8;',
        '  float r2 = dot(c, c);',
        '  if (r2 > 1.0) discard;',
        '  float r = sqrt(r2);',
        '  float sharp = exp(-r2 * 4.2);',
        '  float disc = (1.0 - smoothstep(0.74, 1.0, r)) * (0.72 + 0.4 * smoothstep(0.45, 0.93, r));',
        '  float a = mix(mix(sharp, disc, vBlur), exp(-r2 * 3.5) * (1.0 - r2), vSoft);',
        '  gl_FragColor = vec4(vColor * a * vignette(), 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'].join('\n')
    });
    var lPts = new THREE.Points(lGeo, lMat);
    lPts.frustumCulled = false;
    // the mirror image is drawn first and sees only the front part; the scene itself draws every point
    lPts.onBeforeRender = function () { lGeo.drawRange.count = nAll; };
    lPts.onAfterRender = function () { lGeo.drawRange.count = mF; };
    var lights = new THREE.Group();
    lights.add(lPts);

    // ---------------- focus
    var PC = [0, 0, 0], CM = [0, 0, 0], F3 = [0, 0, 0], FA = [0, 0, 0], FB = [0, 0, 0];
    function subjectOf(r, u, out) {
      if (r === 1) return planetAt(1, u, out);
      if (r === 2) return planetAt(2, u, out);
      out[0] = S[0]; out[1] = S[1]; out[2] = S[2];
      return out;
    }

    // ---------------- engine groups' matrices, made once
    var Mg = new THREE.Matrix4(), Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4();
    function spinAbout(M, cx, cz, a) {
      Mt.makeTranslation(cx, 0, cz); M.copy(Mt);
      Mr.makeRotationY(a); M.multiply(Mr);
      Mt.makeTranslation(-cx, 0, -cz); M.multiply(Mt);
      return M;
    }
    // the orbit rings light in the order the planets wake: v reaches each ring's own delay at its planet's u
    var WAKE_U = [];
    for (i = 0; i < NP; i++) WAKE_U[ORDER[i]] = PL[i].ue;
    var FSOFT = 0.1;
    function ringBlend(u) {
      if (u <= WAKE_U[0] - 0.02) return 0;
      for (var q = 0; q < 9; q++) {
        var target = (q / 8) * (1 - FSOFT) + FSOFT * 0.9;
        if (u < WAKE_U[q] + 0.02) {
          var prevU = q ? WAKE_U[q - 1] + 0.02 : WAKE_U[0] - 0.02, prevV = q ? ((q - 1) / 8) * (1 - FSOFT) + FSOFT * 0.9 : 0;
          return prevV + (target - prevV) * cl((u - prevU) / (WAKE_U[q] + 0.02 - prevU));
        }
      }
      return 1;
    }
    // the picture from above gathers out of the rings while the view rises
    var TOP_U0 = 0.62, TOP_U1 = 0.75;

    // the label for the comet's way: on its first stretch, out in the open at the upper left of a wide view;
    // on an upright view that stretch is out of sight, so the label goes on the farthest point of the way, at
    // the top of the machine, with the open sky above it
    var PATH_AT = pathAt(0.1, [0, 0, 0]);
    if (ctx.aspect < 1) {
      for (k = 0; k <= 400; k++) {
        pathAt(0.3 + 0.46 * k / 400, Pq);
        if (Pq[2] < PATH_AT[2] || k === 0) { PATH_AT[0] = Pq[0]; PATH_AT[1] = Pq[1]; PATH_AT[2] = Pq[2]; }
      }
    }
    return {
      camera: camera,
      row: rowAt,
      anchors: {
        star: [S[0], S[1] + 7.2, S[2]],
        // on the top sheet of the planet of sheets (the sheets stack up to 0.8 of its radius)
        planet: function (u, time, out) { planetAt(1, u, out); out[1] += PL[1].R * 0.8 + 0.15; return out; },
        // on the top of one moon of the planet of documents: the one that stands right of it at the third rest
        moons: function (u, time, out) {
          planetAt(2, u, out);
          moonOffset(LABEL_MOON, LABEL_MOON.ph + ueff(u) * LABEL_MOON.spd * TAU, MO);
          out[0] += MO[0]; out[1] += MO[1] + 0.3; out[2] += MO[2];
          return out;
        },
        path: [PATH_AT[0], PATH_AT[1] + 1.5, PATH_AT[2]]
      },
      lights: lights,
      update: function (u, time, api) {
        var t = api.reducedMotion ? 0 : time;
        var ue = ueff(u);
        LU.uU.value = u; LU.uUe.value = ue; LU.uTime.value = t; LU.uPres.value = api.presence;
        LU.uChill.value = sm((u - 0.80) / 0.02);
        // the lights come in after the stand and the rings: planets and moons, then the star, then the rest
        LU.uIn.value.set(sm((u - 0.088) / 0.037), sm((u - 0.1) / 0.035), sm((u - 0.11) / 0.038));
        var kq = LU.uScreen.value.y / 900;
        LU.uQ.value.set((high ? 2.3 : 3.1) * kq, (high ? 48 : 24) * kq, (high ? 6.2 : 5.5) * kq, high ? 1.0 : 1.3);
        for (var q = 0; q < NP; q++) {
          planetAt(q, u, PC);
          LU.uPl.value[q].set(PC[0], PC[1], PC[2], wakeOf(q, u));
          LU.uPm.value[q].set(q * 1.7 + ue * (2.2 - 0.12 * q) + t * 0.05, thetaE(PL[q], ue), PL[q].armH, PL[q].R);
        }
        pathAt(u, CM);
        LU.uCom.value.set(CM[0], CM[1], CM[2]);
        var ax = CM[0] - S[0], ay = CM[1] - S[1], az = CM[2] - S[2], al = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
        LU.uAway.value.set(ax / al, ay / al, az / al);
        LU.uTailL.value = 8.5 + 14 * (1 - sm((u - 0.12) / 0.18));
        LU.uStarWake.value = sm((u - STAR_U + 0.015) / 0.035);
        LU.uGateRot.value.set((ue - STAR_U) * 1.4, -ue * 1.1 + t * 0.02, ue * 0.8 - t * 0.015);
        var gh = (u - STAR_U) / 0.012;
        LU.uGateHit.value = Math.max(Math.exp(-gh * gh), 0.35 * sm((u - STAR_U) / 0.012));
        LU.uWhole.value = sm((u - 0.66) / 0.1);

        // the machine's gears, turned by u, and a little by time
        api.setGroup(2, spinAbout(Mg, SX, SZ, ue * 3.2 + t * 0.02));
        api.setGroup(3, spinAbout(Mg, SMALL_X, SZ, -(ue * 3.2 + t * 0.02) * BIG / SMALL));
        // the arrival: the stand rises out of the landed light first, then the lit share of the rings sweeps up
        var standUp = sm((u - 0.045) / 0.05);
        api.setBlend(0, standUp, 0.25); api.setBlend(2, standUp, 0.25); api.setBlend(3, standUp, 0.25);
        api.setBlend(6, sm((u - 0.06) / 0.06), 0.2);
        api.setBlend(7, 1);
        api.setBlend(1, ringBlend(u), FSOFT);
        // the picture from above: the planets, moons and star in points, then the comet's way, drawn in order
        api.setBlend(4, sm((u - TOP_U0) / (TOP_U1 - TOP_U0)), 0.3);
        api.setBlend(5, cl((u - TOP_U0 - 0.01) / (TOP_U1 - TOP_U0)), 0.12);
        for (q = 0; q < 7; q++) api.setFormed(q, 1);
        // seen from above, the whole height of the stand and its gears stacks into one spot over the star: there
        // they are dimmed (a little loosened is the only way to dim engine points), so the inner orbits keep dark
        // gaps between their rings
        var standDim = 1 - 0.3 * LU.uWhole.value * (1 - sm((u - 0.8) / 0.04));
        api.setFormed(0, standDim); api.setFormed(2, standDim); api.setFormed(3, standDim);
        api.setFormed(7, 0.15);

        // sharp where the story is: the whole machine, the planet of sheets, the planet of documents, the whole
        var r0 = 0;
        while (r0 < RU.length - 2 && u > RU[r0 + 1]) r0++;
        var fw = sm((u - RU[r0]) / (RU[r0 + 1] - RU[r0]));
        subjectOf(r0, u, FA); subjectOf(r0 + 1, u, FB);
        F3[0] = FA[0] + (FB[0] - FA[0]) * fw; F3[1] = FA[1] + (FB[1] - FA[1]) * fw; F3[2] = FA[2] + (FB[2] - FA[2]) * fw;
        api.setFocus(F3[0], F3[1], F3[2]);
      },
      dispose: function () { lGeo.dispose(); lMat.dispose(); }
    };
  }
});
