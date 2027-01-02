// ---- Dominoes ------------------------------------------------------------------------------------
const LEVELS = ['gentle', 'even', 'hard'];
const EFFORT = [
  { runs: 5, ms: 1500 },
  { runs: 70, ms: 2000 },
  { runs: 1e9, ms: 1800 },
];
function work(job) {
  return core.think(job, job.seed);
}

const threadSource = () => `${dominoCore}\nconst core = dominoCore();\n${work}`;

let game = null;
let halo;
let tiles = [];
let at = 0;
let end = null;
let veil = false;
let told = '';
let heldBack = '';
let moving = true;
let ghosts = [];
let wantDraw = false;
let faceUp = false; // every hand lies open: a round is over, or somebody gave up
let looked = 0;
let counted = 0;
const seats = () => (game.players === 4 ? ['you', 'left', 'partner', 'right'] : game.two ? ['one', 'two'] : ['you', 'computer']);
const nameOf = p => say(seats()[p]);
const sideName = side => (game.players === 4 ? say(side ? 'them' : 'us') : nameOf(side));
const viewer = () => (game.two ? game.turn : 0);
const mine = () => !!game.two || game.turn === 0;
function shuffled() {
  const deck = [...Array(28).keys()];
  for (let i = 27; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ---- Building ------------------------------------------------------------------------------------
const SPOTS = [
  [],
  [[0, 0]],
  [
    [-1, -1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 1],
    [0, 1],
    [1, 1],
  ],
];
const BONE = mix(PALE, PALETTE.yellow, 0.1);
const css = color => '#' + color.getHexString();
// The face of a tile: low half on the left, pips sunk into it.
function face(tile) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ink = canvas.getContext('2d');
  ink.fillStyle = css(BONE);
  ink.fillRect(0, 0, 512, 256);
  ink.strokeStyle = css(mix(BONE, '#000000', 0.5));
  ink.globalAlpha = 0.05;
  for (let i = 0; i < 26; i++) {
    const y = Math.random() * 256;
    ink.lineWidth = 1 + Math.random() * 3;
    ink.beginPath();
    ink.moveTo(0, y);
    ink.bezierCurveTo(170, y + 14, 340, y - 14, 512, y + 6);
    ink.stroke();
  }
  ink.globalAlpha = 1;
  ink.fillStyle = css(mix(BONE, '#000000', 0.45));
  ink.fillRect(253, 26, 6, 204);
  const dot = (cx, cy, r, color) => {
    ink.fillStyle = css(color);
    ink.beginPath();
    ink.arc(cx, cy, r, 0, 7);
    ink.fill();
  };
  core.TILES[tile].forEach((n, half) => {
    for (const [px, py] of SPOTS[n]) {
      const cx = 128 + half * 256 + px * 62;
      const cy = 128 + py * 62;
      dot(cx, cy, 27, mix(BONE, '#000000', 0.35));
      dot(cx, cy + 2, 23, INK);
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function rounded(w, h, r) {
  const s = new THREE.Shape();
  const a = w / 2;
  const b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}

function build() {
  buildTable(15.5);
  buildGlow(0.32, 0.8);
  candle(-12, -7.9, 1.5);
  candle(12.2, -8, 1);
  const green = mix(mix(PALETTE.green, WOOD, 0.25), DARK ? PALETTE.background : '#ffffff', DARK ? 0.66 : 0.45);
  const cloth = canvasTexture(1024, (x, s) => {
    x.fillStyle = css(green);
    x.fillRect(0, 0, s, s);
    x.globalAlpha = 0.035;
    for (let i = 0; i < 26000; i++) {
      x.fillStyle = i % 2 ? '#000' : '#fff';
      x.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
  const felt = put(
    scene,
    new THREE.CylinderGeometry(13.6, 13.6, 0.06, 80),
    new THREE.MeshStandardMaterial({ map: cloth, roughness: 1 }),
    0,
    -0.48,
    0,
  );
  felt.castShadow = false;
  felt.scale.z = 0.74;
  const piping = put(scene, new THREE.TorusGeometry(13.6, 0.07, 8, 110), matte(PALETTE.yellow, 0.35), 0, -0.45, 0);
  piping.rotation.x = Math.PI / 2;
  piping.scale.y = 0.74;
  const body = new THREE.ExtrudeGeometry(rounded(1.86, 0.9, 0.13), {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 3,
  });
  body.rotateX(-Math.PI / 2);
  body.translate(0, -0.1, 0);
  const front = new THREE.ShapeGeometry(rounded(1.84, 0.88, 0.12));
  front.rotateX(-Math.PI / 2);
  const uv = front.attributes.uv;
  const pos = front.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.84 + 0.5, 0.5 - pos.getZ(i) / 0.88);
  const bone = matte(BONE, 0.38);
  const back = matte(mix(PALETTE.accent, DARK ? '#000000' : '#ffffff', 0.35), 0.5);
  const crest = matte(PALETTE.yellow, 0.35);
  const diamond = new THREE.RingGeometry(0.16, 0.24, 4);
  tiles = core.TILES.map((_, t) => {
    const o = new THREE.Group();
    const lift = new THREE.Group();
    o.add(lift);
    put(lift, body, bone);
    put(lift, front, new THREE.MeshStandardMaterial({ map: face(t), roughness: 0.4 }), 0, 0.137, 0).castShadow = false;
    const b = put(lift, front, back, 0, -0.137, 0);
    const c = put(lift, diamond, crest, 0, -0.142, 0);
    b.rotation.x = Math.PI;
    c.rotation.x = Math.PI / 2;
    b.castShadow = c.castShadow = false;
    o.userData = { t, lift, to: new THREE.Vector3(), turn: new THREE.Quaternion(), pop: 0 };
    scene.add(o);
    return o;
  });
  const mark = new THREE.ShapeGeometry(rounded(1.9, 0.94, 0.13));
  mark.rotateX(-Math.PI / 2);
  halo = new THREE.Mesh(new THREE.ShapeGeometry(rounded(2.1, 1.14, 0.2)), glowing(PALETTE.yellow));
  halo.geometry.rotateX(-Math.PI / 2);
  halo.visible = false;
  ghosts = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(mark, new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  $('hint').onclick = askHint;
  $('draw').onclick = () => {
    wantDraw = true;
  };
  $('yield').onclick = giveUp;
}

function resized() {
  fitCamera(27.5, 17.6, { tilt: 1.02, target: [0, 0, 0.5], margin: Math.min(0.9, 1 - 62 / innerHeight) });
  fitPixels();
  shadows(true);
}

// ---- Where every tile belongs --------------------------------------------------------------------
// Tiles glide to their places by themselves, so nothing else has to move them.
const UP = new THREE.Vector3(0, 1, 0);
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const lie = (dx, dz) => new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-dz, dx));
// Standing on its short end, facing along (dx, dz) and leaning back.
function stand(dx, dz, lean) {
  const out = new THREE.Vector3(dx * Math.cos(lean), Math.sin(lean), dz * Math.cos(lean));
  const up = new THREE.Vector3(-dx * Math.sin(lean), Math.cos(lean), -dz * Math.sin(lean));
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up, out, new THREE.Vector3().crossVectors(up, out)));
}

const SHIFT = -0.7; // the chain lies a little back, clear of the hand
const handOf = p => [...game.hands[p]].sort((a, b) => core.TILES[a][0] - core.TILES[b][0] || a - b);
function arrange(snap = false) {
  const me = viewer();
  const aim = (t, x, y, z, q) => {
    const o = tiles[t];
    const u = o.userData;
    u.to.set(x, y, z);
    u.turn.copy(q);
    if (snap) {
      o.position.copy(u.to);
      o.quaternion.copy(q);
    }
  };
  for (const o of spots(game.tiles, game.kind === 'fives')) aim(o.t, o.x, -0.31, o.z + SHIFT, lie(o.dx, o.dz));
  const picking = mine() && !veil && !faceUp && !scenes.length && duty(game) === 'play';
  const fits = new Set(options(game).map(m => m.t));
  game.hands.forEach((_, p) => {
    const seat = (p - me + game.players) % game.players;
    const side = game.players === 4 && seat % 2;
    const list = handOf(p);
    const room = side ? 8.4 : 17;
    const gap = Math.min(1.16, room / Math.max(1, list.length));
    const near = seat === 0;
    const seen = faceUp || (near && !veil);
    list.forEach((t, i) => {
      const off = (i - (list.length - 1) / 2) * gap;
      if (side) {
        const s = seat === 1 ? -1 : 1;
        return aim(t, s * 12.2, 0.5, off + SHIFT, seen ? lie(-s, 0) : stand(s, 0, 0.12));
      }
      const chosen = near && picking && i === at;
      const y = near && picking ? (fits.has(t) ? 0.72 : 0.42) + (chosen ? 0.45 : 0) : 0.55;
      aim(
        t,
        off,
        y,
        near ? 8.1 - (chosen ? 0.55 : 0) + (picking && !fits.has(t) ? 0.3 : 0) : -7.6,
        stand(0, seen ? 1 : -1, seen ? 0.62 : 0.12),
      );
    });
  });
  game.stock.forEach((t, i) => aim(t, 11.4 + (i % 2) * 2.05, -0.3, -3.6 + (i >> 1) * 1.02, lie(1, 0).multiply(FLIP)));
}

// ---- A match -------------------------------------------------------------------------------------
const keep = () => {
  if (!FIXED_SEED) saved.set('state', pack(game));
};

function reset() {
  hush();
  scenes = [];
  const old = savedGame();
  game =
    (!fresh && old) ||
    begin(
      { kind: KINDS[opt.kind], players: opt.who === 1 ? 4 : 2, two: opt.who === 2 ? 1 : 0, level: opt.level, target: TARGETS[opt.target] },
      shuffled(),
    );
  fresh = false;
  score = 0;
  veil = !!game.two && !game.done;
  faceUp = !!game.done;
  $('round').hidden = true;
  lastPointer.copy(pointer);
  showChoices(old);
  nextTurn();
  arrange(true);
  if (game.done) showRound();
}

function nextTurn() {
  at = 0;
  end = null;
  wantDraw = false;
  if (mine() && !game.done) {
    const fits = options(game).map(m => m.t);
    at = Math.max(
      0,
      handOf(game.turn).findIndex(t => fits.includes(t)),
    );
  }
}

// ---- Sound: bone on wood, by candlelight ---------------------------------------------------------
const SOUND_KINDS = { effects: 5, surroundings: 5, music: 5 };
const SOUND_SAMPLES = { effects: () => clack(0, 1) };
const CANDLES = [
  { kind: 'hiss', low: 260, high: 50, volume: 0.007, sway: [3, 0.5] }, // the room
  { kind: 'hiss', low: 1500, high: 500, volume: 0.002, sway: [5, 0.9] }, // the draught at the flames
  { kind: 'drops', times: 26, tone: [1400, 4200], decay: 260, volume: 0.02 }, // the wicks
];
// From which side a player, or a place on the table, is heard.
const sideOf = p => ({ left: -0.55, right: 0.55 })[seats()[p]] ?? 0;
const across = x => clamp(x / 14, -1, 1) * 0.6;

// A tile is laid. Each of the 28 has a pitch of its own, and a double is heavier. The last tile of a hand is slammed down, and
// those on the table jump.
function clack(t, strong, x = 0, last = false) {
  const heavy = core.isDouble(t) ? 0.84 : 1;
  knockOn('bone', { volume: 0.29 * strong * (last ? 1.35 : 1), pitch: heavy * (0.94 + ((t * 11) % 28) * 0.0045), pan: across(x) });
  if (!last) return;
  knockOn('knuckle', { volume: 0.24, pitch: 0.8, pan: across(x) });
  for (const [i, wait] of [0.07, 0.115, 0.15, 0.2].entries())
    knockOn('bone', { volume: 0.07 - i * 0.013, pitch: 1.15 + i * 0.05, pan: 0.3 * (i % 2 ? 1 : -1), wait });
}

// The tiles are stirred face down, or pushed together at the end.
function stir(seconds, volume) {
  noise(seconds, 0.07 * volume, 900);
  const count = Math.round(seconds * 30);
  for (let i = 0; i < count; i++)
    knockOn('bone', {
      volume: (0.04 + Math.random() * 0.07) * volume,
      pitch: 0.9 + Math.random() * 0.4,
      pan: Math.random() * 1.2 - 0.6,
      wait: ((i + Math.random()) / count) * seconds,
    });
}

// Whoever can't play knocks on the table twice.
const rap = p => [0, 0.17].forEach(wait => knockOn('knuckle', { volume: 0.2, pan: sideOf(p), wait }));
// A tile is pulled from the stock, on the right, and stood up in front of whoever takes it.
function pull(p) {
  noise(0.14, 0.09, 1900);
  knockOn('bone', { volume: 0.08, pitch: 1.2, pan: 0.5 });
  knockOn('bone', { volume: 0.13, pitch: 1.05, pan: sideOf(p), wait: 0.2 });
}

// The hands are turned over, one tile after the other.
const unfold = list =>
  list.forEach((t, i) => knockOn('bone', { volume: 0.08, pitch: 1.12, pan: across(tiles[t].userData.to.x), wait: 0.12 + i * 0.035 }));
const touch = volume => knockOn('bone', { volume, pitch: 1.6 });

// Does a move, then lets the tiles settle before anyone goes on.
function commit(move) {
  const p = game.turn;
  const who = nameOf(p);
  const own = p === 0 && !game.two;
  if (!advance(game, move)) return;
  if (move === 'pass') {
    herald(own ? say('youPass') : say('passes', { who }), 1.1);
    rap(p);
  }
  if (move === 'draw') {
    if (!own) herald(say('draws', { who }), 0.8);
    pull(p);
  }
  if (game.two && !game.done && game.turn !== p) veil = true;
  nextTurn();
  if (game.done) {
    faceUp = true;
    looked = counted = 0;
  }
  step(move === 'draw' ? 0.32 : move === 'pass' ? 0.75 : 0.42);
  arrange();
  keep();
  if (game.done && move.t === undefined) unfold(heldTiles());
  if (move.t !== undefined) {
    tell(say(own ? 'youPlayed' : 'played', { who, tile: called(move.t) }));
    if (game.line) tell(endsNow());
  }
  const earned = game.scored;
  if (move.t !== undefined)
    step(0, null, () => {
      clack(move.t, core.isDouble(move.t) ? 1.25 : 1, tiles[move.t].userData.to.x, game.done?.out != null);
      if (game.done) unfold(heldTiles());
      shake = 0.05;
      tiles[move.t].userData.pop = 1;
      if (earned) {
        herald(say('plus', { who, n: earned }), 1.3);
        [659, 880, 1175].forEach((f, i) => setTimeout(() => sound(f, 0.14, 'triangle', f, 0.11), i * 60));
      }
    });
  step(0.14, null, arrange);
}

// A round is over: for a moment the last tile and the open hands are all there is to see, and what was still held is
// counted, tile by tile. Any of the main keys goes on.
const LOOK = 2.6;
const heldTiles = () => game.hands.flatMap((_, p) => handOf(p));
function lookOn(dt, skip) {
  looked += dt;
  const held = heldTiles();
  const due = Math.min(held.length, Math.floor((looked - 0.5) / Math.min(0.2, 1.4 / held.length)));
  for (; counted < due; counted++) {
    if (!calm()) tiles[held[counted]].userData.pop = 1;
    sound(392 + counted * 22, 0.05, 'triangle', 392 + counted * 22, 0.09);
  }
  if (looked > LOOK || (looked > 0.6 && skip)) showRound();
}

// The same look at the hands when somebody gives up in the middle of a round. After a finished round it was there already.
const lastMoment = () => (game.done ? 0 : 2.5);
function layOpen() {
  $('round').hidden = faceUp = true;
  veil = false;
  end = null;
  arrange();
}

function showRound() {
  const { winner, points, out, pair } = game.done;
  $('round').hidden = false;
  arrange();
  $('round-title').textContent = out === null ? say('blocked') : say(out === 0 && !game.two ? 'youOut' : 'out', { who: nameOf(out) });
  $('round-points').textContent =
    winner === null
      ? say('tie')
      : game.two || (winner && game.players === 2)
        ? say('roundPoints', { who: sideName(winner), n: points })
        : say(winner ? 'theyScore' : game.players === 4 ? 'weScore' : 'youScore', { n: points });
  $('round-held').textContent = say('holding', { a: sideName(0), x: pair[0], b: sideName(1), y: pair[1] });
  fill($('round-next'), champion(game) === null ? 'nextRound' : 'seeResult', { n: game.round + 1 });
  tell(result());
  if (out === null)
    [392, 370].forEach((f, i) => sound(f, 0.45, 'triangle', f, 0.08 + i * 0.01)); // nobody could go on: two notes that don't fit
  else if (winner === 0) sound(523, 0.3, 'triangle', 784, 0.13);
  else sound(262, 0.3, 'triangle', 220, 0.13);
}

const result = () =>
  sentences(
    ['round-title', 'round-points', 'round-held', 'round-next'].map(id => $(id).textContent),
    LANG,
  );
function goOn() {
  $('round').hidden = true;
  const best = champion(game);
  if (best !== null)
    return finish(
      !!game.two || best === 0,
      game.two ? say('wins', { who: nameOf(best).toLocaleUpperCase(LANG) }) : say(best ? 'defeat' : 'victory'),
      say('final', { x: Math.max(...game.scores), y: Math.min(...game.scores), rounds: say('rounds', { n: game.round }) }),
    );
  game = nextRound(game, shuffled());
  veil = !!game.two;
  faceUp = false;
  keep();
  nextTurn();
  stir(0.75, 1);
  step(0.7, null, () => arrange());
  arrange();
}

// What a screen reader is told: a tile by its numbers, the open ends, and where the match stands.
const called = t => core.TILES[t].join('-');
const endsNow = () =>
  say('endsAre', {
    list: listed(
      [...new Set(game.line.arms.map(a => a.open))].map(n => say('digit', { n })),
      LANG,
    ),
  });
const standing = () =>
  sentences(
    [
      $('turn').textContent,
      $('scores').textContent,
      game.line ? endsNow() : say('noTiles'),
      say('holds', {
        list: listed(
          game.hands.map((h, p) => `${nameOf(p)} ${h.length}`),
          LANG,
        ),
      }),
      ...(game.kind !== 'block' && game.stock.length ? [say('stock', { n: game.stock.length })] : []),
    ],
    LANG,
  );
// The hand as buttons: arrows choose, Enter plays.
function readOut(need) {
  if (veil || !mine() || game.done) return mirror(say('handName'), [], 0, () => {});
  const hand = handOf(game.turn);
  mirror(
    say('handName'),
    hand.map(t => {
      const n = armsOf(t).length;
      return listed([called(t), say(need === 'draw' || !n ? 'fitsNot' : n === 1 ? 'fitsOne' : 'fitsMany', { n })], LANG);
    }),
    at,
    i => {
      if (scenes.length || state !== 'playing' || !mine() || veil) return;
      if (duty(game) === 'draw') return commit('draw');
      if (i !== at) {
        at = i;
        end = null;
      }
      play();
      if (end !== null && !scenes.length) urge(say('whichEnd', { n: end + 1, on: armOpen(end) }));
    },
  );
}

const handOver = () => spoken('veil', { who: nameOf(game.turn) });
const armOpen = n => {
  const m = armsOf(handOf(game.turn)[at])[n];
  return m && game.line ? game.line.arms[m.arm].open : '';
};

const resting = () => state === 'playing' && !moving && !scenes.length;
const think = (effort, done) => ask({ view: viewOf(game, game.turn), seed: 1 + Math.floor(random() * 1e9), ...effort }, done);
const armsOf = t => options(game).filter(m => m.t === t);
function askHint() {
  if (state !== 'playing' || !mine() || veil || scenes.length || waiting || answer || duty(game) !== 'play') return;
  think({ runs: 250, ms: 900 }, ({ move }) => {
    at = handOf(game.turn).indexOf(move.t);
    const list = armsOf(move.t);
    end = list.length > 1 ? list.findIndex(m => m.arm === move.arm) : null;
    sound(880, 0.1, 'triangle', 990, 0.1);
    arrange();
  });
}

function play() {
  const list = armsOf(handOf(game.turn)[at]);
  if (!list.length) {
    herald(say(game.must !== null ? 'tipMust' : 'noFit'));
    urge(say(game.must !== null ? 'tipMust' : 'noFit'));
    return void sound(150, 0.09, 'triangle', 110, 0.12);
  }
  if (list.length === 1) return commit(list[0]);
  if (end !== null) return commit(list[end]);
  end = 0;
  sound(520, 0.05, 'triangle', 640, 0.1);
  arrange();
}

// Which of the marked ends the pointer is on, or -1.
function pointedEnd() {
  const p = pickPlane(-0.3);
  let best = -1;
  let far = 1.6;
  if (p)
    ghosts.forEach((m, i) => {
      const d = m.visible ? Math.hypot(m.position.x - p.x, m.position.z - p.z) : 9;
      if (d < far) {
        far = d;
        best = i;
      }
    });
  return best;
}

function pointedTile(hand) {
  let o = pick(hand.map(t => tiles[t]))?.object;
  while (o && o.userData.t === undefined) o = o.parent;
  return o ? hand.indexOf(o.userData.t) : -1;
}

function update(dt) {
  runScenes(dt);
  if (state !== 'playing') return;
  if (wasPressed('info')) urge(game.done && !$('round').hidden ? result() : veil ? handOver() : standing());
  hear();
  if (scenes.length || state !== 'playing') return;
  const chosen = wasPressed('action');
  const click = wasClicked(0);
  const moved = pointerMoved();
  if (game.done) {
    if ($('round').hidden) lookOn(dt, chosen || click);
    else if (chosen || click) goOn();
    return;
  }
  if (veil) {
    if (chosen || click) {
      veil = false;
      arrange();
      sound(440, 0.06, 'triangle', 520, 0.1);
    }
    return;
  }
  const need = duty(game);
  if (!mine()) {
    if (need !== 'play') commit(need);
    else if (!waiting && !answer) think(EFFORT[game.level], r => commit(r.move));
    return;
  }
  if (need === 'pass') return commit('pass');
  if (need === 'draw') {
    if (wasPressed('hint')) urge(say('tipDrawSaid'));
    if (chosen || click || wantDraw || wasPressed('draw')) commit('draw');
    return;
  }
  if (wasPressed('hint')) return askHint();
  if (wasPressed('cancel') || wasClicked(2)) {
    end = null;
    return arrange();
  }
  const hand = handOf(game.turn);
  const list = armsOf(hand[at]);
  const side = (wasPressed('right') || wasPressed('down') ? 1 : 0) - (wasPressed('left') || wasPressed('up') ? 1 : 0);
  if (side) {
    if (end !== null) {
      end = (end + side + list.length) % list.length;
      urge(say('whichEnd', { n: end + 1, on: armOpen(end) }));
    } else at = (at + side + hand.length) % hand.length;
    touch(0.06);
    return arrange();
  }
  if (moved || click) {
    const spot = end === null ? -1 : pointedEnd();
    if (spot >= 0) {
      end = spot;
      if (click) commit(list[end]);
      return;
    }
    const over = pointedTile(hand);
    if (over >= 0 && (click || end === null)) {
      if (over !== at) {
        at = over;
        end = null;
        arrange();
        touch(0.035);
      }
      if (click) play();
    }
    return;
  }
  if (chosen) play();
}

// Every tile glides to where it belongs.
function moveTiles(dt) {
  if (state !== 'paused')
    for (const o of tiles) {
      const u = o.userData;
      const d = o.position.distanceTo(u.to);
      if (d > 0.002 || u.pop || u.turn.angleTo(o.quaternion) > 0.004) moving = true;
      o.position.lerp(u.to, 1 - Math.exp(-dt * 9));
      o.quaternion.slerp(u.turn, 1 - Math.exp(-dt * 11));
      u.pop = Math.max(0, u.pop - dt * 4);
      u.lift.position.y = damp(u.lift.position.y, Math.min(1.1, d * 0.3), 14, dt);
      u.lift.scale.setScalar(1 + u.pop * 0.12);
    }
}

// The tile that is chosen, and the places where it could go.
function showChoice(idle, need, pulse) {
  const held = idle && need === 'play' ? tiles[handOf(game.turn)[at]] : null;
  const lit = held ?? (faceUp && game.tiles.length ? tiles[game.tiles.at(-1).t] : null); // the chosen tile, or the last one laid
  halo.visible = !!lit;
  if (lit && halo.parent !== lit.userData.lift) lit.userData.lift.add(halo);
  const list = held && game.tiles.length ? armsOf(handOf(game.turn)[at]) : [];
  ghosts.forEach((m, i) => {
    m.visible = i < list.length;
    if (!m.visible) return;
    const o = spots([...game.tiles, list[i]], game.kind === 'fives').at(-1);
    m.position.set(o.x, -0.36, o.z + SHIFT);
    m.rotation.y = Math.atan2(-o.dz, o.dx);
    m.material.opacity = end === null ? 0.4 : end === i ? 0.6 + 0.35 * pulse : 0.18;
    m.material.color.set(end === i ? PALETTE.yellow : PALETTE.green);
  });
}

// Whose turn it is, the score, and what is left in the stock.
function showStatus(idle, need) {
  $('turn').hidden = faceUp;
  $('turn').dataset.side = game.turn % 2;
  $('turn').textContent = game.two
    ? say('turnOf', { who: nameOf(game.turn) })
    : mine()
      ? say('yourTurn')
      : say('thinks', { who: nameOf(game.turn) });
  $('scores').textContent = say('score', { a: sideName(0), x: game.scores[0], b: sideName(1), y: game.scores[1], n: game.target });
  const count =
    game.kind === 'fives' && game.line
      ? say('endsAdd', { n: core.ends(game.line) })
      : game.kind !== 'block' && game.players === 2
        ? say('stock', { n: game.stock.length })
        : '';
  $('count').textContent = count;
  $('count').hidden = !count;
  $('foe').textContent = `${say(game.kind)}${game.two ? '' : ` · ${say(LEVELS[game.level])}`}`;
  $('draw').hidden = !(idle && need === 'draw');
  $('hint').disabled = !(idle && need === 'play');
}

// Tells a player once that something is wanted of them.
function sayTurn(playing) {
  if (playing && veil && !game.done && !scenes.length) {
    const now = `veil ${game.list.length} ${game.round}`;
    if (now !== heldBack) {
      heldBack = now;
      tell(handOver());
    }
  }
}

function showTip(playing, idle, need) {
  if (veil && playing) fill($('tip'), 'veil', { who: nameOf(game.turn) });
  else if (idle && need !== 'pass')
    fill(
      $('tip'),
      need === 'draw' ? 'tipDraw' : game.must !== null ? 'tipMust' : end !== null ? 'tipArm' : game.line ? 'tipPlay' : 'tipLead',
    );
  else $('tip').textContent = '';
}

function draw(dt) {
  drawTable(dt);
  shadows(moving);
  const playing = state === 'playing';
  const idle = playing && mine() && !scenes.length && !veil && !game.done;
  const need = duty(game);
  const pulse = 0.5 + 0.5 * Math.sin(clock * 5);
  music(98, [0, 2, 3, 5, 7, 9, 10], false, playing || state === 'title');
  ambience('candles', CANDLES, playing || state === 'title' || state === 'ending');
  moving = false;
  moveTiles(dt);
  showChoice(idle, need, pulse);
  document.body.classList.toggle('playing', playing || state === 'ending');
  if (heraldTimer > 0 && (heraldTimer -= dt) <= 0) $('herald').classList.remove('show');
  const text = [
    game.turn,
    at,
    scenes.length > 0,
    veil,
    end,
    need,
    waiting !== null,
    game.scores,
    game.stock.length,
    game.tiles.length,
    game.round,
    state,
  ].join('|');
  if (text === told) return;
  told = text;
  showStatus(idle, need);
  sayTurn(playing);
  if (playing && !game.done && !scenes.length && !veil && mine() && need !== 'pass') {
    const now = [game.list.length, game.round].join('|');
    if (now !== heldBack) {
      heldBack = now;
      tell(say(need === 'draw' ? 'tipDrawSaid' : 'yourTurn'));
    }
  }
  readOut(need);
  showTip(playing, idle, need);
}
