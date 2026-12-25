/* Adaptat din matematica/tests/e2e.browser.js (lecțiile fără exerciții sunt sărite).
 * Test complet în browser: deschide fiecare pagină și rezolvă prin interfață toate seturile cu răspunsurile din aplicație.
 * Rulare (pe pagina deschisă a aplicației):  await import('/tests/e2e.browser.js')  apoi citește window.__e2e.
 * Datele salvate nu sunt atinse; după test, reîncarcă pagina ca să le vezi din nou. */
window.__e2e = { done: false, pages: 0, sets: 0, answered: 0, problems: [], errors: [] };
(async () => {
  const R = window.__e2e;
  // ruta se desenează sincron la „hashchange"; ajunge o microsarcină (cronometrele sunt încetinite în file ascunse)
  const tick = () => Promise.resolve();
  addEventListener('error', e => R.errors.push(e.message));
  const cerr = console.error;
  console.error = (...a) => { R.errors.push(String(a[0])); cerr(...a); };
  // până la reîncărcare, cheile aplicației se citesc și se scriu doar în memorie: răspunsurile testului nu ajung în progres, puncte sau statistici
  const KEYS = new Set(['rom6-v1', 'rom6-scene', 'rom6-xp', 'stat:romana']), mem = new Map(), P = Storage.prototype;
  const { getItem, setItem, removeItem } = P, fake = (s, k) => s === localStorage && KEYS.has(k);
  P.getItem = function (k) { return fake(this, k) ? (mem.has(k) ? mem.get(k) : null) : getItem.call(this, k); };
  P.setItem = function (k, v) { if (fake(this, k)) mem.set(k, String(v)); else setItem.call(this, k, v); };
  P.removeItem = function (k) { if (fake(this, k)) mem.delete(k); else removeItem.call(this, k); };
  const sel = document.getElementById('scene-pick'); sel.value = 'linistit'; sel.onchange();
  const app = document.getElementById('app');
  const txt = s => String(s).replace(/\[\[|\]\]|\{\{|\}\}|\^\^/g, '');
  const RAW = /\{\{|\}\}|\^\{|_\{|~\{|&\{|\*\*|undefined|null|\[object|NaN|\^\(|\$/;
  let navs = 0;
  const go = async hash => {
    // Chrome ignoră navigările peste ~200 în 10 secunde: pauză după fiecare 150
    if (++navs % 150 === 0) await new Promise(r => setTimeout(r, 11000));
    const wait = () => new Promise(r => addEventListener('hashchange', r, { once: true }));
    if (location.hash === hash) { const p = wait(); location.hash = '#/stats'; await p; }
    if (location.hash !== hash) { const p = wait(); location.hash = hash; await p; }
    await tick();
    R.pages++;
    const t = app.textContent + [...app.querySelectorAll('option')].map(o => o.textContent).join(' ');
    const m = t.match(RAW);
    if (m) R.problems.push(`${hash} notație neredată: ${t.slice(Math.max(0, m.index - 30), m.index + 30)}`);
    if (document.documentElement.scrollWidth > innerWidth + 2) R.problems.push(`${hash} derulare laterală`);
  };
  const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent.startsWith(label));
  const rowsOf = box => [...box.querySelectorAll('.pairrow b')].map(b => b.textContent);
  const matches = (box, q) => {
    if (box.querySelector('.q').textContent !== txt(q.q)) return false;
    const opts = [...box.querySelectorAll('.opt')].map(b => b.textContent);
    if (q.type === 'mcq') return opts.length === q.options.length && q.options.every(x => opts.includes(txt(x)));
    if (q.type === 'tf') return opts[0] === 'Adevărat';
    if (q.type === 'fill') return !!box.querySelector('input.txt');
    const rows = rowsOf(box);
    return q.type === 'match' ? q.pairs.every(p => rows.includes(txt(p[0]))) : rows.length > 0 && q.items.every(i => rows.includes(txt(i.t)));
  };
  const solve = (box, q) => {
    if (q.type === 'mcq') { const o = [...box.querySelectorAll('.opt')].find(b => b.textContent === txt(q.options[q.answer])); if (o) o.click(); }
    else if (q.type === 'tf') box.querySelectorAll('.opt')[q.answer ? 0 : 1].click();
    else if (q.type === 'fill') { box.querySelector('input.txt').value = q.answers[0]; button(box, 'Verifică').click(); }
    else {
      const rows = rowsOf(box);
      box.querySelectorAll('select').forEach((s, k) => {
        s.value = q.type === 'match' ? q.pairs.find(p => txt(p[0]) === rows[k])[1] : String(q.items.find(i => txt(i.t) === rows[k]).c);
      });
      button(box, 'Verifică').click();
    }
  };
  // lecțiile adaugă la sfârșitul setului întrebări de recapitulare din lecțiile trecute: le căutăm între cele deja văzute
  const vazute = [];
  const run = async (items, label) => {
    const box = app.querySelector('.q').closest('.card');
    vazute.push(...items);
    for (let n = 0; !box.querySelector('.big') && n < items.length + 50; n++) {
      const q = items.find(x => matches(box, x)) || vazute.find(x => matches(box, x));
      if (!q) { R.problems.push(`${label} întrebare negăsită: ${box.querySelector('.q').textContent}`); return; }
      solve(box, q);
      const fb = box.querySelector('.fb');
      if (!fb || !fb.classList.contains('ok')) R.problems.push(`${label} răspunsul corect respins: ${q.q}`); else R.answered++;
      if (RAW.test(box.textContent)) R.problems.push(`${label} notație neredată în întrebare: ${q.q}`);
      [...box.querySelectorAll('button')].pop().click();
      await tick();
    }
    R.sets++;
    const big = box.querySelector('.big');
    if (!big || big.textContent !== '100%') R.problems.push(`${label} scor ${big && big.textContent}`);
  };
  try {
    await go('#/');
    for (const u of DATA.units) {
      await go('#/u/' + u.unit.id);
      await go('#/print/' + u.unit.id);
      for (const l of u.lessons) {
        for (const tab of ['theory', 'cards', 'sheet']) {
          await go(`#/l/${l.id}/${tab}`);
          if (tab === 'theory' && app.querySelectorAll('svg.fig').length !== l.theory.filter(t => t.figure).length) R.problems.push(l.id + ' figuri lipsă');
        }
        if (l.quiz && l.quiz.length) { await go(`#/l/${l.id}/quiz`); await run(l.quiz, l.id); }
      }
    }
    await go('#/topics');
    for (const t of THEMES) { await go('#/topic/' + t.id); await go('#/print-topic/' + t.id); }
    if (window.GEN) await go('#/practice');
    for (const g of (window.GEN || [])) {
      const made = [], orig = g.make;
      g.make = () => { const q = orig(); made.push(q); return q; };
      await go('#/practice/' + g.id);
      await run(made, 'antrenament ' + g.id);
      g.make = orig;
    }
    for (const hash of ['#/glossary', '#/review', '#/stats']) await go(hash);
  } catch (e) { R.errors.push(String(e && e.stack || e)); }
  R.done = true;
})();
