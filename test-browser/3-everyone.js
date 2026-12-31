async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  const cut = () =>
    [...document.querySelectorAll('.screen.show > div, .screen.show button, #hud > span, #panel button')]
      .filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.textContent.slice(0, 20));
  out.titleFocus = document.activeElement.closest('#title') !== null;
  const button = document.querySelector('#title .row button:not(.on)');
  button.focus();
  key('Enter');
  await wait(100);
  out.enterStaysOnButton = T.state === 'title';
  document.activeElement.blur();
  key('o', 'KeyO');
  out.options = await until(() => T.state === 'options');
  out.optionsFocus = document.activeElement.closest('#options') !== null;
  out.behindIsShut = $('title').inert;
  const rows = [...document.querySelectorAll('#settings .row')];
  rows.find(r => r.querySelectorAll('button').length === 3).children[2].click();
  out.calm = T.calm();
  rows.at(-1).children[1].click();
  out.log = $('log').value.includes('screen') && !/file:|\/home\//.test($('log').value);
  if (cut().length) errs.push(`options cut off: ${cut()}`);
  key('Escape');
  await until(() => T.state === 'title');
  if (cut().length) errs.push(`title cut off: ${cut()}`);
  const heard = async f => {
    await wait(250);
    return f($('alert').textContent);
  }; // a choice on the title is read out, with what it means
  key('g', 'g');
  out.saysKind = await heard(t => t.includes(document.querySelector('#kinds .on').textContent) && t.includes($('kind-says').textContent));
  key('t', 't');
  out.saysTarget = await heard(t => t.includes(document.querySelector('#targets .on').textContent));
  key('n', 'KeyN');
  out.started = await until(() => T.state === 'playing');
  await until(() => {
    T.tick(20);
    return !T.busy && T.mine();
  });
  await wait(700);
  out.told = $('live').textContent.length > 3;
  out.board = $('mirror').children.length > 0;
  const first = $('mirror').querySelector('[tabindex="0"]');
  first?.focus();
  key('ArrowRight');
  T.tick(2);
  await wait(150);
  out.focusFollows = document.activeElement.parentElement === $('mirror');
  key('i', 'KeyI');
  T.tick(2);
  await wait(250);
  out.info = $('alert').textContent.length > 10;
  key('Escape');
  await until(() => T.state === 'paused');
  await wait(100);
  out.pauseFocus = document.activeElement.closest('#paused') !== null;
  if (cut().length) errs.push(`pause cut off: ${cut()}`);
  // Going on with A held is not also a move. The hand stays clear of the line below it.
  const pad = { axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
  const frames = async n => {
    for (; n; n--) await new Promise(requestAnimationFrame);
  };
  navigator.getGamepads = () => [pad];
  await frames(3);
  const moves = T.g.list.length;
  pad.buttons[0].pressed = true;
  await frames(15);
  out.goesOn = T.state === 'playing';
  out.noMove = T.g.list.length === moves;
  pad.buttons[0].pressed = false;
  await frames(3);
  await until(() => !T.busy);
  await wait(900);
  const low = T.low();
  const line = $('panel').getBoundingClientRect();
  const tip = Math.min(
    ...[...document.querySelectorAll('#tip, #panel button')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().top),
  );
  if (low > tip) errs.push(`the hand reaches ${Math.round(low)}, the line below it starts at ${Math.round(tip)} of ${innerHeight}`);
  // While a tile must be drawn: I still says where things stand, and H what to do.
  T.opt.who = 0;
  T.opt.kind = 0;
  T.show('title');
  key('n', 'KeyN');
  for (let n = 0; n < 4000 && !(T.mine() && !T.g.done && T.duty(T.g) === 'draw' && !T.busy); n++) {
    if (T.state !== 'playing') {
      key('n', 'KeyN');
      await wait(60);
    } else if (T.g.done) {
      key(' ', 'Space');
      T.tick(3);
      await wait(30);
    } else {
      T.finish();
      const d = T.duty(T.g);
      const o = T.options(T.g);
      T.commit(d === 'play' ? o[n % o.length] : d);
      T.finish();
    }
    if (n % 20 === 0) await wait(0);
  }
  out.mustDraw = T.duty(T.g) === 'draw' && T.mine();
  await wait(300);
  key('i', 'KeyI');
  T.tick(2);
  out.infoWhileDrawing = await heard(t => t.includes($('scores').textContent));
  key('h', 'KeyH');
  T.tick(2);
  out.hintWhileDrawing = await heard(t => t.length > 10 && !t.includes($('scores').textContent));
  // The round's result, all of it, and whose turn it is when two share the screen.
  const all = [];
  new MutationObserver(() => all.push($('live').textContent)).observe($('live'), { childList: true, characterData: true, subtree: true });
  const told = async e => {
    for (let i = 0; i < 60 && !all.join(' ').includes(e()); i++) await wait(50);
    return e().length > 3 && all.join(' ').includes(e());
  };
  for (let n = 0; n < 400 && !T.g.done; n++) {
    T.finish();
    const d = T.duty(T.g);
    const o = T.options(T.g);
    T.commit(d === 'play' ? o[n % o.length] : d);
    T.finish();
  }
  out.roundEnds = !!T.g.done;
  out.saysHeld = await told(() => $('round-held').textContent);
  out.saysNext = await told(() => $('round-next').textContent);
  T.show('title');
  key('3', 'Digit3');
  await wait(60);
  key('n', 'KeyN');
  await until(() => T.state === 'playing' && T.veil);
  out.handOver = await told(() => $('tip').textContent);
  T.show('title');
  key('1', 'Digit1');
  await wait(60);
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, lang: document.documentElement.lang, errs });
};
