#!/usr/bin/env node
/*
 * Gera a prévia das artes cartunescas do modo PRATOS (SVG + index.html).
 * Uso: node arte/luciorito-cartoon/gerar.js
 * Os desenhos ficam em js/cartoon-art.js, o mesmo arquivo que o jogo usa.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../../js/cartoon-art.js');

const OUT = __dirname;
const { el } = A;

function frame(inner, box = [-170, -390, 340, 410]) {
  const [x, y, w, h] = box;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff"/>
${el('ellipse', { cx: 0, cy: 2, rx: 120, ry: 10, fill: '#ececec' })}
${inner}
</svg>
`;
}

const groups = { lucio: [], elenco: [], cenario: [] };
const add = (grp, file, label, svg) => groups[grp].push({ file, label, svg });

// Luciorito: 0..5 pratos (na prévia as gotas ficam paradas; no jogo elas são animadas)
const LABELS = ['Sem carga', 'Carregando 1 prato', 'Carregando 2 pratos', 'Carregando 3 pratos', 'Carregando 4 pratos', 'Carregando 5 pratos'];
for (let n = 0; n <= 5; n++) {
  const L = A.lucioFull(n);
  let extra = '';
  if (n >= 3) extra += A.drop(-62, -236 + L.c, 1, -20);
  if (n >= 4) extra += A.drop(64, -250 + L.c, 1.1, 20) + A.drop(-74, -206 + L.c, 0.9, -30) + A.shakeLines(L.c);
  if (n >= 5) extra += A.drop(80, -214 + L.c, 1, 35) + A.drop(-88, -250 + L.c, 1.2, -40) + A.drop(70, -180 + L.c, 0.8, 25);
  add('lucio', `${n}-pratos.svg`, LABELS[n], frame(L.svg + extra));
}
add('lucio', '6-mais-de-5-pratos.svg', 'Mais de 5 pratos', frame(A.pile() + A.stars(-110, -100, 3, 30)));
add('lucio', '7-esmagado-cooler.svg', 'Esmagado pelo cooler', frame(A.crushed(A.OBJECTS.cooler()) + A.stars(0, -206, 3, 46)));
add('lucio', '8-esmagado-bigorna.svg', 'Esmagado pela bigorna', frame(A.crushed(A.OBJECTS.bigorna()) + A.stars(0, -154, 3, 46)));
add('lucio', '9-esmagado-jarro.svg', 'Esmagado pelo jarro de plantas', frame(A.crushed(A.OBJECTS.jarro()) + A.stars(0, -300, 3, 46)));

// elenco
add('elenco', 'richard-parado.svg', 'Little Richard', frame(A.richard('idle')));
add('elenco', 'richard-joga.svg', 'Little Richard jogando', frame(A.richard('throw') + A.plate(0, -356)));
add('elenco', 'nonna-parada.svg', 'Nonna', frame(A.nonna('idle')));
add('elenco', 'nonna-susto.svg', 'Nonna assustada', frame(A.nonna('susto')));
add('elenco', 'nonna-feliz.svg', 'Nonna feliz', frame(A.nonna('feliz')));
add('elenco', 'monstrinho.svg', 'Monstrinho (vida extra)', frame(A.monstrinho()));
add('elenco', 'mesa.svg', 'Mesa da Nonna', frame(A.table() + [0, 1, 2].map((i) => A.plate(-38, A.TABLE_TOP - 17 - i * 17)).join('')));

// cenário (unidades do jogo: 384 × 144)
const bg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 144" width="1152" height="432">${A.background(384, 144, 134)}</svg>\n`;
add('cenario', 'cenario.svg', 'Sala da casa do Luciorito (fundo do modo PRATOS)', bg);

// limpa SVGs antigos que não existem mais
const keep = new Set(Object.values(groups).flat().map((s) => s.file));
for (const file of fs.readdirSync(OUT)) if (file.endsWith('.svg') && !keep.has(file)) fs.unlinkSync(path.join(OUT, file));
for (const s of Object.values(groups).flat()) fs.writeFileSync(path.join(OUT, s.file), s.svg);

const cards = (list, wide) => list.map((s) => `    <figure${wide ? ' class="wide"' : ''}><img src="${s.file}" alt="${s.label}"><figcaption>${s.label}</figcaption></figure>`).join('\n');
fs.writeFileSync(path.join(OUT, 'index.html'), `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Artes cartunescas — modo PRATOS</title>
  <style>
    body { margin: 0; padding: 24px; background: #ffffff; font-family: system-ui, sans-serif; color: #333; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    h2 { font-size: 15px; margin: 28px 0 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 28px 32px; max-width: 760px; }
    figure { margin: 0; }
    figure.wide { grid-column: 1 / -1; }
    img { width: 100%; border: 1px solid #ddd; display: block; }
    figcaption { font-size: 13px; margin-top: 8px; }
  </style>
</head>
<body>
  <h1>Artes cartunescas — modo PRATOS</h1>
  <p>Geradas por <code>gerar.js</code> a partir de <code>js/cartoon-art.js</code> (o mesmo código que o jogo usa).</p>
  <h2>Luciorito</h2>
  <div class="grid">
${cards(groups.lucio)}
  </div>
  <h2>Elenco</h2>
  <div class="grid">
${cards(groups.elenco)}
  </div>
  <h2>Cenário</h2>
  <div class="grid">
${cards(groups.cenario, true)}
  </div>
</body>
</html>
`);
console.log(`ok: ${keep.size} imagens em ${OUT}`);
