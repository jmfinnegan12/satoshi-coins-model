// The maths for the Satoshi coins model. Reads the config in inputs.json.
// Coins move if any branch happens: the owner moves them, they are stolen, or a tail event. Within a chain every link must hold.
// Each curve is the chance something has happened by a date (alive rows: chance still alive), interpolated linearly between dates.
(function () {
  const DAY = 86400000;
  const BRANCHES = [
    { key: 'owner', name: 'Owner moves them' },
    { key: 'quantum', name: 'Quantum theft' },
    { key: 'ordinary', name: 'Ordinary-computer theft' },
    { key: 'stolen', name: 'Keys stolen' },
    { key: 'tails', name: 'Tail events' },
  ];

  function fromConfig(cfg) {
    const t0 = Date.parse(cfg.start);
    const T = cfg.dates.map((d) => Date.parse(d));
    const tEnd = Date.parse('2076-01-01');
    const DEFAULTS = JSON.parse(JSON.stringify({ fixed: cfg.fixed, curves: cfg.curves }));
    const ALIVE = { back_alive: true, other_alive: true };

    // value of a curve at time t: from 0 today (or the first value, for alive rows) through each date, then flat
    function at(prm, key, t) {
      const v = prm.curves[key];
      const xs = [t0, ...T], ys = [ALIVE[key] ? v[0] : 0, ...v];
      if (t <= xs[0]) return ys[0];
      for (let i = 1; i < xs.length; i++) if (t <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (t - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[ys.length - 1];
    }

    function run(prm) {
      const f = prm.fixed, other = 1 - f.back - f.finney;
      const marks = [...new Set([...cfg.dates, ...cfg.markets.map((m) => m.date)])].map((d) => Date.parse(d)).sort((a, b) => a - b);
      const grid = [];
      for (let t = t0; t < tEnd; t += 7 * DAY) grid.push(t);
      marks.forEach((m) => grid.push(m));
      grid.push(tEnd);
      grid.sort((a, b) => a - b);
      let owner = 0, pmPrev = 0;
      const curve = [], byDate = {};
      grid.forEach((t) => {
        const c = (k) => at(prm, k, t);
        const alive = f.back * c('back_alive') + other * c('other_alive');
        const able = alive * f.keys_if_alive + (1 - alive) * f.heirs_keys_if_dead;
        const pm = c('threat') * f.move_given_threat + (1 - c('threat')) * c('move_no_threat');
        owner += able * Math.max(0, pm - pmPrev); pmPrev = Math.max(pmPrev, pm);
        const quantum = c('machine') * c('quantum_access') * f.quantum_takes * (1 - c('freeze_first'));
        const ordinary = (1 - (1 - c('brute_force')) * (1 - c('new_algorithm'))) * f.ordinary_access * f.ordinary_takes;
        const stolen = c('keys_stolen') * f.stolen_takes;
        const tails = 1 - (1 - c('label_error')) * (1 - c('network_agrees')) * (1 - c('software_bug'));
        const theft = 1 - (1 - quantum) * (1 - ordinary) * (1 - stolen);
        const p = 1 - (1 - owner) * (1 - theft) * (1 - tails);
        // Metaculus excludes a widely known hack and does not use Arkham's label
        const noHack = 1 - (1 - owner) * (1 - c('network_agrees')) * (1 - c('software_bug'));
        const row = { t, p, noHack, owner, quantum, ordinary, stolen, tails };
        curve.push(row);
        const iso = new Date(t).toISOString().slice(0, 10);
        if (marks.includes(t)) byDate[iso] = row;
      });
      return { curve, at: byDate };
    }
    return { BRANCHES, DEFAULTS, AS_OF: cfg.as_of, DATES: cfg.dates, MARKETS: cfg.markets, START: t0, END: tEnd, run };
  }
  window.SatoshiModel = { fromConfig };
})();
