/*
 * Fuga de Little Richard — motor do jogo.
 * Estados: title → intro (cutscene) → play → over → play ...
 */
(function () {
  'use strict';

  const W = 384;
  const H = 144;
  const GY = 128; // linha do chão
  const PX = 100; // x do Richard durante a corrida
  const FONT = '"Press Start 2P", monospace';
  const HI_KEY = 'fugaDaNonna.recorde'; // chave antiga mantida para não perder recordes
  const INK = '#2b2430';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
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
  if (document.fonts && document.fonts.load) {
    document.fonts.load(`8px ${FONT}`).then(() => { mid = SCN.makeMid(); }).catch(() => {});
  }

  // ----------------------------------------------------------- constantes
  const GRAV = 1500;
  const FAST_FALL = 3400;
  const JUMP_V = 410;
  const JUMP_CUT = 170;
  const SPEED_START = 150;
  const SPEED_MAX = 400;
  const ACCEL = 4.2; // px/s por segundo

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
  try { game.hi = Number(localStorage.getItem(HI_KEY)) || 0; } catch (e) { /* sem storage */ }

  const input = { jumpHeld: false, downHeld: false, jumpBuffer: 0 };
  let player, obstacles, projectiles, particles, popups = [], bonus, nonna, lucio, spawnDist, nextBonusAt, blockSpawn;

  function resetRun() {
    player = { x: PX, y: GY, vy: 0, onGround: true, ducking: false, anim: 0, invuln: 0 };
    obstacles = [];
    projectiles = [];
    particles = [];
    bonus = null;
    popups = [];
    nonna = { x: 8, windup: 0, item: null, cooldown: rand(3, 5) };
    lucio = { x: 40, shout: 0 };
    game.speed = SPEED_START;
    game.elapsed = 0;
    game.score = 0;
    game.nextMilestone = 100;
    game.newRecord = false;
    spawnDist = 220;
    nextBonusAt = rand(600, 1000);
    blockSpawn = false;
  }
  resetRun();

  function setState(s) {
    game.state = s;
    game.t = 0;
  }

  // -------------------------------------------------------------- entrada
  function pressJump() {
    SFX.unlock();
    input.jumpHeld = true;
    input.jumpBuffer = 0.12;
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
  window.addEventListener('keydown', (e) => {
    if (JUMP_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) pressJump();
    } else if (DOWN_KEYS.has(e.code)) {
      e.preventDefault();
      input.downHeld = true;
    } else if (e.code === 'KeyM') {
      toggleMute();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (JUMP_KEYS.has(e.code)) releaseJump();
    else if (DOWN_KEYS.has(e.code)) input.downHeld = false;
  });
  window.addEventListener('blur', () => { input.jumpHeld = false; input.downHeld = false; });

  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pressJump(); });
  canvas.addEventListener('pointerup', releaseJump);
  canvas.addEventListener('pointercancel', releaseJump);
  canvas.addEventListener('pointerleave', releaseJump);

  function holdButton(id, down, up) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); down(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  holdButton('btnJump', pressJump, releaseJump);
  holdButton('btnDuck', () => { SFX.unlock(); input.downHeld = true; }, () => { input.downHeld = false; });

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
    if (game.score > game.hi) {
      game.hi = Math.floor(game.score);
      game.newRecord = true;
      try { localStorage.setItem(HI_KEY, String(game.hi)); } catch (e) { /* sem storage */ }
    }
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

  function updateNonna(dt) {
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
    if (game.score < 250) return;
    nonna.cooldown -= dt;
    if (nonna.cooldown <= 0 && !bonus && !obstacleInWindow(0.1, 1.9)) {
      nonna.windup = 0.75;
      nonna.item = pick(THROWABLES);
      blockSpawn = true;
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
    game.speed = Math.min(SPEED_MAX, SPEED_START + ACCEL * game.elapsed);
    const dx = game.speed * dt;
    game.scroll += dx;
    game.score += dx * 0.06;
    if (game.score >= game.nextMilestone) {
      game.nextMilestone += 100;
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
    if (blockSpawn && nonna.windup <= 0 && projectiles.every((p) => p.x > PX + 30)) {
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
        game.score += 500;
        game.nextMilestone = (Math.floor(game.score / 100) + 1) * 100; // sem bipar 5 marcos seguidos
        player.invuln = 5;
        SFX.bonus();
        burst(b.x + b.w / 2, b.y + b.h / 2, 30, STAR_COLORS, { speed: 130, up: 190, grav: 250, life: 1.1 });
        popups.push({ text: '+500', x: b.x + b.w / 2, y: b.y - 4, t: 0 });
        bonus = null;
      }
    }
    if (player.invuln <= 0) {
      for (const o of obstacles) {
        if (overlap(pb, { x: o.x + 2, y: GY - o.h + 2, w: o.w - 4, h: o.h - 2 })) return gameOver();
      }
      for (const p of projectiles) {
        if (overlap(pb, { x: p.x + 1, y: p.y - p.h + 1, w: p.w - 2, h: p.h - 2 })) return gameOver();
      }
    }

    updateParticles(dt, dx);
  }

  // --------------------------------------------------------------- intro
  const INTRO = {
    richX: 210, lucioX: 120, nonnaX: 66,
    drop: 1.15, crash: 1.4, run: 3.7, end: 4.3,
  };
  let introPlate = null;
  function updateIntro(dt) {
    const t = game.t;
    if (t < INTRO.drop) {
      introPlate = { x: INTRO.richX - 1, y: GY - SP.richardPose.height - 1, vy: 0 };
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
    if (t >= INTRO.run) game.scroll += lerp(0, SPEED_START, (t - INTRO.run) / (INTRO.end - INTRO.run)) * dt;
    updateParticles(dt, 0);
    if (t >= INTRO.end) startPlay();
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

  function drawBackground() {
    SCN.drawStrip(ctx, far, game.scroll * 0.3, 0, W);
    SCN.drawStrip(ctx, mid, game.scroll * 0.6, 8, W);
    SCN.drawFloor(ctx, game.scroll, GY, W, H);
  }

  function runFrame(base, k) { return `${base}${Math.floor(k) % 2 ? 2 : 1}`; }
  // Luciorito gritando enquanto corre: alterna pernas abertas / fechadas
  function lucioShoutFrame(k) { return Math.floor(k) % 2 ? 'lucioGrita' : 'lucioGritaCorre'; }

  function drawChasers(t) {
    const bob = (ph) => (Math.floor(t * 8 + ph) % 2 ? 1 : 0);
    // Nonna
    spr(runFrame('nonnaCorre', t * 8), nonna.x, GY - bob(0));
    if (nonna.item) {
      const img = nonna.item === 'prato' ? SP.pratoFrente : SP[nonna.item];
      const wob = Math.sin(game.t * 30) * 1.5;
      ctx.drawImage(img, Math.round(nonna.x + 9 - img.width / 2 + wob), Math.round(GY - 26 - img.height));
      txt('!', nonna.x + 17, GY - 44, { color: '#e83030', shadow: '#1b1520' });
    }
    // Luciorito
    spr(lucio.shout > 0 ? lucioShoutFrame(t * 8) : runFrame('lucioCorre', t * 8 + 1), lucio.x, GY - bob(1));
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

  function drawHUD() {
    const flash = game.milestoneFlash > 0 && Math.floor(game.milestoneFlash * 8) % 2;
    txt(`HI ${pad5(game.hi)}`, W - 52, 4, { align: 'right', color: '#6d6470' });
    if (!flash) txt(pad5(game.score), W - 4, 4, { align: 'right', shadow: '#ffffff' });
    if (player.invuln > 0) txt(`BÔNUS! ${Math.ceil(player.invuln)}`, 4, 4, { color: '#8a5ad0', shadow: '#ffffff' });
  }

  function drawTitle() {
    drawBackground();
    const t = game.t;
    spr('nonnaChoque', 40, GY);
    spr('lucioGrita', 78, GY);
    const img = SP.richardPose;
    spr('richardPose', 172, GY);
    spr('pratoGrande', 172 + (img.width - 24) / 2, GY - img.height - 1 + (Math.floor(t * 3) % 2));
    spr('monstrinho', 300, GY - (Math.floor(t * 4) % 2));
    panel(64, 14, 256, 60);
    txt('FUGA DE', W / 2, 19, { color: '#8e3a12', align: 'center' });
    txt('LITTLE RICHARD', W / 2, 29, { size: 16, color: '#cf5f1f', align: 'center', shadow: '#1b1520' });
    txt('A CONFRA NA CASA DO LUCIORITO', W / 2, 50, { align: 'center', color: '#5c4f60' });
    if (game.hi > 0) txt(`RECORDE ${pad5(game.hi)}`, W / 2, 62, { align: 'center', color: '#8a7f8c' });
    if (Math.floor(t * 2) % 2 === 0) {
      txt('ESPAÇO OU TOQUE PRA COMEÇAR', W / 2, 80, { align: 'center', shadow: '#ffffff' });
    }
    drawParticles();
  }

  function drawIntro() {
    const t = game.t;
    const k = (t - INTRO.run) / (INTRO.end - INTRO.run);
    const rx = lerp(INTRO.richX, PX, k);
    const lx = lerp(INTRO.lucioX, 40, k);
    const nx = lerp(INTRO.nonnaX, 8, k);
    const running = t >= INTRO.run;

    drawBackground();
    // Nonna
    if (running) spr(runFrame('nonnaCorre', t * 8), nx, GY);
    else spr(t > INTRO.crash ? 'nonnaChoque' : 'nonnaCorre2', nx, GY);
    // Luciorito
    if (running) spr(lucioShoutFrame(t * 8), lx, GY);
    else spr(t > 2.3 ? 'lucioGrita' : 'lucioCorre2', lx, GY);
    // Richard
    if (t < INTRO.crash) spr('richardPose', rx, GY);
    else if (!running) spr('richardCorre2', rx + 2, GY);
    else spr(runFrame('richardCorre', t * 10), rx, GY);
    // prato
    if (introPlate && !introPlate.broken) {
      const img = SP.richardPose;
      ctx.drawImage(SP.pratoGrande, Math.round(introPlate.x + (img.width - 24) / 2), Math.round(introPlate.y - 5));
    }
    drawParticles();

    // falas
    if (t > 0.15 && t < INTRO.drop) bubble('OLHA ESSE PRATO!', rx + 10, GY - 40);
    if (t > INTRO.crash + 0.1 && t < 2.3) bubble('MAMMA MIA!!', nx + 9, GY - 28);
    if (t > 2.3 && t < 3.1) bubble('RICHAAARD!!!', lx + 10, GY - 32);
    if (t > 3.1 && t < INTRO.end) bubble('...FUI!', rx + 9, GY - 30);

    txt('ESPAÇO PULA A CENA', W - 4, H - 10, { align: 'right', color: '#8a8478' });
  }

  function drawPlay() {
    drawBackground();
    for (const o of obstacles) spr(o.sprite, o.x, GY);
    if (bonus) drawBonus();
    drawChasers(game.elapsed);
    drawPlayer();
    drawProjectiles();
    drawParticles();
    drawPopups();
    drawHUD();
  }

  function drawOver() {
    drawBackground();
    for (const o of obstacles) spr(o.sprite, o.x, GY);
    if (bonus) drawBonus();
    spr('nonnaChoque', nonna.x, GY);
    spr('lucioGrita', lucio.x, GY);
    drawPlayer();
    drawProjectiles();
    drawParticles();
    drawHUD();
    if (game.t > 0.35) bubble('IL MIO PIATTO!', nonna.x + 9, GY - 28);
    if (game.t > 0.6) {
      panel(52, 22, 280, 62);
      txt('O PRATO DA NONNA!', W / 2, 28, { size: 16, color: '#cf3434', align: 'center', shadow: '#1b1520' });
      txt(game.quip, W / 2, 50, { align: 'center', color: '#5c4f60' });
      const rec = game.newRecord ? 'NOVO RECORDE!' : `RECORDE ${pad5(game.hi)}`;
      txt(`PONTOS ${pad5(game.score)}   ${rec}`, W / 2, 62, { align: 'center', color: game.newRecord ? '#8a5ad0' : INK });
      if (game.t > 0.7 && Math.floor(game.t * 2) % 2 === 0) {
        txt('ESPAÇO OU TOQUE PRA TENTAR DE NOVO', W / 2, 74, { align: 'center', color: '#8a8478' });
      }
    }
  }

  function draw() {
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (game.shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
    if (game.state === 'title') drawTitle();
    else if (game.state === 'intro') drawIntro();
    else if (game.state === 'play') drawPlay();
    else drawOver();
    ctx.restore();
  }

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
    const maxW = Math.min(window.innerWidth - 16, 1536);
    const maxH = window.innerHeight * (matchMedia('(pointer: coarse)').matches ? 0.55 : 0.78);
    let scale = Math.min(maxW / W, maxH / H);
    if (scale >= 2) scale = Math.floor(scale);
    canvas.style.width = `${Math.floor(W * scale)}px`;
    canvas.style.height = `${Math.floor(H * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  // ganchos para testes no console
  window.FUGA = {
    game,
    get player() { return player; },
    forceBonus() { spawnBonus(); },
    get bonus() { return bonus; },
    forceThrow() { nonna.cooldown = 0; game.score = Math.max(game.score, 250); },
    get obstacles() { return obstacles; },
    get projectiles() { return projectiles; },
    get nonna() { return nonna; },
  };
})();
