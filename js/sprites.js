/*
 * Fuga de Little Richard — pixel art
 * Cada sprite é uma lista de linhas; cada caractere é um pixel da paleta PAL
 * ('.' = transparente). buildSprite() transforma a matriz em um <canvas>.
 */
(function (root) {
  'use strict';

  const PAL = {
    K: '#1b1520', // contorno
    S: '#f1c29b', s: '#d39a73', I: '#ffe4cc', // pele / sombra / brilho da careca
    H: '#17161c', // cabelo preto (Richard)
    W: '#f7f7f3', w: '#c9ccd3', // camiseta branca / sombra
    B: '#4467aa', b: '#2c4677', // jeans
    N: '#2a262e', // tênis
    G: '#3a2a20', E: '#d8ecf7', // armação dos óculos / lente
    D: '#3d2b22', // barba curta (Richard)
    A: '#c9d2db', // aparelho
    M: '#7d2b2b', // boca
    R: '#cf5f1f', r: '#8e3a12', O: '#e98a3c', // barba ruiva (Luciorito / monstrinho)
    Y: '#e2dfda', y: '#a9a6a2', // cabelo da Nonna
    U: '#46465a', P: '#7f8c6d', p: '#5c6950', // blusa / avental
    V: '#c6a3f7', v: '#9b74d4', X: '#3b3157', // monstrinho
    L: '#f3eed6', l: '#9fb07a', // prato (centro creme, borda verde)
    C: '#232227', c: '#4a4952', // cadeira preta
    T: '#b98149', t: '#7d522a', // madeira
    F: '#3f9a46', f: '#2a6c33', // planta
    Q: '#bb5a3b', q: '#8a3f2a', // vaso de barro
    Z: '#d23a3a', z: '#e9e9e9', // cooler
    J: '#3a78c9', j: '#f0d04a', // chinelo
    '@': '#ff2a2a', // olho vermelho de ódio (modo hardcore)
  };

  // ---------------------------------------------------------------- Richard
  const R_HEAD = [
    '......KKKKKK......',
    '....KKHHHHHHKK....',
    '...KHHHHHHHHHHK...',
    '...KHHHHHHHHHHHK..',
    '...KHHHHHHSSSSHK..',
    '...KHHHHHSSSSSSK..',
    '...KHHHHGGGGGGGK..',
    '...KHHHHGEKGEKGK..',
    '...KHHHHSSSSDDDSK.',
    '...KHHHHDSSDAADK..',
    '...KHHHHDDDDDDDK..',
    '...KHHHHKDDDDK....',
    '...KHHHHKSSK......',
  ];
  const R_TORSO_A = [ // braço da frente esticado
    '...KHHHHWWWWWWK...',
    '....KHHWWWWWWWWK..',
    '....KHKWWWWWWWSSK.',
    '...KSKWWWWWWWKKK..',
    '....KKWWWWWWWK....',
    '.....KwwwwwwK.....',
    '.....KBBBBBBK.....',
  ];
  const R_TORSO_B = [ // braços junto ao corpo
    '...KHHHHWWWWWWK...',
    '....KHHWWWWWWWK...',
    '....KHKWWWWWWWK...',
    '.....KWWWWWWWK....',
    '....KKWWWWWWWK....',
    '.....KwwwwwwK.....',
    '.....KBBBBBBK.....',
  ];
  const R_LEGS_A = [
    '.....KBBBBBBBK....',
    '....KBBBKKBBBK....',
    '....KBBK..KBBK....',
    '...KBBK....KBBK...',
    '...KbbK.....KbbK..',
    '..KbbK......KbbK..',
    '.KNNNK......KNNNK.',
    '.KKKK.......KKKKK.',
  ];
  const R_LEGS_B = [
    '.....KBBBBBBK.....',
    '.....KBBBBBBK.....',
    '......KBBBBK......',
    '......KBBBBK......',
    '......KbbbbK......',
    '......KbbbbK......',
    '......KNNNNNK.....',
    '......KKKKKKK.....',
  ];
  const R_LEGS_JUMP = [
    '.....KBBBBBBBK....',
    '.....KBBBBKBBK....',
    '....KBBBK.KBBK....',
    '...KbbbK..KbbK....',
    '..KNNNK...KNNNK...',
    '..KKKK....KKKKK...',
  ];
  const R_DUCK_TOP = [
    '...........KKKKKKK......',
    '.........KKHHHHHHHKK....',
    '...KKKKKKHHHHHHHHHHHK...',
    '.KKHHHHHHHHHHHHHHSSSK...',
    'KHHHHHHHHHHHHHGGGGGGGK..',
    '.KKKKHHHHHHHHHGEKGEKGSK.',
    '.....KWWHHHHHHSSSSDDDSK.',
    '....KWWWWWHHHHDSSDAADK..',
    '...KWWWWWWWWKKDDDDDDK...',
    '..KWWWWWWWWWWWKSSKK.....',
    '..KwwwwwwwwwWWSSK.......',
    '..KBBBBBBBBKKKK.........',
    '..KBBBBBBBBBBK..........',
  ];
  const R_DUCK_LEGS_A = [
    '.KBBBBK..KBBBK..........',
    '.KbbbK....KbbbK.........',
    'KbbbK......KbbK.........',
    'KNNNK......KNNNK........',
    'KKKKK......KKKKK........',
  ];
  const R_DUCK_LEGS_B = [
    '..KBBBBKKBBK............',
    '...KbbbK.KbbK...........',
    '...KbbK..KbbK...........',
    '..KNNNK.KNNNK...........',
    '..KKKKK.KKKKK...........',
  ];
  // Pose da foto: braços para cima (com o prato no intro / rendido no game over)
  const R_POSE = [].concat(
    ['KSK' + '.'.repeat(15) + 'KSK', 'KSK' + '.'.repeat(15) + 'KSK'],
    R_HEAD.map((row, i) => {
      const arm = i < 10 ? 'KSK' : 'KWK';
      return arm + row.slice(2, 17) + arm;
    }),
    [
      'KWWWWHHHHWWWWWWWWWWWK',
      '.KKKKKKHHWWWWWWKKKKK.',
      '......KWWWWWWWK......',
      '......KWWWWWWWK......',
      '......KwwwwwwwK......',
      '......KBBBBBBBK......',
      '......KBBBBBBBK......',
      '.....KBBBKKKBBBK.....',
      '.....KBBK...KBBK.....',
      '....KBBK.....KBBK....',
      '....KbbK.....KbbK....',
      '....KbbK.....KbbK....',
      '...KNNNK.....KNNNNK..',
      '...KKKKK.....KKKKKK..',
    ]
  );

  // -------------------------------------------------------------- Luciorito
  const L_TOP = [
    '.......KKKKKK.......',
    '.....KKSSSSSSKK.....',
    '....KSSSSSSIISSK....',
    '...KSSSSSSSSSISSK...',
    '...KSSSSSSSSSSSSK...',
    '..KsSSSSSSSrrSSrrK..',
    '..KsSSSSSSSKSSSKSK..',
    '..KsSSSSSSSSSSSSSSK.',
    '..KRRSSSSSSSSSSRRK..',
    '..KRRRSSSRRRRRSRRK..',
    '..KRRRRRRRKKKRRRRK..',
    '..KRRRRrRRRRRRRrRK..',
    '..KRRrRRRRRrRRRRRK..',
    '...KRRRRrRRRRRrRK...',
    '..KWKRRRRRRRRRRKWK..',
    '.KWWWKRRrRRRRrRKWWK.',
    '.KWWWWKRRRRRRRKWWWK.',
    '.KWWWWWKRRrRRKWWWWK.',
    'KSKWWWWWKRRRKWWWWKSK',
    'KSKWWWWWWKRKWWWWWKSK',
    '.KKKWWWWWWWWWWWWKKK.',
    '...KwwwwwwwwwwwwK...',
    '...KbbbbbbbbbbbbK...',
    '...KBBBBBBBBBBBBK...',
  ];
  const L_LEGS_A = [
    '...KBBBBBKKBBBBBK...',
    '..KBBBBK...KBBBBK...',
    '..KBBBK.....KBBBK...',
    '.KbbbK.......KbbbK..',
    'KNNNNK.......KNNNNK.',
    'KKKKKK.......KKKKKK.',
  ];
  const L_LEGS_B = [
    '....KBBBBBBBBBBK....',
    '.....KBBBBBBBBK.....',
    '......KBBBBBBK......',
    '......KbbbbbbK......',
    '......KNNNNNNNK.....',
    '......KKKKKKKKK.....',
  ];
  const L_SHOUT = { // boca aberta gritando "RICHARD!"
    10: '..KRRRRRRKMMMKRRRK..',
    11: '..KRRRRrRKMMKRRrRK..',
  };

  // ------------------------------------------------------------------ Nonna
  const N_TOP = [
    '......KKKK........',
    '.....KYYYYK.......',
    '....KKYYYYKK......',
    '...KYYYYYYYYK.....',
    '..KYYYYYYYYYYK....',
    '..KYYYYYSSSSSYK...',
    '..KYYYYSSSSSSSK...',
    '..KYYYSSSKSSSKSK..',
    '..KYYsSSSSSSSSSSK.',
    '...KYSSSSSSMMSSK..',
    '....KsSSSSSSSSK...',
    '.....KKsSSSSKK....',
    '....KUUKSSKUUK....',
    '...KUUUPPPPPUUK...',
    '..KUUUPPPPPPPUUK..',
    '..KUUKPPPPPPPKSSK.',
    '..KSSKPPPPPPPPKK..',
    '..KKKKPPpPPPPPK...',
    '....KPPPPPPPPPK...',
    '....KPPPpPPPPPK...',
    '....KpppppppppK...',
    '....KUUUUUUUUUK...',
  ];
  const N_LEGS_A = [
    '....KUUKKKKUUUK...',
    '...KssK....KssK...',
    '..KNNNK....KNNNK..',
    '..KKKKK....KKKKK..',
  ];
  const N_LEGS_B = [
    '.....KUUUUUUUK....',
    '......KssssK......',
    '......KNNNNNK.....',
    '......KKKKKKK.....',
  ];
  const N_SHOCK = { // mãos no rosto, como na foto
    8: '.KSKsSSSSSSSSSKSK.',
    9: '.KSKSSSSSSMMSSKSK.',
    10: '.KSKKsSSSSMMSKKSK.',
    11: '..KUKKKsSSSSKKUK..',
    12: '..KUUKUKSSKUKUUK..',
    15: '...KUKPPPPPPPKUK..',
    16: '...KKKPPPPPPPKKK..',
  };

  // ------------------------------------------------- Monstrinho (easter egg)
  const MONSTER = [
    '....KKK.......KKK.....',
    '...KVVVKK...KKVVVK....',
    '.KKVVVVVVKKKVVVVVVKK..',
    'KVKVVVVVVVVVVVVVVVKVK.',
    'KVKVVVVVVVVVVVVVVVKVK.',
    'KVKVVVVKVVVVVKVVVVKVK.',
    '.KKvVVVVVVVVVVVVVvKK..',
    '..KvVVVOOOOOOOVVVvK...',
    '..KOVVVOOVVVOOVVVOK...',
    '..KOOVVVOOOOOVVVOOK...',
    '..KOOOOOOOOOOOOOOOK...',
    '..KOOrOOOrOOOOrOOOK...',
    '..KROOOrOOOOrOOOOOK...',
    '..KOrOOOOrOOOOOrOOK...',
    '..KOOKOOKOOOKOOKOOK...',
    '...KXXXXXXXXXXXXXK....',
    '..KXXKXXXXXXXXXKXXK...',
    '..KXXK.........KXXK...',
    '..KXXK.........KXXK...',
    '...KK...........KK....',
  ];

  // ------------------------------------------------------------- Pratos etc.
  const PLATE_FACE = [
    '....KKKK....',
    '..KKllllKK..',
    '.KllLLLLllK.',
    '.KlLLLLLLlK.',
    'KlLLLLLLLLlK',
    'KlLLLlLLLLlK',
    'KlLLLLLLlLlK',
    'KlLLLLLLLLlK',
    '.KlLLLLLLlK.',
    '.KllLLLLllK.',
    '..KKllllKK..',
    '....KKKK....',
  ];
  const PLATE_EDGE = [
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKllllllKK.',
    '...KKKKKK...',
  ];
  const PLATE_BIG = [
    '...KKKKKKKKKKKKKKKKKK...',
    '.KKllllllllllllllllllKK.',
    'KllLLLLLLLLLLLLLLLLLLllK',
    '.KKllllllllllllllllllKK.',
    '...KKKKKKKKKKKKKKKKKK...',
  ];
  const CHINELO = [
    '..KKK.....',
    '.KJJJK....',
    'KKJKKKKKK.',
    'KjjjjjjjjK',
    '.KKKKKKKK.',
  ];
  const COLHER = [
    '..........KKK.',
    'KKKKKKKKKKTTTK',
    'KTTTTTTTTTTTTK',
    'KKKKKKKKKKTTTK',
    '..........KKK.',
  ];

  // -------------------------------------------------------------- Obstáculos
  const CADEIRA = [
    'KK..........',
    'KcK.........',
    'KCK.........',
    'KCK.........',
    'KCK.........',
    'KcK.........',
    'KCK.........',
    'KCK.........',
    'KCK.........',
    'KCKKKKKKKKK.',
    'KcccccccccK.',
    'KKKKKKKKKKK.',
    'KCK.....KCK.',
    'KCK.....KCK.',
    'KCK.....KCK.',
    'KCK.....KCK.',
    'KcK.....KcK.',
    'KCK.....KCK.',
    'KCK.....KCK.',
    'KKK.....KKK.',
  ];
  const BANQUETA = [
    '.KKKKKKKK.',
    'KTTTTTTTTK',
    'KttttttttK',
    '.KKKKKKKK.',
    '..KC..CK..',
    '..KC..CK..',
    '..KC..CK..',
    '..KC..CK..',
    '..KC..CK..',
    '..KC..CK..',
    '..KCKKCK..',
    '..KCcCCK..',
    '..KCKKCK..',
    '.KC....CK.',
    '.KC....CK.',
    '.KC....CK.',
    '.KC....CK.',
    '.KC....CK.',
    '.KC....CK.',
    '.KC....CK.',
    'KKK....KKK',
  ];
  const VASO = [
    '....K..K.K....',
    '...KFK.KFK.K..',
    '..KFFK.KFKKFK.',
    '.KFFFKKFFKFFK.',
    'KFFfFKFFfKFK..',
    '.KFFfFFFFfFK..',
    '..KFFfFFFFK...',
    '...KKFfFKK....',
    '..KKKKKKKKKK..',
    '..KQQQQQQQQK..',
    '...KQQQQQQK...',
    '...KQqQQQQK...',
    '...KQQQQQQK...',
    '...KQQQQQqK...',
    '...KQQQQQQK...',
    '....KKKKKK....',
  ];
  const COOLER = [
    '.KKKKKKKKKKKKKKKK.',
    'KzzzzzzzzzzzzzzzzK',
    'KKKKKKKKKKKKKKKKKK',
    'KZZZZZZZZZZZZZZZZK',
    'KZZZZZKKKKKKZZZZZK',
    'KZZZZZZZZZZZZZZZZK',
    'KZZzzzzzzzzzzzzZZK',
    'KZZZZZZZZZZZZZZZZK',
    'KZZZZZZZZZZZZZZZZK',
    'KKKKKKKKKKKKKKKKKK',
  ];
  const PILHA = [
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKKKKKKKKK.',
    'KllLLLLLLllK',
    '.KKKKKKKKKK.',
  ];

  // ---------------------------------------------------------------- helpers
  function patch(rows, overrides) {
    return rows.map((row, i) => (overrides[i] !== undefined ? overrides[i] : row));
  }

  const DEFS = {
    richardCorre1: { rows: [].concat(R_HEAD, R_TORSO_A, R_LEGS_A), label: 'Little Richard — corrida 1' },
    richardCorre2: { rows: [].concat(R_HEAD, R_TORSO_B, R_LEGS_B), label: 'Little Richard — corrida 2' },
    richardPulo: { rows: [].concat(R_HEAD, R_TORSO_A, R_LEGS_JUMP), label: 'Little Richard — pulo' },
    richardAbaixa1: { rows: [].concat(R_DUCK_TOP, R_DUCK_LEGS_A), label: 'Little Richard — abaixado 1' },
    richardAbaixa2: { rows: [].concat(R_DUCK_TOP, R_DUCK_LEGS_B), label: 'Little Richard — abaixado 2' },
    richardPose: { rows: R_POSE, label: 'Little Richard — braços pra cima' },
    lucioCorre1: { rows: [].concat(L_TOP, L_LEGS_A), label: 'Luciorito — corrida 1' },
    lucioCorre2: { rows: [].concat(L_TOP, L_LEGS_B), label: 'Luciorito — corrida 2' },
    lucioGrita: { rows: patch([].concat(L_TOP, L_LEGS_B), L_SHOUT), label: 'Luciorito — gritando' },
    lucioGritaCorre: { rows: patch([].concat(L_TOP, L_LEGS_A), L_SHOUT), label: 'Luciorito — gritando correndo' },
    nonnaCorre1: { rows: [].concat(N_TOP, N_LEGS_A), label: 'Nonna — corrida 1' },
    nonnaCorre2: { rows: [].concat(N_TOP, N_LEGS_B), label: 'Nonna — corrida 2' },
    nonnaChoque: { rows: patch([].concat(N_TOP, N_LEGS_B), N_SHOCK), label: 'Nonna — MAMMA MIA!' },
    monstrinho: { rows: MONSTER, label: 'Monstrinho Luciorito (bônus)' },
    pratoFrente: { rows: PLATE_FACE, label: 'Prato da Nonna' },
    pratoBorda: { rows: PLATE_EDGE, label: 'Prato voando' },
    pratoGrande: { rows: PLATE_BIG, label: 'Prato da Nonna (intro)' },
    chinelo: { rows: CHINELO, label: 'Chinelo' },
    colher: { rows: COLHER, label: 'Colher de pau' },
    cadeira: { rows: CADEIRA, label: 'Cadeira' },
    banqueta: { rows: BANQUETA, label: 'Banqueta do bar' },
    vaso: { rows: VASO, label: 'Vaso de planta' },
    cooler: { rows: COOLER, label: 'Cooler da cerveja' },
    pilhaPratos: { rows: PILHA, label: 'Pilha de pratos' },
  };

  // Modo hardcore: variantes "Odio" da Nonna e do Luciorito com os olhos vermelhos.
  // EYES guarda onde ficam os olhos (coluna, linha) para o brilho desenhado no jogo.
  const EYES = {
    nonna: [[9, 7], [13, 7]],
    lucio: [[11, 6], [15, 6]],
  };
  for (const name of Object.keys(DEFS)) {
    const who = name.startsWith('nonna') ? 'nonna' : name.startsWith('lucio') ? 'lucio' : null;
    if (!who) continue;
    const rows = DEFS[name].rows.map((row) => row.split(''));
    for (const [cx, cy] of EYES[who]) rows[cy][cx] = '@';
    DEFS[`${name}Odio`] = { rows: rows.map((r) => r.join('')), label: `${DEFS[name].label} (hardcore)`, eyes: EYES[who] };
  }

  function buildSprite(rows, name) {
    const w = Math.max(...rows.map((r) => r.length));
    const h = rows.length;
    rows.forEach((r, i) => {
      if (r.length !== w && typeof console !== 'undefined') {
        console.warn(`sprite ${name}: linha ${i} tem ${r.length} px (esperado ${w})`);
      }
    });
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const col = PAL[rows[y][x]];
        if (col) {
          c.fillStyle = col;
          c.fillRect(x, y, 1, 1);
        }
      }
    }
    return cv;
  }

  root.SPRITE_PAL = PAL;
  root.SPRITE_DEFS = DEFS;
  if (typeof document !== 'undefined') {
    const out = {};
    for (const [name, def] of Object.entries(DEFS)) out[name] = buildSprite(def.rows, name);
    root.SPRITES = out;
  }
})(typeof window !== 'undefined' ? window : globalThis);
