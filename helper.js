/* Asistentul: robotul răspunde din noțiunile aplicației și te duce la locul unde e răspunsul.
   Răspunsurile vin din textul lecțiilor (nu e inteligență artificială). */
(function () {
  'use strict';
  const D = window.DATA, THEMES = window.THEMES || [];
  if (!D) return;
  const ROBOT = "<svg width=\"46\" height=\"52\" viewBox=\"0 0 64 72\"> <defs> <radialGradient id=\"botBody\" cx=\"35%\" cy=\"30%\" r=\"75%\"><stop offset=\"0\" stop-color=\"#6fa8e6\"/><stop offset=\".55\" stop-color=\"#2f6fb8\"/><stop offset=\"1\" stop-color=\"#173e70\"/></radialGradient> <radialGradient id=\"botFace\" cx=\"40%\" cy=\"30%\" r=\"80%\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#d6e2f0\"/></radialGradient> <radialGradient id=\"botTip\" cx=\"40%\" cy=\"35%\" r=\"65%\"><stop offset=\"0\" stop-color=\"#fff6c2\"/><stop offset=\"1\" stop-color=\"#f5b400\"/></radialGradient> <linearGradient id=\"botShine\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></linearGradient> </defs> <ellipse class=\"shadow\" cx=\"32\" cy=\"68\" rx=\"17\" ry=\"3.2\" fill=\"#173e70\"/> <g class=\"head\"> <line x1=\"32\" y1=\"6\" x2=\"32\" y2=\"15\" stroke=\"#2f6fb8\" stroke-width=\"3\" stroke-linecap=\"round\"/> <circle class=\"tip\" cx=\"32\" cy=\"6\" r=\"4.2\" fill=\"url(#botTip)\"/> <rect x=\"8\" y=\"26\" width=\"5\" height=\"14\" rx=\"2.5\" fill=\"#173e70\"/><rect x=\"51\" y=\"26\" width=\"5\" height=\"14\" rx=\"2.5\" fill=\"#173e70\"/> <rect x=\"10\" y=\"14\" width=\"44\" height=\"40\" rx=\"15\" fill=\"url(#botBody)\"/> <rect x=\"15\" y=\"21\" width=\"34\" height=\"25\" rx=\"10\" fill=\"url(#botFace)\"/> <ellipse cx=\"25\" cy=\"18.5\" rx=\"11\" ry=\"3\" fill=\"url(#botShine)\"/> <g class=\"eye\"><ellipse cx=\"25\" cy=\"32\" rx=\"3.4\" ry=\"4.2\" fill=\"#173e70\"/><circle cx=\"26.2\" cy=\"30.6\" r=\"1.2\" fill=\"#fff\"/></g> <g class=\"eye\"><ellipse cx=\"39\" cy=\"32\" rx=\"3.4\" ry=\"4.2\" fill=\"#173e70\"/><circle cx=\"40.2\" cy=\"30.6\" r=\"1.2\" fill=\"#fff\"/></g> <circle class=\"cheek\" cx=\"20\" cy=\"38\" r=\"2.3\" fill=\"#f7a1a1\" opacity=\".7\"/><circle class=\"cheek\" cx=\"44\" cy=\"38\" r=\"2.3\" fill=\"#f7a1a1\" opacity=\".7\"/> <path class=\"mouth m-ok\" d=\"M27 39.5 q5 3.5 10 0\" stroke=\"#173e70\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/> <path class=\"mouth m-happy\" d=\"M26 38.5 q6 6 12 0 z\" fill=\"#173e70\"/> <path class=\"mouth m-worry\" d=\"M27 41.5 q5 -3 10 0\" stroke=\"#173e70\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/> </g> <rect x=\"22\" y=\"55\" width=\"20\" height=\"8\" rx=\"4\" fill=\"url(#botBody)\"/> </svg>";

  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const stem = w => { for (const suf of ['ului', 'ilor', 'elor', 'ul', 'le', 'ii', 'ei', 'ea', 'a', 'e', 'i']) if (w.endsWith(suf) && w.length - suf.length >= 4) return w.slice(0, -suf.length); return w; };
  const STOP = new Set(('ce este e sunt care cum unde cand cat cate cati de da in la pe cu si sau un o ar al ale ai fi are am ai nu se mi imi spune spuneti arata explica explicatie despre mai ceva vreau vrei vreau stiu cum se numeste numesc inseamna inseamna ma poti poate pot fac face fie dintre intre pentru ca ce-i cine ceea acest aceasta lectia lectie notiunea notiune').split(' '));
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }
    kids.flat().forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  };

  // ---------- baza de cunoștințe: toate noțiunile ----------
  const ALL = [];
  D.units.forEach(u => u.lessons.forEach(l => (l.theory || []).forEach(t => ALL.push({ t, l, u, term: norm(t.term), text: norm(t.text), lt: norm(l.title) }))));
  const themesOf = l => THEMES.filter(t => t.lessons.includes(l.id));
  const lessonById = id => { for (const u of D.units) for (const l of u.lessons) if (l.id === id) return { l, u }; return null; };
  const plain = s => String(s).replace(/\[\[|\]\]|\{\{|\}\}/g, '');
  // [[cuvânt]] = subliniat, {{desinență}} = colorat (ca în lecții)
  function rich(str) {
    const root = document.createDocumentFragment(), stack = [root];
    String(str).replace(/(^|\n)((?:pozitiv|comparativ|superlativ)[^:\n]*)(?=:)/gi, '$1^^$2^^').split(/(\[\[|\]\]|\{\{|\}\}|\^\^)/).forEach(part => {
      if (part === '^^') { if (stack[stack.length - 1].className === 'hd') stack.pop(); else { const e = h('b', { class: 'hd' }); stack[stack.length - 1].appendChild(e); stack.push(e); } }
      else if (part === '[[' || part === '{{') { const e = h('span', { class: part === '[[' ? 'hw' : 'hm' }); stack[stack.length - 1].appendChild(e); stack.push(e); }
      else if (part === ']]' || part === '}}') { if (stack.length > 1) stack.pop(); }
      else if (part) stack[stack.length - 1].appendChild(document.createTextNode(part));
    });
    return root;
  }
  const cut = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;

  // ---------- întrebări despre folosirea aplicației (scrise dinainte) ----------
  const FAQ = [
    { k: /(cum|de unde).*(invat|incep|folos|studi)|ajutor|cum merge/, q: 'Cum învăț cu aplicația?',
      a: 'Alege o lecție. La „Teorie” citești definițiile, la „Flashcarduri” te autotestezi, iar la „Exersează” primești întrebări. O noțiune e înțeleasă când o declari ȘI treci testele ei.', go: ['#/', 'Mergi la lecții'] },
    { k: /progres|inteles|acoper|cat am|statistic/, q: 'Cum văd ce am înțeles?',
      a: 'Pe pagina „Progres” vezi noțiunile înțelese, cele slabe și lecțiile terminate. Fiecare unitate arată și câte noțiuni ai acoperit.', go: ['#/stats', 'Deschide Progres'] },
    { k: /greseal|recapitul|repet|test|examen/, q: 'Cum recapitulez?',
      a: '„Recapitulare mixtă” îți dă 15 întrebări din toate lecțiile și reține greșelile. „Recapitulare pe teme” strânge într-un loc tot ce ține de o temă, de exemplu verbul.', go: ['#/review', 'Începe recapitularea'] },
    { k: /tipar|print|fisa|imprim|hartie/, q: 'Cum tipăresc o fișă?',
      a: 'În fiecare lecție ai fila „Fișă”, cu definițiile pe o pagină. Apeși „Tipărește”. Poți tipări și toată unitatea sau o temă.', go: ['#/', 'Alege o lecție'] },
    { k: /decor|animal|fundal|culor|tema intunecat|intunecat|mascot/, q: 'Cum schimb decorul?',
      a: 'Din lista de sus alegi Pădure, Ocean, Spațiu, Savană, Fermă sau Liniștit. Butonul rotund ◐ pornește tema întunecată.', go: null },
    { k: /salv|pastr|se pierde|telefon|calculator|browser/, q: 'Unde se salvează progresul?',
      a: 'În browserul în care înveți, pe acel dispozitiv. Dacă folosești alt telefon sau alt browser, începi de la zero.', go: null },
    { k: /glosar|cauta|caut/, q: 'Cum caut un termen?',
      a: 'În „Glosar” scrii un cuvânt (de exemplu „verbul”, „hiat” sau „dativ”) și apar noțiunile, lecția și tema lor. Mă poți întreba și pe mine direct.', go: ['#/glossary', 'Deschide Glosarul'] }
  ];

  // ---------- căutarea răspunsului ----------
  function search(query) {
    const toks = norm(query).split(' ').filter(w => w.length > 2 && !STOP.has(w)).map(stem);
    if (!toks.length) return { toks, hits: [], themes: [] };
    const at = (txt, k) => (' ' + txt).includes(' ' + k);
    const themes = THEMES.filter(t => { const n = norm(t.title); return toks.every(k => at(n, k)); });
    const inTheme = new Set(themes.flatMap(t => t.lessons));
    let hits = [];
    const pass = relaxed => ALL.forEach((x, idx) => {
      let matched = 0, sc = 0;
      toks.forEach(k => {
        const a = at(x.term, k), b = at(x.lt, k), c = at(x.text, k);
        if (a || b || c) matched++;
        sc += (a ? 4 : 0) + (b ? 2 : 0) + (c ? 1 : 0);
      });
      if (relaxed ? !toks.some(k => at(x.term, k) || at(x.lt, k)) : matched < (toks.length <= 2 ? toks.length : Math.ceil(toks.length * 2 / 3)) || !sc) return;
      if (matched === toks.length) sc += 3;
      if (inTheme.has(x.l.id)) sc += 2;
      hits.push({ ...x, sc, idx });
    });
    pass(false);
    if (!hits.length && toks.length > 1) pass(true);
    hits.sort((a, b) => b.sc - a.sc || a.idx - b.idx);
    return { toks, hits, themes };
  }

  // ---------- du-mă la răspuns: deschide lecția, derulează și luminează noțiunea ----------
  function goTo(x) {
    const target = `#/l/${x.l.id}/theory`;
    const after = () => setTimeout(() => {
      const defs = [...document.querySelectorAll('.def')];
      const el = defs.find(d => { const t = d.querySelector('h3'); return t && t.textContent.trim() === x.t.term; });
      if (!el) return;
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      el.classList.remove('found'); void el.offsetWidth; el.classList.add('found');
    }, 120);
    if (location.hash === target) { window.dispatchEvent(new Event('hashchange')); } else location.hash = target;
    after();
    if (innerWidth < 700) close();
  }

  // ---------- fereastra ----------
  const pop = h('div', { class: 'helper-pop', role: 'dialog', 'aria-label': 'Întreabă asistentul', hidden: '' });
  const head = h('div', { class: 'helper-head' });
  const chips = h('div', { class: 'helper-qs' });
  const out = h('div', { class: 'helper-out', 'aria-live': 'polite' });
  const input = h('input', { type: 'text', maxlength: '120', placeholder: 'Scrie întrebarea ta (ex: ce este hiatul?)', 'aria-label': 'Întrebarea ta' });
  const form = h('form', { class: 'helper-form' }, input, h('button', { type: 'submit', class: 'btn' }, 'Întreabă'));
  head.append(h('div', { class: 'helper-face', 'aria-hidden': 'true' }), h('div', { class: 'helper-title' }, h('strong', {}, 'Întreabă-mă'), h('span', {}, 'Răspund din lecțiile tale și te duc la locul lor.')),
    h('button', { type: 'button', class: 'helper-x', 'aria-label': 'Închide', onclick: () => close() }, '×'));
  pop.append(head, chips, form, out, h('p', { class: 'helper-note', title: 'Răspunsurile sunt luate din textul lecțiilor, nu de la o inteligență artificială.' }, 'Răspunsurile vin din textul lecțiilor. Nu e inteligență artificială.'));
  document.body.append(pop);
  head.firstChild.innerHTML = ROBOT.replace(/ id="bot/g, ' id="hbot').replace(/url\(#bot/g, 'url(#hbot');

  function suggestions() {
    const m = location.hash.match(/#\/l\/([^/]+)/), cur = m && lessonById(m[1]);
    const list = [];
    if (cur && cur.l.theory && cur.l.theory.length) {
      const important = cur.l.theory.find(t => t.important) || cur.l.theory[0];
      list.push('Ce este ' + plain(important.term).toLowerCase() + '?');
      list.push('Ce învăț în lecția aceasta?');
    }
    list.push('💡 Un sfat de învățat', 'Ce este verbul?', 'Ce este hiatul?', 'Cum învăț cu aplicația?', 'Cum văd ce am înțeles?');
    return [...new Set(list)].slice(0, 6);
  }
  function drawChips() { chips.replaceChildren(...suggestions().map(q => h('button', { type: 'button', class: 'askq', onclick: () => ask(q) }, q))); }

  function noteCard(x, big) {
    const body = x.t.textM || x.t.text, exs = x.t.examplesM || x.t.examples || [];
    const marked = /\[\[|\{\{/.test(body + exs.join(''));
    return h('div', { class: 'helper-card' },
      h('div', { class: 'kind' }, `Unitatea ${x.u.unit.number} · lecția ${x.l.number} · ${x.l.title}`),
      h('b', {}, rich(x.t.termM || x.t.term)), h('p', {}, rich(big ? body : cut(body, 150))),
      big && exs.length ? h('p', { class: 'helper-ex' }, exs.some(e => /\s/.test(String(e).replace(/\[\[|\]\]|\{\{|\}\}/g, '')))
        ? ['Exemple:', ...exs.flatMap(e => [h('br'), '• ', rich(e)])]
        : ['Exemple: ', ...exs.flatMap((e, i) => [i ? ' · ' : '', rich(e)])]) : null,
      big && marked ? h('p', { class: 'helper-legend' }, h('span', { class: 'hw' }, 'subliniat'), ' = cuvântul despre care vorbim · ', h('span', { class: 'hm' }, 'colorat'), ' = desinența sau grupul de litere') : null,
      h('button', { type: 'button', class: 'btn' + (big ? '' : ' ghost'), onclick: () => goTo(x) }, big ? '📍 Du-mă la răspuns' : 'Vezi în lecție →'));
  }
  function say(who, content) { pop.classList.add('answered'); out.scrollTop = 0; out.replaceChildren(h('div', { class: 'helper-q' }, who), ...content); out.scrollIntoView({ block: 'nearest' }); }

  function ask(question) {
    const q = String(question).trim(); if (!q) return;
    if (q.startsWith('💡')) { window.FUN && FUN.tip(); close(); return; }
    input.value = q;
    const n = norm(q), parts = [];
    // lecția curentă
    if (/(lectia|lectie).*(asta|aceasta|aceasta)|ce invat|despre ce e/.test(n)) {
      const m = location.hash.match(/#\/l\/([^/]+)/), cur = m && lessonById(m[1]);
      if (cur && cur.l.theory && cur.l.theory.length) {
        parts.push(h('p', {}, `Lecția „${cur.l.title}” are ${cur.l.theory.length} noțiuni. Cele marcate ca importante:`));
        const imp = cur.l.theory.filter(t => t.important).slice(0, 3);
        (imp.length ? imp : cur.l.theory.slice(0, 3)).forEach(t => parts.push(noteCard({ t, l: cur.l, u: cur.u }, false)));
        window.FUN && FUN.helperSaid && FUN.helperSaid(true);
        return say(q, parts);
      }
    }
    const faq = FAQ.find(f => f.k.test(n));
    const r = search(q);
    if (faq) {
      parts.push(h('div', { class: 'helper-card' }, h('b', {}, faq.q), h('p', {}, faq.a),
        faq.go && h('a', { class: 'btn', href: faq.go[0], onclick: () => { if (innerWidth < 700) close(); } }, faq.go[1])));
    }
    if (faq && r.hits.length && r.hits[0].sc < 7) r.hits.length = 0;
    if (r.hits.length) {
      if (!faq) parts.push(h('p', {}, 'Am găsit asta:'));
      parts.push(noteCard(r.hits[0], !faq));
      const more = r.hits.filter((x, i) => i > 0 && x.term !== r.hits[0].term && x.sc >= r.hits[0].sc * 0.6).slice(0, 3);
      if (more.length) parts.push(h('p', { class: 'muted' }, 'Vezi și:'), ...more.map(x => noteCard(x, false)));
    }
    if (r.themes.length) parts.push(h('p', {}, r.themes.map(t => h('a', { class: 'btn ghost', href: '#/topic/' + t.id, onclick: () => { if (innerWidth < 700) close(); } }, `${t.icon} Recapitulare: ${t.title}`))));
    if (!parts.length) {
      parts.push(h('div', { class: 'helper-card' }, h('b', {}, 'Nu am găsit un răspuns.'),
        h('p', {}, 'Încearcă un singur termen din lecții, de exemplu „hiat”, „dativ” sau „gerunziu”. Sau caută în glosar.'),
        h('a', { class: 'btn ghost', href: '#/glossary', onclick: () => { if (innerWidth < 700) close(); } }, '🔎 Deschide Glosarul')));
    }
    window.FUN && FUN.helperSaid && FUN.helperSaid(parts.length > 0 && (r.hits.length > 0 || !!faq));
    say(q, parts);
  }
  form.onsubmit = e => { e.preventDefault(); ask(input.value); };

  function open() { pop.hidden = false; BOTS.forEach(b => b.wave(clock())); pop.classList.remove('answered'); drawChips(); setTimeout(() => input.focus({ preventScroll: true }), 50); document.body.classList.add('helper-open'); document.querySelector('.mascot') && document.querySelector('.mascot').classList.add('seen'); }
  function close() { pop.hidden = true; document.body.classList.remove('helper-open'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) close(); });
  // ---------- robotul 3D (three.js, ca în original); fără bibliotecă rămâne robotul desenat ----------
  const BOTS = [];
  function makeBot(w, h) {
    var T = window.THREE; if (!T) return null;
    var ren; try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setSize(w, h);
    ren.outputEncoding = T.sRGBEncoding;
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(28, w / h, 0.1, 50);
    cam.position.set(0, 0.35, 7.2); cam.lookAt(0, 0.15, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x5a6a85, 0.9));
    var key = new T.DirectionalLight(0xffffff, 0.9); key.position.set(-3, 4, 5); scene.add(key);
    var rim = new T.DirectionalLight(0x9cc8ff, 0.6); rim.position.set(3, 1, -3); scene.add(rim);
    var std = function (c, r, m, e) { return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0, emissive: e || 0x000000 }); };
    var g = new T.Group(); scene.add(g);
    var head = new T.Group(); g.add(head);
    // body: soft rounded shell
    var shell = new T.Mesh(new T.SphereGeometry(1, 64, 48), std(0x3f86d8, 0.32, 0.15)); shell.scale.set(1.08, 0.95, 0.92); head.add(shell);
    // face screen
    var screen = new T.Mesh(new T.SphereGeometry(1, 64, 48), std(0x0f2440, 0.18, 0.3)); screen.scale.set(0.8, 0.6, 0.42); screen.position.set(0, 0.02, 0.6); head.add(screen);
    // eyes and mouth glow
    var glow = new T.MeshStandardMaterial({ color: 0x8ff0ff, emissive: 0x4fdcff, emissiveIntensity: 1.1, roughness: 0.3 });
    var eyes = [-0.3, 0.3].map(function (x) { var e = new T.Mesh(new T.SphereGeometry(1, 32, 24), glow); e.scale.set(0.12, 0.17, 0.06); e.position.set(x, 0.08, 1.0); head.add(e); return e; });
    var mouth = new T.Mesh(new T.TorusGeometry(0.15, 0.035, 12, 32, Math.PI), glow); mouth.position.set(0, -0.2, 1.0); mouth.rotation.z = Math.PI; head.add(mouth);
    // ears, antenna
    [-1, 1].forEach(function (s) { var ear = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.14, 32), std(0x1c4f8f, 0.35, 0.2)); ear.rotation.z = Math.PI / 2; ear.position.set(s * 1.07, 0.02, 0); head.add(ear); });
    var stalk = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.42, 16), std(0x1c4f8f, 0.4)); stalk.position.y = 1.08; head.add(stalk);
    var tipMat = new T.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffb300, emissiveIntensity: 0.8, roughness: 0.3 });
    var tip = new T.Mesh(new T.SphereGeometry(0.13, 32, 24), tipMat); tip.position.y = 1.34; head.add(tip);
    // little arms
    var arms = [-1, 1].map(function (s) { var a = new T.Mesh(new T.SphereGeometry(1, 32, 24), std(0x2f6fb8, 0.35, 0.1)); a.scale.set(0.16, 0.24, 0.16); a.position.set(s * 1.0, -0.62, 0.15); g.add(a); return a; });
    var self = { el: ren.domElement, mood: 'ok', hopAt: -9, look: 0, lookY: 0, waveAt: -9 };
    self.wave = function (t) { self.waveAt = t; self.hopAt = t; };
    self.setMood = function (m) {
      self.mood = m;
      tipMat.color.set(m === 'worry' ? 0xff8a65 : 0xffd54f); tipMat.emissive.set(m === 'worry' ? 0xff5722 : 0xffb300);
      mouth.rotation.z = Math.PI; mouth.position.y = -0.2;
      mouth.scale.set(m === 'happy' ? 1.7 : 1, m === 'happy' ? 1.7 : 1, 1); mouth.position.y = m === 'happy' ? -0.24 : -0.2;
    };
    self.hop = function (t) { self.hopAt = t; };
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    self.tick = function (t) {
      self.lastT = t;
      var a = still ? 0 : 1, dt = t - self.hopAt, hop = dt < 0.6 ? Math.sin(dt / 0.6 * Math.PI) * 0.35 : 0;
      var cheer = self.mood === 'happy' && dt < 2.2 ? dt / 2.2 * Math.PI * 2 : 0;
      g.position.y = a * (Math.sin(t * 1.8) * 0.07 + hop);
      g.rotation.y = a * (Math.sin(t * 0.6) * 0.2 + self.look * 0.75) + cheer;
      head.rotation.x = a * self.lookY * 0.5;
      head.rotation.z = a * (self.mood === 'worry' ? Math.sin(t * 1.3) * 0.08 : Math.sin(t * 0.9) * 0.04);
      var wd = t - self.waveAt, waving = wd >= 0 && wd < 2.2, bd = wd - 0.1;
      var blink = ((t % 4.3) < 0.13 || (bd > 0 && bd < 0.14) || (bd > 0.35 && bd < 0.49)) ? 0.15 : 1;
      eyes.forEach(function (e) { e.scale.y = 0.17 * blink; e.position.x = Math.sign(e.position.x) * 0.3 + self.look * 0.1; e.position.y = 0.08 - self.lookY * 0.08; });
      arms.forEach(function (arm, i) { if (i && waving) { arm.position.set(1.18, -0.05, 0.2); arm.rotation.z = a * Math.sin(wd * 15) * 0.7; return; } arm.position.set((i ? 1 : -1) * 1.0, -0.62, 0.15); arm.rotation.z = a * (self.mood === 'happy' && dt < 2.2 ? (i ? -1 : 1) * Math.sin(t * 9) * 0.6 : Math.sin(t * 1.8 + i) * 0.15); });
      tipMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 3.5);
      ren.render(scene, cam);
    };
    BOTS.push(self); return self;
  }
  let mascotBot = null, faceBot = null, moodTimer = 0;
  const T0 = performance.now(), clock = () => (performance.now() - T0) / 1000;
  const visible = el => el.isConnected && el.offsetWidth > 0;
  function init3D() {
    const mascotEl = document.querySelector('.mascot'), faceEl = head.firstChild;
    const W = innerWidth >= 900 ? 116 : 80; mascotBot = makeBot(W, Math.round(W * 1.11)); faceBot = makeBot(58, 64);
    if (!mascotBot) return;
    mascotEl.replaceChildren(mascotBot.el); mascotEl.classList.add('bot3d');
    if (faceBot) faceEl.replaceChildren(faceBot.el);
    let mx = innerWidth / 2, my = innerHeight / 2, lockT = 0;
    const aim = (x, px, py) => { const r = x.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; x.look = Math.max(-1, Math.min(1, (px - cx) / 350)); x.lookY = Math.max(-1, Math.min(1, (py - cy) / 300)); };
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (clock() < lockT) return; BOTS.forEach(x => aim(x, mx, my)); });
    // la fiecare întrebare nouă robotul se uită ~2,8 s la text
    const lookQ = q => { const r = q.getBoundingClientRect(), px = r.left + Math.min(r.width / 2, 160), py = r.top + r.height / 2; lockT = clock() + 2.8; BOTS.forEach(x => aim(x, px, py)); setTimeout(() => { if (clock() >= lockT - 0.05) BOTS.forEach(x => aim(x, mx, my)); }, 2900); };
    new MutationObserver(() => { const q = document.querySelector('.q:not([data-seen])'); if (q) { q.dataset.seen = 1; lookQ(q); } }).observe(document.body, { childList: true, subtree: true });
    (function loop() { const t = clock(); BOTS.forEach(x => { if (visible(x.el)) x.tick(t); }); requestAnimationFrame(loop); })();
  }
  function react(mood) {
    BOTS.forEach(b => { b.setMood(mood); b.hop(clock()); });
    clearTimeout(moodTimer); if (mood !== 'ok') moodTimer = setTimeout(() => BOTS.forEach(b => b.setMood('ok')), 2600);
  }
  if (window.THREE) init3D();
  else { const s = document.createElement('script'); s.async = true; s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = () => window.THREE && init3D(); s.onerror = () => {}; document.head.append(s); }

  window.HELPER = { open, close, toggle: () => pop.hidden ? open() : close(), robot: ROBOT, react };
  if (window.FUN && FUN.bindHelper) FUN.bindHelper();
})();
