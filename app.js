/* Limba română cl. a VI-a – setările aplicației de lecții.
   Paginile (lecții, teorie, exerciții, glosar, progres) vin din nucleul comun shared/lectii.v1.js. */
Lectii.start({
  statistici: { app: 'romana', eticheta: 'Limba română' }, // jurnalul de răspunsuri (shared/statistici.v1.js)
  cheie: 'rom6-v1', // progresul salvat al elevilor rămâne același
  titlu: 'Limba română – clasa a VI-a',
  // text marcat: [[cuvântul despre care vorbim]] = subliniat, {{desinență / grup de litere}} = colorat. Pot fi imbricate: [[căuta{{se}}m]]
  rich(str, { h }) {
    const root = document.createDocumentFragment();
    const stack = [root];
    String(str).replace(/(^|\n)((?:pozitiv|comparativ|superlativ)[^:\n]*)(?=:)/gi, '$1^^$2^^').split(/(\[\[|\]\]|\{\{|\}\}|\^\^)/).forEach(part => {
      if (part === '^^') { if (stack[stack.length - 1].className === 'hd') stack.pop(); else { const e = h('b', { class: 'hd' }); stack[stack.length - 1].appendChild(e); stack.push(e); } }
      else if (part === '[[' || part === '{{') { const e = h('span', { class: part === '[[' ? 'hw' : 'hm' }); stack[stack.length - 1].appendChild(e); stack.push(e); }
      else if (part === ']]' || part === '}}') { if (stack.length > 1) stack.pop(); }
      else if (part) stack[stack.length - 1].appendChild(document.createTextNode(part));
    });
    return root;
  },
  // exemple formate din mai multe cuvinte (de ex. gradele de comparație) se scriu pe rânduri separate; cuvintele singure stau pe un rând, între „·”
  exList(t, label, { h, rich }) {
    const ex = t.examplesM || t.examples || [];
    if (ex.some(e => /\s/.test(String(e).replace(/\[\[|\]\]|\{\{|\}\}/g, '')))) return [label.trim(), ...ex.flatMap(e => [h('br'), '• ', rich(e)])];
    return ex.flatMap((e, i) => [i ? ' · ' : label, rich(e)]);
  },
  legenda: ({ h, rich }) => h('p', { class: 'legend' }, 'Legendă: ', rich('[[cuvântul despre care vorbim]]'), ' · ', rich('{{desinența sau grupul de litere}}'), ' care arată timpul, modul, cazul etc.'),
  texte: { subsolFisa: 'Română cl. a VI-a · după manualul Art Klett (MEN 5022/2023)' },
});
