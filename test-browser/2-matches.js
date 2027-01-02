async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const errs = [];
  const out = {};
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: c, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: c, bubbles: true }));
  };
  addEventListener('error', e => errs.push(e.message));
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(25);
    return !!f();
  };
  out.offered = !$('resume').hidden;
  key(' ', 'Space');
  await until(() => T.state === 'playing');
  out.resumed = JSON.stringify([T.g.list, T.g.deck]) === localStorage.getItem('probe');
  key('Escape');
  await until(() => T.state === 'paused');
  const before = $('yield').textContent;
  $('yield').click();
  $('yield').click();
  await wait(450);
  out.asks = T.state === 'paused' && $('yield').textContent !== before;
  $('yield').click();
  await wait(100);
  out.gaveUp = T.state !== 'playing';
  await until(() => T.state === 'over');
  const ends = [];
  const t0 = Date.now();
  let rounds = 0; // whole matches of every kind, all hands played by the test, every tile drawn
  // Whoever can't play passes by themselves, so the veil may be back before anyone looks: the game's state tells.
  // A press that changes nothing for 200 looks means stuck. Slowness alone doesn't: a busy computer once took 50 seconds over these.
  for (let n = 0; n < 7; n++) {
    let stuck = null;
    T.opt.kind = n % 3;
    T.opt.who = Math.floor(n / 3);
    T.opt.target = 0;
    T.opt.level = 0;
    key('n', 'KeyN');
    if (!(await until(() => T.state === 'playing' && !T.g.list.length))) {
      errs.push('no new match');
      break;
    }
    for (let k = 0; k < 6000 && T.state === 'playing' && !stuck; k++) {
      if (!T.busy) {
        if (T.veil || T.g.done) {
          const was = T.g;
          const veiled = T.veil;
          const stood = JSON.stringify(was);
          if (was.done) rounds++;
          key(' ', 'Space');
          if (!(await until(() => T.g !== was || T.state !== 'playing' || (veiled && !T.veil) || JSON.stringify(was) !== stood)))
            stuck = `round ${was.round}, ${was.list.length} moves, done ${!!was.done}, veil ${T.veil}, busy ${T.busy}`;
        } else {
          const d = T.duty(T.g);
          const o = T.options(T.g);
          T.commit(d === 'play' ? o[k % o.length] : d);
        }
      }
      T.finish();
      if (k % 40 === 0) await wait(0);
    }
    ends.push(`${T.g.kind} ${T.g.players}${T.g.two ? ' shared' : ''}: ${$('over-title').textContent}, ${$('over-detail').textContent}`);
    if (T.state === 'playing') {
      errs.push(`a match did not end: ${stuck}`);
      break;
    }
  }
  out.ended = ends.length === 7;
  return JSON.stringify({
    ok: !errs.length && Object.values(out).every(Boolean),
    out,
    seconds: Math.round((Date.now() - t0) / 1000),
    rounds,
    ends,
    errs: errs.slice(0, 5),
  });
}
