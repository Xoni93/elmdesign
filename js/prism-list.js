/* Prism Spectrum List : section « Notre méthode ».
   Un faisceau descend, traverse un prisme et se divise en lignes de couleur (une par étape) ;
   les étapes s'allument quand leur ligne les atteint. Les tracés sont recalculés à chaque redimensionnement. */
(() => {
  const root = document.querySelector('.prism-list');
  if (!root) return;
  const svg = root.querySelector('.prism-svg');
  const rows = [...root.querySelectorAll('.prism-row')];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  // Dégradés + éléments créés une seule fois
  const defs = el('defs', {});
  const g1 = el('linearGradient', { id: 'prism-beam-grad', x1: 0, y1: 0, x2: 0, y2: 1 });
  g1.append(el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '0' }), el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '.9' }));
  const g2 = el('linearGradient', { id: 'prism-shape-grad', x1: 0, y1: 0, x2: 1, y2: 1 });
  g2.append(el('stop', { offset: '0', 'stop-color': '#8B5CF6' }), el('stop', { offset: '1', 'stop-color': '#22D3EE' }));
  defs.append(g1, g2);
  const beam = el('path', { class: 'prism-beam', pathLength: 1 });
  const shape = el('path', { class: 'prism-shape' });
  svg.append(defs, beam);
  const lines = rows.map((row) => {
    const c = getComputedStyle(row).getPropertyValue('--c').trim();
    const i = getComputedStyle(row).getPropertyValue('--i').trim();
    const track = el('path', { class: 'prism-track', pathLength: 1, stroke: c, style: `--i:${i}` });
    const pulse = el('path', { class: 'prism-pulse', pathLength: 1, stroke: c, style: `--i:${i}` });
    svg.append(track, pulse);
    return { row, track, pulse };
  });
  svg.append(shape); // le prisme passe devant les lignes

  const layout = () => {
    const box = root.getBoundingClientRect();
    const gutter = parseFloat(getComputedStyle(root).paddingLeft);
    const px = Math.round(gutter * 0.38), py = parseFloat(getComputedStyle(root).paddingTop) - 30;
    const s = gutter < 80 ? 9 : 12; // taille du prisme
    beam.setAttribute('d', `M${px} 0 L${px} ${py - s * .6}`);
    shape.setAttribute('d', `M${px - s} ${py - s * .6} L${px + s} ${py - s * .6} L${px} ${py + s} Z`); // prisme pointe en bas : la lumière entre par le haut et ressort en spectre
    const spread = gutter < 80 ? 5 : 8, n = lines.length;
    lines.forEach(({ row, track, pulse }, k) => {
      const dot = row.querySelector('.prism-dot').getBoundingClientRect();
      const xd = dot.left - box.left + dot.width / 2, yd = dot.top - box.top + dot.height / 2;
      // 1re étape = ligne la plus à droite : les lignes tournent vers les cartes sans se croiser
      const xi = px + ((n - 1) / 2 - k) * spread, y0 = py + s, r = Math.min(26, (xd - xi) * .6);
      const d = `M${px} ${y0} C${px} ${y0 + 10} ${xi} ${y0 + 8} ${xi} ${y0 + 22} L${xi} ${yd - r} Q${xi} ${yd} ${xi + r} ${yd} L${xd} ${yd}`;
      track.setAttribute('d', d); pulse.setAttribute('d', d);
    });
  };
  layout();
  new ResizeObserver(layout).observe(root);

  // Allumage au premier passage, puis l'impulsion ne tourne que si la section est visible
  root.classList.add('prism-ready');
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) root.classList.add('prism-on');
    root.classList.toggle('prism-visible', en.isIntersecting);
  }, { threshold: 0.25 }).observe(root);

  // Survol d'une étape (souris) : sa ligne s'intensifie
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    lines.forEach(({ row, track }) => {
      row.addEventListener('mouseenter', () => { root.setAttribute('data-hover', ''); track.classList.add('is-hot'); });
      row.addEventListener('mouseleave', () => { root.removeAttribute('data-hover'); track.classList.remove('is-hot'); });
    });
  }
})();
