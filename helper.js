/* Asistentul: robotul răspunde din noțiunile aplicației și te duce la locul unde e răspunsul.
   Răspunsurile vin din textul lecțiilor (nu e inteligență artificială). */
(function () {
  'use strict';
  const D = window.DATA, THEMES = window.THEMES || [];
  if (!D || !window.Robotel) return;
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
    { k: /salv|pastr|se pierde|telefon|calculator|browser/, q: 'Unde se salvează progresul?',
      a: 'În browserul în care înveți, pe acel dispozitiv. Ca să îl muți pe alt telefon sau browser, scrie-mi „Deschide statisticile”, apasă „Salvează progresul”, apoi pe celălalt dispozitiv „Încarcă progres”.', go: null },
    { k: /progres|inteles|acoper|cat am|statistic/, q: 'Cum văd ce am înțeles?',
      a: 'Pe pagina „Progres” vezi noțiunile înțelese, cele slabe și lecțiile terminate. Fiecare unitate arată și câte noțiuni ai acoperit.', go: ['#/stats', 'Deschide Progres'] },
    { k: /greseal|recapitul|repet|test|examen/, q: 'Cum recapitulez?',
      a: '„Recapitulare mixtă” îți dă 15 întrebări din toate lecțiile și reține greșelile. „Recapitulare pe teme” strânge într-un loc tot ce ține de o temă, de exemplu verbul.', go: ['#/review', 'Începe recapitularea'] },
    { k: /tipar|print|fisa|imprim|hartie/, q: 'Cum tipăresc o fișă?',
      a: 'În fiecare lecție ai fila „Fișă”, cu definițiile pe o pagină. Apeși „Tipărește”. Poți tipări și toată unitatea sau o temă.', go: ['#/', 'Alege o lecție'] },
    { k: /decor|animal|fundal|culor|tema intunecat|intunecat|mascot/, q: 'Cum schimb decorul?',
      a: 'Din lista de sus alegi Pădure, Ocean, Spațiu, Savană, Fermă sau Liniștit. Butonul rotund ◐ pornește tema întunecată.', go: null },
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
    // căutarea comună (shared/robotel.v2.js); bonus pentru lecțiile din temele găsite; noțiunea cu numele exact trece prima
    // („subiectul” e „Subiectul”, nu „Momentele subiectului literar”)
    const exact = x => { const t = x.term.split(' ').filter(w => w.length > 2 && !STOP.has(w)).map(stem); return t.length === toks.length && toks.every(k => t.includes(k)); };
    const { hits } = Robotel.cauta(ALL, query, { norm, stem, stop: STOP, bonus: x => inTheme.has(x.l.id) ? 2 : 0 });
    const i = hits.findIndex(exact); if (i > 0) hits.unshift(Object.assign(hits.splice(i, 1)[0], { sc: hits[0].sc }));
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

  const close = () => Robotel.close();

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

  function answer(question) {
    const q = String(question).trim(); if (!q) return;
    if (q.startsWith('💡')) { window.FUN && FUN.tip(); close(); return null; }
    const n = norm(q), parts = [];
    // lecția curentă
    if (/(lectia|lectie).*(asta|aceasta|aceasta)|ce invat|despre ce e/.test(n)) {
      const m = location.hash.match(/#\/l\/([^/]+)/), cur = m && lessonById(m[1]);
      if (cur && cur.l.theory && cur.l.theory.length) {
        parts.push(h('p', {}, `Lecția „${cur.l.title}” are ${cur.l.theory.length} noțiuni. Cele marcate ca importante:`));
        const imp = cur.l.theory.filter(t => t.important).slice(0, 3);
        (imp.length ? imp : cur.l.theory.slice(0, 3)).forEach(t => parts.push(noteCard({ t, l: cur.l, u: cur.u }, false)));
        return { noduri: parts, gasit: true };
      }
    }
    const r = search(q);
    // scheletul răspunsului (întrebări frecvente → rezultat → „Vezi și” → „nu am găsit”) vine din motorul comun
    return Robotel.compune({
      q, faq: FAQ, hits: r.hits, nesigur: true, tema: x => Lectii.tema(x.t, x.l, (x.t.examples || []).length), // cardul mare arată toate exemplele
      carduri: {
        faq: f => h('div', { class: 'helper-card' }, h('b', {}, f.q), h('p', {}, f.a),
          f.go && h('a', { class: 'btn', href: f.go[0], onclick: () => { if (innerWidth < 700) close(); } }, f.go[1])),
        hit: noteCard,
        eticheta: (txt, fel) => fel === 'vezi' ? h('p', { class: 'muted' }, txt) : h('p', {}, txt),
        nimic: () => h('div', { class: 'helper-card' }, h('b', {}, 'Nu am găsit un răspuns.'),
          h('p', {}, 'Încearcă un singur termen din lecții, de exemplu „hiat”, „dativ” sau „gerunziu”. Sau caută în glosar.'),
          h('a', { class: 'btn ghost', href: '#/glossary', onclick: () => { if (innerWidth < 700) close(); } }, '🔎 Deschide Glosarul')),
      },
      post: r.themes.length ? [h('p', {}, r.themes.map(t => h('a', { class: 'btn ghost', href: '#/topic/' + t.id, onclick: () => { if (innerWidth < 700) close(); } }, `${t.icon} Recapitulare: ${t.title}`)))] : [],
      cand: () => ALL.map(x => ({ label: plain(x.t.term), n: x.term })),
    });
  }

  // ---------- fereastra, mascota și robotul 3D vin din motorul comun (shared/robotel.v2.js) ----------
  const hsvg = ROBOT.replace(/ id="bot/g, ' id="hbot').replace(/url\(#bot/g, 'url(#hbot');
  Robotel.init({
    stil: false, mascota: '.mascot', svg: ROBOT, clasaSugestie: 'askq',
    panou: `<div class="helper-pop" role="dialog" aria-label="Întreabă asistentul">
      <div class="helper-head"><div class="helper-face" data-rb="fata" aria-hidden="true">${hsvg}</div>
        <div class="helper-title"><strong>Întreabă-mă</strong><span>Răspund din lecțiile tale și te duc la locul lor.</span></div>
        <button type="button" class="helper-x" data-rb="inchide" aria-label="Închide">×</button></div>
      <div class="helper-qs" data-rb="sugestii"></div>
      <form class="helper-form" data-rb="form"><input type="text" data-rb="intrebare" maxlength="120" placeholder="Scrie întrebarea ta (ex: ce este hiatul?)" aria-label="Întrebarea ta"><button type="submit" class="btn">Întreabă</button></form>
      <div class="helper-out" data-rb="raspuns" aria-live="polite"></div>
      <p class="helper-note" title="Răspunsurile sunt luate din textul lecțiilor, nu de la o inteligență artificială.">Răspunsurile vin din textul lecțiilor. Nu e inteligență artificială.</p></div>`,
    marime: { mic: 80, mare: 116, fata: [58, 64] },
    priveste: { nou: '.q' },
    // „Ce fac acum?” și „Dă-mi un indiciu”: lecțiile, exercițiile și regulile vin din nucleul comun (shared/lectii.v1.js)
    pasi: () => Lectii.pasi(), exerseaza: s => Lectii.exerseaza(s), indiciu: q => Lectii.regula(q), desen: s => rich(s),
    teme: true,
    // „Întreabă-mă tu” și planul de test (shared/antrenor.v1.js)
    limba: true, // „cum se scrie …”, „ce parte de vorbire e …”: spune că nu poate analiza și arată regulile
    evaluare: 'romana', // proba la care ține aplicația: planul și simulările pentru Evaluarea Națională
    seturi: () => Lectii.seturi(), notiuni: () => Lectii.notiuni(), exercitii: () => Lectii.optiuni(),
    pot: 'îți explic o noțiune din lecții și te duc la locul ei',
    sterge: 'Pe pagina „Progres”, butonul „Resetează progresul” șterge lecțiile învățate, punctele și statisticile. Nu se poate anula. Dacă vrei să le păstrezi, apasă întâi „Salvează progresul” în ecranul de statistici.',
    sugestii: suggestions,
    raspunde: answer,
    salut: 'Salut! Întreabă-mă ceva din lecții. Răspund din textul lor și te duc la locul răspunsului.',
    laRaspuns: ok => { window.FUN && FUN.helperSaid && FUN.helperSaid(ok); },
    sinonime: [['subiect omis', 'subiect neexprimat'], ['verb de legatura', 'verb copulativ'], ['terminatie', 'desinenta']],
    laDeschidere: () => { const m = document.querySelector('.mascot'); m && m.classList.add('seen'); },
  });
  if (window.FUN && FUN.bindHelper) FUN.bindHelper();
})();
