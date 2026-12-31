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
    for (let i = 0; i < 300 && !f(); i++) {
      T.tick(10);
      await wait(20);
    }
    return !!f();
  };
  const ready = () => until(() => (!T.busy && T.mine() && !T.veil) || T.g.done);
  key('1', 'Digit1');
  await wait(100);
  if (!document.querySelectorAll('#kinds .on')[0]?.textContent.includes('Draw')) document.querySelectorAll('#kinds button')[0].click();
  key(' ', 'Space');
  out.started = await until(() => T.state === 'playing');
  out.dealt = T.g.hands.every(h => h.length >= 6);
  await ready();
  const before = T.g.list.length;
  for (let i = 0; i < 20 && T.duty(T.g) === 'draw'; i++) {
    key('c', 'KeyC');
    await wait(120);
    await ready();
  }
  $('hint').click();
  await until(() => !T.busy);
  await wait(100);
  const tip = $('tip').textContent.length > 0;
  key(' ', 'Space');
  out.played = await until(() => T.g.list.length > before);
  out.tip = tip;
  await ready();
  out.answered = T.g.done !== null || T.mine();
  out.thread = T.thread;
  key('Escape');
  await wait(150);
  out.paused = T.state === 'paused';
  localStorage.setItem('probe', JSON.stringify([T.g.list, T.g.deck]));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};
