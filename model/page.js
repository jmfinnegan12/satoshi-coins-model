// The Model page for this event. The maths is in model.js; the shared look and controls come from eventneutral.com/kit/v1.
fetch('inputs.json', { cache: 'no-cache' }).then((r) => r.json()).then((cfg) => {
  const M = window.SatoshiModel.fromConfig(cfg);
  const pct = (v) => (v < 0.001 ? `${(v * 100).toFixed(3)}%` : v < 0.01 ? `${(v * 100).toFixed(2)}%` : `${(v * 100).toFixed(1)}%`);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let prm = clone(M.DEFAULTS);
  const base = M.run(M.DEFAULTS);
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const MON = { '06': 'Jun', '12': 'Dec' };
  const short = (d) => (d.slice(0, 4) === '2026' || d.slice(0, 4) === '2027' ? `${MON[d.slice(5, 7)]} ${d.slice(0, 4)}` : d.slice(0, 4));

  // ---------- the live questions ----------
  const qBody = document.querySelector('#markets tbody');
  function drawMarkets(R) {
    qBody.innerHTML = '';
    M.MARKETS.forEach((m) => {
      const tr = el('tr', '', qBody);
      el('td', '', tr, m.venue); el('td', '', tr, m.name);
      el('td', '', tr, m.test === 'arkham' ? 'Any outflow from Arkham’s Satoshi wallets, theft included' : 'Spent per credible media; a widely known hack does not count');
      el('td', 'n', tr, pct(m.test === 'arkham' ? R.at[m.date].p : R.at[m.date].noHack));
    });
  }

  // ---------- chance the coins have moved, by date ----------
  const cc = EN.chart.frame(document.getElementById('curve'), (w) => (w < 560 ? 300 : 360), ({ svg, width, height }) => {
    svg.selectAll('*').remove();
    const R = M.run(prm);
    const m = { l: 44, r: 18, t: 30, b: 30 };
    const x = d3.scaleTime([new Date(M.START), new Date(M.END)], [m.l, width - m.r]);
    const y = d3.scaleLinear([0, 1], [height - m.b, m.t]);
    svg.append('g').attr('transform', `translate(0,${height - m.b})`)
      .call(d3.axisBottom(x).tickValues([2030, 2040, 2050, 2060, 2070].map((yr) => new Date(Date.UTC(yr, 0, 1)))).tickFormat(d3.utcFormat('%Y')).tickSizeOuter(0))
      .call((g) => g.selectAll('text').attr('font-size', 14).attr('fill', 'var(--ink-faint)'))
      .call((g) => g.selectAll('line,path').attr('stroke', 'var(--line)'));
    svg.append('g').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.0%')).tickSize(-(width - m.l - m.r)))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('text').attr('font-size', 14).attr('fill', 'var(--ink-faint)'))
      .call((g) => g.selectAll('line').attr('stroke', 'var(--band)'));
    const line = (k) => d3.line().x((d) => x(new Date(d.t))).y((d) => y(d[k]));
    if (!isDefault()) svg.append('path').datum(base.curve).attr('d', line('p')).attr('fill', 'none').attr('stroke', 'var(--ink-faint)').attr('stroke-dasharray', '4 3').attr('stroke-width', 1.5);
    svg.append('path').datum(R.curve).attr('d', line('owner')).attr('fill', 'none').attr('stroke', 'var(--ink-soft)').attr('stroke-width', 1.5);
    svg.append('path').datum(R.curve).attr('d', line('p')).attr('fill', 'none').attr('stroke', 'var(--accent)').attr('stroke-width', 2.5);
    const lastO = R.curve[R.curve.length - 1];
    svg.append('text').attr('x', width - m.r).attr('y', y(lastO.owner) - 8).attr('text-anchor', 'end').attr('font-size', 14).attr('fill', 'var(--ink-soft)').text('Owner alone');
    ['2030-12-31', '2040-12-31', '2050-12-31', '2075-12-31'].forEach((d) => {
      const xd = x(new Date(d)), p = R.at[d].p;
      svg.append('circle').attr('cx', xd).attr('cy', y(p)).attr('r', 4.5).attr('fill', 'var(--accent)');
      svg.append('text').attr('x', xd - 8).attr('y', y(p) - 10).attr('text-anchor', 'end').attr('font-size', 16).attr('font-weight', 650).attr('fill', 'var(--ink)').text(pct(p));
    });
  });

  // ---------- where it comes from ----------
  const PICKS = ['2026-12-31', '2027-12-31', '2030-12-31', '2040-12-31', '2050-12-31', '2075-12-31'];
  const pick = document.getElementById('pick');
  let sel = PICKS[1];
  PICKS.forEach((d) => {
    const lab = el('label', '', pick);
    const inp = el('input', '', lab); inp.type = 'radio'; inp.name = 'pick'; inp.value = d; inp.checked = d === sel;
    lab.appendChild(document.createTextNode(short(d)));
    inp.addEventListener('change', () => { sel = d; bc.redraw(); });
  });
  const bc = EN.chart.frame(document.getElementById('causes'), () => M.BRANCHES.length * 40 + 8, ({ svg, width }) => {
    svg.selectAll('*').remove();
    const R = M.run(prm), B = base.at[sel], C = R.at[sel];
    const lw = width < 520 ? 160 : 230, vw = 70, bw = width - lw - vw;
    const xmax = Math.max(0.01, d3.max(M.BRANCHES, (b) => Math.max(C[b.key], B[b.key])) * 1.1);
    const x = d3.scaleLinear([0, xmax], [0, bw]);
    M.BRANCHES.forEach((b, i) => {
      const yy = i * 40 + 8;
      svg.append('text').attr('x', 0).attr('y', yy + 17).attr('fill', 'var(--ink)').attr('font-size', width < 520 ? 14 : 16).text(b.name);
      svg.append('rect').attr('x', lw).attr('y', yy + 2).attr('width', bw).attr('height', 22).attr('fill', 'var(--band)');
      svg.append('rect').attr('x', lw).attr('y', yy + 2).attr('width', Math.max(1, x(C[b.key]))).attr('height', 22).attr('fill', 'var(--accent)');
      if (Math.abs(C[b.key] - B[b.key]) > 1e-9) svg.append('line').attr('x1', lw + x(B[b.key])).attr('x2', lw + x(B[b.key]))
        .attr('y1', yy - 1).attr('y2', yy + 27).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '3 2');
      svg.append('text').attr('x', width).attr('y', yy + 18).attr('text-anchor', 'end').attr('fill', 'var(--ink)').attr('font-size', 16).attr('font-weight', 650).text(pct(C[b.key]));
    });
  });

  // ---------- inputs ----------
  const root = document.getElementById('inputs');
  const fields = {};
  const FIXED = [
    { cat: 'Owner', k: 'back', label: 'Satoshi is Adam Back' },
    { k: 'finney', label: 'Satoshi is Hal Finney (died 2014)' },
    { k: 'keys_if_alive', label: 'Satoshi holds the keys, if alive' },
    { k: 'heirs_keys_if_dead', label: 'Heirs or proxies hold the keys, if Satoshi is dead' },
    { k: 'move_given_threat', label: 'Moves them, given a credible immediate threat of theft' },
    { cat: 'Theft', k: 'quantum_takes', label: 'Quantum: a bad actor with access takes them' },
    { k: 'ordinary_access', label: 'Ordinary computer: a bad actor gets the method' },
    { k: 'ordinary_takes', label: 'Ordinary computer: a bad actor with the method takes them' },
    { k: 'stolen_takes', label: 'Keys stolen: the thief takes them' },
  ];
  const sec = el('section', 'group', root);
  el('h3', '', sec, 'Fixed');
  el('p', 'note', sec, 'The same on every date. Satoshi is someone else: the rest of the 100%.');
  FIXED.forEach((s) => {
    if (s.cat) el('h4', 'cat', sec, s.cat);
    const row = el('div', 'field', sec);
    el('div', 'name', row, s.label);
    const f = EN.sliderField({ value: prm.fixed[s.k] * 100, min: 0, max: 100, step: 0.5, unit: '%', sliderMax: 100,
      label: s.label, onChange: (v) => { prm.fixed[s.k] = v / 100; changed(); } });
    row.appendChild(f.range); row.appendChild(f.box.el);
    fields[s.k] = f;
  });
  const CURVES = [
    { cat: 'Owner', k: 'back_alive', label: 'Adam Back alive' },
    { k: 'other_alive', label: 'Someone else alive' },
    { k: 'threat', label: 'Credible immediate threat of theft' },
    { k: 'move_no_threat', label: 'Owner moves them with no threat' },
    { cat: 'Theft', k: 'machine', label: 'Code-breaking quantum machine exists' },
    { k: 'quantum_access', label: 'A bad actor has access, given the machine' },
    { k: 'freeze_first', label: 'A freeze lands first' },
    { k: 'brute_force', label: 'Brute-force method exists' },
    { k: 'new_algorithm', label: 'New algorithm exists' },
    { k: 'keys_stolen', label: 'Keys stolen' },
    { cat: 'Tails', k: 'label_error', label: 'Label error' },
    { k: 'network_agrees', label: 'Network agrees to move them' },
    { k: 'software_bug', label: 'Software bug' },
  ];
  const sec2 = el('section', 'group', root);
  el('h3', '', sec2, 'By date');
  el('p', 'note', sec2, 'The chance each has happened by the date; for the alive rows, the chance of being alive on it.');
  const wrap = el('div', 'scroll', sec2);
  const tbl = el('table', 't curves', wrap);
  const hr = el('tr', '', el('thead', '', tbl));
  el('th', '', hr, '');
  M.DATES.forEach((d) => el('th', 'n', hr, short(d)));
  const tb = el('tbody', '', tbl);
  const boxes = {};
  CURVES.forEach((s) => {
    if (s.cat) { const cr = el('tr', 'cat', tb); const td = el('td', '', cr, s.cat); td.colSpan = M.DATES.length + 1; }
    const tr = el('tr', '', tb);
    el('td', '', tr, s.label);
    boxes[s.k] = M.DATES.map((d, i) => {
      const td = el('td', 'n', tr);
      const inp = el('input', '', td); inp.type = 'number'; inp.step = 'any'; inp.min = 0; inp.max = 100;
      inp.setAttribute('aria-label', `${s.label}, ${d}, percent`);
      inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (!isNaN(v)) { prm.curves[s.k][i] = Math.min(100, Math.max(0, v)) / 100; changed(); } });
      return inp;
    });
  });
  const fmtIn = (v) => String(+(v * 100).toPrecision(4));

  const resetBtn = document.getElementById('reset');
  resetBtn.textContent = `Reset to ${M.AS_OF} values`;
  resetBtn.addEventListener('click', () => { prm = clone(M.DEFAULTS); changed(); });

  function isDefault() { return JSON.stringify(prm) === JSON.stringify(M.DEFAULTS); }
  function changed() {
    FIXED.forEach((s) => fields[s.k].set(prm.fixed[s.k] * 100));
    CURVES.forEach((s) => boxes[s.k].forEach((inp, i) => { if (document.activeElement !== inp) inp.value = fmtIn(prm.curves[s.k][i]); }));
    const same = isDefault();
    resetBtn.disabled = same;
    document.getElementById('legend').hidden = same;
    document.getElementById('legend2').hidden = same;
    drawMarkets(M.run(prm));
    cc.redraw(); bc.redraw();
  }
  changed();
});
