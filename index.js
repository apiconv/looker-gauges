/* global lookerStudio */
(function () {
  const root = document.createElement('div');
  root.style.width = '100%';
  root.style.height = '100%';
  root.style.overflow = 'auto';
  root.style.boxSizing = 'border-box';
  root.style.padding = '8px';
  document.body.appendChild(root);

  const num = v => (isFinite(+v) ? +v : 0);
  const parseThr = s => {
    if (!s) return [Infinity, Infinity];
    const [a, b] = String(s).split(',').map(x => +x.trim());
    return [isFinite(a) ? a : Infinity, isFinite(b) ? b : Infinity];
  };
  const colorFor = (v, t1, t2) => (isFinite(t1) && v < t1) ? '#ef4444'
                               : (isFinite(t2) && v < t2) ? '#f59e0b'
                               : '#3b82f6';

  function arcPath(a0, a1, r0, r1) {
    const largeArc = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    const x0 = Math.cos(a0) * r1, y0 = Math.sin(a0) * r1;
    const x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1;
    const x2 = Math.cos(a1) * r0, y2 = Math.sin(a1) * r0;
    const x3 = Math.cos(a0) * r0, y3 = Math.sin(a0) * r0;
    return `M ${x0} ${y0} A ${r1} ${r1} 0 ${largeArc} 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 ${largeArc} 0 ${x3} ${y3} Z`;
  }

  function fmt(n){ try { return Number(n).toLocaleString(undefined,{maximumFractionDigits:2}); } catch { return String(n); } }

  function draw(rows, cfg) {
    root.innerHTML = '';
    const min = num(cfg.style.min.value);
    const max = num(cfg.style.max.value);
    const [t1, t2] = parseThr(cfg.style.thresholds.value);
    const maxCards = num(cfg.style.maxCards.value) || 24;
    const gap = num(cfg.style.gap.value) || 12;
    const showPct = !!cfg.style.showPercentSign.value;
    const topN = num(cfg.style.topN.value) || 0;
    const sortDesc = !!cfg.style.sortDesc.value;

    let data = rows.map(r => ({
      persona: r.dimensionValues?.[0]?.formattedValue || r.dimensionValues?.[0]?.value || '—',
      valor: num(r.metricValues?.[0]?.value ?? r.metricValues?.[0]?.formattedValue)
    }));

    data.sort((a,b) => sortDesc ? b.valor - a.valor : a.valor - b.valor);
    if (topN > 0) data = data.slice(0, topN);
    data = data.slice(0, maxCards);

    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(220px, 1fr))';
    grid.style.gap = `${gap}px`;
    root.appendChild(grid);

    data.forEach(d => {
      const card = document.createElement('div');
      Object.assign(card.style, {
        border:'1px solid #e5e7eb', borderRadius:'12px', background:'#fff',
        padding:'12px', boxShadow:'0 1px 2px rgba(0,0,0,0.05)', display:'flex',
        flexDirection:'column', alignItems:'stretch'
      });
      grid.appendChild(card);

      const title = document.createElement('div');
      Object.assign(title.style, {fontSize:'14px', fontWeight:'600', color:'#374151', marginBottom:'8px'});
      title.textContent = d.persona;
      card.appendChild(title);

      const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('width','100%'); svg.setAttribute('height','160'); card.appendChild(svg);

      const w = card.getBoundingClientRect().width || 240, h = 140;
      const cx = w/2, cy = h*0.95, r = Math.min(w,h)*0.42;
      const pct = Math.max(0, Math.min(1, (d.valor - min)/(max - min)));
      const col = colorFor(d.valor, t1, t2);

      const pathBg = document.createElementNS('http://www.w3.org/2000/svg','path');
      pathBg.setAttribute('d', arcPath(-Math.PI, 0, r*0.7, r));
      pathBg.setAttribute('fill','#e5e7eb');
      pathBg.setAttribute('transform',`translate(${cx},${cy})`);
      svg.appendChild(pathBg);

      const pathVal = document.createElementNS('http://www.w3.org/2000/svg','path');
      pathVal.setAttribute('d', arcPath(-Math.PI, -Math.PI + Math.PI*pct, r*0.7, r));
      pathVal.setAttribute('fill', col);
      pathVal.setAttribute('transform',`translate(${cx},${cy})`);
      svg.appendChild(pathVal);

      const label = document.createElementNS('http://www.w3.org/2000/svg','text');
      label.setAttribute('x', cx); label.setAttribute('y', cy - r*0.15);
      label.setAttribute('text-anchor','middle'); label.setAttribute('font-size', (r*0.35).toFixed(0));
      label.setAttribute('font-weight','700'); label.setAttribute('fill','#111827');
      label.textContent = fmt(d.valor) + (showPct ? ' %' : '');
      svg.appendChild(label);

      const tmin = document.createElementNS('http://www.w3.org/2000/svg','text');
      tmin.setAttribute('x', cx - r); tmin.setAttribute('y', cy + 10);
      tmin.setAttribute('text-anchor','start'); tmin.setAttribute('font-size','11'); tmin.setAttribute('fill','#6b7280');
      tmin.textContent = min + (showPct ? '%' : ''); svg.appendChild(tmin);

      const tmax = document.createElementNS('http://www.w3.org/2000/svg','text');
      tmax.setAttribute('x', cx + r); tmax.setAttribute('y', cy + 10);
      tmax.setAttribute('text-anchor','end'); tmax.setAttribute('font-size','11'); tmax.setAttribute('fill','#6b7280');
      tmax.textContent = max + (showPct ? '%' : ''); svg.appendChild(tmax);
    });
  }

  lookerStudio.on('data', (msg) => {
    const rows = msg?.data?.tables?.DEFAULT?.rows || [];
    draw(rows, msg.config);
  });

  window.addEventListener('resize', () => {
    lookerStudio.getData().then(msg => {
      const rows = msg?.data?.tables?.DEFAULT?.rows || [];
      draw(rows, msg.config);
    });
  });
})();
