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

  // repete uma faixa horizontalmente com deslocamento
  function drawStrip(c, strip, off, y, W) {
    const w = strip.width;
    let x = -(((Math.round(off) % w) + w) % w);
    for (; x < W; x += w) c.drawImage(strip, x, y);
  }

  root.SCENERY = { makeFar, makeMid, drawFloor, drawStrip };
})(window);
