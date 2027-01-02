// The end of a round and of a match is seen before the words cover it: it lasts a moment, a key skips it, the words follow.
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
    for (let i = 0; i < 400 && !f(); i++) await wait(25);
    return !!f();
  };
  const roundEnds = async () => {
    for (let k = 0; k < 400 && !T.g.done; k++) {
      const d = T.duty(T.g);
      T.commit(d === 'play' ? T.options(T.g)[0] : d);
      if (!T.g.done) T.finish();
    }
    return !!T.g.done;
  };
  T.opt.who = 0;
  T.opt.kind = 1;
  T.opt.target = 2;
  key('n', 'KeyN');
  await until(() => T.state === 'playing' && !T.g.list.length);
  out.roundEnds = await roundEnds();
  out.boxWaits = $('round').hidden && T.faceUp;
  key(' ', 'Space');
  await wait(100);
  out.notAtOnce = $('round').hidden;
  out.boxComes = await until(() => !$('round').hidden);
  const first = T.g;
  key(' ', 'Space');
  out.nextRound = await until(() => T.g !== first);
  out.handsClosed = !T.faceUp;
  await roundEnds();
  await until(() => T.looked > 0.65);
  key(' ', 'Space');
  out.boxSkipped = (await until(() => !$('round').hidden)) && T.looked < 2.6;
  key(' ', 'Space');
  await until(() => !T.g.done);
  for (const skips of [false, true]) {
    T.finish();
    T.end();
    out[`shown ${skips}`] = T.state === 'ending' && T.faceUp && !$('over').classList.contains('show');
    if (skips) {
      await until(() => T.sinceEnd > 0.65);
      key('Escape');
    }
    out[`page ${skips}`] = await until(() => T.state === 'over');
    out[`time ${skips}`] = skips === T.sinceEnd < 2.4;
    key(' ', 'Space');
    out[`again ${skips}`] = (await until(() => T.state === 'playing')) && !T.faceUp;
  }
  key('Escape');
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
