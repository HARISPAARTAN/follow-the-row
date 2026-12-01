// Scene 2, "The inbox": documents come in, data comes out. A wide dark desk at night (the wet floor is its top).
//   1  Sheets drift down out of the dark and land in a loose pile and in a tray: letters, invoices with tables,
//      scans lying a little crooked, a page with an identity card. One sheet carries a thin amber line: the row.
//   2  That sheet, an identity card page, lifts out of the pile and stands upright. A reading line of light runs
//      down it, and from every field it touches a small labelled card lifts off and lines up beside the page.
//   3  A second page stands in its place. The lines that hold names are found (a thin outline round each), then
//      each is lifted out of the page: its points leave, drift forward and thin away into nothing, one line after
//      the other. Where a line was, the page shows a clean gap with a faint dotted outline: the names are gone.
//   4  An invoice runs on a rail through a checking gate of three rings; each ring's mark lights as it passes, a
//      few of its values lift off it for a moment, and leaving the gate a name tag slides onto its top edge. The
//      invoice behind it fails the third ring, its mark stays dark, and it is turned aside without a tag.
//   5  A large glass box with lit edges: a folder of documents on the left, a small turning core of light in the
//      middle (the model running on this computer), a register on the right that fills row by row as documents
//      stream from the folder past the core into the table. A calm closed boundary of light lies round the box.
//      The amber row lands as the register's newest line.
//
// What each part of the scene does here:
//   pos / kind      every document where it ends up: in the pile, upright, on the rail, in the register
//   alt / kindAlt   the sheets high in the air before they fall; the two hero pages lying flat in the pile; the
//                   names of the second page drifted off in front of it; the register's rows in the folder
//   delay           the order in which sheets land; a slight peel as a page lifts; the order in which the names
//                   leave; the order of the rows
//   group           0 pile and tray, 1 the page that is read, 2 the page whose names are taken out, 3 and 4 the
//                   two invoices, 5 the gate and its rails, 6 the box, the folder and the register, 7 dust
//   setBlend        the sheets fall (0), the pages lift (1, 2), the names leave (2), the register fills (6)
//   setGroup        the two hero pages drift down with the others; the invoices travel and the second turns aside
//   setFormed       each picture is crisp while it is on stage and loose dim dust otherwise
//   row / anchors   the amber row: on its sheet, on its card, on the second page, on the invoice, then into the
//                   folder and through the core into the register; stack, fields, redact, check, register, box
//   solids          the pages' paper, the invoices' paper, the register's screen
//   lights          the reading line, the field cards, the outlines of the names and their gaps, the gate's marks
//                   and rings, the values lifting off the invoice, its name tag, a glow on the turned-aside
//                   invoice, the glass of the box, its boundary, the core, the register's newest line
SHOW.scenes.push({
  id: 'inbox', order: 2,
  leave: 'fold',
  touch: 1,
  // paper under a desk lamp at night: a warm paper-grey violet dark with a paper-white tint, warmer than the
  // slate scene before it and far from the ultramarine one after it
  mood: { top: '#13101a', bottom: '#07060a', horizon: '#4a3d55', cool: '#f1e9e4', neon: '#b48cff' },

  build: function (ctx) {
    var THREE = ctx.THREE, N = ctx.count, R = ctx.rand;
    var pos = ctx.pos, alt = ctx.alt, kind = ctx.kind, kindAlt = ctx.kindAlt;
    var delay = ctx.delay, group = ctx.group, size = ctx.size;
    var Q = N / 300000;
    var high = ctx.quality !== 'low';
    var n = 0;
    var PI = Math.PI;
    var FONT = '"Segoe UI", system-ui, sans-serif';

    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function sm(v) { v = cl(v); return v * v * (3 - 2 * v); }
    function win(u, a, b) { return sm((u - a) / (b - a)); }
    function qd(d) { return Math.round(cl(d) * 255) / 255; }

    var G_PILE = 0, G_A = 1, G_B = 2, G_IA = 3, G_IB = 4, G_GATE = 5, G_BOX = 6, G_DUST = 7;

    // ---------------------------------------------------------------- the story's timetable (u)
    var TL = {
      fall0: 0.0, fall1: 0.25, fallSoft: 0.26,       // the sheets fall
      aFall0: 0.03, aFall1: 0.19,                    // the page that is read drifts down with them
      bFall0: 0.015, bFall1: 0.165,                  // so does the page whose names are taken out
      aLift0: 0.195, aLift1: 0.255, liftSoft: 0.55,
      read0: 0.255, read1: 0.37,                     // the reading line runs down the page
      cardDur: 0.032,
      bLift0: 0.335, bLift1: 0.395,
      rowB0: 0.395, rowB1: 0.425,                    // the row moves from its card to the second page
      found0: 0.398, foundStep: 0.006,               // the names are found
      out0: 0.415, outStep: 0.0045, outDur: 0.016, outSoft: 0.12, // and lifted out, one line after the other, all gone by 0.45
      inv0: 0.43, inv1: 0.515,                        // the invoices and the gate gather
      rowI0: 0.49, rowI1: 0.525,                     // the row moves to the first invoice
      tag0: 0.596, tag1: 0.61,                       // the name tag slides onto the first invoice
      rowF0: 0.655, rowF1: 0.69,                     // the row moves into the folder
      rows0: 0.665, rows1: 0.76, rowSoft: 0.35      // the documents fill the register
    };

    // ---------------------------------------------------------------- page frames
    // A frame is twelve numbers: the page's top left corner, the vector along its width, the vector down its
    // height, and its unit normal (towards the reader, or up for a page lying on the desk).
    function frameUpright(cx, cy, cz, yaw, lean, W, H) {
      var nx = Math.sin(yaw), nz = Math.cos(yaw), cL = Math.cos(lean), sL = Math.sin(lean);
      var ax = Math.cos(yaw), az = -Math.sin(yaw);
      var ux = -nx * sL, uy = cL, uz = -nz * sL;
      return [cx - ax * W / 2 + ux * H / 2, cy + uy * H / 2, cz - az * W / 2 + uz * H / 2,
        ax * W, 0, az * W, -ux * H, -uy * H, -uz * H, nx * cL, sL, nz * cL];
    }
    function frameFlat(cx, cy, cz, yaw, W, H) {
      var ax = Math.cos(yaw), az = -Math.sin(yaw), ux = -Math.sin(yaw), uz = -Math.cos(yaw);
      return [cx - ax * W / 2 + ux * H / 2, cy, cz - az * W / 2 + uz * H / 2, ax * W, 0, az * W, -ux * H, 0, -uz * H, 0, 1, 0];
    }
    function rotVec(f, o, kx, ky, kz, c, s) {
      var x = f[o], y = f[o + 1], z = f[o + 2], d = kx * x + ky * y + kz * z;
      f[o] = x * c + (ky * z - kz * y) * s + kx * d * (1 - c);
      f[o + 1] = y * c + (kz * x - kx * z) * s + ky * d * (1 - c);
      f[o + 2] = z * c + (kx * y - ky * x) * s + kz * d * (1 - c);
    }
    // turn a frame about its own centre and move it
    function tiltFrame(f, kx, ky, kz, ang, dx, dy, dz) {
      var l = Math.sqrt(kx * kx + ky * ky + kz * kz); kx /= l; ky /= l; kz /= l;
      var cx = f[0] + 0.5 * (f[3] + f[6]) + dx, cy = f[1] + 0.5 * (f[4] + f[7]) + dy, cz = f[2] + 0.5 * (f[5] + f[8]) + dz;
      var c = Math.cos(ang), s = Math.sin(ang);
      rotVec(f, 3, kx, ky, kz, c, s); rotVec(f, 6, kx, ky, kz, c, s); rotVec(f, 9, kx, ky, kz, c, s);
      f[0] = cx - 0.5 * (f[3] + f[6]); f[1] = cy - 0.5 * (f[4] + f[7]); f[2] = cz - 0.5 * (f[5] + f[8]);
      return f;
    }
    function at(f, s, t, w, out, o) {
      o = o || 0;
      out[o] = f[0] + s * f[3] + t * f[6] + w * f[9];
      out[o + 1] = f[1] + s * f[4] + t * f[7] + w * f[10];
      out[o + 2] = f[2] + s * f[5] + t * f[8] + w * f[11];
      return out;
    }
    function atN(f, s, t, w) { return at(f, s, t, w, [0, 0, 0], 0); }
    // a frame's own axes as a matrix: x along the width, y up the page, z out of it; placed at (s, t, w)
    function frameMatrix(f, s, t, w, W, H) {
      var m = new THREE.Matrix4(), p = atN(f, s, t, w);
      var lw = Math.sqrt(f[3] * f[3] + f[4] * f[4] + f[5] * f[5]), lh = Math.sqrt(f[6] * f[6] + f[7] * f[7] + f[8] * f[8]);
      m.set(f[3] / lw, -f[6] / lh, f[9], p[0],
        f[4] / lw, -f[7] / lh, f[10], p[1],
        f[5] / lw, -f[8] / lh, f[11], p[2],
        0, 0, 0, 1);
      return m;
    }

    // ---------------------------------------------------------------- writing points
    var H3 = [0, 0, 0], A3 = [0, 0, 0], S3 = [0, 0, 0];
    function put(h, a, k, ka, s, g, d) {
      if (n >= N) return -1;
      var i3 = n * 3;
      pos[i3] = h[0]; pos[i3 + 1] = h[1]; pos[i3 + 2] = h[2];
      alt[i3] = a[0]; alt[i3 + 1] = a[1]; alt[i3 + 2] = a[2];
      kind[n] = k; kindAlt[n] = ka; size[n] = s; group[n] = g; delay[n] = d;
      return n++;
    }
    // Pictures that gather late (the invoices, the gate) wait as dim dust spread wide over the desk: their second
    // place is a random spot in that spread, and they stream into shape when their blend runs.
    var SCAT = { on: false, x: 0, z: 0, rx: 1, rz: 1 }, SA = [0, 0, 0];
    function scatter(h, k, s, g) {
      SA[0] = SCAT.x + (R() - 0.5) * 2 * SCAT.rx; SA[1] = 0.4 + Math.pow(R(), 1.6) * 24; SA[2] = SCAT.z + (R() - 0.5) * 2 * SCAT.rz;
      return put(h, SA, k, 1, s, g, qd(R() * 0.75 + 0.25 * cl(h[1] / 10)));
    }
    function still(x, y, z, k, s, g) {
      S3[0] = x; S3[1] = y; S3[2] = z;
      return SCAT.on ? scatter(S3, k, s, g) : put(S3, S3, k, k, s, g, 0);
    }
    function stillLine(x0, y0, z0, x1, y1, z1, dens, k, s, g) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0));
      var m = Math.max(2, Math.round(L * dens * Q));
      for (var i = 0; i < m; i++) {
        var t = (i + R()) / m;
        still(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, k, s, g);
      }
    }

    // The document writer: page coordinates in metres (x from the left edge, y down from the top edge), mapped
    // into the home frame and the second frame at once. A page drawn at its home size is simply smaller or larger
    // in its other frame. Hero pages also record what they draw, for the crisp paper behind the points.
    var E = { hb: null, ab: null, g: 0, d: 0, dy: 0, dj: 0, W: 1, H: 1, kA: -1, dens: 1, sz: 1, rot: false, cr: 1, sr: 0, rec: null, fly: false };
    function emit(x, y, w, k, s) {
      if (E.rot) {
        var ex = x - E.W * 0.5, ey = y - E.H * 0.5;
        x = E.W * 0.5 + ex * E.cr - ey * E.sr; y = E.H * 0.5 + ex * E.sr + ey * E.cr;
      }
      var sx = x / E.W, ty = y / E.H;
      at(E.hb, sx, ty, w, H3, 0); at(E.ab, sx, ty, w, A3, 0);
      if (SCAT.on) return scatter(H3, k, s * E.sz, E.g);
      if (E.fly) {
        // a name: its second place is in front of the page, spread thin, so it can leave and thin away
        var f = E.hb, fw = 2 + 4.5 * R(), up = 0.6 + 5 * R() * R(), sd = (R() - 0.5) * 7;
        var lw = Math.sqrt(f[3] * f[3] + f[5] * f[5]);
        A3[0] = H3[0] + f[9] * fw + f[3] / lw * sd; A3[1] = H3[1] + up; A3[2] = H3[2] + f[11] * fw + f[5] / lw * sd;
        return put(H3, A3, k, 1, s * E.sz, E.g, E.d);
      }
      var d = E.d + E.dy * ty + (E.dj ? (R() - 0.5) * E.dj : 0);
      return put(H3, A3, k, E.kA < 0 ? k : E.kA, s * E.sz, E.g, qd(d));
    }
    function cnt(len, dens) { return Math.max(2, Math.round(len * dens * E.dens * Q)); }
    function eLine(x0, y0, x1, y1, dens, k, s) {
      var L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), m = cnt(L, dens);
      for (var i = 0; i < m; i++) { var t = (i + R()) / m; emit(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.03, k, s); }
      if (E.rec) E.rec.push(1, x0, y0, x1, y1);
    }
    function eRect(x0, y0, x1, y1, dens, k, s) {
      eLine(x0, y0, x1, y0, dens, k, s); eLine(x0, y1, x1, y1, dens, k, s);
      eLine(x0, y0, x0, y1, dens, k, s); eLine(x1, y0, x1, y1, dens, k, s);
    }
    function eRound(x0, y0, x1, y1, r, dens, k, s) {
      var rec = E.rec; E.rec = null;
      eLine(x0 + r, y0, x1 - r, y0, dens, k, s); eLine(x0 + r, y1, x1 - r, y1, dens, k, s);
      eLine(x0, y0 + r, x0, y1 - r, dens, k, s); eLine(x1, y0 + r, x1, y1 - r, dens, k, s);
      var cs = [[x0 + r, y0 + r, PI], [x1 - r, y0 + r, 1.5 * PI], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 0.5 * PI]];
      for (var c = 0; c < 4; c++) {
        var m = cnt(PI * r / 2, dens);
        for (var i = 0; i < m; i++) { var a = cs[c][2] + (i + R()) / m * PI / 2; emit(cs[c][0] + Math.cos(a) * r, cs[c][1] + Math.sin(a) * r, 0.03, k, s); }
      }
      E.rec = rec;
      if (E.rec) E.rec.push(3, x0, y0, x1, y1, r);
    }
    // a bar: a stroke of light of some thickness (a word, a value, a total)
    function eBar(x0, x1, y, th, dens, k, s) {
      var m = cnt(x1 - x0, dens);
      for (var i = 0; i < m; i++) emit(x0 + (x1 - x0) * R(), y + (R() - 0.5) * th, 0.04, k, s);
      if (E.rec) E.rec.push(0, x0, x1, y, th);
    }
    // a line of text: words of dashes with gaps, never readable
    function eText(x0, x1, y, dens, k, s) {
      var x = x0, th = E.H * 0.0065;
      while (x < x1 - 0.02 * E.W) {
        var xe = Math.min(x1, x + E.W * (0.03 + 0.085 * R()));
        eBar(x, xe, y, th, dens, k, s);
        x = xe + E.W * 0.024;
      }
    }
    function eFill(x0, y0, x1, y1, perM2, k, s) {
      var m = Math.round((x1 - x0) * (y1 - y0) * perM2 * E.dens * Q);
      for (var i = 0; i < m; i++) emit(x0 + (x1 - x0) * R(), y0 + (y1 - y0) * R(), 0.02, k, s);
      if (E.rec) E.rec.push(2, x0, y0, x1, y1);
    }

    // ---------------- the kinds of document
    function docLetter(dT) {
      var W = E.W, H = E.H, i;
      eRect(0.08 * W, 0.05 * H, 0.3 * W, 0.1 * H, dT * 1.4, 0, 0.75); eFill(0.08 * W, 0.05 * H, 0.3 * W, 0.1 * H, 700, 1, 0.5);
      eLine(0.08 * W, 0.135 * H, 0.92 * W, 0.135 * H, dT * 0.5, 1, 0.6);
      for (i = 0; i < 3; i++) eText(0.08 * W, (0.24 + 0.14 * R()) * W, (0.18 + 0.03 * i) * H, dT, 0, 0.75);
      eText(0.66 * W, 0.9 * W, 0.18 * H, dT, 0, 0.75);
      var y = 0.33;
      for (var l = 0; l < 15 && y < 0.83; l++) {
        var last = R() < 0.22;
        eText(0.08 * W, (last ? 0.3 + 0.4 * R() : 0.86 + 0.06 * R()) * W, y * H, dT, 0, 0.75);
        y += last ? 0.05 : 0.031;
      }
      eText(0.08 * W, 0.3 * W, 0.9 * H, dT, 0, 0.75);
    }
    function docInvoice(dT, kTotal) {
      var W = E.W, H = E.H, i, j;
      eRect(0.08 * W, 0.05 * H, 0.32 * W, 0.1 * H, dT * 1.4, 0, 0.75); eFill(0.08 * W, 0.05 * H, 0.32 * W, 0.1 * H, 700, 1, 0.5);
      for (i = 0; i < 3; i++) eText(0.62 * W, (0.8 + 0.1 * R()) * W, (0.06 + 0.028 * i) * H, dT, 0, 0.7);
      for (i = 0; i < 3; i++) eText(0.08 * W, (0.26 + 0.14 * R()) * W, (0.18 + 0.028 * i) * H, dT, 0, 0.7);
      eBar(0.08 * W, 0.34 * W, 0.3 * H, H * 0.012, dT * 1.6, 0, 0.8);
      var t0 = 0.35, t1 = 0.72, rh = 0.065;
      eRect(0.08 * W, t0 * H, 0.92 * W, t1 * H, dT * 1.2, 0, 0.72);
      eLine(0.08 * W, 0.395 * H, 0.92 * W, 0.395 * H, dT, 0, 0.65);
      for (j = 1; j < 5; j++) eLine(0.08 * W, (0.395 + j * rh) * H, 0.92 * W, (0.395 + j * rh) * H, dT * 0.45, 1, 0.55);
      var cols = [0.5, 0.64, 0.78];
      for (i = 0; i < 3; i++) eLine(cols[i] * W, t0 * H, cols[i] * W, t1 * H, dT * 0.5, 1, 0.55);
      eText(0.1 * W, 0.3 * W, 0.373 * H, dT, 1, 0.65);
      for (j = 0; j < 5; j++) {
        var y = (0.395 + (j + 0.5) * rh) * H;
        eText(0.1 * W, (0.24 + 0.2 * R()) * W, y, dT, 0, 0.7);
        eBar(0.55 * W, 0.6 * W, y, H * 0.0065, dT, 0, 0.7);
        eBar(0.68 * W, 0.75 * W, y, H * 0.0065, dT, 0, 0.7);
        eBar(0.82 * W, 0.9 * W, y, H * 0.0065, dT, 0, 0.7);
      }
      eBar(0.64 * W, 0.92 * W, 0.78 * H, H * 0.013, dT * 1.8, kTotal, 0.9);
      eLine(0.64 * W, 0.755 * H, 0.92 * W, 0.755 * H, dT * 0.5, 1, 0.55);
      eText(0.08 * W, 0.92 * W, 0.92 * H, dT * 0.6, 1, 0.6);
    }
    function docId(dT) {
      var W = E.W, H = E.H, i;
      var x0 = 0.1 * W, x1 = 0.9 * W, y0 = 0.07 * H, y1 = y0 + 0.8 * W / 1.586;
      eRound(x0, y0, x1, y1, 0.045 * W, dT * 1.6, 0, 0.8);
      eLine(x0 + 0.03 * W, y0 + 0.13 * W, x1 - 0.03 * W, y0 + 0.13 * W, dT * 0.6, 1, 0.6);
      for (i = 0; i < 4; i++) {
        var y = y0 + (0.21 + 0.09 * i) * W;
        eBar(0.15 * W, 0.25 * W, y, H * 0.007, dT, 1, 0.6);
        eBar(0.3 * W, (0.5 + 0.3 * R()) * W, y, H * 0.012, dT * 1.8, 0, 0.8);
      }
      var yy = y1 + 0.06 * H;
      for (i = 0; i < 12 && yy < 0.9 * H; i++) { eText(0.1 * W, (0.6 + 0.3 * R()) * W, yy, dT, 0, 0.75); yy += 0.034 * H; }
    }
    function docPlain(dT) {
      var W = E.W, H = E.H;
      eBar(0.08 * W, 0.45 * W, 0.08 * H, H * 0.012, dT * 1.6, 0, 0.8);
      var y = 0.15;
      for (var l = 0; l < 22 && y < 0.92; l++) {
        var last = R() < 0.18;
        eText(0.08 * W, (last ? 0.25 + 0.45 * R() : 0.85 + 0.07 * R()) * W, y * H, dT, 0, 0.75);
        y += last ? 0.048 : 0.03;
      }
    }

    // ================================================================ 1: the pile on the desk (group 0)
    var PILE = { x: -36, z: 10 }, SW = 3.0, SH = SW * Math.SQRT2;
    var TRAY = { x: -26.8, z: 16.2, w: 3.7, d: 4.9, h: 0.7, yaw: -0.14 };
    var NPILE = 26, NTRAY = 7, NS = NPILE + NTRAY;
    var ord = [], si;
    for (si = 0; si < NS; si++) ord.push(si);
    for (si = NS - 1; si > 0; si--) { var sj = Math.floor(R() * (si + 1)), tmp = ord[si]; ord[si] = ord[sj]; ord[sj] = tmp; }
    var trayN = 0;
    for (si = 0; si < NS; si++) {
      var o = ord[si], inTray = si >= NPILE;
      var hb, yaw;
      if (inTray) {
        yaw = TRAY.yaw + (R() - 0.5) * 0.07;
        hb = frameFlat(TRAY.x + (R() - 0.5) * 0.18, 0.12 + trayN * 0.075, TRAY.z + (R() - 0.5) * 0.18, yaw, SW, SH);
        trayN++;
      } else {
        var ang = R() * 2 * PI, rr = Math.sqrt(R()) * 4.4;
        yaw = (R() - 0.5) * 1.4;
        hb = frameFlat(PILE.x + Math.cos(ang) * rr * 1.25, 0.05 + o * 0.018, PILE.z + Math.sin(ang) * rr * 0.85, yaw, SW, SH);
      }
      // high in the air before the fall: the later a sheet lands, the higher it starts; tilted and drifting
      var ab = hb.slice();
      var ta = R() * 2 * PI;
      tiltFrame(ab, Math.cos(ta), 0.25 * (R() - 0.5), Math.sin(ta), 0.6 + 0.8 * R(),
        (R() - 0.5) * 9, 6.5 + 17 * (o / NS) + 3 * R(), (R() - 0.5) * 7 - 2);
      E.hb = hb; E.ab = ab; E.g = G_PILE; E.d = o / (NS - 1) * 0.94; E.dy = 0; E.dj = 0.004;
      E.W = SW; E.H = SH; E.kA = -1; E.dens = 1; E.sz = 1; E.rec = null;
      E.rot = false;
      eRect(0, 0, SW, SH, 68, 0, 0.8);
      var scan = R() < 0.35;
      if (scan) {
        // a scan: the content sits a little crooked on the sheet, inside a faint grey border
        eRect(0.03 * SW, 0.025 * SH, 0.97 * SW, 0.975 * SH, 14, 1, 0.55);
        var ra = (R() - 0.5) * 0.1;
        E.rot = true; E.cr = Math.cos(ra); E.sr = Math.sin(ra);
      }
      var ty = R();
      if (ty < 0.3) docInvoice(38, 0); else if (ty < 0.64) docLetter(38); else if (ty < 0.74) docId(38); else docPlain(38);
      E.rot = false;
    }
    // the tray (still)
    (function trayOutline() {
      var c = Math.cos(TRAY.yaw), s = Math.sin(TRAY.yaw), hw = TRAY.w / 2, hd = TRAY.d / 2;
      var cx = [], cz = [];
      var corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      for (var i = 0; i < 4; i++) {
        cx.push(TRAY.x + corners[i][0] * c + corners[i][1] * s);
        cz.push(TRAY.z - corners[i][0] * s + corners[i][1] * c);
      }
      for (i = 0; i < 4; i++) {
        var j = (i + 1) % 4;
        stillLine(cx[i], 0.05, cz[i], cx[j], 0.05, cz[j], 70, 1, 0.75, G_PILE);
        stillLine(cx[i], TRAY.h, cz[i], cx[j], TRAY.h, cz[j], 110, 0, 0.85, G_PILE);
        stillLine(cx[i], 0.05, cz[i], cx[i], TRAY.h, cz[i], 90, 0, 0.75, G_PILE);
      }
    })();

    // ================================================================ 2: the page that is read (group 1)
    var AW = 6.6, AH = AW * Math.SQRT2;
    var A_HOME = frameUpright(-24, 1.25 + AH / 2, 1.5, 0.3, 0.06, AW, AH);
    var A_ALT = frameFlat(-34.6, 0.7, 9.0, -0.22, SW, SH);
    var FIELDS = [
      { tag: 'name', x0: 1.95, x1: 4.95, y: 1.72 },
      { tag: 'number', x0: 1.95, x1: 4.3, y: 2.27, amber: true },
      { tag: 'date', x0: 1.95, x1: 3.4, y: 2.82 },
      { tag: 'valid to', x0: 1.95, x1: 3.6, y: 3.37 },
      { tag: 'issued', x0: 1.75, x1: 4.15, y: 5.0 }
    ];
    var recA = [];
    (function pageA() {
      E.hb = A_HOME; E.ab = A_ALT; E.g = G_A; E.d = 0; E.dy = 0.14; E.dj = 0;
      E.W = AW; E.H = AH; E.kA = -1; E.dens = 1; E.sz = 1; E.rot = false; E.rec = recA;
      eRect(0, 0, AW, AH, 125, 0, 0.85);
      // the identity card: an outline with bars, nothing else
      var x0 = 0.66, x1 = 5.94, y0 = 0.62, y1 = y0 + (x1 - x0) / 1.586;
      eRound(x0, y0, x1, y1, 0.3, 150, 0, 0.9);
      eLine(x0 + 0.2, 1.24, x1 - 0.2, 1.24, 60, 1, 0.6);
      eFill(0.95, 0.83, 2.5, 1.05, 260, 0, 0.5);
      var i;
      for (i = 0; i < 4; i++) {
        var f = FIELDS[i];
        eBar(0.95, 1.6, f.y, 0.06, 80, 1, 0.65);
        eBar(f.x0, f.x1, f.y, 0.14, 300, f.amber ? 3 : 0, 0.9);
      }
      // the page's text under the card, with the issuing field as its second line
      eText(0.66, 5.6, 4.5, 85, 0, 0.75);
      eBar(0.66, 1.4, FIELDS[4].y, 0.06, 80, 1, 0.65);
      eBar(FIELDS[4].x0, FIELDS[4].x1, FIELDS[4].y, 0.14, 300, 0, 0.9);
      var y = 5.62;
      for (i = 0; i < 11 && y < 8.95; i++) {
        var last = i % 4 === 3;
        eText(0.66, last ? 2.2 + 2.0 * R() : 5.6 + 0.4 * R(), y, 85, 0, 0.75);
        y += last ? 0.5 : 0.33;
      }
      E.rec = null;
    })();

    // ================================================================ 3: the page whose names are taken out (group 2)
    var B_HOME = frameUpright(-5.5, 1.25 + AH / 2, -1.5, 0.2, 0.06, AW, AH);
    var B_ALT = frameFlat(-37.8, 0.66, 11.8, 0.42, SW, SH);
    // the lines that hold names: five places, each taken out of the page later
    var FOUND = [[0.66, 2.5, 1.78], [0.66, 2.95, 2.1], [0.66, 2.15, 2.42], [1.45, 2.85, 3.55], [0.66, 2.65, 8.62]];
    var B_ROW = { x0: 0.66, x1: 5.4, y: 5.66 };
    // The names leave in order as the page's blend is wound back with a narrow soft band: line i lets go when
    // the blend passes OUT_ST[i]. The rest of the page has small delays and stays.
    var OUT_K = TL.outSoft / TL.outDur, OUT_ST = [], OUT_D = [];
    for (var oi = 0; oi < 5; oi++) {
      OUT_ST.push(1 - TL.outSoft - oi * TL.outStep * OUT_K);
      OUT_D.push(qd(OUT_ST[oi] / (1 - TL.outSoft)));
    }
    var recB = [];
    function nameLine(i) {
      // not drawn on the paper behind: once the points have gone, the place is clean
      var rec = E.rec; E.rec = null; E.fly = true; E.d = OUT_D[i];
      eText(FOUND[i][0], FOUND[i][1], FOUND[i][2], 90, 0, 0.8);
      E.fly = false; E.rec = rec; E.d = 0;
    }
    (function pageB() {
      E.hb = B_HOME; E.ab = B_ALT; E.g = G_B; E.d = 0; E.dy = 0.14; E.dj = 0;
      E.W = AW; E.H = AH; E.kA = -1; E.dens = 1; E.sz = 1; E.rot = false; E.rec = recB;
      eRect(0, 0, AW, AH, 125, 0, 0.85);
      eRect(0.53, 0.45, 2.2, 0.95, 120, 0, 0.75); eFill(0.53, 0.45, 2.2, 0.95, 260, 1, 0.5);
      eLine(0.53, 1.28, 6.07, 1.28, 50, 1, 0.6);
      var i;
      for (i = 0; i < 3; i++) nameLine(i);
      eText(4.4, 5.95, 1.78, 85, 0, 0.75);
      eBar(0.66, 3.5, 3.0, 0.11, 170, 0, 0.85);
      eBar(0.66, 1.25, 3.55, 0.06, 85, 0, 0.75);
      nameLine(3);
      var y = 4.0;
      for (i = 0; i < 12 && y < 7.6; i++) {
        if (Math.abs(y - B_ROW.y) < 0.05) {
          // the row's own line: bright points, made amber by a light laid over it while the row rests there
          E.kA = 0; eBar(B_ROW.x0, B_ROW.x1, B_ROW.y, 0.09, 230, 3, 0.8); E.kA = -1;
        } else {
          var last = i % 5 === 4;
          eText(0.66, last ? 2.0 + 2.2 * R() : 5.6 + 0.4 * R(), y, 85, 0, 0.75);
        }
        y += 0.333;
      }
      eText(0.66, 1.9, 7.95, 85, 0, 0.75);
      nameLine(4);
      E.rec = null;
    })();

    // ================================================================ 4: the invoices (groups 3 and 4) and the gate (group 5)
    var IW = 4.4, IH = IW * Math.SQRT2, IZ = -9, IY = 0.95;
    var RIB_X = [9, 11, 13], GATE = { z0: -12.2, z1: -5.8, zi0: -11.6, zi1: -6.4, h: 8.6, hi: 8.0 };
    var XA0 = 4.5, XB0 = -0.6;                       // where the two invoices wait (centre x)
    var IA = frameUpright(XA0, IY + IH / 2, IZ, 0, 0, IW, IH);
    var IB = frameUpright(XB0, IY + IH / 2, IZ, 0, 0, IW, IH);
    var recI = [];
    function invoice(fr, g, rec) {
      E.hb = fr; E.ab = fr; E.g = g; E.d = 0; E.dy = 0; E.dj = 0;
      E.W = IW; E.H = IH; E.kA = -1; E.dens = 1; E.sz = 1; E.rot = false; E.rec = rec;
      eRect(0, 0, IW, IH, 120, 0, 0.7);
      docInvoice(80, 0);
      E.rec = null;
      // the carriage it stands in: a clip along its foot and two posts down to the rail
      eLine(-0.15, IH + 0.08, IW + 0.15, IH + 0.08, 90, 0, 0.75);
      eLine(-0.15, IH + 0.3, IW + 0.15, IH + 0.3, 70, 1, 0.6);
      eLine(0.6, IH + 0.3, 0.6, IH + IY - 0.12, 80, 0, 0.6);
      eLine(IW - 0.6, IH + 0.3, IW - 0.6, IH + IY - 0.12, 80, 0, 0.6);
    }
    SCAT.on = true; SCAT.x = 6; SCAT.z = -14; SCAT.rx = 48; SCAT.rz = 34;
    invoice(IA, G_IA, recI);
    invoice(IB, G_IB, null);
    // where the first invoice's total is, on its page
    var TOTAL = { x: 0.92 * IW + 0.28, y: 0.78 * IH };
    (function gate() {
      var g = G_GATE, i, j;
      for (i = 0; i < 3; i++) {
        var x = RIB_X[i];
        for (j = -1; j <= 1; j += 2) {
          var xx = x + j * 0.28;
          stillLine(xx, 0.05, GATE.z0, xx, GATE.h, GATE.z0, 70, 1, 0.75, g);
          stillLine(xx, 0.05, GATE.z1, xx, GATE.h, GATE.z1, 75, 0, 0.6, g);
          stillLine(xx, GATE.h, GATE.z0, xx, GATE.h, GATE.z1, 75, 0, 0.6, g);
        }
        // the posts of the ring's lamp
        stillLine(x, GATE.h, GATE.z1, x, GATE.h + 0.45, GATE.z1 + 0.05, 60, 1, 0.6, g);
      }
      // beams along the top that join the rings
      stillLine(RIB_X[0] - 0.28, GATE.h, GATE.z0, RIB_X[2] + 0.28, GATE.h, GATE.z0, 55, 1, 0.55, g);
      stillLine(RIB_X[0] - 0.28, GATE.h, GATE.z1, RIB_X[2] + 0.28, GATE.h, GATE.z1, 55, 1, 0.55, g);
      // the rail: two lines on the desk with short sleepers
      var rx0 = -3.5, rx1 = 20.6;
      stillLine(rx0, 0.06, IZ - 0.45, rx1, 0.06, IZ - 0.45, 70, 0, 0.6, g);
      stillLine(rx0, 0.06, IZ + 0.45, rx1, 0.06, IZ + 0.45, 70, 0, 0.6, g);
      for (var sx = rx0 + 0.5; sx < rx1; sx += 1.1) stillLine(sx, 0.05, IZ - 0.75, sx, 0.05, IZ + 0.75, 40, 1, 0.55, g);
      // an end stop
      stillLine(rx1 + 0.1, 0.05, IZ - 0.8, rx1 + 0.1, 0.9, IZ - 0.8, 80, 0, 0.7, g);
      stillLine(rx1 + 0.1, 0.05, IZ + 0.8, rx1 + 0.1, 0.9, IZ + 0.8, 80, 0, 0.7, g);
      stillLine(rx1 + 0.1, 0.9, IZ - 0.8, rx1 + 0.1, 0.9, IZ + 0.8, 80, 0, 0.7, g);
      // the side rail, a curve that branches off behind the gate
      for (j = -1; j <= 1; j += 2) {
        var m = Math.round(110 * Q);
        for (i = 0; i < m; i++) {
          var t = (i + R()) / m, s1 = 1 - t;
          var px = s1 * s1 * 14.2 + 2 * s1 * t * 18.0 + t * t * 20.2, pz = s1 * s1 * IZ + 2 * s1 * t * IZ + t * t * -16.5;
          var tx = 2 * s1 * (18.0 - 14.2) + 2 * t * (20.2 - 18.0), tz = 2 * t * (-16.5 - IZ);
          var tl = Math.sqrt(tx * tx + tz * tz);
          still(px - tz / tl * 0.45 * j, 0.06, pz + tx / tl * 0.45 * j, 1, 0.65, g);
        }
      }
    })();
    SCAT.on = false;

    // ================================================================ 5: the box (group 6)
    var BOX = { x0: 24, x1: 51, z0: -16, z1: -2, h: 12.5 };
    var REG = { x0: 40, x1: 49, y0: 1.2, y1: 10.8, z: -9, head: 1.3 };
    var NR = 10, ROWH = (REG.y1 - REG.y0 - REG.head) / NR;
    var CORE = [36.2, 6.6, -9];
    var COLS = [[0.45, 3.7], [4.1, 5.6], [5.9, 7.1], [7.4, 8.6]];
    function rowY(r) { return REG.y1 - REG.head - (r + 0.5) * ROWH; }
    var DW = 4.1, DH = 5.0;
    function docC(r, out) { out[0] = 29.4 + (r - 4.5) * 0.09; out[1] = 3.45 + r * 0.035; out[2] = -8.55 - r * 0.075; return out; }
    var rowWords = [];
    var ROW_DELAY = [];
    var REP = { h: [0, 0, 0], a: [0, 0, 0], d: 0 };
    (function box() {
      var g = G_BOX, i, j;
      // the twelve edges, bright, with a dim inner line that gives the glass its thickness
      var X0 = BOX.x0, X1 = BOX.x1, Z0 = BOX.z0, Z1 = BOX.z1, Y1 = BOX.h, e = 0.22;
      var ed = [
        [X0, 0, Z1, X1, 0, Z1], [X0, Y1, Z1, X1, Y1, Z1], [X0, 0, Z0, X1, 0, Z0], [X0, Y1, Z0, X1, Y1, Z0],
        [X0, 0, Z0, X0, 0, Z1], [X1, 0, Z0, X1, 0, Z1], [X0, Y1, Z0, X0, Y1, Z1], [X1, Y1, Z0, X1, Y1, Z1],
        [X0, 0, Z0, X0, Y1, Z0], [X1, 0, Z0, X1, Y1, Z0], [X0, 0, Z1, X0, Y1, Z1], [X1, 0, Z1, X1, Y1, Z1]
      ];
      for (i = 0; i < ed.length; i++) {
        var q = ed[i], front = q[2] === Z1 && q[5] === Z1, top = q[1] === Y1 && q[4] === Y1;
        stillLine(q[0], q[1] + 0.03, q[2], q[3], q[4] + 0.03, q[5], front || top ? 110 : 80, 0, front ? 0.66 : 0.56, g);
        var sx = (q[0] === X0 && q[3] === X0) ? e : (q[0] === X1 && q[3] === X1) ? -e : 0;
        var sz = (q[2] === Z0 && q[5] === Z0) ? e : (q[2] === Z1 && q[5] === Z1) ? -e : 0;
        var sy = (q[1] === Y1 && q[4] === Y1) ? -e : 0;
        stillLine(q[0] + sx, q[1] + sy + 0.03, q[2] + sz, q[3] + sx, q[4] + sy + 0.03, q[5] + sz, 30, 1, 0.55, g);
      }
      // a little more light at the corners
      var cs = [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]];
      for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) {
        var m = Math.round(50 * Q) + 3;
        for (var k = 0; k < m; k++) still(cs[i][0] + (R() - 0.5) * 0.3, j * Y1 + (R() - 0.5) * 0.3 + 0.05, cs[i][1] + (R() - 0.5) * 0.3, 0, 0.5, g);
      }
      // the folder: a back panel with a tab and a lower front panel
      var fx0 = 26.5, fx1 = 32.4, fz0 = -9.75, fz1 = -8.15;
      stillLine(fx0, 0.3, fz0, fx0, 5.4, fz0, 120, 0, 0.85, g); stillLine(fx1, 0.3, fz0, fx1, 5.4, fz0, 120, 0, 0.85, g);
      stillLine(fx0, 5.4, fz0, fx0 + 0.3, 5.4, fz0, 120, 0, 0.85, g);
      stillLine(fx0 + 0.3, 5.4, fz0, fx0 + 0.6, 5.95, fz0, 120, 0, 0.85, g);
      stillLine(fx0 + 0.6, 5.95, fz0, fx0 + 2.3, 5.95, fz0, 120, 0, 0.85, g);
      stillLine(fx0 + 2.3, 5.95, fz0, fx0 + 2.6, 5.4, fz0, 120, 0, 0.85, g);
      stillLine(fx0 + 2.6, 5.4, fz0, fx1, 5.4, fz0, 120, 0, 0.85, g);
      stillLine(fx0, 0.3, fz1, fx1, 0.3, fz1, 120, 0, 0.85, g);
      stillLine(fx0, 3.7, fz1 + 0.15, fx1, 3.7, fz1 + 0.15, 140, 0, 0.8, g);
      stillLine(fx0, 0.3, fz1, fx0, 3.7, fz1 + 0.15, 120, 0, 0.85, g); stillLine(fx1, 0.3, fz1, fx1, 3.7, fz1 + 0.15, 120, 0, 0.85, g);
      stillLine(fx0, 0.3, fz0, fx0, 0.3, fz1, 100, 1, 0.7, g); stillLine(fx1, 0.3, fz0, fx1, 0.3, fz1, 100, 1, 0.7, g);
      // the documents themselves stay in the folder: only their lines travel
      var dc0 = [0, 0, 0];
      for (i = 0; i < NR; i += 3) {
        docC(i, dc0);
        var hx = DW / 2, hy = DH / 2;
        stillLine(dc0[0] - hx, dc0[1] + hy, dc0[2], dc0[0] + hx, dc0[1] + hy, dc0[2], 60, 1, 0.6, g);
        stillLine(dc0[0] - hx, dc0[1] - hy, dc0[2], dc0[0] - hx, dc0[1] + hy, dc0[2], 40, 1, 0.55, g);
        stillLine(dc0[0] + hx, dc0[1] - hy, dc0[2], dc0[0] + hx, dc0[1] + hy, dc0[2], 40, 1, 0.55, g);
      }
      // the register's frame and its header line
      stillLine(REG.x0, REG.y0, REG.z + 0.08, REG.x1, REG.y0, REG.z + 0.08, 110, 0, 0.65, g);
      stillLine(REG.x0, REG.y1, REG.z + 0.08, REG.x1, REG.y1, REG.z + 0.08, 110, 0, 0.7, g);
      stillLine(REG.x0, REG.y0, REG.z + 0.08, REG.x0, REG.y1, REG.z + 0.08, 110, 0, 0.65, g);
      stillLine(REG.x1, REG.y0, REG.z + 0.08, REG.x1, REG.y1, REG.z + 0.08, 110, 0, 0.65, g);
      stillLine(REG.x0 + 0.2, REG.y1 - REG.head, REG.z + 0.1, REG.x1 - 0.2, REG.y1 - REG.head, REG.z + 0.1, 90, 0, 0.7, g);
      // a stand under the register
      stillLine(REG.x0 + 1, 0.05, REG.z - 0.3, REG.x0 + 1, REG.y0, REG.z, 60, 1, 0.6, g);
      stillLine(REG.x1 - 1, 0.05, REG.z - 0.3, REG.x1 - 1, REG.y0, REG.z, 60, 1, 0.6, g);

      // the rows: each starts as a document standing in the folder and becomes one line of the register
      var dc = [0, 0, 0];
      var perRow = Math.round(1700 * Q) + 40;
      for (var r = 0; r < NR; r++) {
        var words = [], total = 0;
        for (var c = 0; c < 4; c++) {
          var x = COLS[c][0], xe = COLS[c][1];
          if (c > 0) xe = COLS[c][0] + (COLS[c][1] - COLS[c][0]) * (0.55 + 0.45 * R());
          while (x < xe - 0.05) {
            var we = Math.min(xe, x + (c === 0 ? 0.45 + 0.8 * R() : xe - x));
            words.push(x, we); total += we - x;
            x = we + 0.18;
          }
        }
        rowWords.push(words);
        var dl = qd(r / (NR - 1) * 0.999);
        ROW_DELAY.push(dl);
        docC(r, dc);
        var amber = r === NR - 1;
        var y = rowY(r);
        for (j = 0; j < perRow; j++) {
          // home: on one of the row's words
          var p = R() * total, w = 0;
          while (w < words.length - 2 && p > words[w + 1] - words[w]) { p -= words[w + 1] - words[w]; w += 2; }
          H3[0] = REG.x0 + words[w] + p; H3[1] = y + (R() - 0.5) * 0.11; H3[2] = REG.z + 0.14;
          // second place: on the document in the folder, mostly its outline, some lines of text
          var q2 = R();
          if (q2 < 0.55) {
            var t = R() * 2 * (DW + DH);
            if (t < DW) { A3[0] = -DW / 2 + t; A3[1] = DH / 2; }
            else if (t < 2 * DW) { A3[0] = -DW / 2 + t - DW; A3[1] = -DH / 2; }
            else if (t < 2 * DW + DH) { A3[0] = -DW / 2; A3[1] = -DH / 2 + t - 2 * DW; }
            else { A3[0] = DW / 2; A3[1] = -DH / 2 + t - 2 * DW - DH; }
          } else {
            var ln = Math.floor(R() * 9);
            A3[0] = -DW / 2 + 0.35 + R() * (DW - 0.7) * (ln % 3 === 2 ? 0.6 : 1); A3[1] = DH / 2 - 0.55 - ln * 0.45 + (R() - 0.5) * 0.04;
          }
          A3[0] += dc[0]; A3[1] += dc[1]; A3[2] = dc[2];
          // all rows are cool points; the newest row's amber is a light laid over it while the scene is on stage
          put(H3, A3, 0, 0, amber ? 0.8 : 0.66, g, dl);
        }
        if (amber) {
          // one point marks where the row ends up: the right end of the newest line
          REP.h[0] = REG.x0 + COLS[3][1] + 0.4; REP.h[1] = y; REP.h[2] = REG.z + 0.3;
          REP.a[0] = dc[0] + DW / 2; REP.a[1] = dc[1] + DH / 2; REP.a[2] = dc[2];
          REP.d = dl;
        }
      }
    })();

    // ================================================================ camera rests
    var rests = [
      { u: 0.14, pos: [-19, 15.5, 36], look: [-41.5, 4.5, 7], tall: [-35.5, 0, 9], fov: 42, blur: 10 },
      { u: 0.30, pos: [-10.8, 7.8, 19.5], look: [-25.8, 5.8, 2.2], tall: [-20.5, 2.6, 1], fov: 42, blur: 12 },
      { u: 0.46, pos: [0.8, 8, 13.8], look: [-10, 5.9, -0.6], tall: [-5, 2.6, -1.5], fov: 42, blur: 12 },
      { u: 0.62, pos: [1.5, 7.4, 8.2], look: [8.5, 4.4, -9], tall: [11, 1.6, -9], fov: 42, blur: 12 },
      { u: 0.78, pos: [29, 14, 40], look: [30.5, 5, -9], tall: [37, 0.5, -9], fov: 42, blur: 9 }
    ];

    // ================================================================ dust (group 7) and whatever is left over
    while (n < N) {
      S3[0] = -88 + R() * 176; S3[1] = 0.3 + Math.pow(R(), 1.7) * 30; S3[2] = -72 + R() * 128;
      var near = false;
      for (var ri = 0; ri < rests.length; ri++) {
        var ddx = S3[0] - rests[ri].pos[0], ddy = S3[1] - rests[ri].pos[1], ddz = S3[2] - rests[ri].pos[2];
        if (ddx * ddx + ddy * ddy + ddz * ddz < 120) { near = true; break; }
      }
      if (near) continue;
      var br = R() < 0.04;
      put(S3, S3, br ? 0 : 1, br ? 0 : 1, br ? 0.5 : 0.35 + 0.5 * R(), G_DUST, 0);
    }

    // ================================================================ canvases
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function texOf(c) {
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    }
    function rrect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    }
    function pill(g, x, y, text, px) {
      g.font = '600 ' + px + 'px ' + FONT;
      var tw = g.measureText(text).width, h = px * 1.75, w = tw + px * 1.5;
      rrect(g, x - w, y, w, h, h / 2);
      g.fillStyle = 'rgba(242,169,59,0.10)'; g.fill();
      g.lineWidth = Math.max(2, px * 0.08); g.strokeStyle = '#F2A93B'; g.stroke();
      g.fillStyle = '#F2A93B'; g.textBaseline = 'middle'; g.fillText(text, x - w + px * 0.75, y + h / 2 + px * 0.04);
      g.textBaseline = 'alphabetic';
    }
    // the paper behind a hero page: dark, with what the page says drawn faintly and crisply
    function paper(rec, W, H, px) {
      var cw = px, ch = Math.round(px * H / W), sc = cw / W;
      var c = canvas(cw, ch), g = c.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, ch);
      bg.addColorStop(0, '#26252c'); bg.addColorStop(1, '#1b1a20');
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      var gl = g.createRadialGradient(cw * 0.3, 0, 0, cw * 0.3, 0, cw * 1.2);
      gl.addColorStop(0, 'rgba(235,230,240,0.06)'); gl.addColorStop(1, 'rgba(235,230,240,0)');
      g.fillStyle = gl; g.fillRect(0, 0, cw, ch);
      g.lineCap = 'round';
      var i = 0;
      while (i < rec.length) {
        var tp = rec[i];
        if (tp === 0) {
          g.strokeStyle = 'rgba(222,220,232,0.26)'; g.lineWidth = Math.max(1.5, rec[i + 4] * sc * 0.9);
          g.beginPath(); g.moveTo(rec[i + 1] * sc, rec[i + 3] * sc); g.lineTo(rec[i + 2] * sc, rec[i + 3] * sc); g.stroke();
          i += 5;
        } else if (tp === 1) {
          g.strokeStyle = 'rgba(214,212,226,0.16)'; g.lineWidth = Math.max(1, 0.02 * sc);
          g.beginPath(); g.moveTo(rec[i + 1] * sc, rec[i + 2] * sc); g.lineTo(rec[i + 3] * sc, rec[i + 4] * sc); g.stroke();
          i += 5;
        } else if (tp === 2) {
          g.fillStyle = 'rgba(214,212,226,0.07)';
          g.fillRect(rec[i + 1] * sc, rec[i + 2] * sc, (rec[i + 3] - rec[i + 1]) * sc, (rec[i + 4] - rec[i + 2]) * sc);
          i += 5;
        } else {
          g.strokeStyle = 'rgba(214,212,226,0.18)'; g.lineWidth = Math.max(1, 0.025 * sc);
          rrect(g, rec[i + 1] * sc, rec[i + 2] * sc, (rec[i + 3] - rec[i + 1]) * sc, (rec[i + 4] - rec[i + 2]) * sc, rec[i + 5] * sc);
          g.stroke();
          i += 6;
        }
      }
      return c;
    }
    var PX = high ? 1024 : 512;
    var texA = texOf(paper(recA, AW, AH, PX));
    var texB = texOf(paper(recB, AW, AH, PX));
    var texI = texOf(paper(recI, IW, IH, Math.round(PX * 0.75)));

    // the register: a header of plain tags, the rows as bars, the newest row amber, and the example tag
    var RGW = high ? 2048 : 1024, RGH = Math.round(RGW * (REG.y1 - REG.y0) / (REG.x1 - REG.x0)), RS = RGW / (REG.x1 - REG.x0);
    var regCv = canvas(RGW, RGH);
    (function drawRegister() {
      var g = regCv.getContext('2d');
      var bg = g.createLinearGradient(0, 0, 0, RGH);
      bg.addColorStop(0, '#15141b'); bg.addColorStop(1, '#0b0a0f');
      g.fillStyle = bg; g.fillRect(0, 0, RGW, RGH);
      function Y(b) { return (REG.y1 - b) * RS; }
      g.fillStyle = '#8f8a9c'; g.font = '600 ' + Math.round(0.3 * RS) + 'px ' + FONT;
      g.fillText('register', 0.45 * RS, Y(REG.y1 - 0.5));
      pill(g, RGW - 0.35 * RS, 0.18 * RS, 'example data', Math.round(0.22 * RS));
      var tags = ['document', 'type', 'date', 'pages'];
      g.fillStyle = '#b8b3c6'; g.font = '600 ' + Math.round(0.27 * RS) + 'px ' + FONT;
      for (var c = 0; c < 4; c++) g.fillText(tags[c], COLS[c][0] * RS, Y(REG.y1 - REG.head + 0.2));
      g.lineCap = 'round';
      for (var r = 0; r < NR; r++) {
        var y = Y(rowY(r)), amber = r === NR - 1;
        g.fillStyle = 'rgba(200,196,214,0.06)';
        g.fillRect(0.2 * RS, y + ROWH * 0.5 * RS - 1, RGW - 0.4 * RS, Math.max(1, 0.02 * RS));
        var words = rowWords[r];
        g.strokeStyle = amber ? 'rgba(242,169,59,0.85)' : 'rgba(222,218,234,0.55)';
        g.lineWidth = 0.11 * RS;
        for (var w = 0; w < words.length; w += 2) {
          g.beginPath(); g.moveTo(words[w] * RS + 0.05 * RS, y); g.lineTo(words[w + 1] * RS - 0.05 * RS, y); g.stroke();
        }
      }
    })();
    var texR = texOf(regCv);

    // the field cards: one atlas, one card under the other
    var CW = 3.9, CH = 1.05, CPX = high ? 1024 : 512, CPY = Math.round(CPX * CH / CW);
    var cardCv = canvas(CPX, CPY * FIELDS.length);
    (function drawCards() {
      var g = cardCv.getContext('2d'), s = CPX / CW;
      g.fillStyle = '#000'; g.fillRect(0, 0, CPX, CPY * FIELDS.length);
      for (var i = 0; i < FIELDS.length; i++) {
        var f = FIELDS[i], y0 = i * CPY, amber = !!f.amber;
        var rim = amber ? '#F2A93B' : '#c9c6d8', val = amber ? '#F7B850' : '#e9e6f2', tag = amber ? '#E9B36A' : '#9b97ab';
        rrect(g, 0.06 * s, y0 + 0.06 * s, CPX - 0.12 * s, CPY - 0.12 * s, 0.16 * s);
        g.fillStyle = amber ? 'rgba(242,169,59,0.07)' : 'rgba(170,166,196,0.07)'; g.fill();
        g.lineWidth = 0.035 * s; g.strokeStyle = rim; g.stroke();
        g.fillStyle = tag; g.font = '600 ' + Math.round(0.27 * s) + 'px ' + FONT;
        g.fillText(f.tag, 0.3 * s, y0 + 0.43 * s);
        var vw = (f.x1 - f.x0) / 3.2 * 2.8;
        rrect(g, 0.3 * s, y0 + 0.6 * s, Math.min(3.2, vw) * s, 0.17 * s, 0.085 * s);
        g.fillStyle = val; g.fill();
        // a small mark at the right: read
        g.strokeStyle = rim; g.lineWidth = 0.04 * s; g.lineCap = 'round';
        g.beginPath(); g.moveTo(3.3 * s, y0 + 0.36 * s); g.lineTo(3.42 * s, y0 + 0.48 * s); g.lineTo(3.62 * s, y0 + 0.26 * s); g.stroke();
      }
    })();
    var texC = texOf(cardCv);

    // the name tag the first invoice gets: a proposed file name on a small label (example data)
    var TAG_W = 4.6, TAG_H = 0.62, TPX = high ? 1024 : 512, TPY = Math.round(TPX * TAG_H / TAG_W);
    var tagCv = canvas(TPX, TPY);
    (function drawTag() {
      var g = tagCv.getContext('2d'), s = TPX / TAG_W;
      g.fillStyle = '#000'; g.fillRect(0, 0, TPX, TPY);
      rrect(g, 0.05 * s, 0.05 * s, TPX - 0.1 * s, TPY - 0.1 * s, 0.2 * s);
      g.fillStyle = 'rgba(180,160,255,0.10)'; g.fill();
      g.lineWidth = 0.03 * s; g.strokeStyle = '#cdbdff'; g.stroke();
      // a small file mark at the left
      g.strokeStyle = '#cdbdff'; g.lineWidth = 0.03 * s; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0.22 * s, 0.14 * s); g.lineTo(0.42 * s, 0.14 * s); g.lineTo(0.52 * s, 0.24 * s);
      g.lineTo(0.52 * s, 0.48 * s); g.lineTo(0.22 * s, 0.48 * s); g.closePath(); g.stroke();
      g.fillStyle = '#f1ecff'; g.font = '600 ' + Math.round(0.25 * s) + 'px ' + FONT; g.textBaseline = 'middle';
      g.fillText('2026-03_invoice_example.pdf', 0.68 * s, TPY / 2 + 0.01 * s);
      g.textBaseline = 'alphabetic';
    })();
    var texT = texOf(tagCv);

    // ================================================================ solids
    var solids = new THREE.Group();
    var SCREEN_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    var FS_END = '\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}';
    var DITHER = '  vec2 fc = floor(gl_FragCoord.xy);\n  float dith = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);\n  if (dith > clamp(uFade * 2.5, 0.0, 1.0)) discard;\n';
    var PAPER_FS = [
      'uniform sampler2D uTex; uniform float uFade; uniform float uGain; uniform vec3 uMask;',
      'varying vec2 vUv;',
      'void main() {',
      DITHER,
      '  vec3 c = texture2D(uTex, vUv).rgb;',
      // the register shows its rows only once they have arrived; the rows still to come wait as faint ghosts
      '  if (uMask.y > 0.0) { float t = 1.0 - vUv.y; if (t > uMask.x) { float idx = floor((t - uMask.x) / uMask.y); c *= mix(0.12, 1.0, clamp(uMask.z - idx, 0.0, 1.0)); } }',
      '  gl_FragColor = vec4(c * uGain * uFade * uFade, 1.0);'].join('\n') + FS_END;
    var mats = [];
    function paperMat(tex, gain) {
      var m = new THREE.ShaderMaterial({
        uniforms: { uTex: { value: tex }, uFade: { value: 0 }, uGain: { value: gain }, uMask: { value: new THREE.Vector3(0, 0, 0) } },
        vertexShader: SCREEN_VS, fragmentShader: PAPER_FS, side: THREE.DoubleSide
      });
      mats.push(m);
      return m;
    }
    function paperMesh(fr, W, H, mat, back) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
      m.matrixAutoUpdate = false;
      m.matrix.copy(frameMatrix(fr, 0.5, 0.5, -back, W, H));
      solids.add(m);
      return m;
    }
    var matA = paperMat(texA, 1.0), matB = paperMat(texB, 1.0), matIA = paperMat(texI, 1.0), matIB = paperMat(texI, 0.9);
    var meshA = paperMesh(A_HOME, AW, AH, matA, 0.07);
    var meshB = paperMesh(B_HOME, AW, AH, matB, 0.07);

    // the invoices' paper moves with them
    var meshIA = paperMesh(IA, IW, IH, matIA, 0.06);
    var meshIB = paperMesh(IB, IW, IH, matIB, 0.06);
    var baseIA = meshIA.matrix.clone(), baseIB = meshIB.matrix.clone();
    // the register's screen
    var matR = paperMat(texR, 1.0);
    matR.uniforms.uMask.value.set(REG.head / (REG.y1 - REG.y0), ROWH / (REG.y1 - REG.y0), 0);
    var meshR = new THREE.Mesh(new THREE.PlaneGeometry(REG.x1 - REG.x0, REG.y1 - REG.y0), matR);
    meshR.position.set((REG.x0 + REG.x1) / 2, (REG.y0 + REG.y1) / 2, REG.z);
    solids.add(meshR);

    // ================================================================ lights
    var lights = new THREE.Group();
    var lmats = [];
    function lightMat(uniforms, vs, body) {
      var m = new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: vs, fragmentShader: body + FS_END,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      lmats.push(m);
      return m;
    }
    function addLight(geo, mat) {
      var m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      lights.add(m);
      return m;
    }

    // ---------------- the reading line: a bright thin line with the light of what it has read above it
    var readMat = lightMat({ uAmt: { value: 0 } }, SCREEN_VS, [
      'uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  float x = abs(vUv.x - 0.5) * 2.0, ends = 1.0 - smoothstep(0.9, 1.0, x);',
      '  float d = (vUv.y - 0.2) * 2.2;',
      '  float core = exp(-d * d * 900.0) * 1.8 + exp(-d * d * 40.0) * 0.18;',
      '  float wash = smoothstep(0.2, 0.26, vUv.y) * (1.0 - smoothstep(0.26, 1.0, vUv.y)) * 0.08;',
      '  vec3 c = (vec3(0.93, 0.9, 1.0) * core + vec3(0.62, 0.45, 1.0) * (wash + exp(-d * d * 40.0) * 0.12)) * ends * uAmt;',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    var READ_H = 2.2;
    var readMesh = addLight(new THREE.PlaneGeometry(AW + 1.0, READ_H), readMat);
    readMesh.matrixAutoUpdate = false;
    var readBase = frameMatrix(A_HOME, 0.5, 0, 0.2, AW, AH);

    // ---------------- the field cards
    var CARD_COL = { s: (AW + 1.0 + CW / 2) / AW, t0: 1.3, step: 1.34, w: 1.1 };
    var cardFrom = [], cardTo = [], cardP = [0, 0, 0, 0, 0], cardU = [];
    var READ_Y0 = 0.35, READ_Y1 = 9.0;
    function readY(u) { return READ_Y0 + (READ_Y1 - READ_Y0) * cl((u - TL.read0) / (TL.read1 - TL.read0)); }
    (function cards() {
      for (var i = 0; i < FIELDS.length; i++) {
        var f = FIELDS[i];
        var p = atN(A_HOME, ((f.x0 + f.x1) / 2) / AW, f.y / AH, 0.15);
        cardFrom.push(new THREE.Vector3(p[0], p[1], p[2]));
        p = atN(A_HOME, CARD_COL.s, (CARD_COL.t0 + i * CARD_COL.step) / AH, CARD_COL.w);
        cardTo.push(new THREE.Vector3(p[0], p[1], p[2]));
        cardU.push(TL.read0 + (TL.read1 - TL.read0) * (f.y - READ_Y0) / (READ_Y1 - READ_Y0));
      }
    })();
    var axA = new THREE.Vector3(A_HOME[3], A_HOME[4], A_HOME[5]).normalize();
    var ayA = new THREE.Vector3(-A_HOME[6], -A_HOME[7], -A_HOME[8]).normalize();
    var anA = new THREE.Vector3(A_HOME[9], A_HOME[10], A_HOME[11]);
    var cardGeo = (function () {
      var P = [], UV = [], CI = [], IDX = [];
      for (var i = 0; i < FIELDS.length; i++) {
        var v0 = i * 4, t0 = 1 - (i + 1) / FIELDS.length, t1 = 1 - i / FIELDS.length;
        P.push(-CW / 2, -CH / 2, 0, CW / 2, -CH / 2, 0, CW / 2, CH / 2, 0, -CW / 2, CH / 2, 0);
        UV.push(0, t0, 1, t0, 1, t1, 0, t1);
        CI.push(i, i, i, i);
        IDX.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      gg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      gg.setAttribute('aI', new THREE.Float32BufferAttribute(CI, 1));
      gg.setIndex(IDX);
      return gg;
    })();
    var cardMat = lightMat({
      uTex: { value: texC }, uFrom: { value: cardFrom }, uTo: { value: cardTo }, uP: { value: cardP },
      uAx: { value: axA }, uAy: { value: ayA }, uAn: { value: anA }, uFade: { value: 0 }
    }, [
      'attribute float aI;',
      'uniform vec3 uFrom[5]; uniform vec3 uTo[5]; uniform float uP[5]; uniform vec3 uAx; uniform vec3 uAy; uniform vec3 uAn; uniform float uFade;',
      'varying vec2 vUv; varying float vA;',
      'void main() {',
      '  int i = int(aI + 0.5);',
      '  float p = clamp(uP[i], 0.0, 1.0);',
      '  float e = p * p * (3.0 - 2.0 * p);',
      // the card lifts off its line towards the reader, then settles into its place in the column
      '  vec3 c = mix(uFrom[i], uTo[i], e) + uAn * sin(3.14159 * e) * 1.4;',
      '  float sc = mix(0.45, 1.0, smoothstep(0.0, 0.7, p));',
      '  vec3 w = c + (uAx * position.x + uAy * position.y) * sc;',
      '  vUv = uv; vA = smoothstep(0.0, 0.1, p) * uFade * (1.0 + 0.6 * sin(3.14159 * e));',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);',
      '}'].join('\n'), [
      'uniform sampler2D uTex; varying vec2 vUv; varying float vA;',
      'void main() {',
      '  vec3 c = texture2D(uTex, vUv).rgb * 1.25 * vA;',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    var cardMesh = addLight(cardGeo, cardMat);

    // ---------------- the names: a thin violet outline round each line once it is found, then, once its points
    // have left, a faint dotted outline round the empty place (the sixth is the row's own line, amber while the
    // row rests on it)
    var foundG = [0, 0, 0, 0, 0, 0], gapG = [0, 0, 0, 0, 0, 0];
    var GLOWS = FOUND.concat([[B_ROW.x0, B_ROW.x1, B_ROW.y]]);
    var foundGeo = (function () {
      var P = [], Q2 = [], HF = [], II = [], IDX = [];
      var ax = [B_HOME[3] / AW, B_HOME[4] / AW, B_HOME[5] / AW], ay = [-B_HOME[6] / AH, -B_HOME[7] / AH, -B_HOME[8] / AH];
      for (var i = 0; i < GLOWS.length; i++) {
        var hw = (GLOWS[i][1] - GLOWS[i][0]) / 2 + 0.55, hh = 0.6;
        var c = atN(B_HOME, (GLOWS[i][0] + GLOWS[i][1]) / 2 / AW, GLOWS[i][2] / AH, 0.1);
        var cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (var k = 0; k < 4; k++) {
          P.push(c[0] + ax[0] * cs[k][0] * hw + ay[0] * cs[k][1] * hh, c[1] + ax[1] * cs[k][0] * hw + ay[1] * cs[k][1] * hh, c[2] + ax[2] * cs[k][0] * hw + ay[2] * cs[k][1] * hh);
          Q2.push(cs[k][0] * hw, cs[k][1] * hh); HF.push((GLOWS[i][1] - GLOWS[i][0]) / 2 + (i === 5 ? 0.06 : 0.16), i === 5 ? 0.02 : 0.17); II.push(i);
        }
        var v0 = i * 4;
        IDX.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      gg.setAttribute('aQ', new THREE.Float32BufferAttribute(Q2, 2));
      gg.setAttribute('aH', new THREE.Float32BufferAttribute(HF, 2));
      gg.setAttribute('aI', new THREE.Float32BufferAttribute(II, 1));
      gg.setIndex(IDX);
      return gg;
    })();
    var foundMat = lightMat({ uG: { value: foundG }, uGap: { value: gapG } }, [
      'attribute vec2 aQ; attribute vec2 aH; attribute float aI;',
      'uniform float uG[6]; uniform float uGap[6];',
      'varying vec2 vQ; varying vec2 vH; varying float vG; varying float vGap; varying float vRow;',
      'void main() {',
      '  int i = int(aI + 0.5);',
      '  vQ = aQ; vH = aH; vG = uG[i]; vGap = uGap[i]; vRow = step(4.5, aI);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'].join('\n'), [
      'varying vec2 vQ; varying vec2 vH; varying float vG; varying float vGap; varying float vRow;',
      'void main() {',
      '  vec2 q = abs(vQ) - vH;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);',
      // found: a thin outline with a little light round it, nothing filled in
      '  float line = exp(-sd * sd * 2500.0);',
      '  float g = line * 1.1 + exp(-abs(sd) * 14.0) * 0.12;',
      // gone: dots along the same outline
      '  float along = q.x > q.y ? vQ.y : vQ.x;',
      '  float dots = 1.0 - smoothstep(0.1, 0.2, abs(fract(along * 4.0) - 0.5));',
      '  float gp = line * dots * 0.55;',
      // the row's line: a thin amber core with a short glow, so it reads as a line on the page and not as a bar
      '  float gr = exp(-max(sd, 0.0) * 34.0) * 0.45 + (sd < 0.0 ? 1.1 : 0.0);',
      '  vec3 c = mix(vec3(0.66, 0.48, 1.0) * g * vG + vec3(0.8, 0.76, 0.95) * gp * vGap, vec3(0.89, 0.40, 0.045) * gr * 1.4 * vG, vRow);',
      '  gl_FragColor = vec4(c, 1.0);'].join('\n'));
    var foundMesh = addLight(foundGeo, foundMat);

    // ---------------- the gate's lights: a lamp above each ring, and a glow along each ring as it checks
    var markOn = [0, 0, 0], markFail = [0, 0, 0], ribGlow = [0, 0, 0];
    var gateGeo = (function () {
      var P = [], Q2 = [], TT = [], II = [], IDX = [], v = 0;
      for (var i = 0; i < 3; i++) {
        // the lamp: a disc facing the viewer above the front of the ring
        var cx = RIB_X[i], cy = GATE.h + 1.0, cz = GATE.z1 + 0.08, r = 0.55;
        P.push(cx - r, cy - r, cz, cx + r, cy - r, cz, cx + r, cy + r, cz, cx - r, cy + r, cz);
        Q2.push(-1, -1, 1, -1, 1, 1, -1, 1); TT.push(0, 0, 0, 0); II.push(i, i, i, i);
        IDX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
        // the ring's glow: a quad across the ring, in its own plane
        var z0 = GATE.z0 - 0.8, z1 = GATE.z1 + 0.8, y1 = GATE.h + 0.8;
        P.push(cx, 0.02, z0, cx, 0.02, z1, cx, y1, z1, cx, y1, z0);
        Q2.push(z0 - IZ, 0.02, z1 - IZ, 0.02, z1 - IZ, y1, z0 - IZ, y1); TT.push(1, 1, 1, 1); II.push(i, i, i, i);
        IDX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      gg.setAttribute('aQ', new THREE.Float32BufferAttribute(Q2, 2));
      gg.setAttribute('aT', new THREE.Float32BufferAttribute(TT, 1));
      gg.setAttribute('aI', new THREE.Float32BufferAttribute(II, 1));
      gg.setIndex(IDX);
      return gg;
    })();
    var gateMat = lightMat({ uOn: { value: markOn }, uFail: { value: markFail }, uRib: { value: ribGlow }, uAmt: { value: 0 } }, [
      'attribute vec2 aQ; attribute float aT; attribute float aI;',
      'uniform float uOn[3]; uniform float uFail[3]; uniform float uRib[3];',
      'varying vec2 vQ; varying float vT; varying float vOn; varying float vFail; varying float vRib;',
      'void main() {',
      '  int i = int(aI + 0.5);',
      '  vQ = aQ; vT = aT; vOn = uOn[i]; vFail = uFail[i]; vRib = uRib[i];',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'].join('\n'), [
      'uniform float uAmt;',
      'varying vec2 vQ; varying float vT; varying float vOn; varying float vFail; varying float vRib;',
      'float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }',
      'void main() {',
      '  vec3 c = vec3(0.0);',
      '  if (vT < 0.5) {',
      '    float r = length(vQ);',
      '    float rq = (r - 0.78) * 14.0; float ring = exp(-rq * rq);',
      '    float fill = (1.0 - smoothstep(0.7, 0.8, r)) * vOn;',
      '    float tick = min(seg(vQ, vec2(-0.38, 0.0), vec2(-0.1, -0.3)), seg(vQ, vec2(-0.1, -0.3), vec2(0.42, 0.32)));',
      '    float tk = (1.0 - smoothstep(0.06, 0.1, tick)) * vOn;',
      '    float halo = exp(-r * r * 1.6) * vOn * 0.5;',
      '    vec3 cool = vec3(0.88, 0.9, 1.0), neon = vec3(0.62, 0.42, 1.0);',
      '    c = cool * (ring * (0.35 + 0.9 * vOn) + fill * 0.32 + halo) + vec3(1.0) * tk * 1.6;',
      '    c += neon * (ring * 1.6 + exp(-r * r * 1.2) * 0.25) * vFail;',
      '    c *= 1.0 - smoothstep(0.92, 1.0, r) * 0.0;',
      '    c *= step(r, 1.0);',
      '  } else {',
      // the ring's centre line: two posts and a top beam, open at the floor
      '    float hz = 2.9, hy = 8.3;',
      '    float d = min(min(abs(abs(vQ.x) - hz) + max(vQ.y - hy, 0.0), abs(vQ.y - hy) + max(abs(vQ.x) - hz, 0.0)), 9.0);',
      '    float g = exp(-d * d * 6.0) * 0.6 + exp(-d * 1.4) * 0.07;',
      '    c = vec3(0.85, 0.88, 1.0) * g * vRib;',
      '  }',
      '  gl_FragColor = vec4(c * uAmt * 0.65, 1.0);'].join('\n'));
    var gateMesh = addLight(gateGeo, gateMat);

    // ---------------- the values read off the first invoice: small bars that lift off it for a moment
    // (page coordinates on the invoice: x0, x1, y down from its top)
    var VALS = [[0.62 * IW, 0.86 * IW, 0.06 * IH], [0.62 * IW, 0.84 * IW, 0.088 * IH], [0.08 * IW, 0.34 * IW, 0.3 * IH], [0.64 * IW, 0.92 * IW, 0.78 * IH]];
    var valP = [0, 0, 0, 0];
    var valGeo = (function () {
      var P = [], Q2 = [], HF = [], II = [], IDX = [];
      for (var i = 0; i < VALS.length; i++) {
        var c = atN(IA, (VALS[i][0] + VALS[i][1]) / 2 / IW, VALS[i][2] / IH, 0.08);
        var hw = (VALS[i][1] - VALS[i][0]) / 2 + 0.35, hh = 0.35;
        var cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (var k = 0; k < 4; k++) {
          P.push(c[0] + cs[k][0] * hw, c[1] + cs[k][1] * hh, c[2]);
          Q2.push(cs[k][0] * hw, cs[k][1] * hh); HF.push((VALS[i][1] - VALS[i][0]) / 2, 0.06); II.push(i);
        }
        var v0 = i * 4;
        IDX.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      gg.setAttribute('aQ', new THREE.Float32BufferAttribute(Q2, 2));
      gg.setAttribute('aH', new THREE.Float32BufferAttribute(HF, 2));
      gg.setAttribute('aI', new THREE.Float32BufferAttribute(II, 1));
      gg.setIndex(IDX);
      return gg;
    })();
    var valMat = lightMat({ uP: { value: valP }, uAmt: { value: 0 } }, [
      'attribute vec2 aQ; attribute vec2 aH; attribute float aI;',
      'uniform float uP[4]; uniform float uAmt;',
      'varying vec2 vQ; varying vec2 vH; varying float vA;',
      'void main() {',
      '  float p = clamp(uP[int(aI + 0.5)], 0.0, 1.0);',
      '  float b = sin(3.14159 * p);',
      // up and out towards the reader, then back down onto its line
      '  vec3 w = position + vec3(0.0, 0.35, 1.1) * b;',
      '  vQ = aQ; vH = aH; vA = b * uAmt;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);',
      '  if (vA < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
      '}'].join('\n'), [
      'varying vec2 vQ; varying vec2 vH; varying float vA;',
      'void main() {',
      '  vec2 q = abs(vQ) - vH;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);',
      '  float g = (sd < 0.0 ? 0.9 : 0.0) + exp(-max(sd, 0.0) * 10.0) * 0.3 + exp(-(sd + 0.06) * (sd + 0.06) * 3000.0) * 0.6;',
      '  gl_FragColor = vec4(vec3(0.84, 0.8, 1.0) * g * vA, 1.0);'].join('\n'));
    var valMesh = addLight(valGeo, valMat);
    valMesh.matrixAutoUpdate = false;

    // ---------------- the name tag: it slides onto the first invoice's top edge as the invoice leaves the gate
    var tagMat = lightMat({ uTex: { value: texT }, uAmt: { value: 0 } }, SCREEN_VS, [
      'uniform sampler2D uTex; uniform float uAmt; varying vec2 vUv;',
      'void main() {',
      '  gl_FragColor = vec4(texture2D(uTex, vUv).rgb * uAmt, 1.0);'].join('\n'));
    var tagMesh = addLight(new THREE.PlaneGeometry(TAG_W, TAG_H), tagMat);
    tagMesh.matrixAutoUpdate = false;
    var TAG_HOME = [XA0, IY + IH + 0.5, IZ + 0.1], MTag = new THREE.Matrix4();

    // ---------------- the turned-aside invoice: a violet edge that lights once it fails and stays faint
    var rejMat = lightMat({ uAmt: { value: 0 }, uSize: { value: new THREE.Vector2(IW + 1.2, IH + 1.2) }, uHalf: { value: new THREE.Vector2(IW / 2, IH / 2) } }, SCREEN_VS, [
      'uniform float uAmt; uniform vec2 uSize; uniform vec2 uHalf; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * uSize;',
      '  vec2 q = abs(p) - uHalf;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);',
      '  float g = exp(-sd * sd * 160.0) * 0.9 + exp(-abs(sd) * 4.0) * 0.12;',
      '  gl_FragColor = vec4(vec3(0.62, 0.42, 1.0) * g * uAmt, 1.0);'].join('\n'));
    var rejMesh = addLight(new THREE.PlaneGeometry(IW + 1.2, IH + 1.2), rejMat);
    rejMesh.matrixAutoUpdate = false;
    var rejBase = frameMatrix(IB, 0.5, 0.5, 0.05, IW, IH);

    // ---------------- the box: its glass, lit along its edges
    var glassGeo = (function () {
      var P = [], F = [], D = [], N = [], IDX = [], v = 0;
      function face(o, a, b, la, lb) {
        var cs = [[0, 0], [1, 0], [1, 1], [0, 1]];
        // the face's normal, so a face seen exactly edge-on can be left out
        var nx = a[1] * b[2] - a[2] * b[1], ny = a[2] * b[0] - a[0] * b[2], nz = a[0] * b[1] - a[1] * b[0];
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
        for (var k = 0; k < 4; k++) {
          P.push(o[0] + a[0] * cs[k][0] + b[0] * cs[k][1], o[1] + a[1] * cs[k][0] + b[1] * cs[k][1], o[2] + a[2] * cs[k][0] + b[2] * cs[k][1]);
          F.push(cs[k][0] * la, cs[k][1] * lb); D.push(la, lb); N.push(nx / nl, ny / nl, nz / nl);
        }
        IDX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
      }
      var W = BOX.x1 - BOX.x0, Dp = BOX.z1 - BOX.z0, Hh = BOX.h;
      face([BOX.x0, 0, BOX.z1], [W, 0, 0], [0, Hh, 0], W, Hh);
      face([BOX.x0, 0, BOX.z0], [W, 0, 0], [0, Hh, 0], W, Hh);
      face([BOX.x0, 0, BOX.z0], [0, 0, Dp], [0, Hh, 0], Dp, Hh);
      face([BOX.x1, 0, BOX.z0], [0, 0, Dp], [0, Hh, 0], Dp, Hh);
      face([BOX.x0, Hh, BOX.z0], [W, 0, 0], [0, 0, Dp], W, Dp);
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      gg.setAttribute('aF', new THREE.Float32BufferAttribute(F, 2));
      gg.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2));
      gg.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3));
      gg.setIndex(IDX);
      return gg;
    })();
    var glassMat = lightMat({ uAmt: { value: 0 } }, [
      'attribute vec2 aF; attribute vec2 aD; attribute vec3 aN;',
      'varying vec2 vF; varying vec2 vD; varying vec3 vP; varying float vSee;',
      'void main() {',
      '  vF = aF; vD = aD; vP = position;',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  float f = abs(dot(normalize(mat3(modelMatrix) * aN), normalize(cameraPosition - wp.xyz)));',
      '  vSee = smoothstep(0.02, 0.1, f);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      // a face seen edge-on is not drawn at all: a sliver of it would carry broken values
      '  if (f < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
      '}'].join('\n'), [
      'uniform float uAmt;',
      'varying vec2 vF; varying vec2 vD; varying vec3 vP; varying float vSee;',
      'void main() {',
      '  float e = clamp(min(min(vF.x, vD.x - vF.x), min(vF.y, vD.y - vF.y)), 0.0, 100.0);',
      '  float edge = exp(-e * 2.5) * 0.032 + exp(-e * 16.0) * 0.065;',
      '  float fill = 0.004 + 0.005 * (vF.y / max(vD.y, 1.0));',
      '  vec3 c = vec3(0.8, 0.78, 1.0) * edge + vec3(0.62, 0.5, 0.95) * fill;',
      '  gl_FragColor = vec4(c * uAmt * vSee, 1.0);'].join('\n'));
    var glassMesh = addLight(glassGeo, glassMat);

    // ---------------- the boundary on the desk round the box: a calm closed line that breathes very slowly
    var BM = 1.6;
    var bndW = (BOX.x1 - BOX.x0) + 2 * BM + 3, bndD = (BOX.z1 - BOX.z0) + 2 * BM + 3;
    var bndMat = lightMat({ uAmt: { value: 0 }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2(bndW, bndD) },
      uHalf: { value: new THREE.Vector2((BOX.x1 - BOX.x0) / 2 + BM, (BOX.z1 - BOX.z0) / 2 + BM) } }, SCREEN_VS, [
      'uniform float uAmt; uniform float uTime; uniform vec2 uSize; uniform vec2 uHalf; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * uSize;',
      '  float rad = 1.2;',
      '  vec2 q = abs(p) - uHalf + rad;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;',
      '  float line = exp(-sd * sd * 70.0) * 0.4 + exp(-abs(sd) * 1.6) * 0.03;',
      '  float breathe = 0.85 + 0.15 * sin(uTime * 0.5);',
      '  float inside = (1.0 - smoothstep(-0.2, 0.2, sd)) * 0.018;',
      '  gl_FragColor = vec4((vec3(0.84, 0.8, 1.0) * line * breathe + vec3(0.6, 0.48, 0.95) * inside) * uAmt, 1.0);'].join('\n'));
    var bndMesh = addLight(new THREE.PlaneGeometry(bndW, bndD), bndMat);
    bndMesh.rotation.x = -PI / 2;
    bndMesh.position.set((BOX.x0 + BOX.x1) / 2, 0.04, (BOX.z0 + BOX.z1) / 2);

    // ---------------- the core: a small turning sphere of light with two rings, and its glow
    var coreGeo = (function () {
      var C = [], K = [], D = [], IDX = [], v = 0;
      function part(x, y, z, type, sz, br) {
        var cs = [-1, -1, 1, -1, 1, 1, -1, 1];
        for (var k = 0; k < 4; k++) { C.push(x, y, z); K.push(cs[k * 2], cs[k * 2 + 1]); D.push(type, sz, br, 0); }
        IDX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
      }
      part(0, 0, 0, 3, 6.5, 1);
      var m = high ? 1300 : 500, i;
      for (i = 0; i < m; i++) {
        var yy = 1 - 2 * (i + 0.5) / m, rr = Math.sqrt(1 - yy * yy), ph = i * 2.39996;
        var rad = 1.6 + 0.08 * R();
        // meridian bands, so the turning shows
        var band = Math.abs(Math.sin(ph * 0.5 + yy * 2.0)) > 0.75 ? 1.4 : 0.7;
        part(Math.cos(ph) * rr * rad, yy * rad, Math.sin(ph) * rr * rad, 0, 0.06, band);
      }
      for (var ring = 1; ring <= 2; ring++) {
        var mr = high ? 420 : 180, rad2 = ring === 1 ? 2.6 : 3.2;
        for (i = 0; i < mr; i++) { var a = (i + R() * 0.5) / mr * 2 * PI; part(Math.cos(a) * rad2, 0, Math.sin(a) * rad2, ring, 0.045, 0.9); }
      }
      var mi = high ? 160 : 60;
      for (i = 0; i < mi; i++) {
        var u1 = R() * 2 - 1, ph2 = R() * 2 * PI, rr2 = Math.sqrt(1 - u1 * u1), rad3 = 0.95 * Math.cbrt(R());
        part(Math.cos(ph2) * rr2 * rad3, u1 * rad3, Math.sin(ph2) * rr2 * rad3, 0, 0.07, 1.6);
      }
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(C, 3));
      gg.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2));
      gg.setAttribute('aD', new THREE.Float32BufferAttribute(D, 4));
      gg.setIndex(IDX);
      return gg;
    })();
    var coreMat = lightMat({ uRot: { value: 0 }, uAmt: { value: 0 }, uPulse: { value: 0 }, uC: { value: new THREE.Vector3(CORE[0], CORE[1], CORE[2]) } }, [
      'attribute vec2 aK; attribute vec4 aD;',
      'uniform float uRot; uniform float uAmt; uniform float uPulse; uniform vec3 uC;',
      'varying vec2 vK; varying float vI; varying float vT;',
      'vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }',
      'vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }',
      'vec3 rotZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }',
      'void main() {',
      '  vec3 p = position; float t = aD.x;',
      '  if (t < 0.5) p = rotZ(rotY(p, uRot), 0.3);',
      '  else if (t < 1.5) p = rotZ(rotX(rotY(p, -uRot * 1.7), 0.5), 0.2);',
      '  else if (t < 2.5) p = rotZ(rotX(rotY(p, uRot * 1.3), -0.6), -0.25);',
      '  float s = aD.y * (t > 2.5 ? (1.0 + 0.35 * uPulse) : 1.0);',
      '  vec4 mv = modelViewMatrix * vec4(uC + p, 1.0);',
      '  mv.xy += aK * s;',
      '  vK = aK; vT = t; vI = aD.z * uAmt * (1.0 + 0.9 * uPulse);',
      '  gl_Position = projectionMatrix * mv;',
      '}'].join('\n'), [
      'varying vec2 vK; varying float vI; varying float vT;',
      'void main() {',
      '  float r2 = dot(vK, vK);',
      '  if (r2 > 1.0) discard;',
      '  vec3 c;',
      '  if (vT > 2.5) c = vec3(0.66, 0.5, 1.0) * (exp(-r2 * 7.0) * 0.2 + exp(-r2 * 40.0) * 0.3) * (1.0 - r2);',
      '  else if (vT > 0.5) c = vec3(0.7, 0.56, 1.0) * exp(-r2 * 3.5) * 0.9;',
      '  else c = vec3(0.88, 0.82, 1.0) * exp(-r2 * 3.5) * 0.75;',
      '  gl_FragColor = vec4(c * vI, 1.0);'].join('\n'));
    var coreMesh = addLight(coreGeo, coreMat);

    // ---------------- the register's newest line: an amber light laid over it once the row has landed
    var RL_W = REG.x1 - REG.x0 - 0.4, RL_H = 0.7;
    var regLineMat = lightMat({ uAmt: { value: 0 }, uHalf: { value: new THREE.Vector2(RL_W / 2 - 0.3, 0.06) },
      uSize: { value: new THREE.Vector2(RL_W, RL_H) } }, SCREEN_VS, [
      'uniform float uAmt; uniform vec2 uHalf; uniform vec2 uSize; varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * uSize;',
      '  vec2 q = abs(p) - uHalf;',
      '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);',
      '  float g = exp(-max(sd, 0.0) * 7.0) * 0.55 + (sd < 0.0 ? 0.9 : 0.0);',
      '  gl_FragColor = vec4(vec3(0.89, 0.40, 0.045) * g * uAmt, 1.0);'].join('\n'));
    var regLine = addLight(new THREE.PlaneGeometry(RL_W, RL_H), regLineMat);
    regLine.position.set((REG.x0 + REG.x1) / 2, rowY(NR - 1), REG.z + 0.2);

    // ================================================================ the story, worked out from u
    var MA = new THREE.Matrix4(), MB = new THREE.Matrix4(), MIA = new THREE.Matrix4(), MIB = new THREE.Matrix4();
    var Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Mt2 = new THREE.Matrix4(), Mg = new THREE.Matrix4();
    var V = new THREE.Vector3();
    var axisA = new THREE.Vector3(0.6, 0.1, 0.8).normalize(), axisB = new THREE.Vector3(-0.8, 0.15, 0.5).normalize();
    function centreOf(f) { return [f[0] + 0.5 * (f[3] + f[6]), f[1] + 0.5 * (f[4] + f[7]), f[2] + 0.5 * (f[5] + f[8])]; }
    var CA = centreOf(A_ALT), CB = centreOf(B_ALT);
    // a hero page drifts down with the others: it starts high, tilted, and rocks a little on the way
    function fallMatrix(M, C, axis, ox, oy, oz, ang, x) {
      var k = 1 - x;
      Mt.makeTranslation(-C[0], -C[1], -C[2]);
      Mr.makeRotationAxis(axis, ang * k + 0.28 * Math.sin(x * 8.5) * k);
      Mt2.makeTranslation(C[0] + ox * k, C[1] + oy * (1 - x * x), C[2] + oz * k);
      M.multiplyMatrices(Mt2, Mr).multiply(Mt);
      return M;
    }
    // where a point is between its two places, worked out the same way as on the graphics card
    function blendAt(h, a, v, soft, d, out) {
      var st = d * (1 - soft), c = cl((v - st) / soft);
      var ch = c * c * (3 - 2 * c), dx = h[0] - a[0], dy = h[1] - a[1], dz = h[2] - a[2];
      var cv = dy < 0 ? c * c : 1 - (1 - c) * (1 - c);
      out[0] = a[0] + dx * ch;
      out[1] = a[1] + dy * cv + Math.sin(c * PI) * Math.min(0.1 * Math.sqrt(dx * dx + dz * dz), 2.5);
      out[2] = a[2] + dz * ch;
      return out;
    }
    function bez(a, b, c, d, t, out) {
      var s = 1 - t, w0 = s * s * s, w1 = 3 * s * s * t, w2 = 3 * s * t * t, w3 = t * t * t;
      for (var i = 0; i < 3; i++) out[i] = w0 * a[i] + w1 * b[i] + w2 * c[i] + w3 * d[i];
      return out;
    }
    // a value along a list of keys [u, x, u, x, ...], easing between each pair
    function track(u, keys) {
      if (u <= keys[0]) return keys[1];
      for (var i = 0; i < keys.length - 2; i += 2) {
        if (u <= keys[i + 2]) return keys[i + 1] + (keys[i + 3] - keys[i + 1]) * sm((u - keys[i]) / (keys[i + 2] - keys[i]));
      }
      return keys[keys.length - 1];
    }
    var KEYS_A = [0.525, XA0, 0.556, 8.0, 0.595, 14.2, 0.615, 14.2, 0.655, 18.6];
    var KEYS_B = [0.548, XB0, 0.592, 3.9, 0.622, 8.0, 0.654, 14.2];
    var TURN0 = 0.656, TURN1 = 0.705;
    var SIDE = [[14.2, IZ], [18.0, IZ], [20.2, -16.5]];
    function invA(u) { return track(u, KEYS_A); }
    // the second invoice: along the rail, then on the side rail, turning as it goes
    var bState = { x: 0, z: 0, yaw: 0 };
    function invB(u) {
      var x = track(u, KEYS_B), t = sm((u - TURN0) / (TURN1 - TURN0));
      if (t <= 0) { bState.x = x; bState.z = IZ; bState.yaw = 0; return bState; }
      var s = 1 - t;
      bState.x = s * s * SIDE[0][0] + 2 * s * t * SIDE[1][0] + t * t * SIDE[2][0];
      bState.z = s * s * SIDE[0][1] + 2 * s * t * SIDE[1][1] + t * t * SIDE[2][1];
      bState.yaw = 1.15 * t;
      return bState;
    }
    var CIB = centreOf(IB);
    function invBMatrix(M, st) {
      Mt.makeTranslation(-CIB[0], 0, -CIB[2]);
      Mr.makeRotationY(st.yaw);
      Mt2.makeTranslation(st.x, 0, st.z);
      M.multiplyMatrices(Mt2, Mr).multiply(Mt);
      return M;
    }

    // ---------------- the row's places
    var ROW_A_H = atN(A_HOME, (FIELDS[1].x1 + 0.3) / AW, FIELDS[1].y / AH, 0.2);
    var ROW_A_A = atN(A_ALT, (FIELDS[1].x1 + 0.3) / AW, FIELDS[1].y / AH, 0.2);
    var ROW_A_D = qd(0.14 * FIELDS[1].y / AH);
    var ROW_B = atN(B_HOME, (B_ROW.x1 + 0.3) / AW, B_ROW.y / AH, 0.2);
    var ROW_I = atN(IA, TOTAL.x / IW, TOTAL.y / IH, 0.2);
    var ROW_F = [REP.a[0], REP.a[1] + 0.3, REP.a[2] + 0.3];
    var u1 = cardU[1];
    var rp = [0, 0, 0], rq = [0, 0, 0], c1 = [0, 0, 0], c2 = [0, 0, 0];
    // where the number card's right end is at u
    function cardEnd(u, out) {
      var p = cl((u - u1) / TL.cardDur), e = p * p * (3 - 2 * p), lift = Math.sin(PI * e) * 1.4;
      var f = cardFrom[1], t = cardTo[1];
      var sc = 0.45 + 0.55 * sm(p / 0.7);
      out[0] = f.x + (t.x - f.x) * e + anA.x * lift + axA.x * (CW / 2 + 0.3) * sc;
      out[1] = f.y + (t.y - f.y) * e + anA.y * lift + axA.y * (CW / 2 + 0.3) * sc;
      out[2] = f.z + (t.z - f.z) * e + anA.z * lift + axA.z * (CW / 2 + 0.3) * sc;
      return out;
    }
    function hop(a, b, t, up, out) {
      // a short flight from a to b in an arc
      c1[0] = a[0] + (b[0] - a[0]) * 0.25; c1[1] = Math.max(a[1], b[1]) + up; c1[2] = a[2] + (b[2] - a[2]) * 0.25 + 1.5;
      c2[0] = a[0] + (b[0] - a[0]) * 0.75; c2[1] = Math.max(a[1], b[1]) + up; c2[2] = a[2] + (b[2] - a[2]) * 0.75 + 1.5;
      return bez(a, c1, c2, b, sm(t), out);
    }
    function rowAt(u, time, out) {
      var bob = 0.05 * Math.sin(time * 1.1);
      if (u < u1) {
        // on its sheet: falling with it, then lifted with it
        var vA = cl((u - TL.aLift0) / (TL.aLift1 - TL.aLift0));
        blendAt(ROW_A_H, ROW_A_A, vA, TL.liftSoft, ROW_A_D, rp);
        fallMatrix(MA, CA, axisA, 6, 15, 3, 1.0, cl((u - TL.aFall0) / (TL.aFall1 - TL.aFall0)));
        V.set(rp[0], rp[1], rp[2]).applyMatrix4(MA);
        out[0] = V.x; out[1] = V.y + bob; out[2] = V.z;
        return out;
      }
      if (u < TL.rowB0) { cardEnd(u, out); out[1] += bob; return out; }
      if (u < TL.rowB1) { cardEnd(TL.rowB0, rq); hop(rq, ROW_B, (u - TL.rowB0) / (TL.rowB1 - TL.rowB0), 2.5, out); return out; }
      if (u < TL.rowI0) { out[0] = ROW_B[0]; out[1] = ROW_B[1] + bob; out[2] = ROW_B[2]; return out; }
      if (u < TL.rowI1) { hop(ROW_B, ROW_I, (u - TL.rowI0) / (TL.rowI1 - TL.rowI0), 3.5, out); return out; }
      if (u < TL.rowF0) { out[0] = ROW_I[0] + invA(u) - XA0; out[1] = ROW_I[1] + bob; out[2] = ROW_I[2]; return out; }
      if (u < TL.rowF1) {
        rq[0] = ROW_I[0] + invA(TL.rowF0) - XA0; rq[1] = ROW_I[1]; rq[2] = ROW_I[2];
        hop(rq, ROW_F, (u - TL.rowF0) / (TL.rowF1 - TL.rowF0), 3, out);
        return out;
      }
      // in the folder, then with its document past the core into the register
      blendAt(REP.h, REP.a, cl((u - TL.rows0) / (TL.rows1 - TL.rows0)), TL.rowSoft, REP.d, out);
      var w = sm((u - TL.rowF1) / 0.01);
      out[0] = ROW_F[0] + (out[0] - ROW_F[0]) * w; out[1] = ROW_F[1] + (out[1] - ROW_F[1]) * w + bob; out[2] = ROW_F[2] + (out[2] - ROW_F[2]) * w;
      return out;
    }

    // ---------------- focus: the subject of each rest, and a smooth change between them
    var FOCI = [[-35, 2.5, 10], [-21.5, 6.5, 2], [-6, 6.5, -1.5], [11, 4.5, -9], [37, 6, -9]];
    var RU = [0.14, 0.30, 0.46, 0.62, 0.78];
    var FOC = [0, 0, 0];

    return {
      camera: rests,
      row: rowAt,
      anchors: {
        stack: [PILE.x + 1, 2.4, PILE.z],
        fields: atN(A_HOME, CARD_COL.s, (CARD_COL.t0 - 0.9) / AH, CARD_COL.w),
        redact: atN(B_HOME, 0.5, -0.05, 0.2),
        check: [RIB_X[0] - 0.3, GATE.h + 0.1, GATE.z1],
        register: [(REG.x0 + REG.x1) / 2, REG.y1 + 0.4, REG.z + 0.2],
        box: [(BOX.x0 + BOX.x1) / 2, BOX.h, BOX.z1]
      },
      solids: solids,
      lights: lights,
      update: function (u, time, api) {
        var i;
        var pr = api.presence;
        var vis = pr * (1 - sm((u - 0.8) / 0.05));
        var solidVis = pr * (1 - sm((u - 0.805) / 0.06));

        // 1: the sheets fall into the pile and the tray; once the page has been taken out, the pile is dust
        api.setBlend(G_PILE, cl((u - TL.fall0) / (TL.fall1 - TL.fall0)), TL.fallSoft);
        api.setFormed(G_PILE, 1 - 0.88 * win(u, 0.245, 0.3));

        // 2: the page that is read falls with them, then lifts and stands
        fallMatrix(MA, CA, axisA, 6, 15, 3, 1.0, cl((u - TL.aFall0) / (TL.aFall1 - TL.aFall0)));
        // once read, the page loosens into dust and drifts away, so the next page has the stage to itself
        var dA = win(u, 0.385, 0.5);
        if (dA > 0) { Mt2.makeTranslation(-20 * dA, -1.5 * dA, 15 * dA); MA.premultiply(Mt2); }
        api.setGroup(G_A, MA);
        api.setBlend(G_A, cl((u - TL.aLift0) / (TL.aLift1 - TL.aLift0)), TL.liftSoft);
        api.setFormed(G_A, 1 - 0.88 * win(u, 0.385, 0.42));
        var fadeA = solidVis * win(u, TL.aLift1 - 0.01, TL.aLift1 + 0.012) * (1 - win(u, 0.38, 0.41));
        matA.uniforms.uFade.value = fadeA;
        meshA.visible = fadeA > 0.002;
        // the reading line
        var ry = readY(u);
        var rAmt = vis * win(u, TL.read0 - 0.004, TL.read0 + 0.006) * (1 - win(u, TL.read1 - 0.006, TL.read1 + 0.004));
        readMat.uniforms.uAmt.value = rAmt;
        readMesh.visible = rAmt > 0.002;
        if (readMesh.visible) {
          readMesh.matrix.copy(readBase);
          // the core of the line sits a fifth of the way up the quad, so the quad's centre is a little higher
          var off = READ_H * 0.3, me = readMesh.matrix.elements;
          me[12] += A_HOME[6] / AH * ry + ayA.x * off;
          me[13] += A_HOME[7] / AH * ry + ayA.y * off;
          me[14] += A_HOME[8] / AH * ry + ayA.z * off;
        }
        // the cards
        for (i = 0; i < FIELDS.length; i++) cardP[i] = cl((u - cardU[i]) / TL.cardDur);
        var cAmt = vis * (1 - win(u, 0.385, 0.415));
        cardMat.uniforms.uFade.value = cAmt;
        cardMesh.visible = cAmt > 0.002 && u > cardU[0] - 0.002;

        // 3: the second page lifts and stands; its names are found, then lifted out one line after the other
        fallMatrix(MB, CB, axisB, -5, 12, 2, 0.9, cl((u - TL.bFall0) / (TL.bFall1 - TL.bFall0)));
        var dB = win(u, 0.5, 0.62);
        if (dB > 0) { Mt2.makeTranslation(-16 * dB, 0, -14 * dB); MB.premultiply(Mt2); }
        api.setGroup(G_B, MB);
        if (u < TL.out0) api.setBlend(G_B, cl((u - TL.bLift0) / (TL.bLift1 - TL.bLift0)), TL.liftSoft);
        // wound back slowly with a narrow band: the names let go in turn, the rest of the page stays
        else api.setBlend(G_B, Math.max(OUT_ST[4] - 0.02, 1 - (u - TL.out0) * OUT_K), TL.outSoft);
        // dim in the pile with the other sheets, crisp once it stands, dust once its names are gone
        var fB = 1 - 0.88 * win(u, 0.245, 0.3) * (1 - win(u, TL.bLift0, TL.bLift1));
        api.setFormed(G_B, Math.max(0.12, fB - 0.88 * win(u, 0.5, 0.55)));
        var fadeB = solidVis * win(u, TL.bLift1 - 0.01, TL.bLift1 + 0.012) * (1 - win(u, 0.5, 0.54));
        matB.uniforms.uFade.value = fadeB;
        meshB.visible = fadeB > 0.002;
        var anyGlow = 0;
        for (i = 0; i < FOUND.length; i++) {
          var o0 = TL.out0 + i * TL.outStep;
          foundG[i] = win(u, TL.found0 + i * TL.foundStep, TL.found0 + i * TL.foundStep + 0.008) * (1 - win(u, o0 + TL.outDur * 0.2, o0 + TL.outDur * 0.8)) * fadeB;
          gapG[i] = win(u, o0 + TL.outDur * 0.6, o0 + TL.outDur + 0.006) * fadeB;
          anyGlow += foundG[i] + gapG[i];
        }
        // the row's own line on this page is amber while the row rests on it
        foundG[5] = fadeB * win(u, TL.rowB1 - 0.01, TL.rowB1 + 0.004) * (1 - win(u, TL.rowI0, TL.rowI0 + 0.012));
        anyGlow += foundG[5];
        foundMesh.visible = anyGlow > 0.002;

        // 4: the invoices gather at the rail, run through the gate and are checked; after the row has left them
        // for the folder, the gate and the invoices go to dust
        var formI = win(u, TL.inv0, TL.inv1), gone = win(u, 0.69, 0.74), keep = 1 - 0.88 * gone;
        // they wait as dust spread over the desk and stream into shape: the gate first, then the invoices
        var formG = cl((u - (TL.inv0 - 0.025)) / (TL.inv1 - TL.inv0));
        api.setBlend(G_GATE, formG, 0.35); api.setFormed(G_GATE, (0.3 + 0.7 * sm(formG * 1.4)) * keep);
        api.setBlend(G_IA, cl((u - TL.inv0) / (TL.inv1 - TL.inv0)), 0.35); api.setFormed(G_IA, (0.3 + 0.7 * sm(formI * 1.4)) * keep);
        api.setBlend(G_IB, cl((u - TL.inv0) / (TL.inv1 - TL.inv0)), 0.35); api.setFormed(G_IB, (0.3 + 0.7 * sm(formI * 1.4)) * keep);
        var xa = invA(u);
        MIA.makeTranslation(xa - XA0, 0, 0);
        var stB = invB(u);
        invBMatrix(MIB, stB);
        // as dust, the gate and the invoices drift off to the left, out of the box's picture
        Mg.makeTranslation(-28 * gone, 0, -6 * gone);
        api.setGroup(G_GATE, Mg);
        if (gone > 0) { MIA.premultiply(Mg); MIB.premultiply(Mg); }
        api.setGroup(G_IA, MIA);
        api.setGroup(G_IB, MIB);
        var fadeI = solidVis * win(u, TL.inv0 + 0.04, TL.inv1 + 0.005) * (1 - win(u, 0.69, 0.73));
        matIA.uniforms.uFade.value = fadeI; matIB.uniforms.uFade.value = fadeI;
        meshIA.visible = meshIB.visible = fadeI > 0.002;
        meshIA.matrix.multiplyMatrices(MIA, baseIA);
        meshIB.matrix.multiplyMatrices(MIB, baseIB);
        // the marks: for the first invoice all three light as it passes each ring; for the second the third stays dark
        var xb = KEYS_B.length ? track(u, KEYS_B) : 0;
        var aOut = 1 - win(u, 0.616, 0.624);
        for (i = 0; i < 3; i++) {
          var pa = sm((xa - RIB_X[i] + 0.4) / 0.8) * aOut;
          var pb = u > 0.622 && i < 2 ? sm((xb - RIB_X[i] + 0.4) / 0.8) : 0;
          markOn[i] = Math.max(pa, pb);
          markFail[i] = i === 2 ? sm((xb - RIB_X[2] + 0.4) / 0.8) * (u > 0.622 ? 1 : 0) * (0.55 + 0.45 * (1 - win(u, 0.652, 0.68))) : 0;
          // a ring glows while an invoice is inside it
          var inA = Math.exp(-Math.pow((xa - RIB_X[i]) / 1.0, 2)), inB = Math.exp(-Math.pow((xb - RIB_X[i]) / 1.0, 2)) * (u > 0.6 ? 1 : 0);
          ribGlow[i] = Math.max(inA, inB);
        }
        var gAmt = vis * win(u, TL.inv0, TL.inv1) * (1 - gone);
        gateMat.uniforms.uAmt.value = gAmt;
        gateMesh.visible = gAmt > 0.002;
        // the values read off the first invoice lift off it, one after the other, while it passes the rings
        var anyV = 0;
        for (i = 0; i < VALS.length; i++) { valP[i] = cl((xa - (8.4 + i * 1.0)) / 2.2); anyV += valP[i] * (1 - valP[i]); }
        valMat.uniforms.uAmt.value = vis;
        valMesh.matrix.copy(MIA);
        valMesh.visible = anyV > 0.0005 && vis > 0.002;
        // the name tag slides onto its top edge as it leaves the gate; bright for a moment, then calm
        var te = sm((u - TL.tag0) / (TL.tag1 - TL.tag0));
        var flash = u > TL.tag1 ? Math.exp(-(u - TL.tag1) * 60) : te;
        var tAmt = vis * sm(te * 2) * (0.75 + 0.9 * flash) * (1 - gone);
        tagMat.uniforms.uAmt.value = tAmt;
        tagMesh.visible = tAmt > 0.002;
        if (tagMesh.visible) {
          var k1 = 1 - te;
          MTag.makeTranslation(TAG_HOME[0] + 3.2 * k1, TAG_HOME[1] + 1.0 * k1, TAG_HOME[2] + 0.3 * k1);
          tagMesh.matrix.multiplyMatrices(MIA, MTag);
        }
        // the turned-aside invoice's violet edge
        var rj = vis * sm((xb - RIB_X[2] + 0.4) / 0.8) * (u > 0.622 ? 1 : 0) * (0.35 + 0.65 * (1 - win(u, 0.66, 0.7))) * (1 - gone);
        rejMat.uniforms.uAmt.value = rj;
        rejMesh.visible = rj > 0.002;
        rejMesh.matrix.multiplyMatrices(MIB, rejBase);

        // 5: the box: folder, core and register; the documents fill the register row by row
        var boxF = win(u, 0.6, 0.68);
        api.setFormed(G_BOX, 0.12 + 0.88 * boxF);
        var vR = cl((u - TL.rows0) / (TL.rows1 - TL.rows0));
        api.setBlend(G_BOX, vR, TL.rowSoft);
        var lit = 0, pulse = 0;
        for (i = 0; i < NR; i++) {
          var cr = cl((vR - ROW_DELAY[i] * (1 - TL.rowSoft)) / TL.rowSoft);
          lit += sm((cr - 0.75) / 0.25);
          pulse += Math.sin(PI * cr);
        }
        var fadeR = solidVis * win(u, 0.63, 0.68);
        matR.uniforms.uFade.value = fadeR;
        matR.uniforms.uMask.value.z = lit;
        meshR.visible = fadeR > 0.002;
        var bAmt = vis * boxF;
        glassMat.uniforms.uAmt.value = bAmt;
        glassMesh.visible = bAmt > 0.002;
        bndMat.uniforms.uAmt.value = bAmt;
        bndMat.uniforms.uTime.value = time;
        bndMesh.visible = bAmt > 0.002;
        coreMat.uniforms.uAmt.value = bAmt;
        coreMat.uniforms.uRot.value = time * 0.35 + u * 9;
        coreMat.uniforms.uPulse.value = 0.5 * Math.min(1, pulse);
        coreMesh.visible = bAmt > 0.002;
        // the newest line is amber once the row has landed, and only while the scene is on stage
        var rl = vis * cl(lit - (NR - 1));
        regLineMat.uniforms.uAmt.value = rl;
        regLine.visible = rl > 0.002;

        // focus: the subject of the nearest rest
        FOC[0] = FOCI[0][0]; FOC[1] = FOCI[0][1]; FOC[2] = FOCI[0][2];
        for (i = 0; i < 4; i++) {
          var w = sm((u - RU[i] - 0.03) / (RU[i + 1] - RU[i] - 0.06));
          FOC[0] += (FOCI[i + 1][0] - FOC[0]) * w; FOC[1] += (FOCI[i + 1][1] - FOC[1]) * w; FOC[2] += (FOCI[i + 1][2] - FOC[2]) * w;
        }
        api.setFocus(FOC[0], FOC[1], FOC[2]);
        api.setFormed(G_DUST, 0.15);
      },
      dispose: function () {
        solids.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        lights.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        for (var i = 0; i < mats.length; i++) mats[i].dispose();
        for (i = 0; i < lmats.length; i++) lmats[i].dispose();
        texA.dispose(); texB.dispose(); texI.dispose(); texR.dispose(); texC.dispose(); texT.dispose();
      }
    };
  }
});
