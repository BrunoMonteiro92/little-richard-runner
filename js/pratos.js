/*
 * Fuga de Little Richard — modo PRATOS (traço cartunesco).
 * O Richard (esquerda) arremessa a louça da confra; o Luciorito pega os pratos
 * na cabeça (no máximo 5) e entrega um por um pra Nonna (direita). Cooler, bigorna e
 * jarro de planta esmagam o Lucio e tiram uma vida. O monstrinho roxo dá vida extra.
 *
 * As artes vêm de js/cartoon-art.js (SVG) e são pré-renderizadas em canvas; o jogo
 * continua em unidades de 384×144, mas a tela deste modo é desenhada em alta resolução.
 */
(function (root) {
  'use strict';

  root.makePratosMode = function (api) {
    const { ctx, W, SFX, game, input, rand, pick, clamp, pad5 } = api;
    const ART = root.CARTOON;
    const H = api.H;
    const FLOOR = H - 10;
    const UI_Y = Math.round((H - 144) * 0.35); // painéis descem pro meio da parede
    const K = 0.26; // unidades do SVG → unidades do jogo
    const RES = 4; // pixels por unidade do jogo nas artes pré-renderizadas
    const FONT = 'Bangers, "Arial Black", Impact, sans-serif';
    const INK = '#2b2430';
    const OUT = '#1b1520';
    const GREEN = '#2e8b57';

    const MAX_CARRY = 5;
    const START_LIVES = 3;
    const MAX_LIVES = 6;
    const CRUSH_TIME = 1.6;
    const RICH_X = 36;
    const PILE_X = 72;
    const TABLE_X = 322;
    const NONNA_X = 363;
    const LUCIO_MIN = 104;
    const LUCIO_MAX = 286;
    const DELIVER_X = 276;
    const HAND_Y = FLOOR - 332 * K; // mãos do Richard jogando
    const TABLE_Y = FLOOR + ART.TABLE_TOP * K;
    const PLATE_STEP = 17 * K; // altura de um prato na pilha
    const ZONES = { near: [112, 152], mid: [160, 206], far: [214, 256], any: [110, 256] };
    const ITEMS = {
      prato: { art: 'prato', zone: 'any', s: 0.85 },
      cooler: { art: 'cooler', zone: 'near', hazard: true, boom: ['BUM!', 'TUM!'] },
      bigorna: { art: 'bigorna', zone: 'far', hazard: true, boom: ['BANG!', 'CLANK!'] },
      jarro: { art: 'jarro', zone: 'mid', hazard: true, boom: ['CRASH!', 'POW!'] },
      vida: { art: 'monstrinho', zone: 'any', life: true },
    };
    // Ritmo tirado do Bean Counters original (BagLauncher/GameEngine, 24 quadros/s):
    // a cada quadro o Richard tenta jogar algo se houver menos de `maxAir` objetos no ar;
    // a chance da tentativa é 2,5/`activity` (10 → 7 → 4 → 1). Os perigos entram um por
    // nível e nunca há dois iguais no ar ao mesmo tempo. O monstrinho só vem nos níveis 3 e 5.
    const LEVELS = [
      { target: 15, maxAir: 1, activity: 10, life: false, hint: 'NO MÁXIMO 5 PRATOS NA CABEÇA!' },
      { target: 20, maxAir: 2, activity: 7, life: false, hint: 'CUIDADO COM O COOLER!' },
      { target: 25, maxAir: 2, activity: 4, life: true, hint: 'BIGORNA! E O MONSTRINHO DÁ +1 VIDA' },
      { target: 30, maxAir: 3, activity: 1, life: false, hint: 'AGORA VOA JARRO DE PLANTA!' },
      { target: 35, maxAir: 4, activity: 1, life: true, hint: 'ÚLTIMO NÍVEL: CHUVA DE LOUÇA!' },
    ];
    const HAZARDS = ['cooler', 'bigorna', 'jarro']; // liberados nos níveis 2, 3 e 4
    const TICK = 1 / 24; // o original sorteia arremessos a cada quadro de 24 fps
    const WINDUP = 0.16; // o Richard mostra o objeto antes de jogar
    const CONFETTI = ['#e8494f', '#f4c430', '#4caf63', '#4a8fe0', '#a66ee0', '#ff8a3d'];

    // ------------------------------------------------ artes (SVG → canvas)
    const IMG = {};
    const LM = []; // medidas do Lucio para cada quantidade de pratos
    function makeArt(name, inner, box, scale) {
      const [x0, y0, w, h] = box;
      const pw = Math.ceil(w * scale * RES);
      const ph = Math.ceil(h * scale * RES);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${pw}" height="${ph}">${inner}</svg>`;
      const entry = { box, scale, canvas: null };
      IMG[name] = entry;
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = pw;
        cv.height = ph;
        cv.getContext('2d').drawImage(img, 0, 0, pw, ph);
        entry.canvas = cv;
      };
      img.onerror = () => console.error(`arte não carregou: ${name}`);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }
    function buildArt() {
      for (let n = 0; n <= MAX_CARRY; n++) {
        const p = ART.lucioParts(n);
        makeArt(`lucio${n}`, p.body, ART.BOX.lucio, K);
        makeArt(`maos${n}`, p.hands, ART.BOX.lucio, K);
        LM[n] = { c: p.c, headTop: p.headTop };
      }
      makeArt('prato', ART.plate(), ART.BOX.plate, K);
      makeArt('pratoFrente', ART.plateFace(), ART.BOX.plateFace, K * 0.75);
      makeArt('cooler', ART.OBJECTS.cooler(), ART.BOX.cooler, K * 0.72);
      makeArt('bigorna', ART.OBJECTS.bigorna(), ART.BOX.bigorna, K * 0.62);
      makeArt('jarro', ART.OBJECTS.jarro(), ART.BOX.jarro, K * 0.6);
      for (const o of ['cooler', 'bigorna', 'jarro']) makeArt(`esmagado_${o}`, ART.crushed(ART.OBJECTS[o]()), ART.BOX.crushed, K);
      makeArt('esmagado_pile', ART.pile(), ART.BOX.pile, K);
      makeArt('richard', ART.richard('idle'), ART.BOX.richard, K);
      makeArt('richardJoga', ART.richard('throw'), ART.BOX.richard, K);
      makeArt('nonna', ART.nonna('idle'), ART.BOX.nonna, K);
      makeArt('nonnaSusto', ART.nonna('susto'), ART.BOX.nonna, K);
      makeArt('nonnaFeliz', ART.nonna('feliz'), ART.BOX.nonna, K);
      makeArt('monstrinho', ART.monstrinho(), ART.BOX.monstrinho, K * 0.8);
      makeArt('mesa', ART.table(), ART.BOX.table, K);
      makeArt('fundo', ART.background(W, H, FLOOR), [0, 0, W, H], 1);
      if (document.fonts && document.fonts.load) document.fonts.load(`20px ${FONT}`).catch(() => {});
    }
    buildArt();

    // desenha com a origem do SVG em (x, y)
    function put(name, x, y, { s = 1, sx = 1, sy = 1, rot = 0, alpha = 1 } = {}) {
      const a = IMG[name];
      if (!a || !a.canvas) return;
      const [x0, y0, w, h] = a.box;
      const k = a.scale * s;
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
      if (alpha !== 1) ctx.globalAlpha = alpha;
      ctx.drawImage(a.canvas, x0 * k, y0 * k, w * k, h * k);
      ctx.restore();
    }
    // desenha centralizado em (x, y)
    function putC(name, x, y, { s = 1, rot = 0, alpha = 1 } = {}) {
      const a = IMG[name];
      if (!a || !a.canvas) return;
      const w = a.box[2] * a.scale * s;
      const h = a.box[3] * a.scale * s;
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (alpha !== 1) ctx.globalAlpha = alpha;
      ctx.drawImage(a.canvas, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    const artSize = (name, s = 1) => {
      const a = IMG[name];
      return { w: a.box[2] * a.scale * s, h: a.box[3] * a.scale * s };
    };

    // ---------------------------------------------------- desenho: helpers
    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function text(s, x, y, { size = 10, color = INK, align = 'center', outline = null, ow = 2 } = {}) {
      ctx.font = `${size}px ${FONT}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      if (outline) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = ow;
        ctx.strokeStyle = outline;
        ctx.strokeText(s, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    }
    function panel(x, y, w, h) {
      ctx.fillStyle = 'rgba(27, 21, 32, 0.2)';
      rrect(x + 1.5, y + 2, w, h, 6);
      ctx.fill();
      ctx.fillStyle = '#fffaf0';
      rrect(x, y, w, h, 6);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    }
    function starPath(x, y, r, rot) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r;
        const a = rot + (i / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
    }
    function star(x, y, r, rot) {
      starPath(x, y, r, rot);
      ctx.fillStyle = '#ffd400';
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    }
    function heart(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.5, x, y - s * 0.45);
      ctx.bezierCurveTo(x + s * 0.8, y - s * 1.5, x + s * 1.7, y - s * 0.2, x, y + s * 0.9);
      ctx.fillStyle = '#e8494f';
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.ellipse(x - s * 0.55, y - s * 0.35, s * 0.28, s * 0.18, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    function dropShape(x, y, size, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(size, size);
      ctx.beginPath();
      ctx.moveTo(0, -2.4);
      ctx.quadraticCurveTo(1.9, 0.5, 0, 1.9);
      ctx.quadraticCurveTo(-1.9, 0.5, 0, -2.4);
      ctx.fillStyle = '#8fd3ff';
      ctx.fill();
      ctx.lineWidth = 0.45;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.restore();
    }
    function speech(s, x, y) { // balão de fala; (x, y) = ponta
      ctx.font = `10px ${FONT}`;
      const w = ctx.measureText(s).width + 10;
      const h = 14;
      const bx = clamp(x - w / 2, 3, W - w - 3);
      const by = y - h - 5;
      const tx = clamp(x, bx + 6, bx + w - 6);
      ctx.beginPath();
      ctx.moveTo(tx - 3, by + h - 0.5);
      ctx.lineTo(tx, y);
      ctx.lineTo(tx + 3, by + h - 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      rrect(bx, by, w, h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(tx - 2.5, by + h - 1.5, 5, 2);
      text(s, bx + w / 2, by + h / 2 + 0.5, { size: 10 });
    }
    // balão de onomatopeia de quadrinhos (explosão com o texto)
    function burstPath(r, inner, n, seed) {
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const jitter = 0.85 + 0.3 * (((Math.sin(seed * 13.7 + i * 7.3) * 43758.5453) % 1 + 1) % 1);
        const rr = i % 2 ? r * inner : r * jitter;
        const a = (i / (n * 2)) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    }
    function drawBoom(b) {
      const t = b.t;
      const sc = t < 0.1 ? (t / 0.1) * 1.3 : t < 0.18 ? 1.3 - ((t - 0.1) / 0.08) * 0.3 : 1 + Math.sin(t * 9) * 0.03;
      const fade = clamp(1 - (t - 0.85) / 0.25, 0, 1);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot + Math.sin(t * 18) * 0.03);
      ctx.scale(sc, sc);
      ctx.globalAlpha = fade;
      ctx.save();
      ctx.scale(1.45, 1);
      burstPath(19, 0.66, 13, b.seed);
      ctx.fillStyle = '#ff5a2a';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      burstPath(14, 0.7, 13, b.seed + 3);
      ctx.fillStyle = '#ffe14d';
      ctx.fill();
      ctx.restore();
      text(b.text, 0, 1, { size: b.text.length > 6 ? 10 : 13, color: '#e8262b', outline: OUT, ow: 2.4 });
      ctx.restore();
    }

    // -------------------------------------------------------------- estado
    let S = null;
    const L = () => LEVELS[S.level];
    const say = (who, txt, dur = 1) => { who.say = { text: txt, t: dur }; };
    // y do topo da pilha (ou da careca, sem pratos)
    const stackTopY = (n) => FLOOR + K * (n ? LM[n].headTop - 20 - (n - 1) * 17 : LM[0].headTop);

    function start() {
      S = {
        level: 0, lives: START_LIVES, delivered: 0, totalDelivered: 0, broken: 0,
        phase: 'ready', phaseT: 0, runT: 0, clearBonus: 0,
        lucio: { x: 196, anim: 0, vel: 0, stack: 0, crushed: null, invuln: 0, deliverT: 0, sweatT: 0, tearT: 0 },
        rich: { hold: null, wind: 0, say: null },
        nonna: { shock: 0, say: null },
        items: [], landed: [], hops: [], parts: [], pops: [], booms: [],
        tickT: 0, lifeThrown: false,
      };
      game.score = 0;
      startLevel(0);
    }

    function startLevel(i) {
      S.level = i;
      S.delivered = 0; // a Nonna guarda os pratos da mesa entre um nível e outro
      S.phase = 'ready';
      S.phaseT = 0;
      S.runT = 0;
      S.items = [];
      S.landed = [];
      S.hops = [];
      S.tickT = 0;
      S.lifeThrown = false;
      S.rich.hold = null;
    }

    // ------------------------------------------------------------ partículas
    function spawn(type, x, y, o = {}) {
      S.parts.push({
        type, x, y,
        vx: o.vx || 0, vy: o.vy || 0, g: o.g === undefined ? 300 : o.g,
        life: o.life || 0.8, max: o.life || 0.8,
        rot: o.rot || rand(0, 6.28), vr: o.vr === undefined ? rand(-10, 10) : o.vr,
        color: o.color, size: o.size || 1,
      });
    }
    function shards(x, y, n) {
      for (let i = 0; i < n; i++) spawn('shard', x + rand(-4, 4), y, { vx: rand(-90, 90), vy: -rand(40, 150), g: 420, life: rand(0.6, 1), size: rand(0.8, 1.3) });
      for (let i = 0; i < 3; i++) spawn('dust', x + rand(-6, 6), y - 2, { vx: rand(-15, 15), vy: -rand(5, 15), g: 0, life: 0.5, size: rand(2.5, 4) });
    }
    function sparkles(x, y, n) {
      for (let i = 0; i < n; i++) spawn('star', x, y, { vx: rand(-70, 70), vy: -rand(30, 110), g: 150, life: rand(0.6, 1), size: rand(1.6, 2.6) });
    }
    function confetti(n) {
      for (let i = 0; i < n; i++) spawn('confetti', rand(0, W), rand(-14, 0), { vx: rand(-20, 20), vy: rand(10, 45), g: 35, life: rand(2.2, 3.4), color: pick(CONFETTI), size: rand(0.8, 1.3) });
    }
    function updateParts(dt) {
      for (const p of S.parts) {
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.life -= dt;
        if (p.type === 'shard' && p.y > FLOOR - 1) {
          p.y = FLOOR - 1;
          p.vy *= -0.3;
          p.vx *= 0.5;
          p.vr *= 0.5;
        }
        if (p.type === 'dust') p.size += dt * 6;
        if (p.type === 'confetti') p.vx += Math.sin(p.life * 6 + p.rot) * 30 * dt;
      }
      S.parts = S.parts.filter((p) => p.life > 0 && p.y < FLOOR + 12);
    }
    function drawParts() {
      for (const p of S.parts) {
        const a = clamp(p.life / (p.max * 0.4), 0, 1);
        ctx.globalAlpha = a;
        if (p.type === 'shard') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(p.size, p.size);
          ctx.beginPath();
          ctx.moveTo(-2, -1);
          ctx.lineTo(2.2, -1.8);
          ctx.lineTo(1, 1.6);
          ctx.closePath();
          ctx.fillStyle = '#f3eed6';
          ctx.fill();
          ctx.lineWidth = 0.4;
          ctx.strokeStyle = OUT;
          ctx.stroke();
          ctx.strokeStyle = '#9fb07a';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(-2, -1);
          ctx.lineTo(2.2, -1.8);
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'dust') {
          ctx.globalAlpha = a * 0.55;
          ctx.fillStyle = '#d8cfc4';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'star') {
          star(p.x, p.y, p.size, p.rot);
        } else if (p.type === 'confetti') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(Math.cos(p.rot * 2), 1);
          ctx.fillStyle = p.color;
          ctx.fillRect(-1.2 * p.size, -0.7 * p.size, 2.4 * p.size, 1.4 * p.size);
          ctx.restore();
        } else if (p.type === 'drop') {
          dropShape(p.x, p.y, p.size, Math.atan2(p.vy, p.vx) + Math.PI / 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    // ------------------------------------------------------------ atualizar
    function update(dt) {
      S.phaseT += dt;
      tickTalk(dt);
      updateLucio(dt);
      if (game.state !== 'play') return; // acabaram as vidas
      emitStrain(dt);
      updateItems(dt);
      updateFx(dt);

      if (S.phase === 'ready') {
        if (S.phaseT > 2.4) { S.phase = 'run'; S.phaseT = 0; }
      } else if (S.phase === 'run') {
        S.runT += dt;
        if (!S.lucio.crushed) updateThrows(dt);
        if (S.delivered >= L().target) clearLevel();
      } else if (S.phase === 'clear' && S.phaseT > 2.8) {
        if (S.level >= LEVELS.length - 1) {
          game.score += 250 * S.lives; // bônus pelas vidas que sobraram
          api.finish(true);
          return;
        }
        startLevel(S.level + 1);
      }
    }

    function updateOver(dt) {
      tickTalk(dt);
      updateItems(dt);
      updateFx(dt);
      if (game.win && Math.random() < dt * 6) confetti(3);
      if (S.lucio.crushed) S.lucio.crushed.t += dt;
    }

    function tickTalk(dt) {
      for (const who of [S.rich, S.nonna]) if (who.say && (who.say.t -= dt) <= 0) who.say = null;
      S.nonna.shock = Math.max(0, S.nonna.shock - dt);
    }

    function updateFx(dt) {
      for (const h of S.hops) h.t += dt;
      S.hops = S.hops.filter((h) => h.t < 0.24);
      for (const h of S.landed) h.t += dt;
      S.landed = S.landed.filter((h) => h.t < 1.2);
      for (const p of S.pops) { p.t += dt; p.y -= 16 * dt; }
      S.pops = S.pops.filter((p) => p.t < 1);
      for (const b of S.booms) b.t += dt;
      S.booms = S.booms.filter((b) => b.t < 1.1);
      updateParts(dt);
    }

    function updateLucio(dt) {
      const lu = S.lucio;
      lu.invuln = Math.max(0, lu.invuln - dt);
      lu.vel = 0;
      if (lu.crushed) {
        lu.crushed.t += dt;
        if (lu.crushed.t >= CRUSH_TIME) {
          if (S.lives <= 0) { api.finish(false); return; } // fica esmagado na tela final
          lu.crushed = null;
          lu.invuln = 1.3;
        }
        return;
      }
      let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir) input.targetX = null;
      else if (input.targetX != null) {
        const d = input.targetX - lu.x;
        if (Math.abs(d) > 1.5) dir = clamp(d / 8, -1, 1);
      }
      const speed = 210 * (1 - 0.06 * lu.stack); // quanto mais prato, mais devagar
      const before = lu.x;
      lu.x = clamp(lu.x + dir * speed * dt, LUCIO_MIN, LUCIO_MAX);
      lu.vel = (lu.x - before) / Math.max(dt, 1e-4);
      if (Math.abs(lu.vel) > 5) lu.anim += dt * 9;
      // na mesa da Nonna: entrega um prato de cada vez
      if (lu.x >= DELIVER_X && lu.stack > 0 && S.phase !== 'clear') {
        lu.deliverT -= dt;
        if (lu.deliverT <= 0) {
          deliverOne();
          lu.deliverT = 0.12;
        }
      } else {
        lu.deliverT = 0.1;
      }
    }

    // suor e lágrimas de esforço (quanto mais prato, mais)
    function emitStrain(dt) {
      const lu = S.lucio;
      const n = lu.stack;
      if (lu.crushed || n < 3) return;
      lu.sweatT -= dt;
      if (lu.sweatT <= 0) {
        lu.sweatT = [0, 0, 0, 0.5, 0.26, 0.13][n];
        const s = Math.random() < 0.5 ? -1 : 1;
        const hy = FLOOR + K * (-240 + LM[n].c);
        spawn('drop', lu.x + s * rand(9, 13), hy + rand(-3, 5), { vx: s * rand(18, 36), vy: -rand(22, 42), g: 170, life: 0.75, size: rand(0.9, 1.25), vr: 0 });
      }
      if (n >= 5) {
        lu.tearT -= dt;
        if (lu.tearT <= 0) {
          lu.tearT = 0.1;
          for (const s of [-1, 1]) {
            spawn('drop', lu.x + s * 6 + rand(-0.6, 0.6), FLOOR + K * (-190 + LM[n].c), { vx: s * rand(8, 22), vy: rand(-12, 4), g: 220, life: 0.5, size: 0.7, vr: 0 });
          }
        }
      }
    }

    function deliverOne() {
      const lu = S.lucio;
      const top = stackTopY(lu.stack);
      lu.stack--;
      const slot = tableSlot(S.delivered);
      S.hops.push({ x0: lu.x, y0: top + 3, x1: slot.x, y1: slot.y, t: 0 });
      S.delivered++;
      S.totalDelivered++;
      game.score += 10;
      SFX.deliver();
      S.pops.push({ text: '+10', x: lu.x, y: top - 6, t: 0 });
      if (S.delivered % 5 === 0 && S.delivered < L().target) say(S.nonna, pick(['GRAZIE!', 'BRAVO, LUCIO!', 'BENE!']), 0.9);
    }

    function tableSlot(i) { // até 12 pratos por pilha, três pilhas na mesa
      const s = 0.55;
      const col = Math.min(2, Math.floor(i / 12));
      const row = i - col * 12;
      return { x: TABLE_X + [-15, 15, 0][col], y: TABLE_Y - PLATE_STEP * s - row * PLATE_STEP * s - (col === 2 ? 0.5 : 0), s };
    }

    function updateThrows(dt) {
      const R = S.rich;
      if (R.hold) {
        R.wind -= dt;
        if (R.wind > 0) return;
        launch(R.hold);
        R.hold = null;
      }
      S.tickT += dt;
      while (S.tickT >= TICK) {
        S.tickT -= TICK;
        if (!R.hold) rollThrow();
      }
    }

    // um quadro do BagLauncher original: talvez jogue algo, se ainda cabe no ar
    function rollThrow() {
      const lv = L();
      if (S.items.length >= lv.maxAir) return;
      if (Math.round(Math.random() * lv.activity) > 2) return;
      const roll = Math.round(Math.random() * 7); // 0–3 prato (50%), 4 vida, 5–7 perigos
      let kind = null;
      if (roll <= 3) kind = 'prato';
      else if (roll === 4) {
        if (lv.life && !S.lifeThrown && S.lives < MAX_LIVES) { kind = 'vida'; S.lifeThrown = true; }
      } else {
        const h = HAZARDS[roll - 5];
        if (S.level >= roll - 4 && !S.items.some((it) => it.kind === h)) kind = h;
      }
      if (!kind) return; // sorteou algo que ainda não vale neste nível: não joga nada
      S.rich.hold = kind;
      S.rich.wind = WINDUP;
      if (ITEMS[kind].hazard && Math.random() < 0.25) say(S.rich, pick(['UPS!', 'ESSE NÃO!', 'FOI MAL!']), 0.7);
    }

    // arco: sai das mãos do Richard, sobe `rise` e cai no chão em `tx` depois de T segundos
    function launch(kind) {
      const def = ITEMS[kind];
      const size = artSize(def.art, def.s || 1);
      const z = ZONES[def.zone];
      // nada cai na área de entrega: mesmo com o Lucio parado na mesa, o objeto passa longe
      const half = (def.hazard ? 0.58 : 0.76) * size.w / 2;
      const maxTx = DELIVER_X - (def.hazard ? 12 : 18) - half - 2;
      const tx = Math.min(rand(z[0], z[1]), maxTx);
      // no original os voos duram 21–35 quadros (0,9–1,5 s): quanto mais longe, mais demora
      const T = (0.9 + 0.55 * clamp((tx - 110) / 146, 0, 1)) * (def.life ? 1.15 : 1) + (def.hazard ? rand(0, 0.12) : 0);
      const x0 = RICH_X;
      const y0 = HAND_Y - size.h / 2 + 2;
      const landY = FLOOR - size.h / 2;
      // arco alto: o objeto passa bem acima da cabeça do Lucio e só desce no fim
      const rise = 55 + 45 * clamp((tx - 110) / 146, 0, 1) + rand(0, 10);
      const d = landY - y0;
      const u = (Math.sqrt(2 * rise) + Math.sqrt(2 * rise + 2 * d)) / T;
      const g = u * u;
      const vy0 = -Math.sqrt(2 * g * rise);
      S.items.push({ kind, def, x0, y0, tx, T, g, vy0, t: 0, x: x0, y: y0, spin: 0, w: size.w, h: size.h, dir: tx > x0 ? 1 : -1 });
      SFX.toss();
    }

    function overlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }
    function itemBox(it) {
      // perigos: caixa mais justa (a bigorna tem chifre e base largos que não deveriam pegar de raspão)
      const kw = it.def.hazard ? 0.58 : 0.76;
      const kh = it.def.hazard ? 0.7 : 0.76;
      return { x: it.x - it.w * kw / 2, y: it.y - it.h * kh / 2, w: it.w * kw, h: it.h * kh };
    }
    function lucioBox(narrow) {
      const top = stackTopY(S.lucio.stack) - 2;
      const half = narrow ? 12 : 18;
      return { x: S.lucio.x - half, y: top, w: half * 2, h: FLOOR - top };
    }

    function updateItems(dt) {
      const lu = S.lucio;
      const live = game.state === 'play' && !lu.crushed;
      const keep = [];
      for (const it of S.items) {
        it.t += dt;
        it.spin += dt;
        it.x = it.x0 + (it.tx - it.x0) * Math.min(1, it.t / it.T);
        it.y = it.y0 + it.vy0 * it.t + 0.5 * it.g * it.t * it.t;
        const falling = it.vy0 + it.g * it.t > 0;
        if (live && falling) {
          if (it.def.hazard) {
            if (lu.invuln <= 0 && overlap(itemBox(it), lucioBox(true))) { crush(it.kind); continue; }
          } else if (overlap(itemBox(it), lucioBox(false))) {
            if (it.def.life) gainLife(it);
            else catchPlate();
            continue;
          }
        }
        if (it.t >= it.T) { land(it); continue; }
        keep.push(it);
      }
      S.items = keep;
    }

    function catchPlate() {
      const lu = S.lucio;
      lu.stack++;
      if (lu.stack > MAX_CARRY) { crush('pile'); return; } // o sexto prato é demais
      game.score += 2;
      SFX.catchPlate(lu.stack);
      if (lu.stack === MAX_CARRY) SFX.warn();
    }

    function crush(cause) {
      const lu = S.lucio;
      S.lives--;
      if (lu.stack > 0) { // os pratos que ele carregava vão pro chão
        shards(lu.x, stackTopY(Math.floor(lu.stack / 2)), 6 + lu.stack * 4);
        S.broken += lu.stack;
        SFX.crash();
      }
      lu.stack = 0;
      lu.crushed = { t: 0, kind: cause };
      game.shake = 0.35;
      SFX.squash();
      const topY = FLOOR + K * ART.TOP[cause];
      const words = cause === 'pile' ? ['CATAPLOFT!', 'CRASH!'] : ITEMS[cause].boom;
      S.booms.push({ text: pick(words), x: clamp(lu.x + 20, 40, W - 40), y: clamp(topY - 10, 34, FLOOR - 44), t: 0, rot: rand(-0.25, 0.25), seed: rand(0, 100) });
      for (let i = 0; i < 4; i++) spawn('dust', lu.x + rand(-26, 26), FLOOR - 3, { vx: rand(-30, 30), vy: -rand(5, 20), g: 0, life: 0.6, size: rand(3, 5) });
      S.nonna.shock = 1;
      say(S.nonna, cause === 'pile' ? 'TROPPI PIATTI!' : 'MAMMA MIA!', 1.1);
    }

    function land(it) {
      if (it.def.hazard) {
        SFX.thud();
        for (let i = 0; i < 4; i++) spawn('dust', it.tx + rand(-10, 10), FLOOR - 2, { vx: rand(-25, 25), vy: -rand(4, 14), g: 0, life: 0.5, size: rand(2.5, 4) });
        S.landed.push({ art: it.def.art, x: it.tx, t: 0 });
      } else if (it.def.life) {
        sparkles(it.tx, FLOOR - 10, 8);
      } else {
        S.broken++;
        SFX.crash();
        shards(it.tx, FLOOR - 2, 9);
        S.nonna.shock = 0.7;
        if (!S.nonna.say && Math.random() < 0.35) say(S.nonna, pick(['MAMMA MIA!', 'IL MIO PIATTO!', 'NOOO!']), 0.9);
      }
    }

    function gainLife(it) {
      S.lives = Math.min(MAX_LIVES, S.lives + 1);
      SFX.bonus();
      sparkles(it.x, it.y, 16);
      S.pops.push({ text: '+1 VIDA', x: it.x, y: it.y - 16, t: 0 });
    }

    function clearLevel() {
      S.phase = 'clear';
      S.phaseT = 0;
      S.clearBonus = 100 * (S.level + 1);
      game.score += S.clearBonus;
      for (const it of S.items) for (let i = 0; i < 3; i++) spawn('dust', it.x, it.y, { vx: rand(-20, 20), vy: rand(-20, 20), g: 0, life: 0.4, size: 2.5 });
      S.items = [];
      S.rich.hold = null;
      SFX.levelUp();
      confetti(70);
      say(S.nonna, S.level === LEVELS.length - 1 ? 'BRAVISSIMO!' : 'BRAVO!', 1.4);
    }

    // -------------------------------------------------------------- desenho
    function nonnaArt() {
      if (S && (S.phase === 'clear' || (game.state === 'over' && game.win))) return 'nonnaFeliz';
      if (S && S.nonna.shock > 0) return 'nonnaSusto';
      return 'nonna';
    }

    function drawTable() {
      put('mesa', TABLE_X, FLOOR);
      const n = S.delivered - S.hops.length;
      for (let i = 0; i < n; i++) {
        const s = tableSlot(i);
        put('prato', s.x, s.y, { s: s.s });
      }
    }

    function drawPile() { // a montanha de louça do lado do Richard
      for (let j = 0; j < 9; j++) put('prato', PILE_X + Math.sin(j * 1.7) * 0.8, FLOOR - PLATE_STEP * 0.6 - j * PLATE_STEP * 0.6, { s: 0.6 });
    }

    function drawRichard() {
      const R = S ? S.rich : null;
      if (R && R.hold) {
        put('richardJoga', RICH_X, FLOOR);
        const def = ITEMS[R.hold];
        const art = def.art === 'prato' ? 'pratoFrente' : def.art;
        const size = artSize(art);
        putC(art, RICH_X + Math.sin(game.t * 30) * 0.6, HAND_Y - size.h / 2 + 3);
        if (def.hazard) text('!', RICH_X + 20, HAND_Y - 12, { size: 14, color: '#e8262b', outline: OUT, ow: 2 });
      } else {
        put('richard', RICH_X, FLOOR);
      }
    }

    function drawLanded() {
      for (const h of S.landed) {
        const alpha = h.t > 0.8 ? clamp(1 - (h.t - 0.8) / 0.4, 0, 1) : 1;
        const a = IMG[h.art];
        put(h.art, h.x, FLOOR + 8 * (a ? a.scale : 0), { alpha });
      }
    }

    function drawLucio() {
      const lu = S.lucio;
      if (lu.crushed) { drawCrushed(); return; }
      if (lu.invuln > 0 && Math.floor(lu.invuln * 12) % 2) return;
      const n = lu.stack;
      const moving = Math.abs(lu.vel) > 5;
      const shake = n >= 4 ? Math.sin(game.t * 55) * (n - 3) * 0.45 : 0; // tremendo com o peso
      const x = lu.x + shake;
      const y = FLOOR - (moving ? Math.abs(Math.sin(lu.anim)) * 1.2 : 0);
      put(`lucio${n}`, x, y);
      const lean = clamp(-lu.vel / 170, -1, 1);
      for (let i = 0; i < n; i++) {
        const sway = lean * i * 2.2 + (n >= 4 ? Math.sin(game.t * 7 + i) * i * 0.45 * (n - 3) : 0);
        put('prato', x + sway, y + K * (LM[n].headTop - 8 - i * 17), { rot: n >= 5 ? Math.sin(game.t * 6 + i) * 0.05 : 0 });
      }
      put(`maos${n}`, x, y);
      if (n >= 4) effort(x, y, n, moving);
      if (n >= MAX_CARRY && Math.floor(game.t * 4) % 2 === 0) {
        text('CHEIO!', x, stackTopY(n) - 8, { size: 11, color: '#ff4a3a', outline: OUT, ow: 2.2 });
      }
    }

    // traços de força: risquinhos ao lado da cabeça e pernas tremendo
    function effort(x, y, n, moving) {
      const hy = y + K * (-215 + LM[n].c);
      ctx.strokeStyle = OUT;
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.8;
      const pulse = 1 + Math.sin(game.t * 14) * 0.25;
      ctx.beginPath();
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const a = i * 0.45;
          const r0 = 17 * pulse;
          const r1 = r0 + 4;
          ctx.moveTo(x + s * Math.cos(a) * r0, hy + Math.sin(a) * r0 - 4);
          ctx.lineTo(x + s * Math.cos(a) * r1, hy + Math.sin(a) * r1 - 4);
        }
      }
      if (!moving && Math.floor(game.t * 10) % 2 === 0) {
        for (const s of [-1, 1]) {
          ctx.moveTo(x + s * 15, FLOOR - 15);
          ctx.lineTo(x + s * 18, FLOOR - 16);
          ctx.moveTo(x + s * 15.5, FLOOR - 11);
          ctx.lineTo(x + s * 18.5, FLOOR - 12);
        }
      }
      ctx.stroke();
    }

    function drawCrushed() {
      const lu = S.lucio;
      const c = lu.crushed;
      const t = c.t;
      const sq = t < 0.5 ? 1 - 0.2 * Math.exp(-t * 8) * Math.cos(t * 26) : 1; // achata e quica
      put(`esmagado_${c.kind}`, lu.x, FLOOR, { sx: 2 - sq, sy: sq });
      const topY = FLOOR + K * ART.TOP[c.kind] * sq;
      for (let i = 0; i < 3; i++) { // estrelinhas girando
        const a = game.t * 5 + i * 2.09;
        star(lu.x + Math.cos(a) * 15, topY - 6 + Math.sin(a) * 3.5, 3.2, game.t * 4 + i);
      }
    }

    function drawItems() {
      for (const it of S.items) {
        const k = clamp((it.y - 20) / (FLOOR - 20), 0, 1); // sombra: ajuda a ver onde cai
        ctx.fillStyle = `rgba(27, 21, 32, ${0.08 + k * 0.14})`;
        ctx.beginPath();
        ctx.ellipse(it.x, FLOOR - 0.5, 3 + k * it.w * 0.35, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        if (it.kind === 'prato') {
          if (Math.floor(it.spin * 10) % 2) putC('pratoFrente', it.x, it.y);
          else putC('prato', it.x, it.y, { s: it.def.s });
        } else if (it.def.life) {
          ctx.fillStyle = 'rgba(255, 214, 64, 0.3)';
          ctx.beginPath();
          ctx.arc(it.x, it.y, 19 + Math.sin(game.t * 8) * 2, 0, Math.PI * 2);
          ctx.fill();
          putC('monstrinho', it.x, it.y, { rot: Math.sin(game.t * 9) * 0.15 });
          if (Math.floor(game.t * 4) % 2 === 0) text('+1', it.x, it.y - 21, { size: 11, color: '#ffd400', outline: OUT, ow: 2 });
        } else {
          putC(it.def.art, it.x, it.y, { rot: it.spin * 4 * it.dir });
        }
      }
    }

    function drawHops() {
      for (const h of S.hops) {
        const k = h.t / 0.24;
        put('prato', h.x0 + (h.x1 - h.x0) * k, h.y0 + (h.y1 - h.y0) * k - Math.sin(k * Math.PI) * 10, { s: 1 - 0.45 * k });
      }
    }

    function drawTalk() {
      if (S.rich.say) speech(S.rich.say.text, RICH_X + 6, FLOOR - 92);
      if (S.nonna.say) speech(S.nonna.say.text, NONNA_X - 6, FLOOR - 70);
    }

    function drawPops() {
      for (const p of S.pops) {
        ctx.globalAlpha = clamp((1 - p.t) / 0.3, 0, 1);
        text(p.text, p.x, p.y, { size: 11, color: '#ffd400', outline: OUT, ow: 2.4 });
      }
      ctx.globalAlpha = 1;
    }

    function drawHUD() {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      rrect(3, 2, W - 6, 15, 5);
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      text(`NÍVEL ${S.level + 1}/${LEVELS.length}`, 10, 10, { size: 11, align: 'left' });
      for (let i = 0; i < S.lives; i++) heart(66 + i * 11, 9.6, 3.6);
      put('prato', W / 2 - 20, 7.5, { s: 0.42 });
      text(`${S.delivered}/${L().target}`, W / 2 - 8, 10, { size: 11, align: 'left', color: GREEN });
      text(`RECORDE ${pad5(game.hi)}`, W - 52, 10, { size: 9, align: 'right', color: '#8a7f8c' });
      text(pad5(game.score), W - 9, 10, { size: 11, align: 'right' });
    }

    function drawBanner() {
      ctx.save();
      ctx.translate(0, UI_Y);
      if (S.phase === 'ready') {
        panel(72, 26, 240, 58);
        text(`NÍVEL ${S.level + 1}`, W / 2, 40, { size: 22, color: GREEN, outline: OUT, ow: 3 });
        text(`ENTREGUE ${L().target} PRATOS PRA NONNA`, W / 2, 60, { size: 11 });
        text(L().hint, W / 2, 73, { size: 11, color: '#d23a3a' });
      } else if (S.phase === 'clear') {
        panel(92, 30, 200, 44);
        text('BOA, LUCIO!', W / 2, 45, { size: 22, color: GREEN, outline: OUT, ow: 3 });
        text(`NÍVEL ${S.level + 1} CONCLUÍDO  +${S.clearBonus}`, W / 2, 64, { size: 11 });
      }
      ctx.restore();
    }

    function modeSelector(y) {
      const label = 'MODO PRATOS';
      text(label, W / 2, y, { size: 11, color: GREEN });
      ctx.font = `11px ${FONT}`;
      const half = ctx.measureText(label).width / 2;
      const nudge = Math.floor(game.t * 3) % 2;
      text('<', W / 2 - half - 8 - nudge, y, { size: 11, color: GREEN });
      text('>', W / 2 + half + 8 + nudge, y, { size: 11, color: GREEN });
    }

    function drawScene() {
      put('fundo', 0, 0);
      put(nonnaArt(), NONNA_X, FLOOR);
      drawTable();
      drawPile();
      drawRichard();
      drawLanded();
      drawLucio();
      drawItems();
      drawHops();
      drawParts();
      for (const b of S.booms) drawBoom(b);
      drawTalk();
      drawPops();
      drawHUD();
    }

    function draw() {
      drawScene();
      drawBanner();
    }

    function drawTitle() {
      put('fundo', 0, 0);
      drawPile();
      put('richardJoga', RICH_X, FLOOR);
      putC('pratoFrente', RICH_X + Math.sin(game.t * 3) * 0.8, HAND_Y - 6);
      put('lucio0', 318, FLOOR - Math.abs(Math.sin(game.t * 3)) * 1.5);
      put('maos0', 318, FLOOR - Math.abs(Math.sin(game.t * 3)) * 1.5);
      put('nonna', NONNA_X, FLOOR);
      ctx.save();
      ctx.translate(0, UI_Y);
      panel(92, 7, 200, 78);
      text('FUGA DE', W / 2, 16, { size: 10, color: '#8e3a12' });
      text('LITTLE RICHARD', W / 2, 30, { size: 22, color: '#cf5f1f', outline: OUT, ow: 3 });
      text('AJUDE O LUCIO A SALVAR OS PRATOS', W / 2, 45, { size: 10, color: GREEN });
      modeSelector(56);
      text(`RECORDE ${pad5(game.hi)}`, W / 2, 66, { size: 9, color: '#8a7f8c' });
      if (Math.floor(game.t * 2) % 2 === 0) text('ESPAÇO OU TOQUE PRA COMEÇAR', W / 2, 77, { size: 10 });
      ctx.restore();
    }

    function drawOver() {
      drawScene();
      if (game.t <= 0.6) return;
      ctx.save();
      ctx.translate(0, UI_Y);
      panel(92, 6, 200, 78);
      if (game.win) {
        text('A NONNA PERDOOU!', W / 2, 19, { size: 20, color: GREEN, outline: OUT, ow: 3 });
        text(`ENTREGOU ${S.totalDelivered} E QUEBROU ${S.broken} PRATOS`, W / 2, 34, { size: 10, color: '#5c4f60' });
      } else {
        text('LOUÇA NO CHÃO!', W / 2, 19, { size: 20, color: '#d23a3a', outline: OUT, ow: 3 });
        text(`NÍVEL ${S.level + 1}/${LEVELS.length} - ${S.broken} PRATOS QUEBRADOS`, W / 2, 34, { size: 10, color: '#5c4f60' });
      }
      const rec = game.newRecord ? 'NOVO RECORDE!' : `RECORDE ${pad5(game.runHi)}`;
      text(`PONTOS ${pad5(game.score)}   ${rec}`, W / 2, 46, { size: 11, color: game.newRecord ? '#8a5ad0' : INK });
      modeSelector(58);
      if (game.t > 0.7 && Math.floor(game.t * 2) % 2 === 0) text('ESPAÇO OU TOQUE PRA JOGAR DE NOVO', W / 2, 72, { size: 10, color: '#8a8478' });
      ctx.restore();
    }

    function onFinish(win) { // chamado pelo game.js ao terminar
      say(S.nonna, win ? 'BRAVISSIMO!' : 'IL MIO PIATTO!', 99);
      if (win) confetti(80);
    }

    return {
      start,
      update,
      updateOver,
      draw,
      drawTitle,
      drawOver,
      onFinish,
      LEVELS,
      // ganchos de teste
      get state() { return S; },
      get ready() { return Object.values(IMG).every((a) => a.canvas); },
      setLevel(i) { startLevel(i); },
      setLives(n) { S.lives = n; },
      forceCrush(cause = 'cooler') { crush(cause); },
    };
  };
})(window);
