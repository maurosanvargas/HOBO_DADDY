(function () {
  window.HoboGame = window.HoboGame || {};
  const MANIFEST = {
    idle: { w: 94, h: 165, url: 'assets/frames/idle.png' },
    walk: { w: 109, h: 165, url: 'assets/frames/walk.png' },
    punch: { w: 145, h: 165, url: 'assets/frames/punch.png' },
    kick: { w: 139, h: 165, url: 'assets/frames/kick.png' },
    hurt: { w: 127, h: 165, url: 'assets/frames/hurt.png' },
    burp: { w: 113, h: 165, url: 'assets/frames/burp.png' },
    booger: { w: 85, h: 165, url: 'assets/frames/booger.png' },
    fart: { w: 124, h: 165, url: 'assets/frames/fart.png' },
    belly: { w: 204, h: 130, url: 'assets/frames/belly.png' },
    puke: { w: 117, h: 165, url: 'assets/frames/puke.png' },
    sleep: { w: 210, h: 84, url: 'assets/frames/sleep.png' },
    face_normal: { w: 103, h: 128, url: 'assets/frames/face_normal.png' },
    face_angry: { w: 103, h: 128, url: 'assets/frames/face_angry.png' },
    face_hurt: { w: 102, h: 128, url: 'assets/frames/face_hurt.png' },
    face_burp: { w: 103, h: 128, url: 'assets/frames/face_burp.png' },
    face_smug: { w: 103, h: 128, url: 'assets/frames/face_smug.png' },
    face_ultimate: { w: 101, h: 128, url: 'assets/frames/face_ultimate.png' },
    walk2: { w: 83, h: 165, url: 'assets/frames/walk2.png' },
    jump: { w: 106, h: 165, url: 'assets/frames/jump.png' },
    dash: { w: 153, h: 155, url: 'assets/frames/dash.png' },
    carry: { w: 92, h: 172, url: 'assets/frames/carry.png' },
    uppercut: { w: 93, h: 178, url: 'assets/frames/uppercut.png' },
    victory: { w: 92, h: 178, url: 'assets/frames/victory.png' },
    palipa_idle: { w: 171, h: 210, url: 'assets/bosses/palipa_idle.png' },
    palipa_walk: { w: 235, h: 207, url: 'assets/bosses/palipa_walk.png' },
    palipa_shoot: { w: 211, h: 210, url: 'assets/bosses/palipa_shoot.png' },
    palipa_dash: { w: 260, h: 186, url: 'assets/bosses/palipa_dash.png' },
    palipa_hurt: { w: 238, h: 205, url: 'assets/bosses/palipa_hurt.png' },
    palipa_down: { w: 230, h: 135, url: 'assets/bosses/palipa_down.png' },
    felicia_idle: { w: 176, h: 210, url: 'assets/bosses/felicia_idle.png' },
    felicia_walk: { w: 235, h: 181, url: 'assets/bosses/felicia_walk.png' },
    felicia_shoot: { w: 220, h: 210, url: 'assets/bosses/felicia_shoot.png' },
    felicia_jump: { w: 210, h: 215, url: 'assets/bosses/felicia_jump.png' },
    felicia_hurt: { w: 240, h: 198, url: 'assets/bosses/felicia_hurt.png' },
    felicia_down: { w: 222, h: 135, url: 'assets/bosses/felicia_down.png' },
    ghibli_idle: { w: 107, h: 195, url: 'assets/bosses/ghibli_idle.png' },
    ghibli_walk: { w: 102, h: 195, url: 'assets/bosses/ghibli_walk.png' },
    ghibli_mic: { w: 173, h: 195, url: 'assets/bosses/ghibli_mic.png' },
    ghibli_chair: { w: 203, h: 215, url: 'assets/bosses/ghibli_chair.png' },
    ghibli_hurt: { w: 134, h: 195, url: 'assets/bosses/ghibli_hurt.png' },
    ghibli_down: { w: 240, h: 88, url: 'assets/bosses/ghibli_down.png' },
    vs_big_daddy: { w: 360, h: 327, url: 'assets/vs/vs_big_daddy.png' },
    vs_palipa: { w: 309, h: 340, url: 'assets/vs/vs_palipa.png' },
    vs_felicia: { w: 290, h: 340, url: 'assets/vs/vs_felicia.png' },
    vs_ghibli: { w: 360, h: 340, url: 'assets/vs/vs_ghibli.png' }
  };
  const CACHE = {};
  Object.keys(MANIFEST).forEach((k) => {
    const img = new Image();
    img.src = MANIFEST[k].url;
    CACHE[k] = { img, w: MANIFEST[k].w, h: MANIFEST[k].h };
  });
  window.HoboGame.Assets = {
    map: CACHE,
    get(key) { return CACHE[key] ? CACHE[key].img : null; },
    meta(key) { return CACHE[key] || null; }
  };
  window.HoboGame.HeroSprites = CACHE;
})();
