/*
 * Fuga de Little Richard — arte cartunesca (vetorial) do modo PRATOS.
 * Cada função devolve um pedaço de SVG (string). O jogo transforma esses SVGs em
 * imagens (js/pratos.js) e a prévia em arte/luciorito-cartoon/gerar.js usa as mesmas
 * funções, então o que aparece na prévia é o que aparece no jogo.
 *
 * Coordenadas: unidades do SVG, com a origem no chão, embaixo do personagem/objeto
 * (y negativo = para cima).
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- paleta
  const K = '#1b1520'; // contorno
  const SK = '#f1c29b'; const SKS = '#d39a73'; const SKH = '#fff1e2'; // pele
  const BR = '#cf5f1f'; const BRD = '#8e3a12'; const BRL = '#e98a3c'; // barba ruiva
  const BROW = '#a9481c';
  const WH = '#f7f7f3'; const WHS = '#d6d8de'; // camiseta
  const JE = '#4467aa'; const JED = '#2c4677'; // jeans
  const SH = '#2a262e'; const SOLE = '#e9e6df'; // tênis
  const PL = '#f3eed6'; const PLR = '#9fb07a'; const PLU = '#cfc8a8'; // prato
  const DROP = '#8fd3ff';
  const LW = 4; // espessura do contorno

  const f = (n) => Math.round(n * 10) / 10;
  const attrs = (a) => Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ');
  const el = (tag, a, inner) => (inner === undefined ? `<${tag} ${attrs(a)}/>` : `<${tag} ${attrs(a)}>${inner}</${tag}>`);
  const g = (inner, transform) => (transform ? `<g transform="${transform}">${inner}</g>` : `<g>${inner}</g>`);
  const stroke = (w = LW) => ({ stroke: K, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });

  // ------------------------------------------------------------- pedaços
  function shoe(x, y, flip = 1, rot = 0, s = 1) {
    return g(
      el('path', { d: 'M -24 0 C -26 -14, -6 -18, 6 -14 C 18 -12, 28 -8, 28 0 Z', fill: SH, ...stroke() }) +
      el('path', { d: 'M -24 0 L 28 0 L 26 5 L -22 5 Z', fill: SOLE, ...stroke(3) }) +
      el('path', { d: 'M -4 -14 L 2 -6 M 4 -13 L 9 -6', stroke: SOLE, 'stroke-width': 2.5, 'stroke-linecap': 'round', fill: 'none' }),
      `translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${flip * s} ${s})`,
    );
  }

  function pants(c, bow) {
    const top = -80 + c;
    const b = bow; // pernas arqueadas quando pesa
    return el('path', {
      d: `M -46 ${top} L 46 ${top} C ${48 + b} ${top + 30}, ${44 + b} -40, 40 -16 L 8 -16 C ${8 + b * 0.3} -34, 6 ${top + 26}, 0 ${top + 26}
          C -6 ${top + 26}, ${-8 - b * 0.3} -34, -8 -16 L -40 -16 C ${-44 - b} -40, ${-48 - b} ${top + 30}, -46 ${top} Z`,
      fill: JE, ...stroke(),
    }) + el('path', { d: `M 30 ${top + 10} C 34 -50, 34 -34, 32 -22`, stroke: JED, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
  }

  function torso() {
    return el('path', {
      d: 'M -50 -168 C -64 -140, -60 -100, -48 -78 L 48 -78 C 60 -100, 64 -140, 50 -168 C 20 -182, -20 -182, -50 -168 Z',
      fill: WH, ...stroke(),
    }) + el('path', { d: 'M 38 -150 C 48 -128, 48 -100, 40 -84', stroke: WHS, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' });
  }

  function arm(sx, sy, ex, ey, hx, hy, color = SK, w = 15) {
    const d = `M ${f(sx)} ${f(sy)} Q ${f(ex)} ${f(ey)} ${f(hx)} ${f(hy)}`;
    return el('path', { d, stroke: K, 'stroke-width': w + 8, fill: 'none', 'stroke-linecap': 'round' }) +
      el('path', { d, stroke: color, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round' });
  }
  function sleeve(x, y, side, color = WH, rx = 17, ry = 15) {
    return el('ellipse', { cx: x, cy: y, rx, ry, fill: color, ...stroke(), transform: `rotate(${side * -30} ${x} ${y})` });
  }
  function hand(x, y, r = 12) {
    return el('circle', { cx: f(x), cy: f(y), r, fill: SK, ...stroke() }) +
      el('path', { d: `M ${f(x - 5)} ${f(y - 4)} q 2 4 0 8 M ${f(x + 1)} ${f(y - 6)} q 2 5 0 10`, stroke: SKS, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' });
  }

  // rosto do Luciorito: careca, barba ruiva enorme e a expressão
  function head(o = {}) {
    const { eyes = 'open', brows = 'calm', mouth = 'smile', red = 0, tears = false } = o;
    const parts = [];
    for (const s of [-1, 1]) {
      parts.push(el('ellipse', { cx: s * 52, cy: -212, rx: 10, ry: 13, fill: SK, ...stroke() }));
      parts.push(el('path', { d: `M ${s * 50} -218 q ${s * 5} 6 0 12`, stroke: SKS, 'stroke-width': 2.5, fill: 'none' }));
    }
    parts.push(el('circle', { cx: 0, cy: -215, r: 53, fill: SK, ...stroke() }));
    if (red) parts.push(el('circle', { cx: 0, cy: -215, r: 51, fill: '#e2462e', opacity: f(red * 0.42) }));
    parts.push(el('ellipse', { cx: -20, cy: -251, rx: 16, ry: 8, fill: SKH, opacity: 0.85, transform: 'rotate(-20 -20 -251)' }));
    parts.push(el('ellipse', { cx: 2, cy: -258, rx: 5, ry: 3, fill: SKH, opacity: 0.85 }));
    parts.push(el('path', {
      d: 'M -52 -214 C -60 -158, -38 -124, 0 -108 C 38 -124, 60 -158, 52 -214 C 42 -196, 26 -188, 0 -188 C -26 -188, -42 -196, -52 -214 Z',
      fill: BR, ...stroke(),
    }));
    parts.push(el('path', {
      d: 'M -36 -170 q 6 8 12 2 M 22 -166 q 6 8 12 0 M -20 -140 q 6 7 12 1 M 6 -132 q 6 7 12 0 M -44 -196 q 4 8 10 4 M 34 -198 q 4 8 10 2 M -6 -152 q 6 7 12 1',
      stroke: BRD, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round',
    }));
    parts.push(el('path', { d: 'M -40 -150 C -34 -134, -20 -124, -10 -120', stroke: BRL, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
    const MY = -172;
    const mouths = {
      smile: el('path', { d: `M -15 ${MY - 4} Q 0 ${MY + 14} 15 ${MY - 4} Q 0 ${MY + 4} -15 ${MY - 4} Z`, fill: '#7d2b2b', ...stroke(3) }),
      flat: el('path', { d: `M -10 ${MY} L 10 ${MY}`, ...stroke(3.5), fill: 'none' }),
      wavy: el('path', { d: `M -14 ${MY} q 4 -5 7 0 q 4 5 7 0 q 4 -5 7 0 q 4 5 7 0`, ...stroke(3.5), fill: 'none' }),
      grit: el('rect', { x: -15, y: MY - 8, width: 30, height: 15, rx: 5, fill: '#ffffff', ...stroke(3) }) +
        el('path', { d: `M -15 ${MY} L 15 ${MY} M -5 ${MY - 8} L -5 ${MY + 7} M 5 ${MY - 8} L 5 ${MY + 7}`, stroke: K, 'stroke-width': 2, fill: 'none' }),
      strain: el('ellipse', { cx: 0, cy: MY + 2, rx: 12, ry: 10, fill: '#7d2b2b', ...stroke(3) }) +
        el('path', { d: `M -9 ${MY - 4} Q 0 ${MY - 8} 9 ${MY - 4} L 8 ${MY - 1} Q 0 ${MY - 4} -8 ${MY - 1} Z`, fill: '#ffffff' }),
      tongue: el('ellipse', { cx: 0, cy: MY + 1, rx: 12, ry: 8, fill: '#7d2b2b', ...stroke(3) }) +
        el('path', { d: `M -7 ${MY + 4} C -8 ${MY + 22}, 8 ${MY + 24}, 8 ${MY + 4} Z`, fill: '#e86a7a', ...stroke(3) }) +
        el('path', { d: `M 0 ${MY + 7} L 0 ${MY + 15}`, stroke: '#b8404f', 'stroke-width': 2 }),
    };
    parts.push(mouths[mouth]);
    parts.push(el('path', {
      d: 'M -30 -186 C -22 -198, -8 -198, 0 -190 C 8 -198, 22 -198, 30 -186 C 20 -180, 8 -182, 0 -184 C -8 -182, -20 -180, -30 -186 Z',
      fill: BR, ...stroke(3),
    }));
    parts.push(el('ellipse', { cx: 0, cy: -200, rx: 10, ry: 9, fill: '#eaa27c', ...stroke(3.5) }));
    parts.push(el('ellipse', { cx: -3, cy: -204, rx: 3, ry: 2, fill: SKH }));
    const EY = -229;
    for (const s of [-1, 1]) {
      const ex = s * 19;
      if (eyes === 'squeeze') {
        parts.push(el('path', { d: `M ${ex - s * 8} ${EY - 7} L ${ex + s * 6} ${EY} L ${ex - s * 8} ${EY + 7}`, ...stroke(4), fill: 'none' }));
      } else if (eyes === 'x') {
        parts.push(el('path', { d: `M ${ex - 7} ${EY - 7} L ${ex + 7} ${EY + 7} M ${ex + 7} ${EY - 7} L ${ex - 7} ${EY + 7}`, ...stroke(4), fill: 'none' }));
      } else {
        parts.push(el('ellipse', { cx: ex, cy: EY, rx: 9, ry: 11, fill: '#ffffff', ...stroke(3) }));
        const py = eyes === 'up' || eyes === 'worried' ? EY - 5 : EY + 1;
        const px = eyes === 'up' || eyes === 'worried' ? ex : ex + 1;
        parts.push(el('circle', { cx: px, cy: py, r: eyes === 'worried' ? 3.5 : 4.5, fill: K }));
        parts.push(el('circle', { cx: px - 1.5, cy: py - 1.5, r: 1.3, fill: '#ffffff' }));
        if (eyes === 'worried') parts.push(el('path', { d: `M ${ex - 9} ${EY + 4} Q ${ex} ${EY + 9} ${ex + 9} ${EY + 4}`, stroke: K, 'stroke-width': 2, fill: 'none' }));
      }
      const by = EY - 18;
      const browD = {
        calm: `M ${ex - s * 10} ${by + 1} Q ${ex} ${by - 5} ${ex + s * 10} ${by + 1}`,
        worried: `M ${ex + s * 11} ${by + 3} L ${ex - s * 9} ${by - 5}`,
        strain: `M ${ex + s * 11} ${by - 3} L ${ex - s * 9} ${by + 4}`,
        high: `M ${ex - s * 10} ${by - 2} Q ${ex} ${by - 9} ${ex + s * 10} ${by - 2}`,
      }[brows];
      parts.push(el('path', { d: browD, stroke: BROW, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }));
      if (tears) {
        parts.push(el('path', {
          d: `M ${ex - 6} ${EY + 9} C ${ex - 9} ${EY + 22}, ${ex - 4} ${EY + 30}, ${ex - 7} ${EY + 40} L ${ex + 1} ${EY + 40} C ${ex + 3} ${EY + 30}, ${ex + 6} ${EY + 22}, ${ex + 4} ${EY + 9} Z`,
          fill: DROP, ...stroke(2.5),
        }));
      }
    }
    return parts.join('');
  }

  function drop(x, y, s = 1, rot = 0) {
    return el('path', { d: 'M 0 -9 Q 7 2 0 7 Q -7 2 0 -9 Z', fill: DROP, ...stroke(2.5), transform: `translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})` });
  }
  function shakeLines(c) {
    let d = '';
    for (const s of [-1, 1]) d += `M ${s * 56} ${-62 + c} l ${s * 10} -4 M ${s * 58} ${-50 + c} l ${s * 10} -4 `;
    return el('path', { d, ...stroke(3), fill: 'none' });
  }

  // prato visto de lado (elipse com aba verde e espessura); origem no centro
  function plate(cx = 0, cy = 0, rot = 0, rx = 62, ry = 12) {
    return g(
      el('ellipse', { cx: 0, cy: 5, rx, ry, fill: PLU, ...stroke() }) +
      el('ellipse', { cx: 0, cy: 0, rx, ry, fill: PLR, ...stroke() }) +
      el('ellipse', { cx: 0, cy: 0, rx: rx * 0.72, ry: ry * 0.6, fill: PL, stroke: '#7f9060', 'stroke-width': 2 }) +
      el('ellipse', { cx: -rx * 0.3, cy: -ry * 0.15, rx: rx * 0.18, ry: ry * 0.2, fill: '#ffffff', opacity: 0.8 }),
      `translate(${f(cx)} ${f(cy)}) rotate(${rot})`,
    );
  }
  // prato de frente (girando no ar)
  function plateFace() {
    return el('circle', { cx: 0, cy: 0, r: 42, fill: PLR, ...stroke() }) +
      el('circle', { cx: 0, cy: 0, r: 30, fill: PL, stroke: '#7f9060', 'stroke-width': 2.5 }) +
      el('ellipse', { cx: -12, cy: -14, rx: 10, ry: 6, fill: '#ffffff', opacity: 0.8, transform: 'rotate(-35 -12 -14)' });
  }
  function shard(x, y, rot, s = 1) {
    return el('path', { d: 'M -8 -4 L 9 -7 L 4 6 Z', fill: PL, ...stroke(2.5), transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})` }) +
      el('path', { d: 'M -8 -4 L 9 -7', stroke: PLR, 'stroke-width': 3, transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})` });
  }
  function stars(cx, cy, n = 3, r = 34) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.35;
      let d = '';
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 ? 4 : 10;
        const aa = (k / 10) * Math.PI * 2 - Math.PI / 2;
        d += `${k ? 'L' : 'M'} ${f(x + Math.cos(aa) * rr)} ${f(y + Math.sin(aa) * rr)} `;
      }
      s += el('path', { d: `${d}Z`, fill: '#ffd400', ...stroke(2.5) });
    }
    return s;
  }

  // ------------------------------------------------------------ Luciorito
  // n = pratos na cabeça (0 = braços pra cima). FACES[n] = expressão.
  const FACES = [
    { eyes: 'open', brows: 'high', mouth: 'smile' },
    { eyes: 'up', brows: 'calm', mouth: 'flat' },
    { eyes: 'worried', brows: 'worried', mouth: 'wavy', red: 0.15 },
    { eyes: 'squeeze', brows: 'strain', mouth: 'grit', red: 0.35 },
    { eyes: 'worried', brows: 'worried', mouth: 'strain', red: 0.55 },
    { eyes: 'squeeze', brows: 'strain', mouth: 'strain', red: 0.85, tears: true },
  ];
  const SQUASH = [0, 3, 7, 12, 18, 25]; // vai ficando "socado" com o peso
  const BOW = [0, 0, 2, 5, 8, 12];

  // separa corpo e mãos: o jogo desenha corpo → pratos → mãos (as mãos seguram o prato de baixo)
  function lucioParts(n, face = FACES[n]) {
    const c = SQUASH[n];
    const headTop = -268 + c;
    const body = [shoe(-30, -6, -1), shoe(30, -6, 1), pants(c, BOW[n])];
    const upper = [torso()];
    const hands = n === 0 ? [[-96, -292], [96, -292]] : [[-66, headTop - 4], [66, headTop - 4]];
    for (const [hx, hy] of hands) {
      const s = Math.sign(hx);
      upper.push(arm(s * 44, -160, s * 92, n === 0 ? -200 : -205, hx, hy - c));
    }
    upper.push(sleeve(-46, -160, -1), sleeve(46, -160, 1));
    upper.push(head(face));
    body.push(g(upper.join(''), `translate(0 ${c})`));
    return {
      body: body.join(''),
      hands: hands.map(([hx, hy]) => hand(hx, hy)).join(''),
      c,
      headTop,
      plateY: (k) => headTop - 8 - k * 17, // centro do k-ésimo prato (0 = o de baixo)
    };
  }
  // corpo inteiro, com pratos e mãos (prévia)
  function lucioFull(n, face = FACES[n]) {
    const p = lucioParts(n, face);
    const wob = [0, 3, -4, 6, -7, 9];
    let plates = '';
    for (let k = 0; k < n; k++) {
      const sway = n >= 4 ? wob[k] * (n - 3) * 0.7 : wob[k] * 0.4;
      plates += plate(sway, p.plateY(k), n >= 5 ? (k % 2 ? 3 : -3) : 0);
    }
    return { svg: p.body + plates + p.hands, c: p.c, headTop: p.headTop };
  }

  // ------------------------------------------------------------- objetos
  // todos com a base no chão (y ≈ -8)
  function cooler() {
    const o = [];
    o.push(el('rect', { x: -104, y: -180, width: 208, height: 172, rx: 14, fill: '#d23a3a', ...stroke(5) }));
    o.push(el('rect', { x: -104, y: -180, width: 208, height: 42, rx: 14, fill: '#e9e9e9', ...stroke(5) }));
    o.push(el('rect', { x: -40, y: -170, width: 80, height: 14, rx: 7, fill: '#b8b8b8', ...stroke(4) }));
    o.push(el('path', { d: 'M -88 -106 L 88 -106', stroke: '#f6f6f6', 'stroke-width': 10, 'stroke-linecap': 'round' }));
    o.push(el('path', { d: 'M 86 -128 L 86 -24', stroke: '#9f2424', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    o.push(el('text', { x: 0, y: -58, 'text-anchor': 'middle', 'font-family': 'Arial Black, Arial, sans-serif', 'font-size': 30, 'font-weight': 900, fill: '#ffffff', stroke: K, 'stroke-width': 1.5 }, 'GELADA'));
    return o.join('');
  }
  function bigorna() {
    const IRON = '#4a4952'; const IRONL = '#7a7a86'; const IROND = '#2e2d35';
    return [
      el('path', { d: 'M -92 -8 L 92 -8 L 80 -34 L 46 -44 L 40 -88 L -40 -88 L -46 -44 L -80 -34 Z', fill: IRON, ...stroke(5) }),
      el('path', {
        d: 'M -64 -88 L -64 -128 L 96 -128 L 96 -98 C 80 -92, 56 -88, 40 -88 Z M -64 -128 C -100 -126, -136 -116, -158 -104 C -130 -96, -96 -92, -64 -92 Z',
        fill: IRON, ...stroke(5),
      }),
      el('path', { d: 'M -58 -122 L 90 -122', stroke: IRONL, 'stroke-width': 6, 'stroke-linecap': 'round' }),
      el('path', { d: 'M -70 -120 C -100 -118, -124 -112, -140 -106', stroke: IRONL, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }),
      el('path', { d: 'M 30 -80 L 34 -46 M -70 -26 L 70 -26', stroke: IROND, 'stroke-width': 4, 'stroke-linecap': 'round' }),
      el('rect', { x: 52, y: -120, width: 12, height: 10, fill: IROND }),
    ].join('');
  }
  function jarro() {
    const o = [];
    const LEAF = '#3f9a46'; const LEAFD = '#2a6c33'; const LEAFL = '#6cc36f';
    for (const [x, y, r, len] of [[-70, -186, -50, 70], [-40, -200, -25, 80], [0, -206, 0, 88], [40, -200, 25, 80], [72, -186, 50, 70], [-20, -196, -10, 60], [22, -196, 12, 60]]) {
      o.push(g(
        el('path', { d: `M 0 0 C -18 ${-len * 0.4}, -12 ${-len * 0.8}, 0 ${-len} C 12 ${-len * 0.8}, 18 ${-len * 0.4}, 0 0 Z`, fill: LEAF, ...stroke(3.5) }) +
        el('path', { d: `M 0 -4 L 0 ${-len + 10}`, stroke: LEAFD, 'stroke-width': 3, 'stroke-linecap': 'round' }) +
        el('path', { d: `M -4 ${-len * 0.35} C -8 ${-len * 0.55}, -6 ${-len * 0.7}, -2 ${-len * 0.82}`, stroke: LEAFL, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
        `translate(${x} ${y + 30}) rotate(${r})`,
      ));
    }
    o.push(el('path', { d: 'M 30 -256 C 34 -220, 18 -200, 22 -170', stroke: K, 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }));
    o.push(el('path', { d: 'M 30 -256 C 34 -220, 18 -200, 22 -170', stroke: LEAFD, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = f(30 + Math.cos(a) * 10);
      const py = f(-262 + Math.sin(a) * 10);
      o.push(el('ellipse', { cx: px, cy: py, rx: 9, ry: 6, fill: '#ff8fb0', ...stroke(3), transform: `rotate(${f((a * 180) / Math.PI)} ${px} ${py})` }));
    }
    o.push(el('circle', { cx: 30, cy: -262, r: 7, fill: '#ffd400', ...stroke(3) }));
    o.push(el('ellipse', { cx: 0, cy: -168, rx: 98, ry: 12, fill: '#5a3b22', ...stroke(4) }));
    o.push(el('path', { d: 'M -90 -158 L 90 -158 L 70 -8 L -70 -8 Z', fill: '#bb5a3b', ...stroke(5) }));
    o.push(el('rect', { x: -108, y: -184, width: 216, height: 30, rx: 6, fill: '#c96a48', ...stroke(5) }));
    o.push(el('path', { d: 'M -96 -176 L 96 -176', stroke: '#e08a68', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    o.push(el('path', { d: 'M 62 -146 L 48 -20', stroke: '#8a3f2a', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    o.push(el('path', { d: 'M -50 -120 L 40 -120 M -44 -70 L 36 -70', stroke: '#8a3f2a', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    return o.join('');
  }
  const OBJECTS = { cooler, bigorna, jarro };

  // monstrinho roxo barbudo (vida extra)
  function monstrinho() {
    const V = '#c6a3f7'; const VD = '#9b74d4'; const X = '#3b3157';
    return [
      el('circle', { cx: -34, cy: -14, r: 14, fill: X, ...stroke() }), el('circle', { cx: -34, cy: -14, r: 5, fill: '#8f86b0' }),
      el('circle', { cx: 34, cy: -14, r: 14, fill: X, ...stroke() }), el('circle', { cx: 34, cy: -14, r: 5, fill: '#8f86b0' }),
      el('path', { d: 'M -50 -104 L -46 -138 L -24 -118 Z M 50 -104 L 46 -138 L 24 -118 Z', fill: VD, ...stroke() }),
      el('ellipse', { cx: 0, cy: -72, rx: 62, ry: 54, fill: V, ...stroke() }),
      el('path', { d: 'M 40 -112 C 58 -96, 62 -70, 52 -50', stroke: VD, 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }),
      el('path', { d: 'M -54 -66 C -58 -32, -28 -16, 0 -14 C 28 -16, 58 -32, 54 -66 C 38 -52, 20 -48, 0 -48 C -20 -48, -38 -52, -54 -66 Z', fill: BR, ...stroke() }),
      el('path', { d: 'M -30 -40 q 5 6 10 0 M 14 -36 q 5 6 10 0 M -8 -26 q 5 6 10 0', stroke: BRD, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
      el('ellipse', { cx: -20, cy: -88, rx: 12, ry: 15, fill: '#ffffff', ...stroke(3) }), el('circle', { cx: -18, cy: -86, r: 5, fill: K }),
      el('ellipse', { cx: 20, cy: -88, rx: 12, ry: 15, fill: '#ffffff', ...stroke(3) }), el('circle', { cx: 22, cy: -86, r: 5, fill: K }),
      el('path', { d: 'M -12 -62 Q 0 -52 12 -62', ...stroke(3.5), fill: 'none' }),
      el('ellipse', { cx: -24, cy: -112, rx: 10, ry: 5, fill: '#ffffff', opacity: 0.6, transform: 'rotate(-25 -24 -112)' }),
    ].join('');
  }

  // ---------------------------------------------------- Luciorito esmagado
  // o objeto em cima, só os tênis na frente, os braços abertos e um tufo da barba
  function crushed(objectSvg) {
    const p = [];
    for (const s of [-1, 1]) {
      p.push(arm(s * 92, -16, s * 122, -22, s * 146, -16));
      p.push(el('ellipse', { cx: s * 98, cy: -16, rx: 14, ry: 11, fill: WH, ...stroke() }));
      p.push(g(
        el('circle', { cx: 0, cy: 0, r: 12, fill: SK, ...stroke() }) +
        el('path', { d: 'M 6 -8 l 8 -6 M 10 -1 l 9 -1 M 7 6 l 8 5', stroke: K, 'stroke-width': 7, 'stroke-linecap': 'round' }) +
        el('path', { d: 'M 6 -8 l 8 -6 M 10 -1 l 9 -1 M 7 6 l 8 5', stroke: SK, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
        `translate(${s * 148} -16) scale(${s} 1)`,
      ));
    }
    p.push(objectSvg);
    p.push(el('path', { d: 'M -22 -10 C -20 -24, 20 -24, 22 -10 C 18 -2, 14 4, 8 0 C 6 8, -6 8, -8 0 C -14 4, -18 -2, -22 -10 Z', fill: BR, ...stroke(3.5) }));
    p.push(el('path', { d: 'M -10 -12 q 5 5 10 0 M 2 -6 q 4 4 8 0', stroke: BRD, 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' }));
    p.push(el('rect', { x: -66, y: -22, width: 28, height: 13, fill: JE, ...stroke(3) }), el('rect', { x: 38, y: -22, width: 28, height: 13, fill: JE, ...stroke(3) }));
    p.push(shoe(-56, -2, -1, 10), shoe(56, -2, 1, -10));
    return p.join('');
  }
  // mais de 5 pratos: desaba debaixo da pilha, de língua de fora
  function pile() {
    const parts = [];
    parts.push(shoe(118, -10, 1, -25));
    parts.push(el('path', { d: 'M 70 -26 L 104 -18 L 100 -4 L 66 -10 Z', fill: JE, ...stroke() }));
    const heap = [[10, -16, -6], [80, -18, 10], [38, -40, -14], [100, -46, 22], [18, -64, 8], [70, -72, -12], [44, -98, 14], [-8, -40, 24], [88, -100, -24]];
    for (const [x, y, r] of heap) parts.push(plate(x, y, r, 54, 11));
    parts.push(hand(-10, -104));
    parts.push(g(head({ eyes: 'x', brows: 'worried', mouth: 'tongue' }), 'translate(-84 -50) rotate(-72) translate(0 215) scale(0.85)'));
    parts.push(shard(-120, -6, 20), shard(140, -16, -40), shard(-60, -120, 60, 0.8), shard(124, -60, 10, 0.9), shard(-140, -30, -10, 0.7));
    return parts.join('');
  }

  // ------------------------------------------------------- Little Richard
  // magro, cabelo preto liso até os ombros, óculos, barba curta, aparelho
  function richard(state = 'idle') {
    const HAIR = '#17161c'; const HAIRL = '#4a4958'; const BEARD = '#4a3226';
    const throwing = state === 'throw';
    const p = [];
    p.push(shoe(-22, -6, -1, 0, 0.85), shoe(22, -6, 1, 0, 0.85));
    p.push(el('path', { d: 'M -30 -128 L 30 -128 L 27 -16 L 5 -16 L 2 -86 L -2 -86 L -5 -16 L -27 -16 Z', fill: JE, ...stroke() }));
    p.push(el('path', { d: 'M 20 -118 L 18 -24', stroke: JED, 'stroke-width': 3, 'stroke-linecap': 'round' }));
    p.push(el('path', { d: 'M -36 -222 C -44 -190, -42 -156, -33 -126 L 33 -126 C 42 -156, 44 -190, 36 -222 C 14 -232, -14 -232, -36 -222 Z', fill: WH, ...stroke() }));
    p.push(el('path', { d: 'M 26 -206 C 34 -184, 34 -158, 28 -134', stroke: WHS, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }));
    const handsAt = throwing ? [[-26, -332], [26, -332]] : [[-42, -132], [42, -132]];
    for (const [hx, hy] of handsAt) {
      const s = Math.sign(hx);
      if (throwing) p.push(arm(s * 32, -214, s * 66, -270, hx, hy, SK, 12));
      else p.push(arm(s * 32, -214, s * 50, -172, hx, hy, SK, 12));
    }
    p.push(sleeve(-34, -212, -1, WH, 13, 13), sleeve(34, -212, 1, WH, 13, 13));
    // cabelo de trás, caindo até os ombros
    p.push(el('path', { d: 'M -44 -262 C -48 -320, 48 -320, 44 -262 L 48 -204 C 38 -198, 28 -202, 24 -210 L -24 -210 C -28 -202, -38 -198, -48 -204 Z', fill: HAIR, ...stroke() }));
    p.push(el('rect', { x: -9, y: -226, width: 18, height: 16, fill: SKS, ...stroke(3) }));
    p.push(el('ellipse', { cx: 0, cy: -258, rx: 33, ry: 40, fill: SK, ...stroke() }));
    // barba curta e bigode
    p.push(el('path', { d: 'M -32 -262 C -33 -230, -18 -218, 0 -218 C 18 -218, 33 -230, 32 -262 C 28 -248, 22 -242, 14 -240 L -14 -240 C -22 -242, -28 -248, -32 -262 Z', fill: BEARD, ...stroke(3) }));
    p.push(el('path', { d: 'M -15 -245 C -8 -251, 8 -251, 15 -245 C 8 -243, -8 -243, -15 -245 Z', fill: BEARD, ...stroke(2.5) }));
    // boca com aparelho
    if (throwing) {
      p.push(el('path', { d: 'M -14 -240 Q 0 -222 14 -240 Q 0 -235 -14 -240 Z', fill: '#ffffff', ...stroke(3) }));
    } else {
      p.push(el('path', { d: 'M -11 -239 Q 0 -228 11 -239 Q 0 -236 -11 -239 Z', fill: '#ffffff', ...stroke(3) }));
    }
    p.push(el('path', { d: `M -10 ${throwing ? -235 : -236} L 10 ${throwing ? -235 : -236}`, stroke: '#8c96a3', 'stroke-width': 2.5 }));
    for (const bx of [-6, 0, 6]) p.push(el('rect', { x: bx - 1.5, y: throwing ? -237 : -238, width: 3, height: 3, fill: '#c9d2db', stroke: '#6c7682', 'stroke-width': 0.8 }));
    p.push(el('path', { d: 'M -1 -262 q -5 10 3 13', stroke: SKS, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
    // olhos atrás dos óculos
    for (const s of [-1, 1]) {
      p.push(el('ellipse', { cx: s * 13, cy: -268, rx: 3.2, ry: throwing ? 3 : 4.2, fill: K }));
      p.push(el('circle', { cx: s * 13 - 1, cy: -269.5, r: 1, fill: '#ffffff' }));
    }
    p.push(el('rect', { x: -25, y: -277, width: 22, height: 17, rx: 6, fill: '#d8ecf7', opacity: 0.45 }));
    p.push(el('rect', { x: 3, y: -277, width: 22, height: 17, rx: 6, fill: '#d8ecf7', opacity: 0.45 }));
    p.push(el('path', { d: 'M -25 -271 L -33 -273 M 25 -271 L 33 -273 M -3 -270 Q 0 -273 3 -270', stroke: '#2a1f1a', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
    p.push(el('rect', { x: -25, y: -277, width: 22, height: 17, rx: 6, fill: 'none', stroke: '#2a1f1a', 'stroke-width': 3.5 }));
    p.push(el('rect', { x: 3, y: -277, width: 22, height: 17, rx: 6, fill: 'none', stroke: '#2a1f1a', 'stroke-width': 3.5 }));
    p.push(el('path', { d: 'M -20 -274 L -15 -270 M 8 -274 L 13 -270', stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    // sobrancelhas: arteiro quando joga
    p.push(el('path', {
      d: throwing ? 'M -24 -286 L -6 -282 M 6 -288 Q 16 -294 25 -289' : 'M -23 -284 Q -14 -287 -5 -284 M 5 -284 Q 14 -287 23 -284',
      stroke: HAIR, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round',
    }));
    // franja com risca no meio e mechas do lado do rosto
    p.push(el('path', { d: 'M -35 -262 C -40 -304, -18 -310, 0 -300 C 18 -310, 40 -304, 35 -262 C 30 -282, 14 -290, 2 -288 L -2 -288 C -14 -290, -30 -282, -35 -262 Z', fill: HAIR, ...stroke(3) }));
    p.push(el('path', { d: 'M -35 -270 C -38 -246, -38 -226, -44 -208 L -34 -212 C -31 -228, -31 -248, -31 -262 Z M 35 -270 C 38 -246, 38 -226, 44 -208 L 34 -212 C 31 -228, 31 -248, 31 -262 Z', fill: HAIR, ...stroke(3) }));
    p.push(el('path', { d: 'M -22 -298 C -14 -302, -6 -300, -3 -296 M 10 -299 C 18 -302, 24 -298, 26 -294', stroke: HAIRL, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
    for (const [hx, hy] of handsAt) p.push(hand(hx, hy, 10));
    return p.join('');
  }

  // ---------------------------------------------------------------- Nonna
  // states: idle (mãos juntas), susto (mãos no rosto), feliz (braços pra cima)
  function nonna(state = 'idle') {
    const DRESS = '#46465a'; const APRON = '#8c9a78'; const APROND = '#6b7a5a';
    const HAIRN = '#ebe8e3'; const HAIRS = '#b9b5ae';
    const p = [];
    p.push(el('ellipse', { cx: -16, cy: -7, rx: 15, ry: 8, fill: '#6b3f2a', ...stroke() }));
    p.push(el('ellipse', { cx: 16, cy: -7, rx: 15, ry: 8, fill: '#6b3f2a', ...stroke() }));
    p.push(el('path', { d: 'M -21 -46 L -11 -46 L -12 -12 L -20 -12 Z M 11 -46 L 21 -46 L 20 -12 L 12 -12 Z', fill: '#e6bf9c', ...stroke(3) }));
    p.push(el('path', { d: 'M -30 -150 C -44 -110, -52 -72, -56 -40 L 56 -40 C 52 -72, 44 -110, 30 -150 C 12 -158, -12 -158, -30 -150 Z', fill: DRESS, ...stroke() }));
    p.push(el('path', { d: 'M -17 -150 L 17 -150 L 19 -132 L 24 -132 L 34 -50 L -34 -50 L -24 -132 L -19 -132 Z', fill: APRON, ...stroke(3.5) }));
    p.push(el('rect', { x: -12, y: -98, width: 24, height: 18, rx: 4, fill: APROND, ...stroke(2.5) }));
    p.push(el('path', { d: 'M -24 -122 C -14 -118, 14 -118, 24 -122', stroke: APROND, 'stroke-width': 3, fill: 'none' }));
    const ARM = { idle: [[-6, -108], [6, -108]], susto: [[-34, -184], [34, -184]], feliz: [[-48, -216], [48, -216]] }[state];
    const ELB = { idle: [-42, -118], susto: [-52, -150], feliz: [-58, -176] }[state];
    for (const [hx, hy] of ARM) {
      const s = Math.sign(hx);
      p.push(arm(s * 26, -142, s * -ELB[0], ELB[1], hx, hy, DRESS, 13));
    }
    // cabeça
    p.push(el('circle', { cx: 0, cy: -186, r: 34, fill: SK, ...stroke() }));
    // cabelo branco com coque
    p.push(el('circle', { cx: 0, cy: -232, r: 16, fill: HAIRN, ...stroke() }));
    p.push(el('path', { d: 'M -6 -240 q 6 -6 12 0', stroke: HAIRS, 'stroke-width': 3, fill: 'none' }));
    p.push(el('path', { d: 'M -37 -186 C -44 -230, 44 -230, 37 -186 C 32 -204, 16 -212, 0 -211 C -16 -212, -32 -204, -37 -186 Z', fill: HAIRN, ...stroke() }));
    p.push(el('circle', { cx: -34, cy: -194, r: 9, fill: HAIRN, ...stroke(3) }), el('circle', { cx: 34, cy: -194, r: 9, fill: HAIRN, ...stroke(3) }));
    p.push(el('path', { d: 'M -18 -214 q 8 -6 16 -2 M 6 -216 q 8 -4 14 2', stroke: HAIRS, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }));
    // bochechas
    p.push(el('circle', { cx: -21, cy: -174, r: state === 'feliz' ? 7 : 6, fill: '#f59a9a', opacity: state === 'feliz' ? 0.95 : 0.7 }));
    p.push(el('circle', { cx: 21, cy: -174, r: state === 'feliz' ? 7 : 6, fill: '#f59a9a', opacity: state === 'feliz' ? 0.95 : 0.7 }));
    // olhos
    for (const s of [-1, 1]) {
      const ex = s * 13;
      if (state === 'feliz') p.push(el('path', { d: `M ${ex - 5} -187 q 5 -7 10 0`, ...stroke(3.5), fill: 'none' }));
      else if (state === 'susto') {
        p.push(el('circle', { cx: ex, cy: -189, r: 6.5, fill: '#ffffff', ...stroke(2) }));
        p.push(el('circle', { cx: ex, cy: -189, r: 2, fill: K }));
      } else p.push(el('ellipse', { cx: ex, cy: -189, rx: 2.8, ry: 3.4, fill: K }));
    }
    // óculos redondos
    p.push(el('circle', { cx: -13, cy: -189, r: 10, fill: '#ffffff', opacity: 0.25 }), el('circle', { cx: 13, cy: -189, r: 10, fill: '#ffffff', opacity: 0.25 }));
    p.push(el('path', { d: 'M -3 -190 Q 0 -193 3 -190 M -23 -190 L -32 -194 M 23 -190 L 32 -194', stroke: '#7a5a3a', 'stroke-width': 2.5, fill: 'none' }));
    p.push(el('circle', { cx: -13, cy: -189, r: 10, fill: 'none', stroke: '#7a5a3a', 'stroke-width': 3 }), el('circle', { cx: 13, cy: -189, r: 10, fill: 'none', stroke: '#7a5a3a', 'stroke-width': 3 }));
    // sobrancelhas
    const browY = state === 'susto' ? -208 : -203;
    p.push(el('path', { d: `M -20 ${browY} q 6 -4 12 0 M 8 ${browY} q 6 -4 12 0`, stroke: HAIRS, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }));
    // nariz e boca
    p.push(el('ellipse', { cx: 0, cy: -178, rx: 5, ry: 4.5, fill: '#eaa27c', ...stroke(2.5) }));
    if (state === 'susto') p.push(el('ellipse', { cx: 0, cy: -163, rx: 7, ry: 9, fill: '#7d2b2b', ...stroke(3) }));
    else if (state === 'feliz') {
      p.push(el('path', { d: 'M -12 -168 Q 0 -150 12 -168 Z', fill: '#7d2b2b', ...stroke(3) }));
      p.push(el('path', { d: 'M -6 -160 Q 0 -155 6 -160 Q 0 -163 -6 -160 Z', fill: '#e86a7a' }));
    } else p.push(el('path', { d: 'M -8 -167 Q 0 -161 8 -167', ...stroke(3), fill: 'none' }));
    p.push(el('path', { d: 'M -27 -184 l -4 2 M 27 -184 l 4 2', stroke: SKS, 'stroke-width': 2, 'stroke-linecap': 'round' }));
    for (const [hx, hy] of ARM) p.push(hand(hx, hy, 10));
    if (state === 'susto') { // tremidinhas de susto
      p.push(el('path', { d: 'M -50 -214 l -8 -6 M -54 -200 l -10 -2 M 50 -214 l 8 -6 M 54 -200 l 10 -2', ...stroke(3), fill: 'none' }));
    }
    return p.join('');
  }

  // ------------------------------------------------- mesa (toalha xadrez)
  function table() {
    return [
      '<defs><pattern id="xadrez" width="20" height="20" patternUnits="userSpaceOnUse">',
      el('rect', { width: 20, height: 20, fill: '#ffffff' }),
      el('rect', { width: 10, height: 10, fill: '#e04848' }), el('rect', { x: 10, y: 10, width: 10, height: 10, fill: '#e04848' }),
      el('rect', { x: 10, width: 10, height: 10, fill: '#f2a3a3' }), el('rect', { y: 10, width: 10, height: 10, fill: '#f2a3a3' }),
      '</pattern></defs>',
      el('rect', { x: -70, y: -104, width: 11, height: 98, fill: '#8a5a2b', ...stroke() }),
      el('rect', { x: 59, y: -104, width: 11, height: 98, fill: '#8a5a2b', ...stroke() }),
      el('rect', { x: -86, y: -134, width: 172, height: 12, rx: 4, fill: '#b98149', ...stroke() }),
      el('path', { d: 'M -88 -134 L 88 -134 L 84 -92 C 64 -86, 44 -98, 22 -92 C 0 -86, -22 -98, -44 -92 C -64 -86, -76 -96, -84 -92 Z', fill: 'url(#xadrez)', ...stroke() }),
    ].join('');
  }
  const TABLE_TOP = -134;

  // --------------------------------------------- cenário (unidades do jogo)
  // sala da casa do Luciorito, enfeitada pra confra
  function background(W, H, FLOOR) {
    const o = [];
    const line = (w = 1.2) => ({ stroke: '#5a4646', 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    o.push('<defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#dff3ff"/></linearGradient></defs>');
    o.push(el('rect', { x: 0, y: 0, width: W, height: FLOOR, fill: '#fbefd9' }));
    for (let x = 0; x < W; x += 24) o.push(el('rect', { x, y: 0, width: 12, height: FLOOR, fill: '#f6e6c9' }));
    // lambri
    o.push(el('rect', { x: 0, y: FLOOR - 34, width: W, height: 34, fill: '#e9c79a' }));
    for (let x = 6; x < W; x += 48) o.push(el('rect', { x, y: FLOOR - 28, width: 40, height: 22, rx: 2, fill: 'none', stroke: '#d3ab79', 'stroke-width': 1 }));
    o.push(el('rect', { x: 0, y: FLOOR - 36, width: W, height: 3, fill: '#c89a62' }));
    // decoração da parede presa ao chão (numa tela mais alta, sobra parede livre em cima)
    o.push(`<g transform="translate(0 ${FLOOR - 134})">`);
    // janelão com a piscina
    o.push(el('rect', { x: 148, y: 36, width: 90, height: 56, rx: 2, fill: 'url(#ceu)', ...line(1.6) }));
    o.push(el('path', { d: 'M 149 70 C 160 62, 172 66, 180 60 C 190 54, 204 62, 214 58 C 222 55, 230 60, 237 58 L 237 74 L 149 74 Z', fill: '#79b867' }));
    o.push(el('circle', { cx: 166, cy: 58, r: 8, fill: '#5ea24f' }), el('circle', { cx: 176, cy: 54, r: 6, fill: '#6fb35d' }), el('circle', { cx: 222, cy: 56, r: 7, fill: '#5ea24f' }));
    o.push(el('rect', { x: 149, y: 74, width: 88, height: 17, fill: '#5cc0ea' }));
    o.push(el('path', { d: 'M 156 80 q 4 -2 8 0 q 4 2 8 0 M 188 84 q 4 -2 8 0 q 4 2 8 0 M 214 79 q 4 -2 8 0', stroke: '#c8f0ff', 'stroke-width': 1.2, fill: 'none' }));
    o.push(el('path', { d: 'M 193 36 L 193 92 M 148 64 L 238 64', stroke: '#ffffff', 'stroke-width': 3 }));
    o.push(el('rect', { x: 148, y: 36, width: 90, height: 56, rx: 2, fill: 'none', ...line(1.6) }));
    o.push(el('rect', { x: 144, y: 92, width: 98, height: 4, rx: 1, fill: '#ffffff', ...line(1.2) }));
    // quadro do monstrinho
    o.push(el('rect', { x: 92, y: 40, width: 30, height: 26, rx: 1, fill: '#b98149', ...line(1.4) }));
    o.push(el('rect', { x: 96, y: 44, width: 22, height: 18, fill: '#fff6e0' }));
    o.push(el('ellipse', { cx: 107, cy: 53, rx: 7, ry: 6, fill: '#c6a3f7', ...line(0.8) }));
    o.push(el('path', { d: 'M 101 54 C 101 60, 113 60, 113 54 Z', fill: '#cf5f1f' }));
    o.push(el('circle', { cx: 105, cy: 51, r: 1, fill: '#1b1520' }), el('circle', { cx: 109, cy: 51, r: 1, fill: '#1b1520' }));
    // pôster do Iron Maiden
    o.push(el('rect', { x: 262, y: 36, width: 30, height: 40, rx: 1, fill: '#1d1a2e', ...line(1.4) }));
    o.push(el('text', { x: 277, y: 45, 'text-anchor': 'middle', 'font-family': 'Impact, Arial Black, sans-serif', 'font-size': 6.5, fill: '#e2452f' }, 'IRON'));
    o.push(el('text', { x: 277, y: 52, 'text-anchor': 'middle', 'font-family': 'Impact, Arial Black, sans-serif', 'font-size': 6.5, fill: '#e2452f' }, 'MAIDEN'));
    o.push(el('path', { d: 'M 270 62 C 270 54, 284 54, 284 62 L 282 66 L 272 66 Z', fill: '#ece7da', ...line(0.8) }));
    o.push(el('circle', { cx: 274.5, cy: 61, r: 1.8, fill: '#1b1520' }), el('circle', { cx: 279.5, cy: 61, r: 1.8, fill: '#1b1520' }));
    o.push(el('path', { d: 'M 272 70 L 282 70 M 274 68 L 274 71 M 277 68 L 277 71 M 280 68 L 280 71', stroke: '#ece7da', 'stroke-width': 1 }));
    // balões
    for (const [x, y, c] of [[36, 46, '#e8494f'], [48, 40, '#f4c430'], [334, 44, '#4a8fe0'], [346, 50, '#a66ee0']]) {
      o.push(el('path', { d: `M ${x} ${y + 9} q 3 10 -2 20 q -4 8 0 14`, stroke: '#8a7f8c', 'stroke-width': 0.8, fill: 'none' }));
      o.push(el('ellipse', { cx: x, cy: y, rx: 7, ry: 9, fill: c, ...line(1.2) }));
      o.push(el('ellipse', { cx: x - 2.5, cy: y - 3.5, rx: 2, ry: 3, fill: '#ffffff', opacity: 0.6 }));
      o.push(el('path', { d: `M ${x - 1.5} ${y + 9} l 3 0 l -1.5 2 Z`, fill: c, ...line(0.8) }));
    }
    o.push('</g>');
    // bandeirinhas
    const cols = ['#e8494f', '#f4c430', '#4caf63', '#4a8fe0', '#a66ee0', '#ff8a3d'];
    const sag = (x) => 20 + Math.sin((x / W) * Math.PI * 2) * 2 + Math.sin((x / W) * Math.PI) * 4;
    let d = 'M 0 20';
    for (let x = 4; x <= W; x += 4) d += ` L ${x} ${f(sag(x))}`;
    o.push(el('path', { d, stroke: '#5a4646', 'stroke-width': 1, fill: 'none' }));
    let i = 0;
    for (let x = 8; x < W - 4; x += 14) {
      if (x > 156 && x < 230) continue; // espaço da faixa
      const y = sag(x);
      o.push(el('path', { d: `M ${x - 5} ${f(y)} L ${x + 5} ${f(y + 0.4)} L ${x} ${f(y + 10)} Z`, fill: cols[i++ % cols.length], ...line(0.9) }));
    }
    // faixa CONFRA 2026
    o.push(el('rect', { x: 159, y: 19, width: 68, height: 15, rx: 2, fill: '#ffffff', ...line(1.3) }));
    o.push(el('rect', { x: 161.5, y: 21.5, width: 63, height: 10, fill: 'none', stroke: '#e8494f', 'stroke-width': 0.8 }));
    // textLength força a largura: a fonte muda de um sistema pro outro e não pode vazar da faixa
    o.push(el('text', { x: 193, y: 29.6, 'text-anchor': 'middle', textLength: 54, lengthAdjust: 'spacingAndGlyphs', 'font-family': 'Arial Black, Arial, sans-serif', 'font-size': 7, 'font-weight': 900, fill: '#2b2430' }, 'CONFRA 2026'));
    // rodapé e piso de tábuas
    o.push(el('rect', { x: 0, y: FLOOR, width: W, height: H - FLOOR, fill: '#c98a4b' }));
    o.push(el('rect', { x: 0, y: FLOOR - 3, width: W, height: 3, fill: '#8a5a2b' }));
    for (const [y, off] of [[FLOOR + 3.5, 0], [FLOOR + 7, 20]]) {
      o.push(el('path', { d: `M 0 ${y} L ${W} ${y}`, stroke: '#a8703b', 'stroke-width': 0.8 }));
      for (let x = off; x < W; x += 40) o.push(el('path', { d: `M ${x} ${y - 3.5} L ${x} ${y}`, stroke: '#a8703b', 'stroke-width': 0.8 }));
    }
    o.push(el('path', { d: `M 0 ${FLOOR + 0.6} L ${W} ${FLOOR + 0.6}`, stroke: '#dba062', 'stroke-width': 0.8 }));
    return o.join('');
  }

  // caixas de enquadramento (viewBox) de cada arte, em unidades do SVG
  const BOX = {
    lucio: [-115, -312, 230, 322],
    plate: [-66, -15, 132, 36],
    plateFace: [-46, -46, 92, 92],
    cooler: [-108, -184, 216, 180],
    bigorna: [-162, -132, 262, 128],
    jarro: [-126, -282, 252, 278],
    crushed: [-170, -290, 340, 298],
    pile: [-170, -190, 340, 198],
    richard: [-72, -350, 144, 360],
    nonna: [-66, -256, 132, 266],
    monstrinho: [-80, -142, 160, 144],
    table: [-92, -138, 184, 140],
  };
  // altura do topo de cada objeto (para as estrelinhas/onomatopeia)
  const TOP = { cooler: -184, bigorna: -132, jarro: -282, pile: -130 };

  const API = {
    COLORS: { K, SK, BR, BRD, WH, JE, PL, PLR, DROP },
    el, g, stroke, f,
    FACES, SQUASH, BOX, TOP, TABLE_TOP, OBJECTS,
    head, plate, plateFace, shard, stars, drop, shakeLines,
    lucioParts, lucioFull, crushed, pile, richard, nonna, monstrinho, table, background,
  };
  root.CARTOON = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
