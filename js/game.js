/*
 * Fuga de Little Richard — motor do jogo.
 * Estados: title → intro (cutscene) → play → over → play ...
 */
(function () {
  'use strict';

  const W = 384;
  const H = 144;
  const PH = 240; // altura do modo pratos (mais espaço pros arremessos)
  const GY = 128; // linha do chão
  const PX = 100; // x do Richard durante a corrida
  const FONT = '"Press Start 2P", monospace';
  const HI_KEY = 'fugaDaNonna.recorde'; // chave antiga mantida para não perder recordes
  const INK = '#2b2430';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let RES = 1; // pixels do canvas por unidade do jogo (ver fit())
  const SP = window.SPRITES;
  const SFX = window.SFX;
  const SCN = window.SCENERY;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
  const pad5 = (n) => String(Math.floor(n)).padStart(5, '0');
  // a fonte pixel não tem maiúsculas acentuadas (só o Ç): tira os acentos
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u0326\u0328-\u036f]/g, '').normalize('NFC');

  // ------------------------------------------------------------- cenário
  let far = SCN.makeFar(GY);
  let mid = SCN.makeMid();
  const farRuins = SCN.makeRuinsFar(GY);
  let midRuins = SCN.makeRuinsMid();
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`8px ${FONT}`).then(() => { mid = SCN.makeMid(); midRuins = SCN.makeRuinsMid(); }).catch(() => {});
  }

  // ----------------------------------------------------------- constantes
  const GRAV = 1500;
  const FAST_FALL = 3400;
  const JUMP_V = 410;
  const JUMP_CUT = 170;
  const SPEED_START = 150;
  const SPEED_MAX = 400;
  const ACCEL = 4.2; // px/s por segundo

  // Modos de jogo: o hardcore tem 2x a velocidade e 2x os pontos
  const MODES = {
    normal: { label: 'NORMAL', mult: 1, color: '#3a7bd5' },
    hardcore: { label: 'HARDCORE', mult: 2, color: '#d42a2a' },
    pratos: { label: 'PRATOS', mult: 1, color: '#2e8b57' }, // outro jogo: pegar e entregar pratos
  };
  const MODE_ORDER = ['normal', 'hardcore', 'pratos'];
  const MODE_KEY = 'fugaDaNonna.modo';

  const OBSTACLES = [
    { sprite: 'cadeira', weight: 3, max: 1 },
    { sprite: 'banqueta', weight: 2, max: 1 },
    { sprite: 'vaso', weight: 3, max: 2 },
    { sprite: 'cooler', weight: 3, max: 2 },
    { sprite: 'pilhaPratos', weight: 2, max: 3 },
  ];
  const THROWABLES = ['chinelo', 'colher', 'prato'];
  const QUIPS = [
    'A NONNA NÃO PERDOA!',
    'ERA DA COLEÇÃO DA NONNA!',
    'VAI LAVAR A LOUÇA DA CONFRA!',
    'TÁ DE CASTIGO ATÉ A PRÓXIMA SPRINT!',
    'SEM SOBREMESA PRA VOCÊ!',
    'ISSO VAI PRA RETRO, HEIN?',
  ];

  // --------------------------------------------------------------- estado
  const game = {
    state: 'title',
    t: 0,
    speed: 0,
    elapsed: 0,
    score: 0,
    hi: 0,
    scroll: 0,
    shake: 0,
    nextMilestone: 100,
    milestoneFlash: 0,
    quip: '',
    newRecord: false,
  };
  game.mode = 'normal';
  try {
    const saved = localStorage.getItem(MODE_KEY);
    if (MODES[saved]) game.mode = saved;
  } catch (e) { /* sem storage */ }
  const mode = () => MODES[game.mode];
  const hard = () => game.mode === 'hardcore';
  const pratos = () => game.mode === 'pratos';
  const hiKey = (m) => (m === 'normal' ? HI_KEY : `${HI_KEY}.${m}`); // recorde separado por modo
  function loadHi() {
    game.hi = 0;
    try { game.hi = Number(localStorage.getItem(hiKey(game.mode))) || 0; } catch (e) { /* sem storage */ }
  }
  loadHi();

  const input = { jumpHeld: false, downHeld: false, jumpBuffer: 0, left: false, right: false, targetX: null };
  let player, obstacles, projectiles, particles, popups = [], bonus, nonna, lucio, spawnDist, nextBonusAt, blockSpawn;

  function resetRun() {
    player = { x: PX, y: GY, vy: 0, onGround: true, ducking: false, anim: 0, invuln: 0 };
    obstacles = [];
    projectiles = [];
    particles = [];
    bonus = null;
    popups = [];
    nonna = { x: 8, windup: 0, item: null, cooldown: rand(3, 5), laser: null };
    lucio = { x: 40, shout: 0 };
    game.speed = SPEED_START * mode().mult;
    game.ruined = false; // casa destruída (hardcore, depois da intro)
    game.elapsed = 0;
    game.score = 0;
    game.nextMilestone = 100 * mode().mult;
    game.newRecord = false;
    spawnDist = 220;
    nextBonusAt = rand(600, 1000) * mode().mult;
    blockSpawn = false;
  }
  resetRun();

  function setState(s) {
    game.state = s;
    game.t = 0;
    if (s === 'intro') resetIntroFx(); // (chamado só em tempo de jogo, depois de tudo inicializado)
  }

  // -------------------------------------------------------------- entrada
  function pressJump() {
    SFX.unlock();
    input.jumpHeld = true;
    input.jumpBuffer = 0.12;
    if (pratos()) { // modo pratos: sem intro, começa direto no nível 1
      if (game.state === 'title' || (game.state === 'over' && game.t > 0.7)) {
        game.newRecord = false;
        PR.start();
        setState('play');
      }
      return;
    }
    if (game.state === 'title') {
      resetRun();
      setState('intro');
    } else if (game.state === 'intro' && game.t > 0.3) {
      startPlay();
    } else if (game.state === 'over' && game.t > 0.7) {
      resetRun(); // volta para a cena do prato quebrando
      setState('intro');
    }
  }
  function releaseJump() { input.jumpHeld = false; }

  const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']);
  const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
  const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
  const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
  window.addEventListener('keydown', (e) => {
    if (JUMP_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) pressJump();
    } else if (DOWN_KEYS.has(e.code)) {
      e.preventDefault();
      input.downHeld = true;
    } else if (e.code === 'KeyM') {
      toggleMute();
    } else if (LEFT_KEYS.has(e.code) || RIGHT_KEYS.has(e.code) || e.code === 'KeyH') {
      e.preventDefault();
      if (pratos() && game.state === 'play') { // modo pratos: setas andam com o Lucio
        if (LEFT_KEYS.has(e.code)) input.left = true;
        if (RIGHT_KEYS.has(e.code)) input.right = true;
      } else if (!e.repeat) {
        toggleMode(LEFT_KEYS.has(e.code) ? -1 : 1);
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (JUMP_KEYS.has(e.code)) releaseJump();
    else if (DOWN_KEYS.has(e.code)) input.downHeld = false;
    else if (LEFT_KEYS.has(e.code)) input.left = false;
    else if (RIGHT_KEYS.has(e.code)) input.right = false;
  });
  window.addEventListener('blur', () => { input.jumpHeld = false; input.downHeld = false; input.left = false; input.right = false; });

  // modo pratos: o mouse (ou o dedo arrastando) leva o Lucio até aquele ponto
  let pointerDown = false;
  function aimAt(e) {
    if (!pratos() || game.state !== 'play') return;
    const r = canvas.getBoundingClientRect();
    input.targetX = ((e.clientX - r.left) / r.width) * W;
  }
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerDown = true;
    aimAt(e);
    pressJump();
  });
  canvas.addEventListener('pointermove', (e) => { if (pointerDown || e.pointerType === 'mouse') aimAt(e); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
    canvas.addEventListener(ev, () => { pointerDown = false; releaseJump(); });
  }

  function holdButton(id, down, up) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); down(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // no modo pratos os dois botões viram ◀ / ▶
  const movingPratos = () => pratos() && game.state === 'play';
  holdButton('btnJump',
    () => { if (movingPratos()) { SFX.unlock(); input.right = true; input.targetX = null; } else pressJump(); },
    () => { input.right = false; releaseJump(); });
  holdButton('btnDuck',
    () => {
      SFX.unlock();
      if (movingPratos()) { input.left = true; input.targetX = null; } else input.downHeld = true;
    },
    () => { input.left = false; input.downHeld = false; });

  const modeBtn = document.getElementById('btnMode');
  const helpEl = document.getElementById('help');
  const HELP = {
    run: 'ESPAÇO / ↑ pula (segure p/ pular mais alto) · ↓ abaixa · ESQ / DIR troca o modo · M liga/desliga o som',
    pratos: '← → ou o mouse movem o Luciorito · pegue os pratos (máx. 5) e leve pra Nonna · desvie do resto · M liga/desliga o som',
  };
  function renderMode() {
    document.body.classList.toggle('hardcore', hard());
    document.body.classList.toggle('pratos', pratos());
    if (modeBtn) modeBtn.textContent = `MODO: ${mode().label}`;
    if (helpEl) helpEl.textContent = pratos() ? HELP.pratos : HELP.run;
    const jumpBtn = document.getElementById('btnJump');
    const duckBtn = document.getElementById('btnDuck');
    if (jumpBtn) jumpBtn.textContent = pratos() ? 'DIR ▶' : '▲ PULAR';
    if (duckBtn) duckBtn.textContent = pratos() ? '◀ ESQ' : '▼ ABAIXAR';
    fit(); // o modo pratos usa a tela em alta resolução
  }
  function toggleMode(dir = 1) {
    if (game.state !== 'title' && game.state !== 'over') return; // não troca no meio da partida
    const wasPratos = pratos();
    const i = MODE_ORDER.indexOf(game.mode);
    game.mode = MODE_ORDER[(i + dir + MODE_ORDER.length) % MODE_ORDER.length];
    // a tela final de um jogo não serve pro outro: volta pra tela inicial
    if (game.state === 'over' && wasPratos !== pratos()) {
      setState('title');
      game.ruined = false;
    }
    if (game.state === 'over') game.ruined = hard(); // cenário acompanha o modo
    try { localStorage.setItem(MODE_KEY, game.mode); } catch (e) { /* sem storage */ }
    loadHi();
    renderMode();
    SFX.unlock();
    if (hard()) SFX.warn(); else SFX.point();
  }
  if (modeBtn) modeBtn.addEventListener('click', (e) => { e.currentTarget.blur(); toggleMode(1); });
  renderMode();

  const muteBtn = document.getElementById('btnMute');
  function renderMute() { if (muteBtn) muteBtn.textContent = SFX.isMuted() ? 'SOM: OFF' : 'SOM: ON'; }
  function toggleMute() { SFX.toggleMute(); renderMute(); }
  if (muteBtn) muteBtn.addEventListener('click', (e) => { e.currentTarget.blur(); toggleMute(); });
  renderMute();

  // ------------------------------------------------------------- hitboxes
  function playerBox() {
    if (player.ducking && player.onGround) return { x: player.x + 3, y: player.y - 14, w: 18, h: 13 };
    return { x: player.x + 4, y: player.y - 25, w: 10, h: 23 };
  }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---------------------------------------------------------------- spawn
  function spawnObstacle() {
    const total = OBSTACLES.reduce((s, o) => s + o.weight, 0);
    let r = Math.random() * total;
    let def = OBSTACLES[0];
    for (const o of OBSTACLES) { if ((r -= o.weight) < 0) { def = o; break; } }
    const img = SP[def.sprite];
    let count = 1;
    if (def.max > 1 && game.speed > 230 && Math.random() < 0.35) count = 1 + Math.floor(Math.random() * def.max);
    for (let i = 0; i < count; i++) {
      obstacles.push({ sprite: def.sprite, x: W + 8 + i * (img.width + 1), w: img.width, h: img.height });
    }
    const width = count * (img.width + 1);
    const minGap = game.speed * 0.62 + width + 24;
    spawnDist = Math.max(minGap, width + game.speed * rand(0.75, 1.45));
  }

  // há obstáculo cruzando o Richard durante a janela de tempo [t0, t1]?
  function obstacleInWindow(t0, t1) {
    return obstacles.some((o) => {
      const tArrive = (o.x - (PX + 18)) / game.speed;
      const tLeave = (o.x + o.w - PX) / game.speed;
      return tLeave > t0 && tArrive < t1;
    });
  }

  // ------------------------------------------------------------ partículas
  function burst(x, y, n, colors, { speed = 120, up = 160, grav = 500, life = 0.9, size = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x, y,
        vx: rand(-speed, speed),
        vy: rand(-up, -up * 0.2),
        grav,
        life: rand(life * 0.6, life),
        max: life,
        color: pick(colors),
        size: Math.random() < 0.3 ? size + 1 : size,
      });
    }
  }
  const SHARD_COLORS = ['#f3eed6', '#f3eed6', '#9fb07a', '#e8e2c4'];
  const STAR_COLORS = ['#fff27a', '#ffd400', '#c6a3f7', '#ffffff'];

  function updateParticles(dt, scrollDx) {
    for (const p of particles) {
      p.vy += p.grav * dt;
      p.x += p.vx * dt - scrollDx;
      p.y += p.vy * dt;
      if (p.y > GY && p.grav > 0) {
        p.y = GY;
        p.vy *= -0.35;
        p.vx *= 0.6;
      }
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  // ------------------------------------------------------------ atualizar
  function startPlay() {
    setState('play');
    if (hard()) game.ruined = true;
    player.x = PX;
    player.y = GY;
    nonna.x = 8;
    lucio.x = 40;
  }

  function gameOver() {
    SFX.crash();
    SFX.over();
    game.shake = 0.35;
    burst(player.x + 12, player.y - 12, 18, SHARD_COLORS, { speed: 140, up: 200 });
    game.quip = pick(QUIPS);
    game.runMode = game.mode;
    if (game.score > game.hi) {
      game.hi = Math.floor(game.score);
      game.newRecord = true;
      try { localStorage.setItem(hiKey(game.mode), String(game.hi)); } catch (e) { /* sem storage */ }
    }
    game.runHi = game.hi;
    player.ducking = false;
    setState('over');
  }

  function updatePlayer(dt) {
    input.jumpBuffer = Math.max(0, input.jumpBuffer - dt);
    if (player.onGround) {
      player.ducking = input.downHeld;
      if (input.jumpBuffer > 0 && !player.ducking) {
        input.jumpBuffer = 0;
        player.vy = -JUMP_V;
        player.onGround = false;
        SFX.jump();
      }
    }
    if (!player.onGround) {
      if (!input.jumpHeld && player.vy < -JUMP_CUT) player.vy = -JUMP_CUT;
      player.vy += (input.downHeld ? FAST_FALL : GRAV) * dt;
      player.y += player.vy * dt;
      if (player.y >= GY) {
        player.y = GY;
        player.vy = 0;
        player.onGround = true;
        burst(player.x + 6, GY, 3, ['#bdb8ac', '#cfcabe'], { speed: 30, up: 40, grav: 200, life: 0.3 });
      }
    }
    player.anim += dt * (game.speed / 16);
    player.invuln = Math.max(0, player.invuln - dt);
  }

  // Laser dos olhos da Nonna (só no hardcore): carrega, mira e dispara na altura da cabeça
  const LASER_CHARGE = 0.95;
  const LASER_FIRE = 0.32;
  const LASER_Y = GY - 19; // altura dos olhos da Nonna
  function laserBox() {
    return { x: nonna.x + 14, y: LASER_Y - 2, w: W, h: 3 };
  }
  function updateLaser(dt) {
    const L = nonna.laser;
    L.t += dt;
    if (L.phase === 'charge' && L.t >= LASER_CHARGE) {
      L.phase = 'fire';
      L.t = 0;
      game.shake = 0.18;
      SFX.laserFire();
      burst(nonna.x + 14, LASER_Y, 10, ['#ff3030', '#ffb0a0', '#ffffff'], { speed: 60, up: 80, grav: 200, life: 0.5 });
    } else if (L.phase === 'fire' && L.t >= LASER_FIRE) {
      nonna.laser = null;
      nonna.cooldown = rand(2.2, 4.5) * (SPEED_START / game.speed + 0.5);
    }
  }

  function updateNonna(dt) {
    if (nonna.laser) {
      updateLaser(dt);
      return;
    }
    if (nonna.windup > 0) {
      nonna.windup -= dt;
      if (nonna.windup <= 0) {
        const kind = nonna.item;
        const img = kind === 'prato' ? SP.pratoBorda : SP[kind];
        projectiles.push({ kind, x: nonna.x + 10, y: GY - 19, w: img.width, h: img.height, vx: 210 + game.speed * 0.3, spin: 0 });
        nonna.item = null;
        nonna.cooldown = rand(2.2, 4.5) * (SPEED_START / game.speed + 0.5);
        SFX.toss();
      }
      return;
    }
    if (game.score < 250 * mode().mult) return;
    nonna.cooldown -= dt;
    if (nonna.cooldown <= 0 && !bonus && !obstacleInWindow(0.1, 1.9)) {
      blockSpawn = true;
      if (hard() && (nonna.laserOnly || Math.random() < 0.35)) {
        nonna.laser = { phase: 'charge', t: 0 };
        SFX.laserCharge();
        return;
      }
      nonna.windup = 0.75;
      nonna.item = pick(THROWABLES);
      SFX.warn();
    }
  }

  // ---------------------------------------------------- monstrinho (bônus)
  // Ele flutua e quica (não fica no chão como os obstáculos), com aura e brilhos.
  function spawnBonus() {
    bonus = { x: W + 10, t: 0, sparkle: 0 };
    SFX.sparkle();
  }
  function bonusLift() { // altura do pulinho + achatamento ao tocar o "chão"
    const hop = Math.abs(Math.sin(bonus.t * 5.5));
    const lift = 4 + Math.round(hop * 10);
    const squash = hop < 0.18 ? 1 : 0;
    return { lift, squash };
  }
  function bonusBox() {
    const img = SP.monstrinho;
    const { lift } = bonusLift();
    return { x: bonus.x + 2, y: GY - lift - img.height + 2, w: img.width - 4, h: img.height - 2 };
  }

  function update(dt) {
    game.t += dt;
    game.shake = Math.max(0, game.shake - dt);
    game.milestoneFlash = Math.max(0, game.milestoneFlash - dt);
    for (const p of popups) { p.t += dt; p.y -= 18 * dt; }
    popups = popups.filter((p) => p.t < 1);

    if (game.state === 'title') {
      game.scroll += 30 * dt;
      updateParticles(dt, 0);
      return;
    }

    if (pratos()) {
      if (game.state === 'play') PR.update(dt);
      else PR.updateOver(dt);
      return;
    }

    if (game.state === 'intro') {
      updateIntro(dt);
      return;
    }

    if (game.state === 'over') {
      // Richard cai no chão (se estava no ar) e os dois chegam perto
      if (!player.onGround) {
        player.vy += GRAV * dt;
        player.y = Math.min(GY, player.y + player.vy * dt);
        if (player.y >= GY) player.onGround = true;
      }
      lucio.x = Math.min(player.x - 22, lucio.x + 110 * dt);
      nonna.x = Math.min(player.x - 42, nonna.x + 90 * dt);
      for (const p of projectiles) p.x += p.vx * dt;
      updateParticles(dt, 0);
      return;
    }

    // ---- play
    game.elapsed += dt;
    const m = mode().mult;
    game.speed = Math.min(SPEED_MAX * m, (SPEED_START + ACCEL * game.elapsed) * m);
    const dx = game.speed * dt;
    game.scroll += dx;
    game.score += dx * 0.06 * m;
    if (game.score >= game.nextMilestone) {
      game.nextMilestone += 100 * m;
      game.milestoneFlash = 0.8;
      SFX.point();
    }

    updatePlayer(dt);
    updateNonna(dt);
    lucio.shout = Math.max(0, lucio.shout - dt);
    if (Math.random() < dt * 0.08) lucio.shout = 0.8;

    // obstáculos
    for (const o of obstacles) o.x -= dx;
    obstacles = obstacles.filter((o) => o.x + o.w > -10);
    spawnDist -= dx;
    if (spawnDist <= 0 && !blockSpawn) spawnObstacle();

    // projéteis da Nonna
    for (const p of projectiles) {
      p.x += p.vx * dt;
      p.spin += dt;
    }
    projectiles = projectiles.filter((p) => p.x < W + 20);
    if (blockSpawn && !nonna.laser && nonna.windup <= 0 && projectiles.every((p) => p.x > PX + 30)) {
      blockSpawn = false;
      spawnDist = Math.max(spawnDist, game.speed * 0.35);
    }

    // monstrinho bônus
    if (!bonus && game.score >= nextBonusAt) {
      if (Math.random() < 0.7 && !obstacleInWindow(-0.2, 2.2)) {
        spawnBonus();
        spawnDist = Math.max(spawnDist, 260);
      }
      nextBonusAt += rand(800, 1200);
    }
    if (bonus) {
      bonus.t += dt;
      bonus.x -= dx * 0.75;
      bonus.sparkle -= dt;
      if (bonus.sparkle <= 0) {
        bonus.sparkle = 0.05;
        const b = bonusBox();
        burst(b.x + rand(-4, b.w + 4), b.y + rand(0, b.h), 1, STAR_COLORS, { speed: 15, up: 30, grav: -25, life: 0.7 });
      }
      if (bonus.x < -40) bonus = null;
    }

    // colisões
    const pb = playerBox();
    if (bonus) {
      const b = bonusBox();
      if (overlap(pb, b)) {
        const prize = 500 * mode().mult;
        const step = 100 * mode().mult;
        game.score += prize;
        game.nextMilestone = (Math.floor(game.score / step) + 1) * step; // sem bipar vários marcos seguidos
        player.invuln = 5;
        SFX.bonus();
        burst(b.x + b.w / 2, b.y + b.h / 2, 30, STAR_COLORS, { speed: 130, up: 190, grav: 250, life: 1.1 });
        popups.push({ text: `+${prize}`, x: b.x + b.w / 2, y: b.y - 4, t: 0 });
        bonus = null;
      }
    }
    if (player.invuln <= 0) {
      for (const o of obstacles) {
        if (overlap(pb, { x: o.x + 2, y: GY - o.h + 2, w: o.w - 4, h: o.h - 2 })) return gameOver();
      }
      if (nonna.laser && nonna.laser.phase === 'fire' && nonna.laser.t > 0.03 && overlap(pb, laserBox())) return gameOver();
      for (const p of projectiles) {
        if (overlap(pb, { x: p.x + 1, y: p.y - p.h + 1, w: p.w - 2, h: p.h - 2 })) return gameOver();
      }
    }

    updateParticles(dt, dx);
  }

  // --------------------------------------------------------------- intro
  const INTRO = {
    richX: 210, lucioX: 120, nonnaX: 66,
    drop: 1.15, crash: 1.4, shout: [2.3, 3.1], fui: [3.1, 4.3], run: 3.7, end: 4.3,
  };
  // hardcore: depois do "RICHAAARD!!!" a Nonna destrói a casa com lasers
  const INTRO_HC = {
    richX: 210, lucioX: 120, nonnaX: 66,
    drop: 1.15, crash: 1.4, shout: [2.3, 3.1],
    charge: 3.05, shots: [[3.3, 150, 14], [3.75, 300, 26], [4.2, 372, 50]], collapse: 4.6,
    casa: [4.8, 5.5], fui: [5.5, 6.6], run: 6.0, end: 6.6,
  };
  const introTimeline = () => (hard() ? INTRO_HC : INTRO);
  const DEBRIS = ['#6a5a56', '#3a302c', '#2a2020', '#ffb347', '#c83a14', '#ebe6dc'];
  let introPlate = null;
  let introFx = null;
  function resetIntroFx() {
    introFx = { shots: INTRO_HC.shots.map(([t0, x, y]) => ({ t0, x, y, fired: false, hit: false })), booms: [], collapsed: false, flash: 0 };
  }
  const nonnaEye = (nx) => ({ x: nx + 11, y: GY - 19 });

  function updateIntroDestruction(dt, t, IT) {
    for (const sh of introFx.shots) {
      if (!sh.fired && t >= sh.t0) {
        sh.fired = true;
        SFX.laserFire();
      }
      if (!sh.hit && t >= sh.t0 + 0.12) {
        sh.hit = true;
        introFx.booms.push({ x: sh.x, y: sh.y, t: 0 });
        SFX.explode();
        game.shake = 0.3;
        burst(sh.x, sh.y, 22, DEBRIS, { speed: 140, up: 160, grav: 420, life: 1.3 });
      }
    }
    for (const b of introFx.booms) b.t += dt;
    introFx.booms = introFx.booms.filter((b) => b.t < 0.8);
    if (!introFx.collapsed && t >= IT.collapse) {
      introFx.collapsed = true;
      game.ruined = true;
      introFx.flash = 0.7;
      game.shake = 0.7;
      SFX.rumble();
      for (let i = 0; i < 46; i++) { // entulho caindo do teto
        particles.push({ x: rand(0, W), y: rand(-20, 10), vx: rand(-20, 20), vy: rand(20, 120), grav: 520, life: rand(0.9, 1.6), max: 1.6, color: pick(DEBRIS), size: Math.random() < 0.4 ? 2 : 1 });
      }
    }
    introFx.flash = Math.max(0, introFx.flash - dt);
  }

  function updateIntro(dt) {
    const t = game.t;
    const IT = introTimeline();
    if (hard()) updateIntroDestruction(dt, t, IT);
    if (t < IT.drop) {
      introPlate = { x: IT.richX - 1, y: GY - SP.richardPose.height - 1, vy: 0 };
    } else if (introPlate && !introPlate.broken) {
      introPlate.vy += 900 * dt;
      introPlate.y += introPlate.vy * dt;
      if (introPlate.y >= GY - 5) {
        introPlate.broken = true;
        SFX.crash();
        game.shake = 0.3;
        burst(introPlate.x + 12, GY - 2, 26, SHARD_COLORS, { speed: 150, up: 210 });
      }
    }
    if (t >= IT.run) game.scroll += lerp(0, SPEED_START * mode().mult, (t - IT.run) / (IT.end - IT.run)) * dt;
    updateParticles(dt, 0);
    if (t >= IT.end) startPlay();
  }

  // ------------------------------------------------------------- desenho
  function spr(name, x, y) {
    const img = SP[name];
    if (!img) {
      if (!spr.warned) { spr.warned = true; console.error(`sprite inexistente: ${name}`); }
      return;
    }
    ctx.drawImage(img, Math.round(x), Math.round(y - img.height));
  }
  function txt(s, x, y, { size = 8, color = INK, align = 'left', shadow = null } = {}) {
    s = plain(s);
    ctx.font = `${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 1);
    }
    ctx.fillStyle = color;
    ctx.fillText(s, Math.round(x), Math.round(y));
  }
  function bubble(s, x, y) { // (x, y) = ponta do balão
    ctx.font = `8px ${FONT}`;
    const w = Math.ceil(ctx.measureText(plain(s)).width) + 8;
    const h = 14;
    x = Math.round(x);
    const bx = clamp(Math.round(x - w / 2), 2, W - w - 2);
    const by = Math.round(y - h - 3);
    ctx.fillStyle = '#1b1520';
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillRect(x - 2, by + h, 5, 1);
    ctx.fillRect(x - 1, by + h + 1, 3, 1);
    ctx.fillRect(x, by + h + 2, 1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, w, h);
    ctx.fillRect(x - 1, by + h, 3, 1);
    ctx.fillRect(x, by + h + 1, 1, 1);
    txt(s, bx + 4, by + 3, { color: '#1b1520' });
  }
  function panel(x, y, w, h) {
    ctx.fillStyle = '#1b1520';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(255, 252, 244, 0.95)';
    ctx.fillRect(x, y, w, h);
  }

  // silhueta clara 1px em volta do sprite, para os obstáculos não sumirem no escuro do hardcore
  const outlineCache = {};
  function outline(name) {
    if (outlineCache[name]) return outlineCache[name];
    const img = SP[name];
    const cv = document.createElement('canvas');
    cv.width = img.width + 2;
    cv.height = img.height + 2;
    const c = cv.getContext('2d');
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]]) c.drawImage(img, dx, dy);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#ffd9c6';
    c.fillRect(0, 0, cv.width, cv.height);
    outlineCache[name] = cv;
    return cv;
  }
  function drawObstacles() {
    for (const o of obstacles) {
      if (hard()) ctx.drawImage(outline(o.sprite), Math.round(o.x) - 1, GY - o.h - 1);
      spr(o.sprite, o.x, GY);
    }
  }

  function drawBackground() {
    if (game.ruined) {
      SCN.drawStrip(ctx, farRuins, game.scroll * 0.3, 0, W);
      SCN.drawRuinFires(ctx, farRuins, game.scroll * 0.3, GY, W, game.t + game.elapsed);
      SCN.drawStrip(ctx, midRuins, game.scroll * 0.6, 8, W);
      SCN.drawFloorRuins(ctx, game.scroll, GY, W, H);
      drawEmbers();
      drawVignette();
      return;
    }
    SCN.drawStrip(ctx, far, game.scroll * 0.3, 0, W);
    SCN.drawStrip(ctx, mid, game.scroll * 0.6, 8, W);
    SCN.drawFloor(ctx, game.scroll, GY, W, H);
    if (hard()) drawHardcoreTint();
  }

  // casa escura e avermelhada, com vinheta e um pulsar lento
  function drawHardcoreTint() {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#b4505c';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const pulse = 0.26 + Math.sin(game.t * 2.2) * 0.05;
    ctx.fillStyle = `rgba(28, 0, 8, ${pulse})`;
    ctx.fillRect(0, 0, W, H);
    drawVignette();
  }

  function drawVignette() {
    ctx.fillStyle = 'rgba(12, 0, 4, 0.06)';
    for (let i = 1; i <= 10; i++) {
      ctx.fillRect(0, 0, W, i * 2); // topo
      ctx.fillRect(0, 0, i * 3, H); // esquerda
      ctx.fillRect(W - i * 3, 0, i * 3, H); // direita
    }
  }

  // brasas e cinzas subindo no cenário destruído
  function drawEmbers() {
    const t = game.t + game.elapsed;
    for (let i = 0; i < 26; i++) {
      const sp = 10 + (i % 4) * 7;
      const y = H - ((t * sp + i * 41) % (H + 10));
      const x = (((i * 89) - game.scroll * (0.2 + (i % 3) * 0.15) + Math.sin(t * 2 + i) * 6) % W + W) % W;
      const ember = i % 3 !== 0;
      ctx.fillStyle = ember ? (Math.floor(t * 8 + i) % 2 ? '#ffb347' : '#ff6a2a') : 'rgba(180, 170, 165, 0.6)';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }

  // desenha a Nonna / o Luciorito; no hardcore os olhos brilham vermelho de ódio
  function sprChar(name, x, y) {
    const evil = `${name}Odio`;
    if (!hard() || !SP[evil]) return spr(name, x, y);
    spr(evil, x, y);
    const img = SP[evil];
    const left = Math.round(x);
    const top = Math.round(y - img.height);
    const glow = 0.45 + Math.sin(game.t * 9) * 0.2;
    for (const [ex, ey] of window.SPRITE_DEFS[evil].eyes) {
      pixelDisc(left + ex, top + ey, 2, `rgba(255, 30, 30, ${glow * 0.55})`);
      ctx.fillStyle = `rgba(255, 60, 40, ${glow * 0.6})`;
      ctx.fillRect(left + ex - 3, top + ey, 7, 1); // reflexo horizontal
      ctx.fillStyle = '#ff6a5a';
      ctx.fillRect(left + ex, top + ey, 1, 1);
    }
  }

  function runFrame(base, k) { return `${base}${Math.floor(k) % 2 ? 2 : 1}`; }
  // Luciorito gritando enquanto corre: alterna pernas abertas / fechadas
  function lucioShoutFrame(k) { return Math.floor(k) % 2 ? 'lucioGrita' : 'lucioGritaCorre'; }

  function drawLaser() {
    const L = nonna.laser;
    if (!L) return;
    const ox = nonna.x + 14;
    if (L.phase === 'charge') {
      const k = L.t / LASER_CHARGE; // 0 → 1
      // olhos carregando
      const r = 1 + Math.round(k * 4);
      for (const ex of [9, 13]) pixelDisc(nonna.x + ex, LASER_Y, r, `rgba(255, 40, 40, ${0.25 + k * 0.35})`);
      // mira tracejada piscando, cada vez mais rápida
      if (Math.floor(L.t * (8 + k * 20)) % 2 === 0) {
        ctx.fillStyle = `rgba(255, 60, 60, ${0.35 + k * 0.4})`;
        const dash = Math.floor(game.t * 60) % 8;
        for (let x = ox + dash; x < W; x += 8) ctx.fillRect(x, LASER_Y - 1, 4, 1);
      }
      txt('!!', nonna.x + 3, GY - 44, { color: '#ff3030', shadow: '#1b1520' });
      return;
    }
    // feixe disparando
    const fade = 1 - L.t / LASER_FIRE;
    const j = Math.round(rand(-1, 1));
    ctx.fillStyle = `rgba(255, 40, 40, ${0.35 * fade})`;
    ctx.fillRect(ox, LASER_Y - 5 + j, W - ox, 9);
    ctx.fillStyle = `rgba(255, 50, 50, ${0.95 * fade + 0.05})`;
    ctx.fillRect(ox, LASER_Y - 2 + j, W - ox, 3);
    ctx.fillStyle = `rgba(255, 245, 240, ${fade})`;
    ctx.fillRect(ox, LASER_Y - 1 + j, W - ox, 1);
    pixelDisc(ox, LASER_Y + j, 4, `rgba(255, 200, 190, ${0.8 * fade})`);
  }

  function drawChasers(t) {
    const bob = (ph) => (Math.floor(t * 8 + ph) % 2 ? 1 : 0);
    // Nonna
    sprChar(runFrame('nonnaCorre', t * 8), nonna.x, GY - bob(0));
    if (nonna.item) {
      const img = nonna.item === 'prato' ? SP.pratoFrente : SP[nonna.item];
      const wob = Math.sin(game.t * 30) * 1.5;
      ctx.drawImage(img, Math.round(nonna.x + 9 - img.width / 2 + wob), Math.round(GY - 26 - img.height));
      txt('!', nonna.x + 17, GY - 44, { color: '#e83030', shadow: '#1b1520' });
    }
    // Luciorito
    sprChar(lucio.shout > 0 ? lucioShoutFrame(t * 8) : runFrame('lucioCorre', t * 8 + 1), lucio.x, GY - bob(1));
  }

  function pixelDisc(cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
    }
  }

  function drawBonus() {
    const img = SP.monstrinho;
    const { lift, squash } = bonusLift();
    const t = bonus.t;
    const cx = bonus.x + img.width / 2;
    const cy = GY - lift - img.height / 2;
    // aura pulsante (três anéis de luz)
    const pulse = Math.round(Math.sin(t * 8) * 2);
    pixelDisc(cx, cy, 18 + pulse, 'rgba(255, 214, 64, 0.22)');
    pixelDisc(cx, cy, 15 + pulse, 'rgba(255, 200, 40, 0.30)');
    pixelDisc(cx, cy, 12 + pulse, 'rgba(180, 130, 245, 0.42)');
    // raios girando
    ctx.fillStyle = 'rgba(240, 180, 20, 0.9)';
    for (let i = 0; i < 8; i++) {
      const a = t * 2.5 + (i * Math.PI) / 4;
      const r = 21 + pulse;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), i % 2 ? 1 : 2, i % 2 ? 1 : 2);
    }
    // sombra no chão
    ctx.fillStyle = 'rgba(27, 21, 32, 0.18)';
    const sw = Math.max(8, 18 - lift);
    ctx.fillRect(Math.round(cx - sw / 2), GY - 1, sw, 1);
    // corpo com wobble: inclina de um lado pro outro e achata ao quicar
    ctx.save();
    ctx.translate(Math.round(cx), GY - lift);
    ctx.rotate(Math.sin(t * 9) * 0.12);
    const w = img.width + squash * 2;
    const h = img.height - squash * 2;
    ctx.drawImage(img, -Math.round(w / 2), -h, w, h);
    ctx.restore();
    // plaquinha piscando
    if (Math.floor(t * 4) % 2 === 0) {
      const ty = GY - lift - img.height - 14;
      txt('PEGA!', cx, ty, { align: 'center', color: '#ffd400', shadow: '#1b1520' });
      ctx.fillStyle = '#ffd400';
      ctx.fillRect(Math.round(cx) - 2, ty + 9, 5, 1);
      ctx.fillRect(Math.round(cx) - 1, ty + 10, 3, 1);
      ctx.fillRect(Math.round(cx), ty + 11, 1, 1);
    }
  }

  function drawPopups() {
    for (const p of popups) {
      if (p.t > 0.7 && Math.floor(p.t * 20) % 2) continue;
      txt(p.text, p.x, p.y, { align: 'center', color: '#ffd400', shadow: '#1b1520' });
    }
  }

  function drawPlayer() {
    if (player.invuln > 0) {
      const rate = player.invuln < 1.2 ? 16 : 8;
      if (Math.floor(game.t * rate) % 2) return;
    }
    let name;
    if (game.state === 'over') name = 'richardPose';
    else if (!player.onGround) name = 'richardPulo';
    else if (player.ducking) name = runFrame('richardAbaixa', player.anim);
    else name = runFrame('richardCorre', player.anim);
    const x = name === 'richardPose' ? player.x - 2 : player.x;
    spr(name, x, player.y);
  }

  function drawProjectiles() {
    for (const p of projectiles) {
      if (p.kind === 'prato') {
        spr(Math.floor(p.spin * 14) % 2 ? 'pratoBorda' : 'pratoFrente', p.x, p.y + (Math.floor(p.spin * 14) % 2 ? 0 : 4));
      } else {
        const img = SP[p.kind];
        ctx.save();
        ctx.translate(Math.round(p.x + img.width / 2), Math.round(p.y - img.height / 2));
        ctx.rotate(Math.round(p.spin * 16) * (Math.PI / 4));
        ctx.drawImage(img, -Math.floor(img.width / 2), -Math.floor(img.height / 2));
        ctx.restore();
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      if (p.life < 0.25 && Math.floor(p.life * 30) % 2) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y) - p.size, p.size, p.size);
    }
  }

  function drawScore() {
    const flash = game.milestoneFlash > 0 && Math.floor(game.milestoneFlash * 8) % 2;
    txt(`HI ${pad5(game.hi)}`, W - 52, 4, { align: 'right', color: '#6d6470' });
    if (!flash) txt(pad5(game.score), W - 4, 4, { align: 'right', shadow: '#ffffff' });
  }
  function drawHUD() {
    drawScore();
    let ly = 4;
    if (hard()) {
      txt('HARDCORE 2X', 4, ly, { color: '#ff4a3a', shadow: '#1b1520' });
      ly += 10;
    }
    if (player.invuln > 0) txt(`BÔNUS! ${Math.ceil(player.invuln)}`, 4, ly, { color: '#8a5ad0', shadow: '#ffffff' });
  }

  function drawTitle() {
    drawBackground();
    const t = game.t;
    sprChar('nonnaChoque', 40, GY);
    sprChar('lucioGrita', 78, GY);
    const img = SP.richardPose;
    spr('richardPose', 172, GY);
    spr('pratoGrande', 172 + (img.width - 24) / 2, GY - img.height - 1 + (Math.floor(t * 3) % 2));
    spr('monstrinho', 300, GY - (Math.floor(t * 4) % 2));
    panel(56, 10, 272, 76);
    txt('FUGA DE', W / 2, 14, { color: '#8e3a12', align: 'center' });
    txt('LITTLE RICHARD', W / 2, 24, { size: 16, color: hard() ? '#d42a2a' : '#cf5f1f', align: 'center', shadow: '#1b1520' });
    if (hard()) txt('2X VELOCIDADE  -  2X PONTOS', W / 2, 43, { align: 'center', color: '#a8202a' });
    else txt('A CONFRA NA CASA DO LUCIORITO', W / 2, 43, { align: 'center', color: '#5c4f60' });
    drawModeSelector(55);
    txt(`RECORDE ${pad5(game.hi)}`, W / 2, 66, { align: 'center', color: '#8a7f8c' });
    if (Math.floor(t * 2) % 2 === 0) {
      txt('ESPAÇO OU TOQUE PRA COMEÇAR', W / 2, 76, { align: 'center', color: INK });
    }
    drawParticles();
  }

  // "< MODO NORMAL >": setas do teclado ou botão MODO trocam
  function drawModeSelector(y) {
    const label = `MODO ${mode().label}`;
    txt(label, W / 2, y, { align: 'center', color: mode().color });
    ctx.font = `8px ${FONT}`;
    const half = Math.ceil(ctx.measureText(label).width / 2);
    const nudge = Math.floor(game.t * 3) % 2;
    txt('<', W / 2 - half - 14 - nudge, y, { color: mode().color });
    txt('>', W / 2 + half + 6 + nudge, y, { color: mode().color });
  }

  function drawIntroLasers(t, IT, nx) {
    const eye = nonnaEye(nx);
    // olhos carregando enquanto atira
    if (t >= IT.charge && t < IT.collapse + 0.2) {
      const r = 2 + Math.round(Math.abs(Math.sin(t * 14)) * 3);
      for (const ex of [9, 13]) pixelDisc(nx + ex, eye.y, r, 'rgba(255, 40, 40, 0.45)');
    }
    for (const sh of introFx.shots) {
      const age = t - sh.t0;
      if (age < 0 || age > 0.32) continue;
      const fade = 1 - age / 0.32;
      const dx = sh.x - eye.x;
      const dy = sh.y - eye.y;
      const len = Math.hypot(dx, dy);
      ctx.save();
      ctx.translate(eye.x, eye.y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = `rgba(255, 40, 40, ${0.35 * fade})`;
      ctx.fillRect(0, -4, len, 9);
      ctx.fillStyle = `rgba(255, 50, 50, ${0.9 * fade + 0.1})`;
      ctx.fillRect(0, -1, len, 3);
      ctx.fillStyle = `rgba(255, 245, 240, ${fade})`;
      ctx.fillRect(0, 0, len, 1);
      ctx.restore();
    }
    for (const b of introFx.booms) {
      const k = b.t / 0.8;
      const r = Math.round(3 + k * 18);
      pixelDisc(b.x, b.y, r, `rgba(60, 40, 36, ${0.6 * (1 - k)})`); // fumaça
      pixelDisc(b.x, b.y, Math.round(r * 0.75), `rgba(255, 150, 40, ${1 - k})`);
      pixelDisc(b.x, b.y, Math.round(r * 0.4), `rgba(255, 245, 200, ${1 - k})`);
    }
  }

  function drawIntro() {
    const t = game.t;
    const IT = introTimeline();
    const k = (t - IT.run) / (IT.end - IT.run);
    const rx = lerp(IT.richX, PX, k);
    const lx = lerp(IT.lucioX, 40, k);
    const nx = lerp(IT.nonnaX, 8, k);
    const running = t >= IT.run;
    const lasering = hard() && t >= IT.charge && t < IT.collapse + 0.4;

    drawBackground();
    // Nonna
    if (running) sprChar(runFrame('nonnaCorre', t * 8), nx, GY);
    else if (lasering) sprChar('nonnaCorre2', nx, GY);
    else sprChar(t > IT.crash ? 'nonnaChoque' : 'nonnaCorre2', nx, GY);
    // Luciorito
    if (running) sprChar(lucioShoutFrame(t * 8), lx, GY);
    else sprChar(t > IT.shout[0] ? 'lucioGrita' : 'lucioCorre2', lx, GY);
    // Richard (no hardcore ele se abaixa apavorado durante os lasers)
    if (t < IT.crash) spr('richardPose', rx, GY);
    else if (running) spr(runFrame('richardCorre', t * 10), rx, GY);
    else if (lasering) spr('richardAbaixa1', rx - 3, GY);
    else spr('richardCorre2', rx + 2, GY);
    // prato
    if (introPlate && !introPlate.broken) {
      const img = SP.richardPose;
      ctx.drawImage(SP.pratoGrande, Math.round(introPlate.x + (img.width - 24) / 2), Math.round(introPlate.y - 5));
    }
    if (hard()) drawIntroLasers(t, IT, nx);
    drawParticles();

    // falas
    if (t > 0.15 && t < IT.drop) bubble('OLHA ESSE PRATO!', rx + 10, GY - 40);
    if (t > IT.crash + 0.1 && t < IT.shout[0]) bubble('MAMMA MIA!!', nx + 9, GY - 28);
    if (t > IT.shout[0] && t < IT.shout[1]) bubble('RICHAAARD!!!', lx + 10, GY - 32);
    if (IT.casa && t > IT.casa[0] && t < IT.casa[1]) bubble('MINHA CASA!!!', lx + 10, GY - 32);
    if (t > IT.fui[0] && t < IT.fui[1]) bubble('...FUI!', rx + 9, GY - 30);

    if (hard() && introFx.flash > 0) {
      ctx.fillStyle = `rgba(255, 250, 240, ${introFx.flash / 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }
    txt('ESPAÇO PULA A CENA', W - 4, H - 10, { align: 'right', color: hard() ? '#d8b0a8' : '#8a8478' });
  }

  function drawPlay() {
    drawBackground();
    drawObstacles();
    if (bonus) drawBonus();
    drawChasers(game.elapsed);
    drawPlayer();
    drawProjectiles();
    drawLaser();
    drawParticles();
    drawPopups();
    drawHUD();
  }

  function drawOver() {
    drawBackground();
    drawObstacles();
    if (bonus) drawBonus();
    sprChar('nonnaChoque', nonna.x, GY);
    sprChar('lucioGrita', lucio.x, GY);
    drawPlayer();
    drawProjectiles();
    drawParticles();
    drawHUD();
    if (game.t > 0.35) bubble('IL MIO PIATTO!', nonna.x + 9, GY - 28);
    if (game.t > 0.6) {
      panel(40, 8, 304, 74);
      txt('O PRATO DA NONNA!', W / 2, 13, { size: 16, color: '#cf3434', align: 'center', shadow: '#1b1520' });
      txt(game.quip, W / 2, 34, { align: 'center', color: '#5c4f60' });
      const runLabel = MODES[game.runMode].label;
      const rec = game.newRecord ? 'NOVO RECORDE!' : `RECORDE ${pad5(game.runHi)}`;
      txt(`${runLabel}: ${pad5(game.score)}   ${rec}`, W / 2, 46, { align: 'center', color: game.newRecord ? '#8a5ad0' : INK });
      drawModeSelector(58);
      if (game.t > 0.7 && Math.floor(game.t * 2) % 2 === 0) {
        txt('ESPAÇO OU TOQUE PRA TENTAR DE NOVO', W / 2, 70, { align: 'center', color: '#8a8478' });
      }
    }
  }

  function draw() {
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.imageSmoothingEnabled = pratos();
    ctx.save();
    if (game.shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
    if (pratos()) {
      if (game.state === 'title') PR.drawTitle();
      else if (game.state === 'play') PR.draw();
      else PR.drawOver();
    } else if (game.state === 'title') drawTitle();
    else if (game.state === 'intro') drawIntro();
    else if (game.state === 'play') drawPlay();
    else drawOver();
    ctx.restore();
  }

  // ---------------------------------------------------------- modo pratos
  function finishPratos(win) {
    game.runMode = game.mode;
    game.win = win;
    game.newRecord = false;
    if (game.score > game.hi) {
      game.hi = Math.floor(game.score);
      game.newRecord = true;
      try { localStorage.setItem(hiKey(game.mode), String(game.hi)); } catch (e) { /* sem storage */ }
    }
    game.runHi = game.hi;
    input.left = false;
    input.right = false;
    input.targetX = null;
    if (win) SFX.win();
    else SFX.over();
    PR.onFinish(win);
    setState('over');
  }
  const PR = window.makePratosMode({ ctx, W, H: PH, SFX, game, input, rand, pick, clamp, pad5, finish: finishPratos });

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    try {
      update(dt);
      draw();
    } catch (err) {
      ctx.restore();
      console.error(err);
    }
  }
  requestAnimationFrame(frame);

  // ------------------------------------------------- escala da tela (CSS)
  function fit() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const h = pratos() ? PH : H;
    let scale;
    if (pratos()) { // traço vetorial: escala livre, ocupando a tela menos a ajuda e os botões
      const maxW = Math.min(window.innerWidth - 32, 1920);
      const maxH = touch ? window.innerHeight * 0.6 : window.innerHeight - 150;
      scale = Math.max(1, Math.min(maxW / W, maxH / h));
    } else { // pixel art: escala inteira pra manter os pixels nítidos
      const maxW = Math.min(window.innerWidth - 16, 1536);
      const maxH = window.innerHeight * (touch ? 0.55 : 0.78);
      scale = Math.min(maxW / W, maxH / h);
      if (scale >= 2) scale = Math.floor(scale);
    }
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(h * scale)}px`;
    // pixel art usa 1 px por unidade; o traço cartunesco do modo pratos, a resolução da tela
    RES = pratos() ? clamp(Math.ceil(scale * (window.devicePixelRatio || 1)), 2, 5) : 1;
    if (canvas.width !== W * RES || canvas.height !== h * RES) {
      canvas.width = W * RES;
      canvas.height = h * RES;
    }
  }
  window.addEventListener('resize', fit);
  fit();

  // ganchos para testes no console
  window.FUGA = {
    game,
    get player() { return player; },
    forceBonus() { spawnBonus(); },
    get bonus() { return bonus; },
    setScore(n) { game.score = n; game.nextMilestone = (Math.floor(n / (100 * mode().mult)) + 1) * 100 * mode().mult; },
    forceLaser() {
      game.mode = 'hardcore';
      game.score = Math.max(game.score, 500);
      nonna.cooldown = 0;
      nonna.laserOnly = true;
    },
    forceThrow() { nonna.cooldown = 0; game.score = Math.max(game.score, 250); },
    get obstacles() { return obstacles; },
    get projectiles() { return projectiles; },
    get nonna() { return nonna; },
    pratos: PR,
    get input() { return input; },
  };
})();
