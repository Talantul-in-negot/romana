/* Setările părții jucăușe pentru româna; codul e în shared/fun.v1.js */
Fun.start({
  cheie: 'rom6-scene',
  robot: true,
  sfaturi: ['Dă un exemplu al tău pentru fiecare noțiune.'],
  // nori pufoși, albi, care trec lent de la stânga la dreapta
  nori(s, el, curent) {
    if (curent === 'linistit') return [];
    // [lățime px, % de sus, secunde pentru o traversare, opacitate, px de sus pe telefon]
    const NORI = [[210, 7, 95, 0.95, 103], [130, 19, 70, 0.85, 108], [260, 30, 120, 0.9, 101], [170, 13, 85, 0.8, 110], [120, 40, 105, 0.75, 106]];
    return NORI.map(([w, top, dur, op, tm], i) => {
      const n = el('cloud');
      n.style.cssText = `--w:${w}px;--t:${top}%;--tm:${tm}px;opacity:${op};animation-duration:${dur}s;animation-delay:${-i * dur / NORI.length}s`;
      return n;
    });
  },
});
