/*
 * Fuga de Little Richard — cenário (casa do Luciorito em clima de confra).
 * Faixas pré-desenhadas em canvas e repetidas com parallax.
 */
(function (root) {
  'use strict';

  const FONT = '"Press Start 2P", monospace';

  function rect(c, col, x, y, w, h) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function canvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }
  // gerador pseudo-aleatório com semente, para o cenário sair sempre igual
  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function blob(c, col, cx, cy, r) {
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      rect(c, col, cx - half, cy + y, half * 2 + 1, 1);
    }
  }

  // ------------------------------------------------------------ fundo (0.3)
  function makeFar(GY) {
    const W = 768;
    const cv = canvas(W, GY);
    const c = cv.getContext('2d');
    const rnd = rng(42);

    rect(c, '#ebe6dc', 0, 0, W, GY); // parede
    rect(c, '#d8d1c4', 0, 0, W, 7); // teto
    rect(c, '#2a2a2e', 0, 7, W, 1); // trilho de spots
    for (let x = 10; x < W; x += 44) {
      rect(c, '#2a2a2e', x, 8, 4, 5);
      rect(c, '#fff2b0', x + 1, 13, 2, 1);
    }

    // -- parede de tijolinho branco + escada de granito (0..136)
    rect(c, '#f6f3ec', 0, 9, 128, GY - 9);
    for (let y = 9, row = 0; y < GY; y += 5, row++) {
      rect(c, '#dcd6ca', 0, y, 128, 1);
      for (let x = row % 2 ? 0 : 6; x < 128; x += 12) rect(c, '#dcd6ca', x, y, 1, 5);
    }
    for (let i = 0; i < 9; i++) {
      const sx = 120 - (i + 1) * 12;
      const sy = GY - (i + 1) * 10;
      rect(c, '#2f323a', sx, sy, 12, GY - sy);
      rect(c, '#9aa1ab', sx, sy, 12, 1);
      for (let k = 0; k < 6; k++) rect(c, '#555a64', sx + Math.floor(rnd() * 12), sy + 2 + Math.floor(rnd() * 7), 1, 1);
    }
    rect(c, '#2f323a', 0, GY - 92, 12, 92);
    for (let x = 12; x <= 120; x++) { // corrimão
      const y = Math.round(GY - 26 - (120 - x) * (10 / 12));
      rect(c, '#1d1d22', x, y, 1, 2);
      if (x % 24 === 0) rect(c, '#1d1d22', x, y, 1, 24);
    }
    rect(c, '#e2dccf', 128, 9, 8, GY - 9); // pilar

    // -- cozinha (140..316)
    rect(c, '#2c2826', 150, 16, 160, GY - 16);
    for (let x = 150; x < 310; x += 20) rect(c, '#3e3835', x, 16, 1, GY - 50);
    rect(c, '#a8adb3', 168, 32, 30, GY - 32); // geladeira
    rect(c, '#c4c8cd', 168, 32, 30, 1);
    rect(c, '#6d7279', 194, 48, 2, 16);
    rect(c, '#6d7279', 168, 68, 30, 1);
    [['#e84a4a', 172, 40], ['#3fae5a', 180, 44], ['#f2c230', 176, 52]].forEach(([col, x, y]) => rect(c, col, x, y, 3, 3));
    rect(c, '#1a1818', 206, 36, 26, 46); // fornos
    rect(c, '#4d4a4a', 209, 40, 20, 12);
    rect(c, '#4d4a4a', 209, 58, 20, 12);
    rect(c, '#ffb347', 211, 66, 3, 2);
    // prateleira com os pratos da Nonna
    rect(c, '#7d522a', 246, 40, 52, 2);
    for (let i = 0; i < 4; i++) {
      blob(c, '#9fb07a', 252 + i * 13, 33, 6);
      blob(c, '#f3eed6', 252 + i * 13, 33, 4);
    }
    rect(c, '#151415', 140, GY - 32, 176, 32); // ilha
    rect(c, '#3a3637', 138, GY - 34, 180, 2);
    [['#f28c28', 160], ['#e84a4a', 165], ['#f2c230', 170]].forEach(([col, x]) => blob(c, col, x, GY - 37, 2));
    rect(c, '#e9e3d0', 190, GY - 40, 6, 6); // bolo
    rect(c, '#e84a4a', 192, GY - 42, 2, 2);
    for (const x of [226, 252, 278]) { // banquetas no fundo
      rect(c, '#a06c3a', x, GY - 30, 14, 3);
      rect(c, '#555', x + 1, GY - 27, 1, 27);
      rect(c, '#555', x + 12, GY - 27, 1, 27);
      rect(c, '#555', x + 1, GY - 14, 12, 1);
    }

    // -- portas de vidro com jardim e piscina (330..560)
    rect(c, '#1e1e22', 330, 12, 232, GY - 12);
    for (let p = 0; p < 4; p++) {
      const px = 332 + p * 57;
      const pw = 55;
      c.save();
      c.beginPath();
      c.rect(px, 14, pw, GY - 16);
      c.clip();
      rect(c, '#b9dcef', px, 14, pw, 20); // céu
      rect(c, '#4f8f4c', px, 28, pw, 34);
      for (let k = 0; k < 9; k++) blob(c, rnd() < 0.5 ? '#6db35f' : '#3f7a3d', px + Math.floor(rnd() * pw), 26 + Math.floor(rnd() * 26), 4 + Math.floor(rnd() * 4));
      rect(c, '#5b4a3a', px + 10 + p * 7, 40, 3, 22);
      rect(c, '#d7d0c2', px, 62, pw, 10); // muro
      rect(c, '#58c3da', px, 72, pw, 26); // piscina
      for (let k = 0; k < 5; k++) rect(c, '#a6e6f2', px + Math.floor(rnd() * (pw - 10)), 75 + Math.floor(rnd() * 20), 8, 1);
      rect(c, '#cdb79a', px, 98, pw, GY - 98); // deck
      for (let y = 102; y < GY; y += 5) rect(c, '#b9a283', px, y, pw, 1);
      c.restore();
    }
    // sofá da área externa
    rect(c, '#d8d0c0', 400, 96, 40, 10);
    rect(c, '#c5bba8', 400, 90, 40, 6);
    rect(c, '#8a6a48', 402, 106, 2, 6);
    rect(c, '#8a6a48', 436, 106, 2, 6);
    rect(c, '#e84a4a', 410, 92, 8, 5); // almofada
    rect(c, '#2a2a2e', 330, 12, 232, 2);

    // -- parede com quadros e planta (570..768)
    const frames = [[590, 40, 22, 16, '#5ea0d0'], [620, 36, 14, 20, '#e0a050'], [690, 44, 30, 18, '#b07fd8']];
    for (const [x, y, w, h, col] of frames) {
      rect(c, '#3a2a20', x - 1, y - 1, w + 2, h + 2);
      rect(c, col, x, y, w, h);
    }
    // quadrinho do monstrinho :)
    blob(c, '#c6a3f7', 705, 52, 5);
    rect(c, '#e98a3c', 701, 54, 9, 5);
    rect(c, '#1b1520', 703, 50, 1, 1);
    rect(c, '#1b1520', 707, 50, 1, 1);
    // aparador + vaso com flores vermelhas (como na foto)
    rect(c, '#7d522a', 640, GY - 28, 44, 3);
    rect(c, '#5e3d1f', 642, GY - 25, 2, 25);
    rect(c, '#5e3d1f', 680, GY - 25, 2, 25);
    rect(c, '#2f5a3a', 655, GY - 44, 12, 16);
    for (let k = 0; k < 8; k++) blob(c, k % 2 ? '#d63a3a' : '#b82828', 652 + Math.floor(rnd() * 18), GY - 58 + Math.floor(rnd() * 12), 2);
    for (let k = 0; k < 6; k++) rect(c, '#3f7a3d', 653 + Math.floor(rnd() * 16), GY - 50 + Math.floor(rnd() * 6), 1, 6);

    // empurra o fundo para trás
    c.fillStyle = 'rgba(236, 231, 222, 0.42)';
    c.fillRect(0, 0, W, GY);

    // pôster do Iron Maiden (desenhado depois do esmaecimento pra se destacar)
    drawMaidenPoster(c, 726, 28);
    return cv;
  }

  // mini fonte 3x5 / 4x5 / 5x5 só com as letras necessárias
  const GLYPHS = {
    I: ['111', '010', '010', '010', '111'],
    R: ['110', '101', '110', '101', '101'],
    O: ['111', '101', '101', '101', '111'],
    N: ['1001', '1101', '1011', '1001', '1001'],
    M: ['10001', '11011', '10101', '10001', '10001'],
    A: ['010', '101', '111', '101', '101'],
    D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'],
  };
  function pixelWord(c, word, x, y, col) {
    let cx = x;
    for (const ch of word) {
      const g = GLYPHS[ch];
      g.forEach((row, gy) => [...row].forEach((bit, gx) => { if (bit === '1') rect(c, col, cx + gx, y + gy, 1, 1); }));
      cx += g[0].length + 1;
    }
  }
  function wordWidth(word) {
    return [...word].reduce((w, ch) => w + GLYPHS[ch][0].length + 1, -1);
  }

  // caveira metaleira cabeluda (arte original, só uma homenagem)
  const SKULL = [
    'h..hh.hhh.hh..h.',
    '.hhhhhhhhhhhhhh.',
    'hhhSSSSSSSSSShhh',
    'hhSSSSSSSSSSSShh',
    'hSSSSSSSSSSSSSSh',
    'hSKKKSSSSSSKKKSh',
    'hSKeKSSSSSSKeKSh',
    'hSKKKSsSSsSKKKSh',
    'hhSSSSsKKsSSSShh',
    '.hSSSSSKKSSSSSh.',
    '.hsSSSSSSSSSSsh.',
    '..sSKSKSKSKSKs..',
    '..sSKSKSKSKSKs..',
    '...sSSSSSSSSs...',
    '....ssssssss....',
  ];
  const SKULL_PAL = { h: '#b9b5a8', S: '#e0d6be', s: '#9c927c', K: '#1b1520', e: '#ffe14a' };

  function drawMaidenPoster(c, x, y) {
    const w = 34;
    const h = 44;
    rect(c, '#3a2a20', x - 2, y - 2, w + 4, h + 4); // moldura
    rect(c, '#5e4330', x - 1, y - 1, w + 2, h + 2);
    rect(c, '#14111c', x, y, w, h);
    // céu vermelho/roxo atrás da caveira
    for (let i = 0; i < 14; i++) rect(c, i % 2 ? '#3a1630' : '#2a1028', x, y + 17 + i * 2, w, 2);
    // raios
    rect(c, '#ffe14a', x + 3, y + 19, 1, 3);
    rect(c, '#ffe14a', x + 4, y + 22, 1, 3);
    rect(c, '#ffe14a', x + 29, y + 20, 1, 3);
    rect(c, '#ffe14a', x + 28, y + 23, 1, 3);
    // título
    pixelWord(c, 'IRON', x + Math.round((w - wordWidth('IRON')) / 2) + 1, y + 4, '#7a1010');
    pixelWord(c, 'IRON', x + Math.round((w - wordWidth('IRON')) / 2), y + 3, '#e02a2a');
    pixelWord(c, 'MAIDEN', x + Math.round((w - wordWidth('MAIDEN')) / 2) + 1, y + 11, '#7a1010');
    pixelWord(c, 'MAIDEN', x + Math.round((w - wordWidth('MAIDEN')) / 2), y + 10, '#e02a2a');
    // caveira
    const sx = x + 9;
    const sy = y + 25;
    SKULL.forEach((row, ry) => [...row].forEach((ch, rx) => {
      if (SKULL_PAL[ch]) rect(c, SKULL_PAL[ch], sx + rx, sy + ry, 1, 1);
    }));
    // fita adesiva nos cantos
    rect(c, 'rgba(255,255,240,0.7)', x - 2, y - 2, 5, 2);
    rect(c, 'rgba(255,255,240,0.7)', x + w - 3, y - 2, 5, 2);
  }

  // ---------------------------------------------- decoração da festa (0.6)
  function makeMid() {
    const W = 512;
    const cv = canvas(W, 48);
    const c = cv.getContext('2d');
    const colors = ['#e84a4a', '#f2c230', '#3fae5a', '#3a7bd5', '#b061d6'];
    const sag = (x) => Math.round(4 + 8 * Math.sin((Math.PI * (x % 128)) / 128));
    for (let x = 0; x < W; x++) rect(c, '#5a4a3a', x, sag(x), 1, 1);
    for (let x = 4, i = 0; x < W - 6; x += 9, i++) {
      if (x % 128 < 6 || x % 128 > 122) continue;
      const y = sag(x + 3) + 1;
      c.fillStyle = colors[i % colors.length];
      for (let r = 0; r < 7; r++) {
        const half = Math.max(0, 3 - Math.floor(r / 2));
        c.fillRect(x + 3 - half, y + r, half * 2 + (half ? 0 : 1), 1);
      }
    }
    // balões
    for (const [x, col] of [[60, '#e84a4a'], [72, '#f2c230'], [330, '#3a7bd5'], [342, '#b061d6']]) {
      for (let y = 30; y < 44; y++) rect(c, '#8a8070', x + ((y >> 2) % 2), y, 1, 1);
      blob(c, col, x, 24, 6);
      rect(c, 'rgba(255,255,255,0.7)', x - 3, 20, 2, 3);
      rect(c, col, x - 1, 30, 3, 2);
    }
    // faixa
    const bx = 170;
    const bw = 112;
    rect(c, '#1b1520', bx - 1, 19, bw + 2, 16);
    rect(c, '#fff8e6', bx, 20, bw, 14);
    rect(c, '#e84a4a', bx, 20, bw, 2);
    rect(c, '#e84a4a', bx, 32, bw, 2);
    c.fillStyle = '#1b1520';
    c.font = `8px ${FONT}`;
    c.textBaseline = 'top';
    c.textAlign = 'center';
    c.fillText('CONFRA 2026', bx + bw / 2, 23);
    rect(c, '#5a4a3a', bx + 4, 0, 1, 19);
    rect(c, '#5a4a3a', bx + bw - 5, 0, 1, 19);
    return cv;
  }

  // ---------------------------------------------------------------- piso (1)
  function drawFloor(c, off, GY, W, H) {
    rect(c, '#d9d5cc', 0, GY, W, H - GY);
    rect(c, '#8a857b', 0, GY, W, 1);
    rect(c, '#c6c1b6', 0, GY + 1, W, 1);
    rect(c, '#cdc8bd', 0, GY + 9, W, 1);
    const tile = 48;
    const s = ((off % tile) + tile) % tile;
    for (let x = -s; x < W; x += tile) rect(c, '#c3beb3', Math.round(x), GY + 2, 1, H - GY - 2);
    const period = 416;
    for (let i = 0; i < 26; i++) {
      const x = ((((i * 97 + 13) - off) % period) + period) % period;
      if (x < W) rect(c, i % 3 ? '#c9c4b8' : '#b8b3a7', Math.round(x), GY + 3 + ((i * 7) % (H - GY - 4)), i % 4 ? 1 : 2, 1);
    }
  }

  // ======================================================= pós-apocalipse
  // (modo hardcore, depois que a Nonna destrói a casa com os lasers)
  // focos de incêndio das ruínas: ficam fora da faixa estática e são
  // desenhados a cada frame (drawRuinFires) para as chamas tremularem
  const RUIN_FIRES = [[28, 14], [182, 10], [330, 16], [418, 9], [590, 13], [660, 11]];
  const FIRE_BASE = 12; // altura do monte de entulho
  function drawFire(c, x, base, h, t, seed) {
    const hh = h * (0.82 + 0.18 * Math.sin(t * 7 + seed));
    // brilho em volta
    c.fillStyle = `rgba(255, 120, 40, ${0.14 + 0.06 * Math.sin(t * 9 + seed)})`;
    c.beginPath();
    c.arc(x + 0.5, base - hh * 0.4, hh * 0.9, 0, Math.PI * 2);
    c.fill();
    // três camadas: vermelho por fora, laranja, miolo amarelo
    for (const [col, k] of [['#c83a14', 1], ['#f07a22', 0.65], ['#ffd25a', 0.35]]) {
      const lh = Math.round(hh * Math.min(1, k + 0.25));
      for (let y = 0; y < lh; y++) {
        const p = y / lh;
        const wob = Math.sin(t * 11 + y * 0.8 + seed) * p * 1.8;
        const half = Math.max(0, Math.round((1 - p) * (h / 3) * k + 0.3));
        rect(c, col, Math.round(x - half + wob), base - y, half * 2 + 1, 1);
      }
    }
    // fagulhas subindo
    for (let i = 0; i < 3; i++) {
      const ph = (t * 1.4 + seed * 0.37 + i / 3) % 1;
      c.fillStyle = ph < 0.5 ? '#ffd25a' : '#f07a22';
      c.fillRect(Math.round(x + Math.sin(ph * 9 + seed + i) * 2.5), Math.round(base - hh - ph * 10), 1, 1);
    }
  }
  function drawRuinFires(c, strip, off, GY, W, t) {
    const w = strip.width;
    const shift = ((Math.round(off) % w) + w) % w;
    RUIN_FIRES.forEach(([fx, h], i) => {
      for (let x = fx - shift; x < W + 20; x += w) {
        if (x > -20) drawFire(c, x, GY - FIRE_BASE, h, t, i * 1.7);
      }
    });
  }
  function brokenWall(c, rnd, x, w, h, GY) {
    for (let i = 0; i < w; i += 4) {
      const cut = Math.floor(rnd() * 14);
      const top = GY - h + cut;
      rect(c, '#2a2020', x + i, top - 1, 4, GY - top + 1); // contorno
      rect(c, '#6a5a56', x + i, top, 4, GY - top);
    }
    for (let y = GY - h + 14; y < GY; y += 5) { // tijolos
      for (let i = (y / 5) % 2 ? 0 : 5; i < w; i += 10) rect(c, '#5a4a47', x + i, y, 1, 4);
      rect(c, '#5a4a47', x, y, w, 1);
    }
    for (let k = 0; k < 4; k++) blob(c, 'rgba(18, 8, 8, 0.45)', x + Math.floor(rnd() * w), GY - Math.floor(rnd() * h * 0.8), 4 + Math.floor(rnd() * 6)); // fuligem
    let cx = x + Math.floor(rnd() * w); // rachadura
    for (let y = GY - h + 16; y < GY - 6; y++) {
      cx += Math.round(rnd() * 2 - 1);
      rect(c, '#2a2020', cx, y, 1, 1);
    }
  }

  function makeRuinsFar(GY) {
    const W = 768;
    const cv = canvas(W, GY);
    const c = cv.getContext('2d');
    const rnd = rng(7);
    // céu de fim do mundo
    const bands = ['#1e0a0e', '#2c0f12', '#3f1413', '#5a1c14', '#782814', '#963516', '#b24818', '#c85e1e', '#d97a2a'];
    const bh = Math.ceil(GY / bands.length);
    bands.forEach((col, i) => rect(c, col, 0, i * bh, W, bh));
    blob(c, '#e8883a', 470, 70, 24); // sol vermelho baixo
    blob(c, '#ffc46a', 470, 70, 18);
    for (let y = 52; y < 92; y += 4) rect(c, '#c85e1e', 446, y, 48, 1);
    for (let k = 0; k < 16; k++) blob(c, 'rgba(50, 32, 32, 0.6)', Math.floor(rnd() * W), 14 + Math.floor(rnd() * 40), 8 + Math.floor(rnd() * 12)); // fumaça
    // cidade destruída ao fundo
    for (let x = 0; x < W;) {
      const bw = 14 + Math.floor(rnd() * 26);
      const bhh = 16 + Math.floor(rnd() * 42);
      rect(c, '#241418', x, GY - 30 - bhh, bw, bhh + 30);
      for (let i = 0; i < bw; i += 3) rect(c, '#241418', x + i, GY - 30 - bhh - Math.floor(rnd() * 7), 3, 7);
      for (let k = 0; k < 3; k++) if (rnd() < 0.6) rect(c, '#ff8a2a', x + 2 + Math.floor(rnd() * (bw - 4)), GY - 24 - Math.floor(rnd() * bhh), 1, 1);
      x += bw + Math.floor(rnd() * 8);
    }
    // escada carbonizada, cortada no meio
    for (let i = 0; i < 5; i++) {
      const sx = 120 - (i + 1) * 12;
      const sy = GY - (i + 1) * 10;
      rect(c, '#1c1a1e', sx, sy, 12, GY - sy);
      rect(c, '#4a4448', sx, sy, 12, 1);
    }
    for (let x = 64; x <= 120; x += 2) rect(c, '#151316', x, Math.round(GY - 26 - (120 - x) * (10 / 12)) + ((x / 2) % 3), 1, 2); // corrimão torto
    // paredes da casa em pedaços
    const walls = [[0, 54, 96], [136, 44, 70], [236, 70, 54], [380, 46, 80], [560, 60, 48], [672, 96, 92]];
    for (const [x, w, h] of walls) brokenWall(c, rnd, x, w, h, GY);
    // vigas caídas
    for (const [x, y, len, dir] of [[150, 40, 46, 1], [300, 56, 40, -1], [600, 70, 44, 1]]) {
      for (let i = 0; i < len; i++) rect(c, i % 9 === 0 ? '#1a120e' : '#3a2a22', x + i, y + Math.floor(i * 0.55) * dir, 3, 3);
    }
    // geladeira tombada
    rect(c, '#2a2020', 255, GY - 15, 34, 15);
    rect(c, '#7a7e84', 256, GY - 14, 32, 13);
    rect(c, '#55595e', 270, GY - 14, 1, 13);
    blob(c, 'rgba(18, 8, 8, 0.5)', 262, GY - 8, 5);
    // portas de vidro arrebentadas
    rect(c, '#141216', 440, 30, 3, GY - 30);
    rect(c, '#141216', 496, 44, 3, GY - 44);
    for (let i = 0; i < 26; i++) rect(c, '#141216', 443 + i * 2, 30 + i, 2, 2); // batente entortado
    for (let k = 0; k < 10; k++) rect(c, 'rgba(200, 230, 240, 0.5)', 444 + Math.floor(rnd() * 56), GY - 2 - Math.floor(rnd() * 6), 2, 1); // cacos
    // piscina tóxica no fundo
    rect(c, '#3e6a2a', 520, GY - 16, 40, 8);
    rect(c, '#6ab83a', 524, GY - 15, 8, 1);
    // pôster do Iron Maiden sobreviveu (torto e chamuscado)
    drawMaidenPoster(c, 700, 50);
    blob(c, 'rgba(18, 8, 8, 0.55)', 732, 92, 5);
    rect(c, '#6a5a56', 726, 88, 10, 8); // canto rasgado
    // focos de incêndio
    // (as chamas em si são animadas em drawRuinFires)
    for (const [x] of RUIN_FIRES) {
      // montes de entulho bem atrás da pista; o fogo queima em cima deles
      rect(c, '#2a2020', x - 9, GY - 9, 19, 9);
      rect(c, '#4a3c3a', x - 8, GY - 8, 17, 8);
      rect(c, '#3a2e2c', x - 5, GY - FIRE_BASE, 11, 4);
      rect(c, '#1a1212', x - 3, GY - FIRE_BASE, 7, 1); // brasa queimada
    }
    // poeira no ar
    c.fillStyle = 'rgba(40, 14, 10, 0.22)';
    c.fillRect(0, 0, W, GY);
    return cv;
  }

  function makeRuinsMid() {
    const W = 512;
    const cv = canvas(W, 48);
    const c = cv.getContext('2d');
    const rnd = rng(99);
    const colors = ['#7a2a2a', '#7a6a2a', '#2a5a3a', '#2a3a6a', '#5a2a6a'];
    // bandeirinhas rasgadas: trechos de cordão que terminam pendurados
    for (const [x0, len] of [[0, 90], [150, 70], [300, 110], [440, 60]]) {
      const sag = (x) => Math.round(4 + 6 * Math.sin((Math.PI * (x - x0)) / (len * 1.6)));
      for (let x = x0; x < x0 + len; x++) rect(c, '#2a2020', x, sag(x), 1, 1);
      const endY = sag(x0 + len);
      for (let y = endY; y < endY + 18; y++) rect(c, '#2a2020', x0 + len + Math.round(Math.sin(y / 3)), y, 1, 1);
      for (let x = x0 + 4, i = 0; x < x0 + len - 4; x += 9, i++) {
        if (rnd() < 0.25) continue; // bandeirinha arrancada
        const y = sag(x + 3) + 1;
        const h = rnd() < 0.4 ? 4 : 7; // algumas rasgadas
        c.fillStyle = colors[i % colors.length];
        for (let r = 0; r < h; r++) {
          const half = Math.max(0, 3 - Math.floor(r / 2));
          c.fillRect(x + 3 - half, y + r, half * 2 + (half ? 0 : 1), 1);
        }
      }
    }
    // fios soltando faísca
    for (const x of [120, 268, 410]) {
      for (let y = 0; y < 26; y++) rect(c, '#151316', x + Math.round(Math.sin(y / 4) * 2), y, 1, 1);
      rect(c, '#ffe14a', x + 1, 26, 1, 1);
      rect(c, '#ffb347', x - 1, 27, 1, 1);
    }
    // faixa queimada e torta, pendurada por um lado só
    const ban = canvas(112, 16);
    const b = ban.getContext('2d');
    rect(b, '#1b1520', 0, 0, 112, 16);
    rect(b, '#c9bba0', 1, 1, 110, 14);
    rect(b, '#8a2a2a', 1, 1, 110, 2);
    rect(b, '#8a2a2a', 1, 13, 110, 2);
    b.fillStyle = '#2a1a1a';
    b.font = `8px ${FONT}`;
    b.textBaseline = 'top';
    b.textAlign = 'center';
    b.fillText('CONFRA 2026', 56, 4);
    for (const [x, y, r] of [[18, 9, 4], [70, 4, 3], [98, 11, 5]]) { blob(b, 'rgba(20, 10, 10, 0.8)', x, y, r + 1); blob(b, '#000000', x, y, r - 1); }
    rect(c, '#2a2020', 200, 0, 1, 20);
    c.save();
    c.translate(200, 20);
    c.rotate(0.22);
    c.drawImage(ban, -4, -2);
    c.restore();
    return cv;
  }

  function drawFloorRuins(c, off, GY, W, H) {
    rect(c, '#3e3432', 0, GY, W, H - GY);
    rect(c, '#1e1818', 0, GY, W, 1);
    rect(c, '#2c2422', 0, GY + 1, W, 1);
    const tile = 48;
    const s = ((off % tile) + tile) % tile;
    for (let x = -s, k = Math.floor(off / tile); x < W; x += tile, k++) {
      let cx = Math.round(x) + 6 + ((k * 13) % 20); // rachaduras
      for (let y = GY + 2; y < H; y++) {
        cx += ((k * 7 + y) % 3) - 1;
        rect(c, '#221c1a', cx, y, 1, 1);
      }
    }
    const period = 416;
    for (let i = 0; i < 30; i++) { // entulho e brasas
      const x = ((((i * 97 + 13) - off) % period) + period) % period;
      if (x >= W) continue;
      const y = GY + 2 + ((i * 7) % (H - GY - 3));
      const col = i % 7 === 0 ? '#ff6a2a' : i % 3 ? '#5a4e4a' : '#2a2222';
      rect(c, col, Math.round(x), y, i % 4 ? 2 : 3, i % 5 ? 1 : 2);
    }
  }

  // repete uma faixa horizontalmente com deslocamento
  function drawStrip(c, strip, off, y, W) {
    const w = strip.width;
    let x = -(((Math.round(off) % w) + w) % w);
    for (; x < W; x += w) c.drawImage(strip, x, y);
  }

  root.SCENERY = { makeFar, makeMid, drawFloor, drawStrip, makeRuinsFar, makeRuinsMid, drawFloorRuins, drawRuinFires };
})(window);
