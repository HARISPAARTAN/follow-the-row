// The words over the 3D view: a section per scene with its big title, caption card and pinned labels,
// the scene rail, the phone menu, and the project index with the contact at the end.
// mount builds everything once; update runs every frame and only writes transforms, opacity and a few classes.
(function () {
  var S = window.SHOW;
  var C = S.content;
  var doc = document;
  var root = doc.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var entries = [];        // one per scene, in show order
  var sceneCount = 0;      // how many scenes the show has, taken from the scenes it is given
  var sceneIds = [];
  var engine = null;
  var viewW = window.innerWidth, viewH = window.innerHeight;
  var narrow = viewW <= 720;
  var flowSet = false, lastP = -1, calm = 1, current = -1;
  var anchorOut = { x: 0, y: 0, visible: false };
  // rectangles of the labels shown in this frame, to keep them apart (fixed size, filled in place)
  var MAXR = 48;
  var rx = new Float32Array(MAXR), ry = new Float32Array(MAXR), rw = new Float32Array(MAXR), rh = new Float32Array(MAXR);
  var rail = null, progress = null, cue = null, topbar = null, overClosing = false, menuLinks = [], railLinks = [];
  var path = null, steps = null;     // the address line at the top, the two step buttons
  // the finale's lights, gathered per group of projects in each frame (fixed size, filled in place)
  var MAXG = 16;
  var gsx = new Float32Array(MAXG), gn = new Float32Array(MAXG), gtop = new Float32Array(MAXG), gbot = new Float32Array(MAXG);
  // where a label goes, filled in place by findSpot and findNum
  var starPad = 4;
  var spot = { bx: 0, ox: 0, oy: 0, ow: 0, bh: 0, ty: 0, west: false, south: false, mid: false, side: false };
  var EDGE = 10;
  var hero = { el: null, x: 0, y: 0, w: 0, h: 0, sh: 1 };

  // ---------- small helpers ----------
  function make(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(u, a, b) { return clamp01((u - a) / (b - a)); }
  function easeOut(t) { var k = 1 - t; return 1 - k * k * k; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function two(n) { return n < 10 ? '0' + n : String(n); }
  // Where the camera rests on screen i of a scene, when the 3D view does not say: evenly from u 0.15 to 0.78,
  // and the first scene starts at the top of the page.
  function evenRest(index, i, count) {
    if (index === 0 && i === 0) return 0;
    return count < 2 ? 0.46 : i === 0 ? 0.15 : 0.14 + i * 0.64 / (count - 1);
  }
  // Each scene keeps one rest per line of its caption: the 3D view's own rests when it has them.
  // Rests after u 0.80 are left out (the camera only drifts there while the next part comes in). When more rests
  // remain than the caption has lines, the first lines take the first rests and the last line takes the last
  // rest, where the row has arrived.
  var restTmp = [];
  function loadRests(e) {
    var got = null;
    if (engine && engine.rests) { try { got = engine.rests(e.index); } catch (err) { got = null; } }
    restTmp.length = 0;
    if (got) for (var g = 0; g < got.length; g++) { var r = +got[g]; if (r === r && r >= 0 && r <= 0.8) restTmp.push(r); }
    var m = restTmp.length;
    for (var j = 0; j < e.restN; j++) {
      var v = NaN;
      if (m > e.restN) v = j < e.restN - 1 ? restTmp[j] : restTmp[m - 1];
      else if (j < m) v = restTmp[j];
      e.restU[j] = v === v ? v : evenRest(e.index, j, e.restN);
    }
    if (e.wall) starTimes(e);
  }
  function loadAllRests() { for (var i = 0; i < entries.length; i++) loadRests(entries[i]); }
  // the screen that is current at u: a line takes over halfway between the rest before it and its own
  function screenAt(e, u) {
    for (var j = e.restN - 1; j > 0; j--) if (u >= (e.restU[j - 1] + e.restU[j]) / 2) return j;
    return 0;
  }
  function slug(text) { return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  // Writes opacity and a vertical shift (in % of the element or in px) only when they changed
  // (a change to fully shown or fully hidden is always written, however small).
  function setOY(e, o, y, unit) {
    if (Math.abs(e._o - o) > 0.002 || Math.abs(e._y - y) > 0.05 || (o !== e._o && (o === 0 || o === 1))) {
      e._o = o; e._y = y;
      e.style.opacity = o.toFixed(3);
      e.style.transform = y === 0 ? 'none' : 'translate3d(0,' + y.toFixed(2) + unit + ',0)';
    }
  }
  function setO(e, o) {
    if (Math.abs(e._o - o) > 0.002 || (o !== e._o && (o === 0 || o === 1))) { e._o = o; e.style.opacity = o.toFixed(3); }
  }
  function prep(e) { e._o = -1; e._y = -999; e._x = -99999; e._s = -1; e._c = -1; return e; }
  function sceneText(id) {
    for (var i = 0; i < C.scenes.length; i++) if (C.scenes[i].id === id) return C.scenes[i];
    return null;
  }
  // a scene's number is its place in the show, as the show was given to mount
  function stepNumber(id) {
    for (var i = 0; i < sceneIds.length; i++) if (sceneIds[i] === id) return i;
    return 0;
  }
  function groupLabel(id) {
    for (var i = 0; i < C.groups.length; i++) if (C.groups[i].id === id) return C.groups[i].label;
    return id;
  }

  // ---------- copying the email address ----------
  function announce(text) {
    var a = doc.getElementById('announce');
    if (a) { a.textContent = ''; setTimeout(function () { a.textContent = text; }, 30); }
  }
  function copyFallback(text) {
    var ta = make('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
    doc.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function wireCopy(btn) {
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      function done(ok) {
        btn.textContent = ok ? C.ui.copied : C.ui.copyFailed;
        btn.classList.toggle('done', ok);
        announce(ok ? C.ui.copied : C.ui.copyFailed);
        if (!ok) {
          // select the address so that the visitor can copy it with the keyboard
          var addr = btn.parentNode.querySelector('.addr');
          if (addr) { var r = doc.createRange(); r.selectNodeContents(addr); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
        }
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.textContent = C.ui.copy; btn.classList.remove('done'); }, 2400);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(copyFallback(text)); });
      } else done(copyFallback(text));
    });
  }

  // ---------- building a scene ----------
  function buildTitle(layer, sc, n, total, sid) {
    var wrap = make('div', 'title');
    var shade = prep(make('span', 'tshade'));
    shade.setAttribute('aria-hidden', 'true');
    wrap.appendChild(shade);
    var kick = prep(make('p', 'kick'));
    kick.setAttribute('aria-hidden', 'true');
    // the step in the same form as in the card: 01 / 07
    var b = make('span', 'kc');
    b.appendChild(make('b', null, two(n)));
    b.appendChild(doc.createTextNode(' ' + C.ui.stepOf + ' ' + two(total)));
    kick.appendChild(b);
    kick.appendChild(make('span', null, sc.kind));
    var h2 = make('h2', 'big');
    h2.id = 't-' + sid;
    h2.appendChild(make('span', 'sr', sc.title));
    var glyphs = make('span', 'glyphs');
    glyphs.setAttribute('aria-hidden', 'true');
    var chars = [];
    var words = sc.title.split(' ');
    for (var w = 0; w < words.length; w++) {
      if (w) glyphs.appendChild(doc.createTextNode(' '));
      var wd = make('span', 'wd');
      for (var c = 0; c < words[w].length; c++) {
        var ch = make('span', 'ch');
        var ci = prep(make('span', 'ci', words[w][c]));
        ch.appendChild(ci); wd.appendChild(ch); chars.push(ci);
      }
      glyphs.appendChild(wd);
    }
    h2.appendChild(glyphs);
    var beam = prep(make('span', 'beam'));
    beam.setAttribute('aria-hidden', 'true');
    beam.appendChild(make('i'));
    h2.appendChild(beam);
    var rule = prep(make('span', 'rule'));
    rule.setAttribute('aria-hidden', 'true');
    wrap.appendChild(kick); wrap.appendChild(h2); wrap.appendChild(rule);
    layer.appendChild(wrap);
    return { wrap: prep(wrap), shade: shade, kick: kick, chars: chars, beam: beam, rule: rule, h2: h2 };
  }

  // The finale's times follow its rests: the names come in just before the third view stands, and the
  // name on the tallest tower is full by the time the last view stands.
  function starTimes(e) {
    var third = e.restN > 2 ? e.restU[2] : 0.57, last = e.restU[e.restN - 1];
    var stars = 0;
    for (var i = 0; i < e.labels.length; i++) if (e.labels[i].star) stars++;
    for (var j = 0, q = 0; j < e.labels.length; j++) {
      var L = e.labels[j];
      if (!L.star) continue;
      L.from = third - 0.05 + q * (0.045 / Math.max(1, stars));
      q++;
    }
    e.starFrom = third - 0.05;
    e.nameTo = Math.max(e.starFrom + 0.04, last - 0.02);
    e.nameFrom = e.nameTo - 0.1;
  }

  function projectsOf(id) {
    var list = [];
    for (var i = 0; i < C.projects.length; i++) if (C.projects[i].scene === id) list.push(C.projects[i]);
    return list;
  }

  function buildCard(layer, sc, n, total, sid, isFirst) {
    var card = prep(make('div', 'card'));
    var parts = [];
    var step;
    if (isFirst) {
      // the first scene has no big title: its heading is the step line of the card
      step = make('h2', 'step');
      step.id = 't-' + sid;
      step.appendChild(make('b', null, sc.step));
      step.appendChild(doc.createTextNode(' · ' + sc.title));
    } else {
      step = make('p', 'step');
      step.appendChild(make('b', null, two(n)));
      step.appendChild(doc.createTextNode(' ' + C.ui.stepOf + ' ' + two(total) + ' · ' + sc.title));
    }
    card.appendChild(step); parts.push(step);
    var say = make('p', 'say', sc.say); card.appendChild(say); parts.push(say);
    // the work sentence shows only without the 3D view (the index below repeats it)
    var work = make('p', 'work', sc.work); card.appendChild(work);
    // one line per screen: the current one shows, with its number ("2 / 5")
    var lines = [];
    var scr = null;
    if (sc.screens && sc.screens.length) {
      scr = make('ol', 'scr');
      for (var si = 0; si < sc.screens.length; si++) {
        var sl = make('li');
        var sn = make('span', 'scn', (si + 1) + ' ' + C.ui.screenOf + ' ' + sc.screens.length);
        sn.setAttribute('aria-hidden', 'true');
        sl.appendChild(sn);
        sl.appendChild(doc.createTextNode(sc.screens[si]));
        scr.appendChild(sl); lines.push(sl);
      }
      card.appendChild(scr); parts.push(scr);
      // the first line is current from the start, so that a card reached by keyboard is never empty
      lines[0].classList.add('on');
    }
    var list = projectsOf(sid);
    if (list.length) {
      var box = make('div', 'projects');
      var h3 = make('h3');
      h3.appendChild(make('span', null, C.ui.projectsHeading));
      h3.appendChild(make('span', null, two(list.length)));
      box.appendChild(h3); parts.push(h3);
      // names only, one row each; the whole row links to the project's first link
      var ul = make('ul', 'plist' + (list.length > 3 ? ' two' : ''));
      for (var i = 0; i < list.length; i++) {
        var pr = list[i];
        var li = make('li');
        var a;
        if (pr.links.length) {
          a = make('a', 'pmain');
          a.href = pr.links[0].href;
          a.appendChild(make('span', 'pn', pr.name));
          a.appendChild(make('span', 'sr', ', ' + pr.links[0].label));
        } else {
          // a project without a link is plain text
          a = make('span', 'pmain plain');
          a.appendChild(make('span', 'pn', pr.name));
        }
        li.appendChild(a);
        ul.appendChild(li); parts.push(li);
      }
      box.appendChild(ul);
      card.appendChild(box);
    } else if (sid === 'wall') {
      var to = make('a', 'tolist');
      to.href = '#all-projects';
      to.appendChild(make('span', null, C.ui.wallLink));
      var arrow = make('span', null, '↓'); arrow.setAttribute('aria-hidden', 'true');
      to.appendChild(arrow);
      card.appendChild(to); parts.push(to);
    }
    for (var j = 0; j < parts.length; j++) prep(parts[j]);
    layer.appendChild(card);
    return { el: card, parts: parts, lines: lines, si: lines.length ? 0 : -1, x: 0, y: 0, w: 0, h: 0 };
  }

  function buildPin(box, text, star, href, index) {
    var pin = prep(make('div', 'pin' + (star ? ' star' : '')));
    pin.appendChild(make('span', 'pd'));
    pin.appendChild(make('span', 'pl2'));
    var t;
    if (star) {
      t = make(href ? 'a' : 'span', 'pt');
      if (href) { t.href = href; t.tabIndex = -1; }
      t.title = text;
      t.appendChild(make('b', null, two(index + 1)));
      t.appendChild(make('span', 'sn', text));
    } else t = make('span', 'pt', text);
    pin.appendChild(t);
    box.appendChild(pin);
    return { el: pin, text: t, w: 0, h: 0, nw: 0, nh: 0, lift: star ? 20 : 34, star: !!star, g: -1,
      on: false, west: false, south: false, mid: false, side: false, shifted: false, dx: 0, dy: 0, dead: false, hold: false };
  }

  function buildScene(sec, sid, index, isFirst) {
    var sc = sceneText(sid);
    var n = index, total = sceneCount - 1;
    sec.id = sid;
    var inner = make('div', 'inner');
    var layer = make('div', 'layer');
    var back = make('div', 'backdrop');
    back.setAttribute('aria-hidden', 'true');
    layer.appendChild(back);
    inner.appendChild(layer);
    var e = { id: sid, index: index, sec: sec, title: null, card: null, labels: [], stars: [], first: isFirst, u: -1, shown: true };
    if (sc) {
      if (!isFirst) e.title = buildTitle(layer, sc, n, total, sid);
      sec.setAttribute('aria-labelledby', isFirst ? 'who' : 't-' + sid);
      e.card = buildCard(layer, sc, n, total, sid, isFirst);
      var pins = make('div', 'pins');
      pins.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < sc.labels.length; i++) {
        var L = sc.labels[i];
        var pin = buildPin(pins, L.text, false);
        pin.anchor = L.anchor; pin.from = L.from; pin.to = L.to;
        e.labels.push(pin);
      }
      if (sid === 'wall') {
        // the constellation: every project's name at its light, appearing a few at a time, all there by u 0.5;
        // where the names do not all fit, each light shows only its number, and each group gets one caption
        e.wall = true; e.pinsEl = pins; e.decided = false; e.caps = []; e.nameFrom = 0.6; e.nameTo = 0.7;
        var gi = -1, lastScene = null;
        for (var j = 0; j < C.projects.length; j++) {
          var pr = C.projects[j];
          if (pr.scene !== lastScene && gi < MAXG - 1) {
            lastScene = pr.scene; gi++;
            var gsc = sceneText(pr.scene);
            var cap = prep(make('div', 'cap'));
            var ct = make('span', 'pt');
            cap.appendChild(ct); pins.appendChild(cap);
            e.caps.push({ el: cap, text: ct, title: gsc ? gsc.title : pr.scene, a: j, b: j, w: 0, h: 0, on: false });
          }
          e.caps[gi].b = j;
          var star = buildPin(pins, pr.name, true, pr.links.length ? '#' + pr.id : null, j);
          star.g = gi;
          star.anchor = 'p' + j;
          star.from = 0.52 + j * (0.045 / C.projects.length);   // set again from the rests
          star.to = 1.01;
          e.labels.push(star);
        }
        for (var cg = 0; cg < e.caps.length; cg++) {
          var cp = e.caps[cg];
          cp.text.textContent = cp.title + ' · ' + two(cp.a + 1) + (cp.b > cp.a ? '–' + two(cp.b + 1) : '');
        }
        // the name on the tallest tower, once the last view stands
        var nm = prep(make('div', 'fname'));
        nm.appendChild(make('b', null, C.person.name));
        nm.appendChild(make('span', null, C.ui.finaleLine));
        pins.appendChild(nm);
        e.fname = { el: nm, w: 0, h: 0, on: false };
      }
      layer.appendChild(pins);
    }
    // the first scene's words sit after the first screen in reading order
    sec.appendChild(inner);
    // card windows: when the caption comes and goes (the first screen's words have left the window by u 0.33,
    // so the first scene's card is fully open by u 0.39, before its second rest at 0.42)
    e.cin = isFirst ? 0.34 : 0.09;
    e.cout = isFirst ? 0.86 : (sid === 'wall' ? 2 : 0.79);
    return e;
  }

  // ---------- navigation ----------
  function buildNav(scenes) {
    var railEl = doc.getElementById('rail');
    var menu = doc.getElementById('scene-menu');
    var btn = doc.getElementById('menu-btn');
    if (railEl) {
      var ol = make('ol');
      for (var i = 0; i < scenes.length; i++) {
        var sc = sceneText(scenes[i].id);
        var li = make('li');
        var a = make('a');
        a.href = '#' + scenes[i].id;
        var nm = make('span', 'nm');
        nm.appendChild(make('b', null, two(i)));
        nm.appendChild(doc.createTextNode(sc ? sc.rail : scenes[i].id));
        a.appendChild(nm);
        var tk = make('span', 'tk'); tk.setAttribute('aria-hidden', 'true');
        a.appendChild(tk);
        li.appendChild(a); ol.appendChild(li);
        railLinks.push(a);
      }
      var track = make('span', 'track'); track.setAttribute('aria-hidden', 'true');
      var fill = prep(make('span', 'fill'));
      var run = prep(make('span', 'run'));
      run.appendChild(make('i'));
      track.appendChild(fill); track.appendChild(run);
      ol.appendChild(track);
      railEl.appendChild(ol);
      railEl.hidden = false;
      rail = { el: railEl, fill: fill, run: run, quiet: false };
    }
    if (menu && btn) {
      var mol = make('ol');
      for (var k = 0; k < scenes.length; k++) {
        var s2 = sceneText(scenes[k].id);
        var mli = make('li');
        var ma = make('a');
        ma.href = '#' + scenes[k].id;
        ma.appendChild(make('b', null, two(k)));
        ma.appendChild(doc.createTextNode(s2 ? s2.rail : scenes[k].id));
        mli.appendChild(ma); mol.appendChild(mli);
        menuLinks.push(ma);
      }
      menu.appendChild(mol);
      btn.textContent = C.ui.scenesButton;
      btn.hidden = false;
      function close(focusBack) {
        menu.hidden = true; btn.setAttribute('aria-expanded', 'false');
        if (focusBack) btn.focus();
      }
      btn.addEventListener('click', function () {
        var open = menu.hidden;
        menu.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && menuLinks.length) {
          // the scene in view, read from the page itself (this also holds without a 3D view)
          var at = 0;
          for (var s3 = 0; s3 < entries.length && s3 < menuLinks.length; s3++) {
            if (entries[s3].sec.getBoundingClientRect().top <= window.innerHeight * 0.35) at = s3;
          }
          menuLinks[at].focus();
        }
      });
      menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) close(false); });
      doc.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !menu.hidden) close(true); });
      doc.addEventListener('pointerdown', function (ev) {
        if (!menu.hidden && !menu.contains(ev.target) && ev.target !== btn) close(false);
      });
    }
    var bar = doc.querySelector('.progress i');
    if (bar) progress = prep(bar);
  }

  // ---------- the address line: where the row is, as a path, with a thin line that fills along the scene ----------
  function buildPath() {
    var el = doc.getElementById('path');
    if (!el) return;
    var stack = make('span', 'paths');
    var spans = [];
    for (var i = 0; i < entries.length; i++) {
      var sc = sceneText(entries[i].id);
      var sp = make('span', null, '/' + slug(sc ? (i === 0 ? sc.rail : sc.title) : entries[i].id));
      stack.appendChild(sp); spans.push(sp);
    }
    var load = prep(make('i', 'load'));
    el.appendChild(stack); el.appendChild(load);
    el.hidden = false;
    path = { el: el, spans: spans, load: load, at: -1 };
  }

  // ---------- step buttons: one smooth scroll to the previous or next screen, only when pressed ----------
  function scrollPos() {
    // where the page stands now, as scene number plus progress, read from the page itself
    var pos = 0;
    for (var i = 0; i < entries.length; i++) {
      var r = entries[i].sec.getBoundingClientRect();
      if (r.top <= 1) pos = i + Math.min(1, -r.top / Math.max(1, r.height));
    }
    return pos;
  }
  function scrollToPos(k, u) {
    var r = entries[k].sec.getBoundingClientRect();
    var y = window.scrollY + r.top + r.height * u;
    window.scrollTo({ top: Math.round(y), behavior: reduced ? 'auto' : 'smooth' });
  }
  function step(dir) {
    loadAllRests();
    var pos = scrollPos(), n = entries.length;
    if (dir > 0) {
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < entries[i].restN; j++) {
          var at = entries[i].restU[j];
          if (i + at > pos + 0.01) { scrollToPos(i, at); return; }
        }
      }
      var end = doc.getElementById('all-projects');
      if (end) {
        window.scrollTo({ top: Math.round(window.scrollY + end.getBoundingClientRect().top), behavior: reduced ? 'auto' : 'smooth' });
        // the step buttons hide over the index, so the focus moves on to the index's heading
        var head = doc.getElementById('index-title');
        if (head && steps && steps.el.contains(doc.activeElement)) { try { head.focus({ preventScroll: true }); } catch (err) { head.focus(); } }
      }
    } else {
      for (var k = n - 1; k >= 0; k--) {
        for (var m = entries[k].restN - 1; m >= 0; m--) {
          var at2 = entries[k].restU[m];
          if (k + at2 < pos - 0.01) { scrollToPos(k, at2); return; }
        }
      }
    }
  }
  function buildSteps() {
    var el = doc.getElementById('steps');
    if (!el) return;
    var prev = el.querySelector('.prev'), next = el.querySelector('.next');
    prev.setAttribute('aria-label', C.ui.prevScreen); prev.title = C.ui.prevScreen;
    next.setAttribute('aria-label', C.ui.nextScreen); next.title = C.ui.nextScreen;
    el.setAttribute('aria-label', C.ui.stepsNav);
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    el.hidden = false;
    // _y is the lift the page gives the buttons on a phone; it starts at none
    el._y = 0;
    steps = { el: el, prev: prev, atTop: false };
  }

  // ---------- the project index and the contact at the end ----------
  function buildIndex() {
    var host = doc.getElementById('index-root');
    if (!host) return;
    host.textContent = '';
    var U = C.ui, P = C.person;
    var kick = make('p', 'kicker', U.indexKicker);
    var h2 = make('h2', 'display', U.indexTitle); h2.id = 'index-title';
    // the last step button hands the focus to this heading
    h2.tabIndex = -1;
    var lead = make('p', 'ilead', U.indexLead);
    host.appendChild(kick); host.appendChild(h2); host.appendChild(lead);
    var notes = make('div', 'notes');
    for (var g = 0; g < C.groups.length; g++) {
      if (!C.groups[g].note || C.groups[g].id === 'own') continue;
      var np = make('p');
      np.appendChild(make('b', null, C.groups[g].label));
      np.appendChild(doc.createTextNode(C.groups[g].note));
      notes.appendChild(np);
    }
    host.appendChild(notes);

    // filters: by kind of work (the scenes) and by the live page's groups
    var kinds = [];
    for (var i = 0; i < C.scenes.length; i++) if (projectsOf(C.scenes[i].id).length) kinds.push(C.scenes[i]);
    var state = { kind: 'all', group: 'all' };
    var filters = make('div', 'filters');
    function chipRow(label, items, key) {
      var row = make('div', 'fgroup');
      var lab = make('span', null, label);
      lab.id = 'f-' + key;
      row.appendChild(lab);
      var ul = make('ul', 'chips c-' + key);
      ul.setAttribute('aria-labelledby', 'f-' + key);
      var buttons = [];
      for (var j = 0; j < items.length; j++) {
        var li = make('li');
        var b = make('button', 'chip');
        b.type = 'button';
        b.setAttribute('aria-pressed', j === 0 ? 'true' : 'false');
        b.setAttribute('data-v', items[j].v);
        b.appendChild(doc.createTextNode(items[j].label + ' '));
        b.appendChild(make('small', null, String(items[j].count)));
        li.appendChild(b); ul.appendChild(li); buttons.push(b);
      }
      ul.addEventListener('click', function (ev) {
        var b = ev.target.closest('button');
        if (!b) return;
        state[key] = b.getAttribute('data-v');
        for (var q = 0; q < buttons.length; q++) buttons[q].setAttribute('aria-pressed', buttons[q] === b ? 'true' : 'false');
        apply();
      });
      row.appendChild(ul);
      filters.appendChild(row);
      return buttons;
    }
    var kindItems = [{ v: 'all', label: U.filterAll, count: C.projects.length }];
    for (var k = 0; k < kinds.length; k++) kindItems.push({ v: kinds[k].id, label: kinds[k].kind, count: projectsOf(kinds[k].id).length });
    var groupItems = [{ v: 'all', label: U.filterAll, count: C.projects.length }];
    for (var gi = 0; gi < C.groups.length; gi++) {
      var cnt = 0;
      for (var pj = 0; pj < C.projects.length; pj++) if (C.projects[pj].group === C.groups[gi].id) cnt++;
      groupItems.push({ v: C.groups[gi].id, label: C.groups[gi].label, count: cnt });
    }
    var kindButtons = chipRow(U.filterKind, kindItems, 'kind');
    var groupButtons = chipRow(U.filterGroup, groupItems, 'group');
    host.appendChild(filters);
    var line = make('div', 'statusline');
    var status = make('p', 'status');
    status.setAttribute('role', 'status');
    var resetBtn = make('button', 'reset', U.reset);
    resetBtn.type = 'button';
    resetBtn.hidden = true;
    line.appendChild(status); line.appendChild(resetBtn);
    host.appendChild(line);

    var sections = [], rows = [];
    for (var s = 0; s < kinds.length; s++) {
      var sc = kinds[s];
      var sec = make('section', 'kind');
      sec.setAttribute('aria-labelledby', 'k-' + sc.id);
      var head = make('div', 'khead');
      head.appendChild(make('span', 'kn', two(stepNumber(sc.id)) + ' · ' + sc.title));
      var h3 = make('h3', null, sc.kind); h3.id = 'k-' + sc.id;
      head.appendChild(h3);
      head.appendChild(make('p', null, sc.work));
      var back = make('a');
      back.href = '#' + sc.id;
      back.appendChild(make('span', null, '↑'));
      back.appendChild(doc.createTextNode(' ' + sc.title));
      head.appendChild(back);
      sec.appendChild(head);
      var ul = make('ul', 'rows');
      var list = projectsOf(sc.id);
      for (var r = 0; r < list.length; r++) {
        var pr = list[r];
        var li = make('li', 'row');
        li.id = pr.id;
        var num = make('span', 'num', two(C.projects.indexOf(pr) + 1));
        num.setAttribute('aria-hidden', 'true');
        li.appendChild(num);
        var top = make('div', 'rtop');
        top.appendChild(make('h4', null, pr.name));
        top.appendChild(make('span', 'tag', groupLabel(pr.group)));
        li.appendChild(top);
        li.appendChild(make('p', null, pr.full || pr.line));
        var links = make('div', 'rlinks');
        for (var l = 0; l < pr.links.length; l++) {
          var a = make('a', null, pr.links[l].label);
          a.href = pr.links[l].href;
          a.setAttribute('aria-label', pr.links[l].label + ': ' + pr.name);
          links.appendChild(a);
        }
        if (pr.links.length) li.appendChild(links);
        ul.appendChild(li);
        rows.push({ el: li, scene: pr.scene, group: pr.group });
      }
      sec.appendChild(ul);
      host.appendChild(sec);
      sections.push({ el: sec, id: sc.id });
    }
    var none = make('p', 'none', U.none);
    none.hidden = true;
    host.appendChild(none);

    function reset() {
      state.kind = 'all'; state.group = 'all';
      for (var q = 0; q < kindButtons.length; q++) kindButtons[q].setAttribute('aria-pressed', q === 0 ? 'true' : 'false');
      for (var w = 0; w < groupButtons.length; w++) groupButtons[w].setAttribute('aria-pressed', w === 0 ? 'true' : 'false');
      apply();
    }
    function apply() {
      var shown = 0;
      for (var x = 0; x < rows.length; x++) {
        var ok = (state.kind === 'all' || rows[x].scene === state.kind) && (state.group === 'all' || rows[x].group === state.group);
        rows[x].el.hidden = !ok;
        if (ok) shown++;
      }
      for (var y = 0; y < sections.length; y++) {
        var any = false;
        for (var z = 0; z < rows.length; z++) if (rows[z].scene === sections[y].id && !rows[z].el.hidden) { any = true; break; }
        sections[y].el.hidden = !any;
      }
      none.hidden = shown > 0;
      status.textContent = U.showing + ' ' + shown + ' ' + U.showingOf + ' ' + rows.length + ' ' + U.showingTail;
      resetBtn.hidden = state.kind === 'all' && state.group === 'all';
    }
    resetBtn.addEventListener('click', function () {
      reset();
      // the button hides itself, so the focus moves to the kind filter's "All"
      if (kindButtons[0]) kindButtons[0].focus();
    });
    apply();

    // the contact again
    var talk = make('div', 'talk');
    talk.appendChild(make('p', 'kicker', P.role));
    var th = make('h2', 'display', P.contactTitle); th.id = 'talk-title';
    talk.appendChild(th);
    talk.appendChild(make('p', 'tline', P.lead2));
    talk.appendChild(make('p', 'tline', P.contactLine));
    var big = make('div', 'bigmail');
    var mail = make('a', 'addr', P.email);
    mail.href = 'mailto:' + P.email;
    big.appendChild(mail);
    var cb = make('button', 'copy', U.copy);
    cb.type = 'button';
    cb.setAttribute('data-copy', P.email);
    cb.setAttribute('aria-label', U.copyLabel);
    big.appendChild(cb);
    talk.appendChild(big);
    var row = make('div', 'contact');
    for (var c = 0; c < P.links.length; c++) {
      var la = make('a', 'btn' + (c === 0 ? ' primary' : ''), P.links[c].label);
      la.href = P.links[c].href;
      row.appendChild(la);
    }
    talk.appendChild(row);
    var foot = make('div', 'foot');
    foot.appendChild(make('span', null, U.exampleData));
    foot.appendChild(make('span', null, P.name));
    talk.appendChild(foot);
    host.appendChild(talk);
    wireCopy(cb);
  }

  // ---------- sizes, read outside the frame loop ----------
  function measure() {
    viewW = window.innerWidth; viewH = window.innerHeight; narrow = viewW <= 720;
    if (hero.el && entries.length) {
      // the first screen's words, in page coordinates of the first scene
      var hb = hero.el, sec0 = entries[0].sec;
      hero.x = hb.offsetLeft; hero.y = hb.offsetTop + (hb.offsetParent === sec0 ? 0 : hb.offsetParent.offsetTop);
      hero.w = hb.offsetWidth; hero.h = hb.offsetHeight; hero.sh = Math.max(1, sec0.offsetHeight);
    }
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.card) {
        var c = e.card.el;
        e.card.x = c.offsetLeft; e.card.y = c.offsetTop; e.card.w = c.offsetWidth; e.card.h = c.offsetHeight;
        // where each line sits in the card, as a share of its height: it appears when the opening panel reaches it
        for (var q = 0; q < e.card.parts.length; q++) {
          e.card.parts[q]._f = Math.min(0.95, e.card.parts[q].offsetTop / Math.max(1, e.card.h));
        }
      }
      if (e.wall) {
        // measure every name as a name: no light in its number form meanwhile
        e.pinsEl.classList.remove('nums');
        for (var t0 = 0; t0 < e.labels.length; t0++) if (e.labels[t0].star) setNum(e.labels[t0], false);
        for (var t = 0; t < e.labels.length; t++) {
          var T = e.labels[t].text;
          T.style.width = '';
          T.style.whiteSpace = 'nowrap';
          var one = T.offsetWidth, h1 = T.offsetHeight;
          T.style.whiteSpace = '';
          if (one > 150) {
            // the narrowest width (from about 150 px) at which the name takes two lines
            var lh = parseFloat(getComputedStyle(T).lineHeight) || 14;
            for (var tw = Math.max(140, Math.ceil(one / 2) + 10); tw <= 240; tw += 6) {
              T.style.width = tw + 'px';
              if (T.offsetHeight <= h1 + lh + 1) break;
            }
          }
        }
      }
      for (var j = 0; j < e.labels.length; j++) {
        var L = e.labels[j];
        L.w = L.text.offsetWidth; L.h = L.text.offsetHeight;
      }
      if (e.wall) {
        // the size of each light's number alone, and of each group's caption
        e.pinsEl.classList.add('nums');
        for (var m = 0; m < e.labels.length; m++) { var L2 = e.labels[m]; L2.nw = L2.text.offsetWidth; L2.nh = L2.text.offsetHeight; }
        for (var g = 0; g < e.caps.length; g++) { e.caps[g].w = e.caps[g].text.offsetWidth; e.caps[g].h = e.caps[g].text.offsetHeight; }
        if (e.fname) { e.fname.w = e.fname.el.offsetWidth; e.fname.h = e.fname.el.offsetHeight; }
        // A first guess from the window: names on a large window, numbers elsewhere. Once the last view stands,
        // the page checks whether every name fits there; a phone keeps the numbers.
        e.pinsEl.classList.remove('nums');
        // a phone always shows numbers; a larger window decides once, light by light, before the names come in
        e.decided = false; e.settled = false;
        for (var m2 = 0; m2 < e.labels.length; m2++) e.labels[m2].hold = false;
        if (narrow) decideAll(e, true);
      }
    }
    if (root.classList.contains('no3d')) measureFlow();
    if (steps) {
      // where the step buttons stand in the window, without their lift over a phone's caption: the box as drawn,
      // less the shift its transform has at this moment (read from the style, so also while the lift is moving)
      var sr = steps.el.getBoundingClientRect(), tf = getComputedStyle(steps.el).transform, shift = 0;
      if (tf && tf !== 'none' && window.DOMMatrixReadOnly) { try { shift = new DOMMatrixReadOnly(tf).m42 || 0; } catch (err) { shift = 0; } }
      steps.w = sr.width; steps.h = sr.height; steps.x = sr.left; steps.y = sr.top - shift;
    }
  }
  // without the 3D view: where each scene starts on the page
  function measureFlow() {
    for (var i = 0; i < entries.length; i++) entries[i].flowTop = entries[i].sec.getBoundingClientRect().top + window.scrollY;
  }
  function setNum(L, on) {
    if (L.num !== on) { L.num = on; L.el.classList.toggle('num', on); }
  }
  function decideAll(e, on) {
    for (var i = 0; i < e.labels.length; i++) if (e.labels[i].star) setNum(e.labels[i], on);
    e.decided = true;
  }

  // ---------- per frame ----------
  function hideTitle(t) {
    setO(t.wrap, 0);
  }
  function drawTitle(t, u) {
    var n = t.chars.length;
    if (reduced) {
      var fo = ramp(u, 0, 0.04) * (1 - ramp(u, 0.08, 0.11));
      setO(t.wrap, fo * calm);
      if (t.chars[0]._o !== 1) {
        setO(t.shade, 1);
        for (var r = 0; r < n; r++) setOY(t.chars[r], 1, 0, '%');
        setOY(t.kick, 1, 0, 'px');
        t.rule._s = 1; t.rule.style.transform = 'none';
      }
      return;
    }
    setO(t.wrap, calm);
    // letters rise out of their masks one after another, then leave upwards in the same order (gone by u 0.115)
    for (var i = 0; i < n; i++) {
      var f = n > 1 ? i / (n - 1) : 0;
      var a = easeOut(ramp(u, 0.002 + f * 0.024, 0.026 + f * 0.024));
      var b = easeInOut(ramp(u, 0.07 + f * 0.025, 0.09 + f * 0.025));
      setOY(t.chars[i], a * (1 - b), (1 - a) * 118 - b * 135, '%');
    }
    // a thin line of light runs over the word just ahead of the letters
    var bx = ramp(u, 0.006, 0.05);
    var bo = bx <= 0 || bx >= 1 ? 0 : Math.sin(bx * Math.PI);
    if (Math.abs(t.beam._x - bx) > 0.0005 || Math.abs(t.beam._o - bo) > 0.002) {
      t.beam._x = bx; t.beam._o = bo;
      t.beam.style.opacity = bo.toFixed(3);
      t.beam.style.transform = 'translate3d(' + (bx * 100).toFixed(2) + '%,0,0)';
    }
    // the hairline under the title draws with the light and fades as the title leaves
    var rs = easeOut(ramp(u, 0.01, 0.05));
    var ro = 1 - ramp(u, 0.07, 0.1);
    if (Math.abs(t.rule._s - rs) > 0.001 || Math.abs(t.rule._o - ro) > 0.002) {
      t.rule._s = rs; t.rule._o = ro;
      t.rule.style.transform = 'scaleX(' + rs.toFixed(4) + ')';
      t.rule.style.opacity = ro.toFixed(3);
    }
    var ka = easeOut(ramp(u, 0.0, 0.035)) * (1 - ramp(u, 0.06, 0.09));
    setOY(t.kick, ka, (1 - ka) * 10, 'px');
    setO(t.shade, ramp(u, 0, 0.03) * (1 - ramp(u, 0.08, 0.11)));
  }

  function drawCard(e, u) {
    var card = e.card;
    var cin = ramp(u, e.cin, e.cin + 0.05), cout = ramp(u, e.cout, e.cout + 0.06);
    var ce = easeOut(cin);
    var vis = Math.min(1, ce * 1.8) * (1 - cout) * calm;
    var y = reduced ? 0 : (1 - ce) * 16 - cout * 10;
    setOY(card.el, vis, y, 'px');
    // the panel opens downwards from its lit top edge while its lines come in
    var cl = reduced ? 0 : (1 - ce) * 100;
    if (Math.abs(card.el._c - cl) > 0.05) {
      card.el._c = cl;
      card.el.style.clipPath = cl <= 0.05 ? 'none' : 'inset(0 0 ' + cl.toFixed(2) + '% 0 round ' + (narrow ? '18px 18px 0 0' : '16px') + ')';
    }
    var live = vis > 0.6;
    if (live !== card.live) { card.live = live; card.el.classList.toggle('live', live); }
    if (card.lines.length) {
      var si = screenAt(e, u);
      if (si !== card.si) {
        if (card.si >= 0) card.lines[card.si].classList.remove('on');
        card.si = si; card.lines[si].classList.add('on');
      }
    }
    // the lines of the card come in one after another, as the opening reaches them
    for (var j = 0; j < card.parts.length; j++) {
      var pj = card.parts[j];
      var f = easeOut(clamp01((ce - (pj._f || 0) + 0.02) / 0.22));
      setOY(pj, f, reduced ? 0 : (1 - f) * 10, 'px');
    }
    return vis;
  }
  function hideCard(e) {
    if (!e.card) return;
    setO(e.card.el, 0);
    if (e.card.live) { e.card.live = false; e.card.el.classList.remove('live'); }
  }

  function setPin(L, on) {
    if (L.on !== on) { L.on = on; L.el.classList.toggle('on', on); }
  }
  function overlaps(bx, by, w, h, count, pad) {
    for (var k = 0; k < count; k++) {
      if (bx < rx[k] + rw[k] + pad && bx + w + pad > rx[k] && by < ry[k] + rh[k] + pad && by + h + pad > ry[k]) return true;
    }
    return false;
  }
  function onCard(e, cardVis, bx, by, w, h) {
    if (!(cardVis > 0.05 && e.card)) return false;
    var c = e.card;
    return bx < c.x + c.w + 8 && bx + w > c.x - 8 && by < c.y + c.h + 8 && by + h > c.y - 8;
  }
  // A label goes above its point if there is room, else below it; to the right of the point, else to the left,
  // else centred over it and held inside the window. The room it takes is its text, its leader and its point.
  function findSpot(e, L, x, y, cardVis, count, top, right) {
    var w = L.w, h = L.h, lift = L.lift;
    for (var v = 0; v < 3; v++) {
      var south = v === 1, level = v === 2;
      // above the point, below it, or level with it and beside it without a leader
      var by = level ? y - h / 2 : south ? y + lift : y - lift - h;
      // a label that hangs below its point may start higher, just under the address line and the buttons at the top
      if (by < (south && !narrow ? top - 16 : top) || by + h > viewH - EDGE) continue;
      var oy = level ? by : south ? y - 6 : by, bh = level ? h : h + lift + 6;
      for (var hp = 0; hp < (level ? 2 : 3); hp++) {
        var bx;
        if (level) { bx = hp === 0 ? x + 12 : x - 12 - w; if (bx < EDGE || bx + w > viewW - right) continue; }
        else if (hp === 0) { if (x + w + 8 > viewW - right) continue; bx = x; }
        else if (hp === 1) { bx = x - w; if (bx < EDGE) continue; }
        else { bx = Math.min(viewW - right - w, x - w / 2); if (bx < EDGE) bx = EDGE; if (bx + w > viewW - EDGE) continue; }
        var ox = Math.min(bx, x - 5), ow = Math.max(bx + w, x + 5) - ox;
        if (onCard(e, cardVis, ox, oy, ow, bh) || overlaps(ox, oy, ow, bh, count, 5)) continue;
        spot.bx = bx; spot.ox = ox; spot.oy = oy; spot.ow = ow; spot.bh = bh;
        spot.west = !level && hp === 1; spot.south = south; spot.mid = !level && hp === 2; spot.side = false; spot.ty = by;
        spot.lvl = level;
        return true;
      }
    }
    return false;
  }
  // A finale name sits beside its light, left-aligned to its right or right-aligned to its left, else centred above
  // or below it. It must not touch another name, the card, the rail or the edge of the window.
  // the k-th spot to try when the spot used last time is tried first and the others follow in their usual order
  function pick(k, last) {
    if (k === 0) return last;
    return k - 1 >= last ? k : k - 1;
  }
  function findStar(e, L, x, y, cardVis, count, top, right, force) {
    var w = L.w, h = L.h;
    for (var k = 0; k < 4; k++) {
      // when nothing is free, the name keeps the side it had and only stays inside the window;
      // once the last view stands, a name keeps its side while that side stays free
      var c = force ? (k + (L.lastC || 0)) % 4 : e.settled ? pick(k, L.lastC || 0) : k;
      var bx, by;
      if (c === 0) { bx = x + 9; by = y - h / 2; }
      else if (c === 1) { bx = x - 9 - w; by = y - h / 2; }
      else if (c === 2) { bx = x - w / 2; by = y - 9 - h; }
      else { bx = x - w / 2; by = y + 9; }
      if (bx < EDGE || bx + w > viewW - right || by < top || by + h > viewH - EDGE) continue;
      // the room it takes: the name and its light
      var ox = Math.min(bx, x - 5), oy = Math.min(by, y - 5);
      var ow = Math.max(bx + w, x + 5) - ox, oh = Math.max(by + h, y + 5) - oy;
      if (!force && (onCard(e, cardVis, ox, oy, ow, oh) || overlaps(ox, oy, ow, oh, count, starPad))) continue;
      spot.bx = bx; spot.ox = ox; spot.oy = oy; spot.ow = ow; spot.bh = oh; spot.ty = by;
      spot.west = false; spot.south = false; spot.mid = c >= 2; spot.side = c === 1; spot.lvl = false;
      L.lastC = c;
      return true;
    }
    return false;
  }
  // A light's number alone sits centred on the light; where that spot is taken, it sits just right of the light,
  // left of it, above or below it, then further above or below. At the edge of the window it moves inside.
  // (the side of each try: 0 centred, 1 right, 2 left, 3 above, 4 below; and its distance from the light)
  var NUM_SIDE = [0, 1, 2, 3, 4, 3, 4, 3, 4], NUM_GAP = [0, 7, 7, 7, 7, 18, 18, 30, 30];
  function findNum(e, L, x, y, cardVis, count, top, right, force) {
    var w = L.nw, h = L.nh;
    // (on a wide window the number keeps left of the rail's marks)
    var lim = viewW - (narrow ? 2 : 40);
    for (var k = 0; k < (force ? 1 : NUM_SIDE.length); k++) {
      // the spot used last time is tried first, so that a number does not jump while its spot stays free
      var c = force ? 0 : pick(k, L.lastN || 0);
      var s = NUM_SIDE[c], d = NUM_GAP[c];
      var bx = s === 1 ? x + d : s === 2 ? x - d - w : x - w / 2;
      var by = s === 3 ? y - d - h : s === 4 ? y + d : y - h / 2;
      if (bx + w > lim) bx = lim - w;
      if (bx < 2) bx = 2;
      if (force) { if (by < top) by = top; if (by + h > viewH - EDGE) by = viewH - EDGE - h; }
      if (by < top || by + h > viewH - EDGE) continue;
      if (!force && (onCard(e, cardVis, bx, by, w, h) || overlaps(bx, by, w, h, count, 1))) continue;
      spot.bx = bx; spot.ox = bx; spot.oy = by; spot.ow = w; spot.bh = h; spot.ty = by;
      spot.west = false; spot.south = false; spot.mid = false; spot.side = false; spot.lvl = false;
      if (!force) L.lastN = c;
      return true;
    }
    return false;
  }
  function pointIn(x, y, top, right) {
    return x === x && y === y && x >= EDGE && x <= viewW - right && y >= top && y <= viewH - EDGE;
  }
  // a finale light counts as in the window down to its bottom edge (its name or number then sits above it)
  function starIn(x, y, top, right) {
    return y === y && y < viewH && pointIn(x, Math.min(y, viewH - EDGE), top, right);
  }
  function placePin(L, x, y, boxed) {
    if (spot.west !== L.west) { L.west = spot.west; L.el.classList.toggle('west', spot.west); }
    if (spot.south !== L.south) { L.south = spot.south; L.el.classList.toggle('south', spot.south); }
    if (spot.mid !== L.mid) { L.mid = spot.mid; L.el.classList.toggle('mid', spot.mid); }
    if (L.star && spot.side !== L.side) { L.side = spot.side; L.el.classList.toggle('side', spot.side); }
    if (!L.star && spot.lvl !== !!L.lvl) { L.lvl = spot.lvl; L.el.classList.toggle('lvl', spot.lvl); }
    // a label centred over its point or level with it, and a finale light's name or number, are moved by their
    // text's own offset
    if (spot.mid || boxed || spot.lvl) {
      var dx = spot.bx - x, dy = boxed || spot.lvl ? spot.ty - y : 0;
      if (!L.shifted || Math.abs(L.dx - dx) > 0.2 || Math.abs(L.dy - dy) > 0.2) {
        L.shifted = true; L.dx = dx; L.dy = dy;
        L.text.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      }
    } else if (L.shifted) { L.shifted = false; L.dx = 0; L.dy = 0; L.text.style.transform = ''; }
    if (Math.abs(L.el._x - x) > 0.2 || Math.abs(L.el._y - y) > 0.2) {
      L.el._x = x; L.el._y = y;
      L.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    }
  }
  // Decided once, just before the names come in: a light whose name fits with some room to spare shows its name,
  // any other light shows its number. Nothing changes afterwards while the visitor looks.
  function decideNames(e, cardVis, top, right, start) {
    var count = start;
    starPad = 10;
    for (var i = 0; i < e.labels.length; i++) {
      var L = e.labels[i];
      if (!L.star) continue;
      engine.anchor(e.index, L.anchor, anchorOut);
      var x = anchorOut.x, y = anchorOut.y, seen = anchorOut.visible;
      var named = seen && starIn(x, y, top, right) && findStar(e, L, x, y, cardVis, count, top, right);
      setNum(L, !named);
      if (!named && !(seen && starIn(x, y, top, 2) && findNum(e, L, x, y, cardVis, count, top, right))) continue;
      if (count < MAXR) { rx[count] = spot.ox; ry[count] = spot.oy; rw[count] = spot.ow; rh[count] = spot.bh; count++; }
    }
    starPad = 4;
    e.decided = true;
  }
  // Checked once more, once, when the name on the tallest tower is full and the camera arrives at its last view:
  // a light whose name has no free spot in
  // this final picture shows its number from now on. The lights are taken in the same order as when they are
  // drawn (numbers first, then names), so each name keeps the free spot found here. When a name turns into a
  // number, the check starts again with that number in its place. Nothing changes back afterwards.
  function settleNames(e, cardVis, top, right, start) {
    starPad = 8;
    for (var round = 0, again = true; again && round < 30; round++) {
      again = false;
      var count = start;
      for (var pass = 0; pass < 2 && !again; pass++) {
        for (var i = 0; i < e.labels.length; i++) {
          var L = e.labels[i];
          if (!L.star || (pass === 0) !== !!L.num) continue;
          engine.anchor(e.index, L.anchor, anchorOut);
          var x = anchorOut.x, y = anchorOut.y;
          if (!anchorOut.visible) continue;
          var placed;
          if (L.num) {
            placed = starIn(x, y, top, 2) && findNum(e, L, x, y, cardVis, count, top, right);
            // a number with no free spot may stand at its light only where it touches neither the card nor
            // another label; else it stays hidden until a spot frees
            if (!placed && starIn(x, y, top, 2) && !underName(e.fname, x, y) && findNum(e, L, x, y, cardVis, count, top, right, true)) {
              placed = !onCard(e, cardVis, spot.bx, spot.oy, spot.ow, spot.bh) && !overlaps(spot.bx, spot.oy, spot.ow, spot.bh, count, 1);
            }
            L.hold = !placed;
          } else {
            placed = starIn(x, y, top, right) && findStar(e, L, x, y, cardVis, count, top, right);
            if (!placed) { setNum(L, true); again = true; break; }
          }
          if (placed && count < MAXR) { rx[count] = spot.ox; ry[count] = spot.oy; rw[count] = spot.ow; rh[count] = spot.bh; count++; }
        }
      }
    }
    starPad = 4;
    e.settled = true;
  }
  // The name stands above the top of the tallest tower once the last view stands. Its room is kept free
  // from the moment the lights' names come in, so that no name is placed where it will appear.
  function underName(F, x, y) {
    return !!F && F.kept && x >= F.bx && x <= F.bx + F.w && y >= F.by && y <= F.by + F.h;
  }
  function placeName(e, u, top, right, count) {
    var F = e.fname, show = false;
    if (F) F.kept = false;
    if (F && engine && u >= e.starFrom && calm > 0.5) {
      engine.anchor(e.index, 'name', anchorOut);
      if (anchorOut.visible && anchorOut.x === anchorOut.x) {
        var bx = anchorOut.x - F.w / 2, by = anchorOut.y - F.h - 12;
        if (bx > viewW - right - F.w) bx = viewW - right - F.w;
        if (bx < EDGE) bx = EDGE;
        if (by < top) by = top;
        if (by + F.h <= viewH - EDGE) {
          F.kept = true; F.bx = bx; F.by = by;
          if (count < MAXR) { rx[count] = bx; ry[count] = by; rw[count] = F.w; rh[count] = F.h; count++; }
          if (u >= e.nameFrom) {
            show = true;
            if (Math.abs(F.el._x - bx) > 0.2 || Math.abs(F.el._y - by) > 0.2) {
              F.el._x = bx; F.el._y = by;
              F.el.style.transform = 'translate3d(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px,0)';
            }
            setO(F.el, ramp(u, e.nameFrom, e.nameTo) * calm);
          }
        }
      }
    }
    if (F && !show && F.el._o !== 0) setO(F.el, 0);
    return count;
  }
  function drawLabels(e, u, cardVis) {
    var count = 0;
    var top = narrow ? 64 : 76, right = narrow ? 12 : 64;
    // labels keep clear of the step buttons
    if (steps && steps.w) {
      rx[count] = steps.x; ry[count] = steps.y + (steps.el._y || 0); rw[count] = steps.w; rh[count] = steps.h; count++;
    }
    if (e.fname) count = placeName(e, u, top, right, count);
    if (e.wall && !e.decided && engine && u >= e.starFrom && calm > 0.9) decideNames(e, cardVis, top, right, count);
    if (e.wall && e.decided && !e.settled && engine && u >= e.nameTo - 0.005 && calm > 0.9) settleNames(e, cardVis, top, right, count);
    // on the first screen the words of the opening scroll away; labels keep clear of them meanwhile
    if (e.first && hero.h > 0) {
      var hy = hero.y - u * hero.sh;
      if (hy + hero.h > 0) { rx[count] = hero.x; ry[count] = hy; rw[count] = hero.w; rh[count] = hero.h; count++; }
    }
    if (e.caps) for (var g = 0; g < e.caps.length; g++) { gn[g] = 0; gsx[g] = 0; gtop[g] = 1e9; gbot[g] = -1e9; }
    // in the finale the lights' numbers are placed first, as they must sit at their lights, then the names
    for (var pass = 0; pass < (e.wall ? 2 : 1); pass++) for (var i = 0; i < e.labels.length; i++) {
      var L = e.labels[i];
      if (e.wall && (pass === 0) !== !!L.num) continue;
      var want = engine && !L.dead && u >= L.from && u <= L.to && calm > 0.5 && (!L.star || e.decided);
      if (want) {
        try { engine.anchor(e.index, L.anchor, anchorOut); }
        catch (err) { L.dead = true; want = false; }
      }
      if (want && !anchorOut.visible) want = false;
      if (want) {
        var x = anchorOut.x, y = anchorOut.y;
        var num = L.star && L.num;
        if (L.star) {
          // A finale light shows its name or its number where a free spot is, and a name never covers another.
          // Once the last view stands, a name without a free spot turns into its number for good; while the
          // camera still moves, it is not shown in that frame and fades back once its spot frees.
          want = false;
          if (!num) {
            want = starIn(x, y, top, right) && findStar(e, L, x, y, cardVis, count, top, right);
            if (!want && e.settled) { setNum(L, true); num = true; }
          }
          // (a number whose light lies under the name waits until the light comes out from under it)
          // While the camera still moves, a number with no free spot is not shown in this frame: it fades back
          // once a spot frees, instead of lying over a name or the card. Only once the last view stands may a
          // number stand at its light without a free spot, and only where the last check found it clear.
          if (num) want = starIn(x, y, top, 2) && (findNum(e, L, x, y, cardVis, count, top, right) ||
            (e.settled && !L.hold && u >= e.nameTo - 0.005 && !underName(e.fname, x, y) &&
              findNum(e, L, x, y, cardVis, count, top, right, true)));
        } else {
          want = pointIn(x, y, 14, right) && findSpot(e, L, x, y, cardVis, count, top, right);
        }
        if (want) {
          if (count < MAXR) { rx[count] = spot.ox; ry[count] = spot.oy; rw[count] = spot.ow; rh[count] = spot.bh; count++; }
          placePin(L, x, y, L.star);
          if (num && L.g >= 0) {
            gn[L.g]++; gsx[L.g] += x;
            if (spot.oy < gtop[L.g]) gtop[L.g] = spot.oy;
            if (spot.oy + spot.bh > gbot[L.g]) gbot[L.g] = spot.oy + spot.bh;
          }
        }
      }
      setPin(L, !!want);
    }
    if (e.caps) drawCaps(e, count, cardVis, top, right);
  }
  // one caption per group of lights, above the group, else below it
  // (only groups that show numbers get one: names say enough)
  function drawCaps(e, count, cardVis, top, right) {
    for (var g = 0; g < e.caps.length; g++) {
      var c = e.caps[g];
      // on a phone no captions: they would lie across the lit districts, and the index below names each group
      var ok = !narrow && gn[g] > 0;
      if (ok) {
        var w = c.w, h = c.h;
        var bx = gsx[g] / gn[g] - w / 2;
        if (bx > viewW - right - w) bx = viewW - right - w;
        if (bx < EDGE) bx = EDGE;
        var by = gtop[g] - 6 - h;
        if (by < top || onCard(e, cardVis, bx, by, w, h) || overlaps(bx, by, w, h, count, 3)) {
          by = gbot[g] + 6;
          if (by + h > viewH - EDGE || onCard(e, cardVis, bx, by, w, h) || overlaps(bx, by, w, h, count, 3)) ok = false;
        }
        if (ok) {
          if (count < MAXR) { rx[count] = bx; ry[count] = by; rw[count] = w; rh[count] = h; count++; }
          if (Math.abs(c.el._x - bx) > 0.2 || Math.abs(c.el._y - by) > 0.2) {
            c.el._x = bx; c.el._y = by;
            c.el.style.transform = 'translate3d(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px,0)';
          }
        }
      }
      if (c.on !== ok) { c.on = ok; c.el.classList.toggle('on', ok); }
    }
  }
  function hideLabels(e) {
    for (var i = 0; i < e.labels.length; i++) setPin(e.labels[i], false);
    if (e.caps) for (var g = 0; g < e.caps.length; g++) if (e.caps[g].on) { e.caps[g].on = false; e.caps[g].el.classList.remove('on'); }
    if (e.fname && e.fname.el._o !== 0) setO(e.fname.el, 0);
  }

  function clearInline() {
    // the page now lays out in normal flow: give every element back to its style sheet
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var list = [];
      if (e.title) { list.push(e.title.wrap, e.title.shade, e.title.kick, e.title.beam, e.title.rule); list = list.concat(e.title.chars); }
      if (e.card) { list.push(e.card.el); list = list.concat(e.card.parts); }
      if (e.fname) list.push(e.fname.el);
      for (var j = 0; j < list.length; j++) { list[j].style.opacity = ''; list[j].style.transform = ''; list[j].style.clipPath = ''; prep(list[j]); }
      hideLabels(e);
    }
  }

  S.ui = {
    mount: function (scenes, holder) {
      sceneCount = scenes.length;
      for (var q = 0; q < scenes.length; q++) sceneIds.push(scenes[q].id);
      for (var i = 0; i < scenes.length; i++) {
        var sid = scenes[i].id;
        var sec = holder.querySelector('section.scene[data-scene="' + sid + '"]');
        var first = !!sec;
        if (!sec) {
          sec = make('section', 'scene');
          sec.setAttribute('data-scene', sid);
          holder.appendChild(sec);
        }
        var en = buildScene(sec, sid, i, i === 0 && first);
        // one window height of scroll per screen (the page sets the height from it)
        en.screens = scenes[i].screens || (en.card && en.card.lines.length) || 3;
        sec.style.setProperty('--screens', en.screens);
        // one rest per line of the caption (the number of lines comes from the words, not from the scroll length)
        en.restN = (en.card && en.card.lines.length) || en.screens;
        en.restU = [];
        for (var rq = 0; rq < en.restN; rq++) en.restU.push(evenRest(i, rq, en.restN));
        entries.push(en);
      }
      // the rail's height, for the step buttons beside it
      root.style.setProperty('--rail-half', (scenes.length * 17) + 'px');
      loadAllRests();
      buildNav(scenes);
      buildIndex();
      var copies = doc.querySelectorAll('.hero .copy');
      for (var c = 0; c < copies.length; c++) wireCopy(copies[c]);
      hero.el = doc.querySelector('.hero-body');
      cue = doc.querySelector('.cue');
      topbar = doc.querySelector('.topbar');
      buildPath();
      buildSteps();
      if (cue) prep(cue);
      measure();
      // the rests are read once the 3D view is attached and again when the window changes size
      window.addEventListener('resize', function () { loadAllRests(); measure(); });
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(measure);
        for (var k = 0; k < entries.length; k++) if (entries[k].card) ro.observe(entries[k].card.el);
      }
    },
    attach: function (e) {
      engine = e;
      loadAllRests();
      measure();
    },
    update: function (p, time) {
      var n = entries.length;
      if (!n) return;
      var flow = root.classList.contains('no3d');
      // fast travel (a jump through the rail) hides words until the show comes to rest
      if (!reduced && lastP >= 0) {
        var speed = Math.abs(p - lastP);
        var target = 1 - clamp01((speed - 0.03) / 0.05);
        calm += (target - calm) * (target < calm ? 0.5 : 0.18);
        if (calm > 0.999) calm = 1;
      }
      lastP = p;
      var k = Math.min(n - 1, Math.max(0, Math.floor(p)));
      var u = p - k;
      if (flow) {
        if (!flowSet) { clearInline(); flowSet = true; measureFlow(); }
        // without the 3D view the current scene is the one that reaches the line at 35 % of the window
        var line = window.scrollY + viewH * 0.35;
        k = 0;
        for (var fk = 1; fk < n; fk++) if (entries[fk].flowTop <= line) k = fk;
      }

      // rail and phone progress
      if (rail) {
        // over the closing part the rail keeps only its marks, so that it does not cover the list
        var q = p > n - 0.2;
        if (q !== rail.quiet) { rail.quiet = q; rail.el.classList.toggle('quiet', q); }
        var f = Math.min(1, Math.max(0, p / (n - 1)));
        if (Math.abs(rail.run._y - f) > 0.0005) {
          rail.run._y = f;
          rail.run.style.transform = 'translate3d(0,' + (f * 100).toFixed(2) + '%,0)';
          rail.fill.style.transform = 'scaleY(' + f.toFixed(4) + ')';
        }
      }
      if (progress) {
        var g = Math.min(1, Math.max(0, p / n));
        if (Math.abs(progress._s - g) > 0.0005) { progress._s = g; progress.style.transform = 'scaleX(' + g.toFixed(4) + ')'; }
      }
      // over the closing part the buttons at the top step aside, so that they do not cover the list
      // the closing part covers the view only in the last tenth of the last scene
      var over = p > n - 0.1;
      if (topbar && over !== overClosing) {
        overClosing = over; topbar.classList.toggle('over', over);
        if (steps) steps.el.classList.toggle('over', over);
      }
      if (path) {
        if (k !== path.at) {
          if (path.at >= 0) path.spans[path.at].classList.remove('on');
          path.at = k; path.spans[k].classList.add('on');
        }
        var lu = Math.min(1, Math.max(0, p - k));
        if (Math.abs(path.load._s - lu) > 0.002) { path.load._s = lu; path.load.style.transform = 'scaleX(' + lu.toFixed(3) + ')'; }
      }
      if (steps) {
        var atTop = p < 0.02;
        if (atTop !== steps.atTop) {
          steps.atTop = atTop; steps.prev.classList.toggle('dim', atTop);
          if (atTop) steps.prev.setAttribute('aria-disabled', 'true'); else steps.prev.removeAttribute('aria-disabled');
        }
      }
      if (k !== current) {
        if (current >= 0) {
          if (railLinks[current]) railLinks[current].removeAttribute('aria-current');
          if (menuLinks[current]) menuLinks[current].removeAttribute('aria-current');
        }
        current = k;
        if (railLinks[k]) railLinks[k].setAttribute('aria-current', 'step');
        if (rail) {
          // the new scene's name shows on the rail for two seconds, then only its mark
          rail.el.classList.add('fresh');
          if (rail.timer) clearTimeout(rail.timer);
          rail.timer = setTimeout(function () { rail.el.classList.remove('fresh'); }, 2000);
        }
        if (menuLinks[k]) menuLinks[k].setAttribute('aria-current', 'step');
      }

      if (flow) return;
      flowSet = false;
      if (cue) setO(cue, 1 - ramp(p, 0.015, 0.07));

      for (var i = 0; i < n; i++) {
        var e = entries[i];
        var ui = p - i;
        var near = ui >= -0.02 && ui <= 1.02;
        if (e.title) {
          if (near && ui <= 0.16) drawTitle(e.title, Math.max(0, ui));
          else if (e.title.wrap._o !== 0) hideTitle(e.title);
        }
        var cardVis = 0;
        if (e.card) {
          if (near && ui >= e.cin - 0.01) cardVis = drawCard(e, ui);
          else if (e.card.el._o !== 0) hideCard(e);
        }
        if (i === k && steps) {
          // on a phone the step buttons sit in the top right corner of this scene's caption sheet while it shows,
          // and at the bottom of the window while it does not
          var lift = narrow && e.card && cardVis >= 0.5 ? Math.round(e.card.y + 8 - steps.y) : 0;
          if (steps.el._y !== lift) { steps.el._y = lift; steps.el.style.transform = lift ? 'translate3d(0,' + lift + 'px,0)' : ''; }
        }
        if (i === k && e.labels.length) drawLabels(e, u, cardVis);
        else if (e.shownLabels !== false) { hideLabels(e); }
        e.shownLabels = i === k;
      }
    }
  };
})();
