window.T = {
  finish() {
    hush();
    for (let i = 0; i < 99 && scenes.length; i++) runScenes(1);
    if (state === 'playing' && game.done && $('round').hidden) showRound();
  },
  tick(n) {
    for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120);
  },
  get g() {
    return game;
  },
  get state() {
    return state;
  },
  get busy() {
    return scenes.length + (answer ? 1 : 0) + (waiting ? 1 : 0) + (state === 'playing' && game.done && $('round').hidden ? 1 : 0);
  },
  get thread() {
    return !!thread;
  },
  get veil() {
    return veil;
  },
  get faceUp() {
    return faceUp;
  },
  get looked() {
    return looked;
  },
  get sinceEnd() {
    return sinceEnd();
  },
  commit,
  options,
  duty,
  mine,
  core,
  opt,
  champion,
  viewOf,
  show,
  calm,
  set audio(context) {
    _audio = context;
    _places = null;
    score_.bus = null;
  },
  get muted() {
    return _muted;
  },
  speakers,
  sound,
  noise,
  clack,
  volumes,
  name: NAME,
  words: WORDS[LANG],
  end: resign,
  low: () => {
    const v = new THREE.Vector3();
    return Math.max(
      ...game.hands[viewer()].flatMap(t => {
        const b = new THREE.Box3().setFromObject(tiles[t]);
        return [b.min, b.max].flatMap(a => [b.min, b.max].map(c => ((1 - v.set(a.x, c.y, b.max.z).project(camera).y) * innerHeight) / 2));
      }),
    );
  },
};
