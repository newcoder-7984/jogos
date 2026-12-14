// Bicudos Bravos — núcleo: física, materiais, personagens, ilhas e fases. Sem DOM (dá para testar no Node).
(function (G) {
  const M = G.Matter;
  const H = 900, CHAO = 820;
  const STEP = 1000 / 60;
  const GRAV = 0.001 * STEP * STEP;          // gravidade da Terra em px por passo²
  const SLING = { x: 240, y: 640 };
  const PUXAO_MAX = 160, VEL_MAX = 22;

  const MATERIAIS = {
    madeira: { nome: 'Madeira', hp: 70, dens: 0.0012 },
    gelo:    { nome: 'Gelo',    hp: 50, dens: 0.001 },
    pedra:   { nome: 'Pedra',   hp: 170, dens: 0.0028 },
    parede:  { nome: 'Parede',  hp: 120, dens: 0.002 },
    ovo:     { nome: 'Ovo',     hp: 60, dens: 0.0012 },
    concha:  { nome: 'Concha',  hp: 110, dens: 0.0018 },
    vidro:   { nome: 'Vidro',   hp: 80, dens: 0.0016 },
    tijolo:  { nome: 'Tijolo',  hp: 140, dens: 0.0024 },
    arvore:  { nome: 'Árvore',  hp: 120, dens: 0.0014 },
    cristal: { nome: 'Cristal', hp: 200, dens: 0.0018 },
    metal:   { nome: 'Metal',   hp: 260, dens: 0.004 },
    osso:    { nome: 'Osso',    hp: 150, dens: 0.0016 },
    tnt:     { nome: 'Explosivo', hp: 12, dens: 0.0012 },
  };

  // Personagens criados a partir dos desenhos do Bernardo.
  const PERSONAGENS = {
    lasca:   { nome: 'Lasca',   alvo: 'madeira', r: 30, dens: 0.004, peso: 1.0 },
    gelinho: { nome: 'Gelinho', alvo: 'gelo',    r: 26, dens: 0.004, peso: 0.8 },
    rocha:   { nome: 'Rocha',   alvo: 'pedra',   r: 42, dens: 0.010, peso: 1.6 },
    elequitero: { nome: 'Elequitero', alvo: 'parede', r: 34, dens: 0.006, peso: 1.2 }, // substituiu o Ovão
    faisca:  { nome: 'Faísca',  alvo: 'metal',   r: 26, dens: 0.010, peso: 1.3 },
    furao:   { nome: 'Furão',   alvo: 'cristal', r: 32, dens: 0.007, peso: 1.2 },
    roiroi:  { nome: 'Destrói Osso', alvo: 'osso',    r: 32, dens: 0.007, peso: 1.3 },  // criado pelo Bernardo depois
    queimada: { nome: 'Queimada', alvo: 'concha', r: 34, dens: 0.007, peso: 1.3 },
    azetouro: { nome: 'Azetouro', alvo: 'vidro',  r: 30, dens: 0.005, peso: 1.0 },
    bolacha:  { nome: 'Bolacha',  alvo: 'arvore', r: 32, dens: 0.006, peso: 1.2 },
    ovaldo:   { nome: 'Ovaldo',   alvo: 'ovo',    r: 30, dens: 0.005, peso: 1.1 },
    ditoquio: { nome: 'Ditóquio', alvo: 'tijolo', r: 34, dens: 0.008, peso: 1.4 },
    brasa:   { nome: 'Brasa',   alvo: 'tudo',    r: 40, dens: 0.006, peso: 1.3 },
  };
  const ORDEM = ['lasca', 'gelinho', 'rocha', 'elequitero', 'faisca', 'furao', 'roiroi', 'queimada', 'azetouro', 'bolacha', 'ovaldo', 'ditoquio', 'brasa'];

  function multiplicador(p, mat) {
    if (mat === 'tnt') return 4;
    if (p.alvo === 'tudo') return 1.7;
    return p.alvo === mat ? 4 : 0.35;
  }

  // ---------- Construções reutilizáveis ----------
  function predio(f, x, andares, inimigos, opt = {}) {
    let base = opt.base || 0; const larg = opt.larg || 160, mat = opt.mat || 'parede', laje = opt.laje || mat;
    for (let i = 0; i < andares; i++) {
      f.b(mat, x - larg / 2 + 18, base, 28, 100); f.b(mat, x + larg / 2 - 18, base, 28, 100);
      if (inimigos.includes(i)) f.e(x, base, 22, opt.tipo);
      f.b(laje, x, base + 100, larg, 24);
      base += 124;
    }
    if (inimigos.includes(andares)) f.e(x, base, 22, opt.tipo);
    return base;
  }
  function casinha(f, x, base, mat, h = 110, larg = 150, tipo) {
    f.b(mat, x - larg / 2 + 13, base, 26, h); f.b(mat, x + larg / 2 - 13, base, 26, h); f.b(mat, x, base + h, larg, 22);
    f.e(x, base, 22, tipo);
    return base + h + 22;
  }
  function navio(f, x, larg, mastro = false) {
    f.plat(x, -60, larg, 130, 'navio');           // casco (a linha d'água é o chão)
    if (mastro) f.b('madeira', x + larg * 0.3, 70, 30, 150);
    return 70;                                     // altura do convés
  }

  // ---------- Ilhas e fases ----------
  const ILHAS = [
    { nome: 'Vale dos Bagunços', tema: 'campo', fases: [
      { nome: 'Casinha de madeira', dica: 'Puxe o personagem para trás e solte. A Lasca quebra madeira!',
        chars: ['lasca', 'lasca', 'lasca'], mira: 1, hpInimigo: 10,
        montar(f) {
          f.b('madeira', 1150, 0, 24, 130); f.b('madeira', 1290, 0, 24, 130); f.b('madeira', 1220, 130, 190, 22);
          f.e(1220, 0); f.e(1220, 152);
          f.b('madeira', 1430, 0, 60, 60); f.e(1430, 60);
        } },
      { nome: 'Iglus de gelo', dica: 'O Gelinho é pequeno, mas quebra gelo fácil.',
        chars: ['gelinho', 'gelinho', 'gelinho', 'lasca'], mira: 1, hpInimigo: 12,
        montar(f) {
          f.b('gelo', 1100, 0, 26, 110); f.b('gelo', 1200, 0, 26, 110); f.b('gelo', 1150, 110, 150, 22); f.e(1150, 0, 22);
          f.b('gelo', 1150, 132, 60, 60); f.e(1150, 192, 20);
          f.b('gelo', 1330, 0, 26, 110); f.b('gelo', 1430, 0, 26, 110); f.b('gelo', 1380, 110, 150, 22); f.e(1380, 0, 22);
          f.b('gelo', 1380, 132, 60, 60); f.e(1380, 192, 20);
        } },
      { nome: 'Muralha de pedra', dica: 'O Rocha é pesado e quebra pedra. Quanto mais pesado, mais ele empurra.',
        chars: ['rocha', 'rocha', 'lasca', 'lasca'], mira: 1, hpInimigo: 14,
        montar(f) {
          f.b('pedra', 1040, 0, 50, 100); f.b('pedra', 1040, 100, 50, 100);
          f.e(1150, 0);
          f.b('madeira', 1250, 0, 24, 140); f.b('madeira', 1370, 0, 24, 140); f.b('madeira', 1310, 140, 170, 22);
          f.e(1310, 0); f.e(1310, 162);
          f.b('pedra', 1310, 162, 26, 26);
        } },
      { nome: 'Tudo misturado', dica: 'Agora a mira mostra só o começo do caminho. Imagine o resto da curva!',
        chars: ['lasca', 'gelinho', 'rocha', 'brasa'], mira: 0.6, hpInimigo: 16,
        montar(f) {
          f.b('pedra', 1100, 0, 30, 120); f.b('pedra', 1240, 0, 30, 120); f.b('madeira', 1170, 120, 180, 22);
          f.b('gelo', 1120, 142, 26, 100); f.b('gelo', 1220, 142, 26, 100); f.b('gelo', 1170, 242, 140, 22);
          f.e(1170, 0); f.e(1170, 142);
          f.b('madeira', 1420, 0, 60, 60); f.b('madeira', 1420, 60, 60, 60); f.e(1420, 120);
        } },
      { nome: 'Cidade dos Bagunços', dica: 'O Elequitero é especialista em derrubar paredes.',
        chars: ['elequitero', 'elequitero', 'elequitero', 'rocha'], mira: 0.6, hpInimigo: 18,
        montar(f) { predio(f, 1120, 2, [0, 2]); predio(f, 1400, 3, [1, 3]); } },
      { nome: 'Fortaleza de metal', dica: 'Metal é duro! Só a Faísca quebra metal de verdade.',
        chars: ['faisca', 'faisca', 'faisca', 'brasa'], mira: 0.45, hpInimigo: 20,
        montar(f) {
          f.b('metal', 1150, 0, 30, 100); f.b('metal', 1300, 0, 30, 100); f.b('metal', 1225, 100, 210, 24); f.e(1225, 0);
          f.b('madeira', 1170, 124, 22, 90); f.b('madeira', 1280, 124, 22, 90); f.b('madeira', 1225, 214, 150, 20); f.e(1225, 124);
          f.b('metal', 1460, 0, 60, 60); f.e(1460, 60);
        } },
      { nome: 'Caverna de cristal', dica: 'O Furão atravessa cristais. Mire alto para passar por cima!',
        chars: ['furao', 'furao', 'furao', 'faisca'], mira: 0.35, hpInimigo: 22,
        montar(f) {
          f.plat(1310, 0, 480, 120);
          f.b('cristal', 1120, 120, 30, 120); f.b('cristal', 1240, 120, 30, 120); f.b('cristal', 1180, 240, 160, 24); f.e(1180, 120);
          f.b('cristal', 1380, 120, 30, 140); f.b('cristal', 1500, 120, 30, 140); f.b('cristal', 1440, 260, 160, 24);
          f.e(1440, 120); f.e(1440, 284);
        } },
      { nome: 'Grande final do vale', dica: 'Todos juntos! Escolha o personagem certo para cada material.',
        chars: ['gelinho', 'lasca', 'elequitero', 'rocha', 'faisca', 'furao', 'brasa'], mira: 0.3, hpInimigo: 24, largura: 2000,
        montar(f) {
          f.b('gelo', 930, 0, 26, 100); f.b('gelo', 1030, 0, 26, 100); f.b('gelo', 980, 100, 140, 22); f.e(980, 0, 20);
          predio(f, 1250, 2, [0, 2]);
          f.plat(1650, 0, 260, 100);
          f.b('metal', 1570, 100, 26, 90); f.b('metal', 1730, 100, 26, 90); f.b('cristal', 1650, 190, 200, 22); f.e(1650, 100, 24, 'chefe');
          f.b('madeira', 1650, 212, 60, 60); f.e(1650, 272, 20);
        } },
    ] },

    { nome: 'Ilha dos Piratas', tema: 'piratas', fases: [
      { nome: 'Praia do navio', dica: 'Barris de pólvora explodem! Acerte um perto dos Bagunços.',
        chars: ['lasca', 'lasca', 'lasca', 'brasa'], mira: 0.6, hpInimigo: 16, largura: 2200, agua: [[700, 5000]],
        montar(f) {
          const d = navio(f, 1550, 560);
          casinha(f, 1420, d, 'madeira'); f.tnt(1560, d); f.e(1630, d);
        } },
      { nome: 'Barris por todo lado', dica: 'Quem cai no mar está fora do jogo.',
        chars: ['lasca', 'rocha', 'lasca', 'gelinho'], mira: 0.55, hpInimigo: 18, largura: 2500, agua: [[700, 5000]],
        montar(f) {
          let d = navio(f, 1300, 420, false);
          f.tnt(1220, d); f.b('madeira', 1300, d, 26, 90); f.e(1300, d + 90); f.tnt(1380, d);
          d = navio(f, 1950, 520);
          casinha(f, 1850, d, 'pedra', 100); f.tnt(1960, d); f.tnt(1960, d + 50); f.e(2040, d);
        } },
      { nome: 'Vento de cauda', dica: 'Olhe a bandeira: o vento empurra o personagem durante o voo.',
        chars: ['lasca', 'lasca', 'gelinho', 'rocha'], mira: 0.5, hpInimigo: 18, largura: 2600, agua: [[700, 5000]], vento: 0.035,
        montar(f) {
          const d = navio(f, 2100, 600);
          const t = casinha(f, 1990, d, 'madeira', 120);
          f.b('gelo', 1990, t, 60, 60); f.e(1990, t + 60, 20);
          casinha(f, 2180, d, 'gelo', 100); f.tnt(2290, d);
        } },
      { nome: 'Vento contra', dica: 'Vento contra: puxe com mais força ou mire mais alto.',
        chars: ['rocha', 'lasca', 'lasca', 'brasa'], mira: 0.45, hpInimigo: 20, largura: 2300, agua: [[700, 5000]], vento: -0.035,
        montar(f) {
          const d = navio(f, 1650, 620);
          f.b('pedra', 1420, d, 40, 120);
          const t = casinha(f, 1560, d, 'madeira', 110); f.e(1560, t, 22);
          casinha(f, 1740, d, 'madeira', 110); f.tnt(1850, d);
        } },
      { nome: 'Forte da enseada', dica: 'Pedra e metal juntos: escolha bem quem lançar.',
        chars: ['rocha', 'faisca', 'rocha', 'faisca', 'brasa'], mira: 0.4, hpInimigo: 22, largura: 2400, agua: [[700, 1350]],
        montar(f) {
          f.b('pedra', 1500, 0, 40, 140); f.b('pedra', 1500, 140, 40, 60);
          const t = casinha(f, 1700, 0, 'metal', 120, 170, 'capacete'); f.tnt(1700, t);
          casinha(f, 1950, 0, 'pedra', 130, 170); f.e(1950, 152, 22);
          f.b('pedra', 2150, 0, 40, 200); f.tnt(2080, 0);
        } },
      { nome: 'A frota', dica: 'Três navios! Comece pelo mais perto.',
        chars: ['lasca', 'rocha', 'gelinho', 'elequitero', 'brasa'], mira: 0.35, hpInimigo: 22, largura: 2500, agua: [[700, 5000]],
        montar(f) {
          let d = navio(f, 1150, 340, false); casinha(f, 1150, d, 'madeira'); f.tnt(1260, d);
          d = navio(f, 1560, 380, false); casinha(f, 1520, d, 'gelo'); f.e(1640, d, 22, 'capacete');
          d = navio(f, 1990, 440, false); casinha(f, 1920, d, 'pedra', 110); f.tnt(2030, d); f.tnt(2030, d + 50); f.e(2120, d);
        } },
      { nome: 'Capitão Bagunço', dica: 'O chefe dos piratas é bem mais forte. Use os barris!', chefe: true,
        chars: ['rocha', 'lasca', 'brasa', 'faisca', 'brasa'], mira: 0.3, hpInimigo: 24, largura: 2400, agua: [[700, 5000]],
        montar(f) {
          const d = navio(f, 1700, 800, false);
          f.b('pedra', 1360, d, 40, 150); f.b('madeira', 1460, d, 26, 150); f.b('madeira', 1640, d, 26, 150); f.b('metal', 1550, d + 150, 220, 24);
          f.e(1550, d, 52, 'chefe'); f.tnt(1550, d + 174);
          f.tnt(1760, d); f.tnt(1820, d); f.e(1900, d, 22, 'capacete');
          casinha(f, 2020, d, 'madeira', 110);
        } },
    ] },

    { nome: 'Cidade Grande', tema: 'cidade', fases: [
      { nome: 'Arranha-céu', dica: 'Prédios altos caem como dominó. Acerte a base!',
        chars: ['elequitero', 'elequitero', 'rocha', 'elequitero'], mira: 0.5, hpInimigo: 20, largura: 2200,
        montar(f) { predio(f, 1500, 4, [0, 2, 4]); predio(f, 1800, 2, [1]); } },
      { nome: 'Trampolim', dica: 'A mola verde devolve o personagem para cima. Dá para quicar!',
        chars: ['elequitero', 'lasca', 'elequitero', 'rocha'], mira: 0.5, hpInimigo: 20, largura: 2200,
        montar(f) {
          f.mola(1150, 0, 160);
          f.b('metal', 1350, 0, 40, 260);
          casinha(f, 1550, 0, 'parede', 110); predio(f, 1800, 2, [0, 2]);
        } },
      { nome: 'Elevador', dica: 'A plataforma sobe e desce. Espere a hora certa!',
        chars: ['elequitero', 'elequitero', 'lasca', 'brasa'], mira: 0.45, hpInimigo: 22, largura: 2300,
        montar(f) {
          f.mov(1450, 120, 200, 24, 0, 150, 240);
          f.b('parede', 1450, 156, 40, 40); f.e(1450, 196, 20);
          predio(f, 1750, 3, [0, 3]); f.tnt(1900, 0);
        } },
      { nome: 'Fogos de artifício', dica: 'Caixas de fogos explodem e derrubam tudo em volta.',
        chars: ['elequitero', 'gelinho', 'elequitero', 'faisca'], mira: 0.4, hpInimigo: 22, largura: 2400,
        montar(f) {
          const t = predio(f, 1400, 2, [0], { laje: 'gelo' }); f.tnt(1400, t);
          predio(f, 1700, 3, [1, 3]); f.tnt(1700, 0);
          casinha(f, 2000, 0, 'metal', 110, 150, 'capacete'); f.tnt(2000, 132);
        } },
      { nome: 'Obras', dica: 'Bagunços de capacete aguentam mais pancada.',
        chars: ['faisca', 'elequitero', 'rocha', 'faisca', 'brasa'], mira: 0.35, hpInimigo: 22, largura: 2400,
        montar(f) {
          f.b('metal', 1300, 0, 26, 220); f.b('metal', 1500, 0, 26, 220); f.b('metal', 1400, 220, 260, 22);
          f.e(1400, 0, 22, 'capacete'); f.e(1400, 242, 22, 'capacete');
          f.mola(1650, 0, 140);
          predio(f, 1900, 3, [0, 2], { tipo: 'capacete' });
        } },
      { nome: 'Duas torres', dica: 'As torres estão longe. Arraste a tela ou use a lupa para ver tudo.',
        chars: ['elequitero', 'elequitero', 'rocha', 'faisca', 'brasa'], mira: 0.3, hpInimigo: 24, largura: 2400,
        montar(f) {
          predio(f, 1300, 4, [1, 4]);
          f.mov(1640, 300, 120, 90, 0, 140, 200, 'asteroide');
          predio(f, 2000, 5, [0, 3, 5], { larg: 180 }); f.tnt(2140, 0);
        } },
      { nome: 'Prefeito Bagunço', dica: 'O chefe da cidade está no topo da torre de metal.', chefe: true,
        chars: ['faisca', 'elequitero', 'brasa', 'faisca', 'rocha', 'brasa'], mira: 0.25, hpInimigo: 26, largura: 2800,
        montar(f) {
          predio(f, 1500, 3, [0, 2]);
          f.mola(1800, 0, 140);
          const t = predio(f, 2200, 3, [1], { mat: 'metal', laje: 'metal', larg: 200 });
          f.e(2200, t, 50, 'chefe'); f.tnt(2125, t); f.tnt(2275, t);
        } },
    ] },

    { nome: 'Planeta Cristal', tema: 'espaco', fases: [
      { nome: 'Pouso na Lua', dica: 'Aqui a gravidade é mais fraca: tudo voa mais longe e cai devagar!',
        chars: ['furao', 'faisca', 'gelinho', 'brasa'], mira: 0.5, hpInimigo: 20, largura: 2600, gravidade: 0.5,
        montar(f) {
          casinha(f, 1700, 0, 'cristal', 120, 160);
          casinha(f, 2050, 0, 'metal', 110); f.b('gelo', 2050, 132, 60, 60); f.e(2050, 192, 20);
        } },
      { nome: 'Crateras', dica: 'Mire nos Bagunços em cima das rochas.',
        chars: ['furao', 'furao', 'faisca', 'gelinho'], mira: 0.45, hpInimigo: 22, largura: 2800, gravidade: 0.5,
        montar(f) {
          f.plat(1500, 0, 200, 180, 'lua'); casinha(f, 1500, 180, 'cristal', 100);
          f.plat(1900, 0, 220, 300, 'lua'); casinha(f, 1900, 300, 'gelo', 100);
          f.plat(2350, 0, 260, 120, 'lua'); casinha(f, 2350, 120, 'metal', 110, 170); f.tnt(2470, 120);
        } },
      { nome: 'Chuva de asteroides', dica: 'Os asteroides se mexem. Passe pelo buraco!',
        chars: ['furao', 'faisca', 'furao', 'brasa'], mira: 0.4, hpInimigo: 22, largura: 2600, gravidade: 0.45,
        montar(f) {
          f.mov(1300, 200, 90, 90, 0, 170, 220, 'asteroide'); f.mov(1600, 380, 90, 90, 0, -170, 260, 'asteroide');
          casinha(f, 2000, 0, 'cristal', 130, 170); f.e(2000, 152, 22);
          casinha(f, 2300, 0, 'cristal', 100);
        } },
      { nome: 'Reator', dica: 'O reator explode. Cuidado com a reação em cadeia!',
        chars: ['faisca', 'furao', 'faisca', 'gelinho'], mira: 0.35, hpInimigo: 24, largura: 2700, gravidade: 0.45,
        montar(f) {
          f.b('metal', 1700, 0, 40, 160);
          f.tnt(1850, 0); f.tnt(1910, 0); f.tnt(1880, 50);
          casinha(f, 2100, 0, 'metal', 120, 170, 'capacete'); f.tnt(2100, 142);
          casinha(f, 2400, 0, 'cristal', 110); f.e(2400, 132, 22);
        } },
      { nome: 'Gravidade baixinha', dica: 'Gravidade bem fraquinha! Puxe pouco.',
        chars: ['furao', 'gelinho', 'faisca', 'furao', 'brasa'], mira: 0.3, hpInimigo: 24, largura: 3000, gravidade: 0.3,
        montar(f) {
          casinha(f, 1900, 0, 'gelo', 110);
          f.plat(2420, 0, 200, 140, 'lua'); casinha(f, 2420, 140, 'cristal', 110); f.e(2560, 0, 22);
          casinha(f, 2700, 0, 'cristal', 120, 150, 'capacete');
        } },
      { nome: 'Base de cristal', dica: 'Bagunços de capacete espacial. Mire bem!',
        chars: ['furao', 'furao', 'faisca', 'brasa', 'rocha'], mira: 0.25, hpInimigo: 24, largura: 2900, gravidade: 0.4,
        montar(f) {
          f.plat(1800, 0, 500, 110, 'lua');
          const t = casinha(f, 1680, 110, 'cristal', 120, 170, 'capacete'); f.b('cristal', 1680, t, 60, 60); f.e(1680, t + 60, 20);
          casinha(f, 1920, 110, 'metal', 120, 170, 'capacete'); f.tnt(2030, 110);
          f.mov(2350, 250, 100, 100, 0, 140, 240, 'asteroide');
          casinha(f, 2600, 0, 'cristal', 140, 180, 'capacete');
        } },
      { nome: 'Bagunço Astronauta', dica: 'O último chefe! Use tudo o que aprendeu.', chefe: true,
        chars: ['furao', 'faisca', 'brasa', 'furao', 'faisca', 'brasa', 'rocha'], mira: 0.2, hpInimigo: 26, largura: 3000, gravidade: 0.4,
        montar(f) {
          f.plat(2300, 0, 600, 140, 'lua');
          f.b('cristal', 2080, 140, 30, 180); f.b('metal', 2160, 140, 30, 180);
          f.b('metal', 2440, 140, 30, 180); f.b('cristal', 2520, 140, 30, 180);
          f.b('cristal', 2120, 320, 120, 24); f.b('metal', 2300, 320, 300, 24); f.b('cristal', 2480, 320, 120, 24);
          f.e(2300, 140, 54, 'chefe'); f.tnt(2300, 344); f.e(2300, 394, 22, 'capacete');
          f.mov(1700, 300, 100, 100, 0, 160, 230, 'asteroide');
          casinha(f, 2750, 140, 'cristal', 110);
        } },
    ] },

    { nome: 'Vale dos Ossos', tema: 'ossos', fases: [
      { nome: 'Cemitério de dinos', dica: 'Novo amigo! O Destrói Osso, de duas cabeças, quebra ossos.',
        chars: ['roiroi', 'roiroi', 'roiroi', 'lasca'], mira: 0.5, hpInimigo: 20, largura: 2200,
        montar(f) {
          casinha(f, 1350, 0, 'osso', 120, 160);
          const t = casinha(f, 1650, 0, 'osso', 110); f.b('madeira', 1650, t, 60, 60); f.e(1650, t + 60, 20);
          f.b('osso', 1900, 0, 30, 140); f.e(1980, 0);
        } },
      { nome: 'Costelas gigantes', dica: 'As costelas protegem os Bagunços. Acerte de cima!',
        chars: ['roiroi', 'roiroi', 'rocha', 'roiroi'], mira: 0.45, hpInimigo: 22, largura: 2300,
        montar(f) {
          f.b('osso', 1300, 0, 26, 170); f.b('osso', 1570, 0, 26, 170); f.b('osso', 1435, 170, 320, 22);
          f.b('osso', 1390, 0, 20, 120); f.b('osso', 1480, 0, 20, 120);
          f.e(1345, 0, 20); f.e(1525, 0, 20); f.e(1435, 192, 22);
          casinha(f, 1800, 0, 'pedra', 110);
        } },
      { nome: 'Poço de piche', dica: 'Quem cai no piche fica grudado e sai do jogo!',
        chars: ['roiroi', 'lasca', 'roiroi', 'rocha'], mira: 0.4, hpInimigo: 22, largura: 2300, agua: [[800, 1350]],
        montar(f) {
          f.plat(1080, -60, 220, 200, 'osso'); casinha(f, 1080, 140, 'osso', 100, 140);
          casinha(f, 1550, 0, 'madeira', 120); f.tnt(1660, 0);
          const t = casinha(f, 1850, 0, 'osso', 120, 170, 'capacete'); f.e(1850, t, 22);
        } },
      { nome: 'Fóssil na rocha', dica: 'Osso e pedra juntos: Destrói Osso e Rocha, cada um no seu!',
        chars: ['roiroi', 'rocha', 'roiroi', 'rocha', 'brasa'], mira: 0.35, hpInimigo: 24, largura: 2300,
        montar(f) {
          f.b('pedra', 1250, 0, 40, 180);
          const t = casinha(f, 1450, 0, 'osso', 120, 170, 'capacete'); casinha(f, 1450, t, 'pedra', 100, 150);
          casinha(f, 1800, 0, 'pedra', 120, 170, 'capacete'); f.b('osso', 1800, 142, 60, 60); f.e(1800, 202, 20);
        } },
      { nome: 'Bombas do vale', dica: 'Bombas em cadeia! Uma explosão pode acender outra.',
        chars: ['roiroi', 'gelinho', 'roiroi', 'faisca'], mira: 0.3, hpInimigo: 24, largura: 2400,
        montar(f) {
          f.tnt(1200, 0); f.tnt(1320, 0); f.b('osso', 1260, 50, 200, 20); f.e(1260, 70, 20);
          casinha(f, 1550, 0, 'gelo', 110); f.tnt(1660, 0);
          casinha(f, 1800, 0, 'metal', 110, 150, 'capacete'); f.tnt(1910, 0);
          casinha(f, 2050, 0, 'osso', 130, 160);
        } },
      { nome: 'Torre de crânios', dica: 'Torre bem alta e um elevador de ossos. Paciência!',
        chars: ['roiroi', 'roiroi', 'elequitero', 'rocha', 'brasa'], mira: 0.25, hpInimigo: 26, largura: 2400,
        montar(f) {
          f.mov(1350, 200, 160, 22, 0, 140, 230); f.e(1350, 222, 20);
          predio(f, 1750, 4, [0, 2, 4], { mat: 'osso', laje: 'osso', tipo: 'capacete' });
          f.tnt(1900, 0);
        } },
      { nome: 'Rei Esqueleto', dica: 'O Rei dos Bagunços mora num crânio gigante. Derrube tudo!', chefe: true,
        chars: ['roiroi', 'rocha', 'brasa', 'roiroi', 'faisca', 'brasa'], mira: 0.2, hpInimigo: 26, largura: 2500, agua: [[900, 1250]],
        montar(f) {
          f.plat(1600, 0, 520, 90, 'osso');
          f.b('osso', 1400, 90, 30, 190); f.b('pedra', 1480, 90, 30, 190); f.b('pedra', 1720, 90, 30, 190); f.b('osso', 1800, 90, 30, 190);
          f.b('osso', 1432, 280, 84, 24); f.b('metal', 1600, 280, 242, 24); f.b('osso', 1768, 280, 84, 24);
          f.e(1600, 90, 54, 'chefe'); f.tnt(1540, 304); f.e(1650, 304, 22, 'capacete');
          casinha(f, 2050, 0, 'osso', 120, 160, 'capacete');
        } },
    ] },

    { nome: 'Mundo das Águas', tema: 'oceano', fases: [
      { nome: 'Praia das conchas', dica: 'Novos amigos! A Queimada quebra conchas. Cuidado com o Pegasosdo!',
        chars: ['queimada', 'queimada', 'queimada', 'lasca'], mira: 0.5, hpInimigo: 20, largura: 2200,
        montar(f) {
          casinha(f, 1300, 0, 'concha', 120, 160);
          const t = casinha(f, 1600, 0, 'concha', 110); f.b('concha', 1600, t, 60, 60); f.e(1600, t + 60, 20);
          f.b('madeira', 1850, 0, 30, 120); f.e(1930, 0);
        } },
      { nome: 'Aquário de vidro', dica: 'O Azetouro quebra vidro. Vidro é frágil, mas só para ele!',
        chars: ['azetouro', 'azetouro', 'azetouro', 'queimada'], mira: 0.45, hpInimigo: 22, largura: 2200,
        montar(f) {
          casinha(f, 1250, 0, 'vidro', 120, 160);
          predio(f, 1550, 2, [0, 2], { mat: 'vidro' });
          casinha(f, 1850, 0, 'concha', 110);
        } },
      { nome: 'Correnteza', dica: 'A correnteza do mar empurra o personagem, como o vento.',
        chars: ['queimada', 'azetouro', 'queimada', 'azetouro'], mira: 0.4, hpInimigo: 22, largura: 2400, agua: [[750, 1250]], vento: 0.03,
        montar(f) {
          f.plat(1000, -60, 200, 180, 'coral'); casinha(f, 1000, 120, 'vidro', 100, 140);
          casinha(f, 1500, 0, 'concha', 120, 160);
          const t = casinha(f, 1820, 0, 'vidro', 110); f.e(1820, t, 22);
        } },
      { nome: 'Recife de coral', dica: 'Minas do mar explodem! Acerte uma perto do Pegasosdo.',
        chars: ['azetouro', 'queimada', 'rocha', 'azetouro'], mira: 0.35, hpInimigo: 24, largura: 2400,
        montar(f) {
          f.tnt(1150, 0); f.tnt(1210, 0); f.b('vidro', 1180, 50, 140, 20); f.e(1180, 70, 20);
          f.plat(1400, 0, 240, 160, 'coral'); casinha(f, 1400, 160, 'concha', 110, 170, 'capacete');
          const t = casinha(f, 1750, 0, 'vidro', 120, 170); casinha(f, 1750, t, 'pedra', 90, 130);
          f.tnt(1900, 0);
        } },
      { nome: 'Correnteza contra', dica: 'Agora a correnteza vem contra. Puxe mais forte!',
        chars: ['queimada', 'azetouro', 'faisca', 'queimada', 'brasa'], mira: 0.3, hpInimigo: 24, largura: 2300, agua: [[800, 1200]], vento: -0.025,
        montar(f) {
          f.b('metal', 1330, 0, 40, 160);
          const t = casinha(f, 1550, 0, 'concha', 120, 170, 'capacete'); casinha(f, 1550, t, 'vidro', 100, 150);
          casinha(f, 1780, 0, 'metal', 110, 150); f.tnt(1890, 0);
        } },
      { nome: 'Navio afundado', dica: 'Um navio velho cheio de vidro e conchas. Quem cai no mar sai do jogo!',
        chars: ['azetouro', 'queimada', 'azetouro', 'rocha', 'brasa'], mira: 0.25, hpInimigo: 26, largura: 2400, agua: [[700, 5000]],
        montar(f) {
          const d = navio(f, 1500, 700, false);
          casinha(f, 1290, d, 'vidro', 110, 150, 'capacete'); f.tnt(1420, d);
          const t = casinha(f, 1570, d, 'concha', 120, 160); f.e(1570, t, 22);
          predio(f, 1710, 2, [0, 2], { mat: 'vidro', larg: 150 });
        } },
      { nome: 'Pegasosdo do Mar', dica: 'O Pegasosdo mora no palácio de coral. Derrube tudo!', chefe: true,
        chars: ['queimada', 'azetouro', 'brasa', 'queimada', 'azetouro', 'brasa'], mira: 0.2, hpInimigo: 26, largura: 2500, agua: [[800, 1150]],
        montar(f) {
          f.plat(1550, 0, 500, 90, 'coral');
          f.b('concha', 1350, 90, 30, 190); f.b('vidro', 1430, 90, 30, 190); f.b('vidro', 1670, 90, 30, 190); f.b('concha', 1750, 90, 30, 190);
          f.b('concha', 1382, 280, 84, 24); f.b('vidro', 1550, 280, 242, 24); f.b('concha', 1718, 280, 84, 24);
          f.e(1550, 90, 54, 'chefe'); f.tnt(1490, 304); f.e(1600, 304, 22, 'capacete');
          casinha(f, 2000, 0, 'vidro', 120, 160, 'capacete');
        } },
    ] },

    { nome: 'Floresta', tema: 'floresta', fases: [
      { nome: 'Bosque', dica: 'A Bolacha come árvores! Ela atravessa os troncos.',
        chars: ['bolacha', 'bolacha', 'bolacha', 'lasca'], mira: 0.5, hpInimigo: 22, largura: 2200,
        montar(f) {
          casinha(f, 1300, 0, 'arvore', 130, 160);
          f.b('arvore', 1500, 0, 34, 200);
          const t = casinha(f, 1700, 0, 'arvore', 120, 160); f.b('madeira', 1700, t, 60, 60); f.e(1700, t + 60, 20);
        } },
      { nome: 'Ninhos', dica: 'O Ovaldo quebra ovos. Os ovos protegem o Pegasosdo!',
        chars: ['ovaldo', 'ovaldo', 'ovaldo', 'bolacha'], mira: 0.45, hpInimigo: 22, largura: 2200,
        montar(f) {
          f.b('ovo', 1190, 0, 44, 56); f.b('ovo', 1310, 0, 44, 56); f.b('arvore', 1250, 56, 180, 22); f.e(1250, 0, 20);
          f.b('ovo', 1250, 78, 44, 56); f.e(1250, 134, 20);
          casinha(f, 1600, 0, 'arvore', 140, 180); f.b('ovo', 1540, 162, 40, 50); f.b('ovo', 1660, 162, 40, 50); f.e(1600, 162, 20);
          f.b('ovo', 1900, 0, 50, 64); f.b('ovo', 1900, 64, 50, 64); f.e(1900, 128, 20);
        } },
      { nome: 'Cogumelo pula-pula', dica: 'O cogumelo é um trampolim. Dá para quicar por cima da árvore!',
        chars: ['bolacha', 'ovaldo', 'bolacha', 'ovaldo'], mira: 0.4, hpInimigo: 24, largura: 2300,
        montar(f) {
          f.mola(1100, 0, 160);
          f.b('arvore', 1300, 0, 40, 280);
          casinha(f, 1500, 0, 'ovo', 110);
          const t = casinha(f, 1800, 0, 'arvore', 120, 160); f.b('ovo', 1800, t, 50, 60); f.e(1800, t + 60, 20);
        } },
      { nome: 'Casa na árvore', dica: 'Colmeias explodem! Use as abelhas a seu favor.',
        chars: ['bolacha', 'ovaldo', 'rocha', 'bolacha', 'brasa'], mira: 0.35, hpInimigo: 24, largura: 2400,
        montar(f) {
          const t = casinha(f, 1400, 0, 'arvore', 150, 170, 'capacete'); casinha(f, 1400, t, 'ovo', 90, 140);
          f.tnt(1560, 0); f.tnt(1620, 0);
          const t2 = casinha(f, 1850, 0, 'pedra', 110, 150); casinha(f, 1850, t2, 'arvore', 100, 140);
        } },
      { nome: 'Folha que sobe', dica: 'A folha gigante sobe e desce. Espere a hora certa!',
        chars: ['ovaldo', 'bolacha', 'ovaldo', 'faisca'], mira: 0.3, hpInimigo: 24, largura: 2400,
        montar(f) {
          f.mov(1300, 180, 180, 22, 0, 130, 230, 'folha'); f.e(1300, 202, 20);
          casinha(f, 1650, 0, 'metal', 110, 150, 'capacete'); f.b('ovo', 1650, 132, 50, 60); f.e(1650, 192, 20);
          predio(f, 1950, 2, [0, 2], { mat: 'arvore', laje: 'arvore', larg: 150 });
        } },
      { nome: 'Floresta fechada', dica: 'Muitas árvores e ovos. Escolha bem quem lançar!',
        chars: ['bolacha', 'ovaldo', 'bolacha', 'ovaldo', 'brasa'], mira: 0.25, hpInimigo: 26, largura: 2400,
        montar(f) {
          f.mola(1050, 0, 140);
          predio(f, 1350, 3, [0, 3], { mat: 'arvore', laje: 'arvore', tipo: 'capacete' }); f.tnt(1500, 0);
          const t = casinha(f, 1750, 0, 'ovo', 120, 160, 'capacete'); f.b('arvore', 1750, t, 60, 60); f.e(1750, t + 60, 20);
          f.b('arvore', 1950, 0, 34, 220); f.e(2030, 0);
        } },
      { nome: 'Pegasosdo da Floresta', dica: 'O Pegasosdo se escondeu no tronco gigante!', chefe: true,
        chars: ['bolacha', 'ovaldo', 'brasa', 'bolacha', 'ovaldo', 'brasa'], mira: 0.2, hpInimigo: 28, largura: 2500,
        montar(f) {
          f.plat(1600, 0, 520, 90, 'tronco');
          f.b('arvore', 1400, 90, 30, 190); f.b('ovo', 1480, 90, 30, 190); f.b('ovo', 1720, 90, 30, 190); f.b('arvore', 1800, 90, 30, 190);
          f.b('arvore', 1432, 280, 84, 24); f.b('arvore', 1600, 280, 242, 24); f.b('arvore', 1768, 280, 84, 24);
          f.e(1600, 90, 54, 'chefe'); f.tnt(1540, 304); f.e(1650, 304, 22, 'capacete');
          casinha(f, 2050, 0, 'ovo', 120, 160, 'capacete');
        } },
    ] },

    { nome: 'Vale do Fogo', tema: 'fogo', fases: [
      { nome: 'Casa de tijolos', dica: 'O Ditóquio quebra tijolos com a boca quadrada!',
        chars: ['ditoquio', 'ditoquio', 'ditoquio', 'lasca'], mira: 0.5, hpInimigo: 22, largura: 2200,
        montar(f) {
          casinha(f, 1300, 0, 'tijolo', 120, 160);
          const t = casinha(f, 1600, 0, 'tijolo', 110); f.b('tijolo', 1600, t, 60, 60); f.e(1600, t + 60, 20);
          f.b('madeira', 1850, 0, 30, 120); f.e(1930, 0);
        } },
      { nome: 'Muralha', dica: 'Paredes são com o Elequitero. Tijolos, com o Ditóquio.',
        chars: ['elequitero', 'elequitero', 'ditoquio', 'elequitero'], mira: 0.45, hpInimigo: 24, largura: 2300,
        montar(f) {
          f.b('parede', 1150, 0, 40, 200);
          predio(f, 1450, 3, [0, 3]);
          casinha(f, 1800, 0, 'tijolo', 110, 150);
        } },
      { nome: 'Rio de lava', dica: 'Quem cai na lava sai do jogo!',
        chars: ['ditoquio', 'elequitero', 'ditoquio', 'elequitero'], mira: 0.4, hpInimigo: 24, largura: 2300, agua: [[750, 1250]],
        montar(f) {
          f.plat(1000, -60, 220, 200, 'basalto'); casinha(f, 1000, 140, 'tijolo', 100, 140);
          predio(f, 1500, 2, [0, 2]);
          const t = casinha(f, 1800, 0, 'tijolo', 120, 160, 'capacete'); f.e(1800, t, 22);
        } },
      { nome: 'Vulcão', dica: 'Barris de fogo explodem em cadeia!',
        chars: ['elequitero', 'ditoquio', 'rocha', 'ditoquio'], mira: 0.35, hpInimigo: 26, largura: 2400,
        montar(f) {
          f.tnt(1150, 0); f.tnt(1210, 0); f.b('tijolo', 1180, 50, 140, 20); f.e(1180, 70, 20);
          const t = predio(f, 1450, 2, [0], { tipo: 'capacete' }); f.tnt(1450, t);
          casinha(f, 1750, 0, 'tijolo', 120, 170, 'capacete'); f.tnt(1860, 0);
          casinha(f, 2000, 0, 'pedra', 100, 140);
        } },
      { nome: 'Pedras flutuantes', dica: 'Uma pedra de lava sobe e desce no caminho. Passe pelo buraco!',
        chars: ['ditoquio', 'elequitero', 'faisca', 'ditoquio', 'brasa'], mira: 0.3, hpInimigo: 26, largura: 2400, agua: [[800, 1200]],
        montar(f) {
          f.mov(1000, 220, 110, 110, 0, 150, 220, 'lava');
          casinha(f, 1450, 0, 'metal', 110, 150, 'capacete'); f.b('tijolo', 1450, 132, 60, 60); f.e(1450, 192, 20);
          predio(f, 1800, 3, [1, 3], { mat: 'tijolo', laje: 'parede' });
        } },
      { nome: 'Fortaleza de fogo', dica: 'Torre alta de tijolos e paredes. Comece pela base!',
        chars: ['elequitero', 'ditoquio', 'elequitero', 'ditoquio', 'brasa'], mira: 0.25, hpInimigo: 28, largura: 2400, agua: [[800, 1100]],
        montar(f) {
          predio(f, 1350, 4, [0, 2, 4], { mat: 'tijolo', laje: 'parede', tipo: 'capacete' }); f.tnt(1480, 0);
          const t = casinha(f, 1750, 0, 'parede', 130, 170, 'capacete'); casinha(f, 1750, t, 'tijolo', 100, 140);
          f.tnt(1900, 0);
        } },
      { nome: 'Pegasosdo de Fogo', dica: 'A última batalha! O Pegasosdo está no castelo do vulcão.', chefe: true,
        chars: ['ditoquio', 'elequitero', 'brasa', 'ditoquio', 'elequitero', 'brasa', 'rocha'], mira: 0.2, hpInimigo: 28, largura: 2500, agua: [[850, 1250]],
        montar(f) {
          f.plat(1600, 0, 520, 90, 'basalto');
          f.b('tijolo', 1400, 90, 30, 190); f.b('parede', 1480, 90, 30, 190); f.b('parede', 1720, 90, 30, 190); f.b('tijolo', 1800, 90, 30, 190);
          f.b('tijolo', 1432, 280, 84, 24); f.b('metal', 1600, 280, 242, 24); f.b('tijolo', 1768, 280, 84, 24);
          f.e(1600, 90, 58, 'chefe'); f.tnt(1540, 304); f.e(1650, 304, 22, 'capacete');
          casinha(f, 2050, 0, 'parede', 120, 160, 'capacete'); f.tnt(2160, 0);
        } },
    ] },
  ];
  // lista plana de fases (com ilha/índice)
  const FASES = [];
  ILHAS.forEach((il, i) => il.fases.forEach((f, j) => { f.ilha = i; f.num = j; f.id = i + '-' + j; f.tema = il.tema; FASES.push(f); }));

  // ---------- Mundo ----------
  class Mundo {
    constructor(idx) {
      this.idx = idx; this.fase = FASES[idx];
      const fase = this.fase;
      this.W = fase.largura || 1600;
      this.g = fase.gravidade || 1;
      this.vento = fase.vento || 0;
      this.agua = fase.agua || [];
      const e = this.engine = M.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
      e.gravity.y = this.g;
      this.blocos = []; this.inimigos = []; this.estaticos = []; this.moveis = []; this.molas = []; this.eventos = [];
      this.passos = 0; this.fila = fase.chars.slice(); this.sel = 0;
      this.estado = 'mirar'; this.resultado = null; this.proj = null;
      this.rastro = []; this.ultimoRastro = [];
      // chão (com buracos de água)
      const segs = []; let x0 = -3000;
      for (const [a, b] of this.agua.slice().sort((p, q) => p[0] - q[0])) { if (a > x0) segs.push([x0, a]); x0 = Math.max(x0, b); }
      if (x0 < this.W + 3000) segs.push([x0, this.W + 3000]);
      this.chao = segs.map(([a, b]) => {
        const c = M.Bodies.rectangle((a + b) / 2, CHAO + 200, b - a, 400, { isStatic: true, friction: 1, label: 'chao' });
        c.x1 = a; c.x2 = b; M.Composite.add(e.world, c); return c;
      });
      const hp = fase.hpInimigo || 12;
      const f = {
        b: (mat, x, base, w, h) => {
          const m = MATERIAIS[mat];
          const c = M.Bodies.rectangle(x, CHAO - base - h / 2, w, h, { density: m.dens, friction: 0.8, frictionStatic: 1, restitution: 0.05, label: 'bloco' });
          c.mat = mat; c.hp = m.hp; c.hpMax = m.hp; c.w = w; c.h = h;
          this.blocos.push(c); M.Composite.add(e.world, c); return c;
        },
        tnt: (x, base, s = 50) => f.b('tnt', x, base, s, s),
        e: (x, base, r = 24, tipo) => {
          const c = M.Bodies.circle(x, CHAO - base - r, r, { density: 0.002, friction: 0.8, restitution: 0.1, label: 'inimigo' });
          c.tipo = tipo || 'normal';
          c.hp = hp * (tipo === 'capacete' ? 2.5 : tipo === 'chefe' ? 6 : 1); c.hpMax = c.hp; c.r = r;
          this.inimigos.push(c); M.Composite.add(e.world, c); return c;
        },
        plat: (x, base, w, h, estilo = 'rocha') => {
          const c = M.Bodies.rectangle(x, CHAO - base - h / 2, w, h, { isStatic: true, friction: 1, label: 'plat' });
          c.w = w; c.h = h; c.estilo = estilo; this.estaticos.push(c); M.Composite.add(e.world, c); return c;
        },
        mola: (x, base, w) => {
          const c = M.Bodies.rectangle(x, CHAO - base - 12, w, 24, { isStatic: true, restitution: 1.15, friction: 0.2, label: 'mola' });
          c.w = w; c.h = 24; this.molas.push(c); M.Composite.add(e.world, c); return c;
        },
        // obstáculo que se move: amplitude (ax, ay) e período em passos
        mov: (x, base, w, h, ax, ay, per, estilo = 'elevador') => {
          const c = M.Bodies.rectangle(x, CHAO - base - h / 2, w, h, { isStatic: true, friction: 1, label: 'movel' });
          c.w = w; c.h = h; c.ox = c.position.x; c.oy = c.position.y; c.ax = ax; c.ay = ay; c.per = per; c.estilo = estilo;
          this.moveis.push(c); M.Composite.add(e.world, c); return c;
        },
      };
      fase.montar(f);
      this.pendente = { remover: new Set(), manterVel: null };
      M.Events.on(e, 'collisionStart', ev => this.colisoes(ev.pairs));
    }

    get atual() { return this.fila[this.sel]; }
    selecionar(i) { if (this.estado === 'mirar' && i >= 0 && i < this.fila.length) this.sel = i; }

    velDePuxao(dx, dy) {
      let L = Math.hypot(dx, dy);
      if (L > PUXAO_MAX) { dx *= PUXAO_MAX / L; dy *= PUXAO_MAX / L; L = PUXAO_MAX; }
      const k = VEL_MAX / PUXAO_MAX;
      return { vx: -dx * k, vy: -dy * k, forca: L / PUXAO_MAX, dx, dy };
    }

    // Mesma integração do motor (gravidade e vento da fase): a mira é a física de verdade.
    prever(vx, vy, x0, y0, fracao) {
      const pts = []; let x = x0, y = y0; const g = GRAV * this.g;
      const max = Math.max(8, Math.round(260 * fracao));
      for (let i = 0; i < max; i++) {
        vx += this.vento; vy += g; x += vx; y += vy;
        if (y > CHAO + 40 || x > this.W + 50 || x < -200) break;
        if (i % 3 === 2) pts.push({ x, y });
      }
      return pts;
    }

    lancar(dx, dy) {
      if (this.estado !== 'mirar' || !this.atual) return false;
      const v = this.velDePuxao(dx, dy);
      if (v.forca < 0.12) return false;
      const key = this.fila.splice(this.sel, 1)[0]; this.sel = 0;
      const p = PERSONAGENS[key];
      const b = M.Bodies.circle(SLING.x + v.dx, SLING.y + v.dy, p.r, { density: p.dens, frictionAir: 0, friction: 0.6, restitution: 0.3, label: 'proj' });
      b.chave = key; b.p = p; b.tocou = false;
      M.Composite.add(this.engine.world, b);
      M.Body.setVelocity(b, { x: v.vx, y: v.vy });
      this.proj = b; this.estado = 'voando'; this.voo = 0; this.calmo = 0; this.rastro = [{ x: b.position.x, y: b.position.y }];
      this.eventos.push({ t: 'lancou', chave: key });
      return true;
    }

    colisoes(pairs) {
      for (const pr of pairs) {
        const a = pr.bodyA, b = pr.bodyB;
        if (a.label === 'proj') a.tocou = true; if (b.label === 'proj') b.tocou = true;
        if (a.label === 'mola' || b.label === 'mola') {
          // trampolim: devolve o personagem para cima com força (no mínimo 13 px/passo)
          const mola = a.label === 'mola' ? a : b, outro = mola === a ? b : a;
          if (outro.label === 'proj' && !this.pendente.molaVel) {
            const vy = Math.max(Math.abs(outro.velocity.y) * 1.05, 13);
            this.pendente.molaVel = { body: outro, v: { x: outro.velocity.x * 0.95, y: -vy } };
            this.eventos.push({ t: 'mola', x: outro.position.x, y: mola.position.y - 20 });
          }
        }
        if (this.passos < 90) continue; // estrutura se acomodando
        const n = pr.collision.normal;
        const rel = Math.abs((a.velocity.x - b.velocity.x) * n.x + (a.velocity.y - b.velocity.y) * n.y);
        this.danificar(a, b, rel); this.danificar(b, a, rel);
      }
    }

    danificar(alvo, outro, rel) {
      if (alvo.label !== 'bloco' && alvo.label !== 'inimigo') return;
      if (this.pendente.remover.has(alvo)) return;
      let dmg;
      if (outro.label === 'proj') {
        const m = alvo.label === 'bloco' ? multiplicador(outro.p, alvo.mat) : 1.5;
        dmg = rel * rel * 0.5 * m * outro.p.peso;
      } else {
        const r = Math.max(0, rel - 1);
        dmg = r * r * 0.6 * (alvo.mat === 'tnt' ? 4 : 1);
      }
      this.ferir(alvo, dmg, outro);
    }

    ferir(alvo, dmg, outro) {
      if (dmg < 0.5 || this.pendente.remover.has(alvo)) return;
      alvo.hp -= dmg;
      if (alvo.hp <= 0) {
        this.pendente.remover.add(alvo);
        // Especialista atravessa o material que quebrou, sem perder muita velocidade.
        if (outro && outro.label === 'proj' && alvo.label === 'bloco' && (outro.p.alvo === alvo.mat || outro.p.alvo === 'tudo')) {
          const keep = outro.p.alvo === 'tudo' ? 0.55 : 0.75;
          this.pendente.manterVel = { body: outro, v: { x: outro.velocity.x * keep, y: outro.velocity.y * keep } };
        }
      }
    }

    explodir(x, y) {
      const R = 230;
      this.eventos.push({ t: 'bum', x, y, R });
      const corpos = this.todos();
      for (const c of corpos) {
        const dx = c.position.x - x, dy = c.position.y - y, d = Math.hypot(dx, dy);
        if (d > R || d < 1) continue;
        const k = 1 - d / R;
        if (c.isSleeping) M.Sleeping.set(c, false);
        const dv = 13 * k * Math.min(1, 3 / Math.sqrt(c.mass));
        M.Body.setVelocity(c, { x: c.velocity.x + dx / d * dv, y: c.velocity.y + dy / d * dv - 2 * k });
        M.Body.setAngularVelocity(c, c.angularVelocity + Math.sign(dx) * 0.08 * k);
        if (c.label === 'bloco' || c.label === 'inimigo') this.ferir(c, 140 * k, null);
      }
    }

    passo() {
      // vento empurra o personagem enquanto ele está no ar
      const p = this.proj;
      if (p && this.vento && !p.tocou) M.Body.setVelocity(p, { x: p.velocity.x + this.vento, y: p.velocity.y });
      // obstáculos que se movem
      const t = this.passos + 1;
      for (const c of this.moveis) {
        const s = Math.sin(t / c.per * Math.PI * 2);
        M.Body.setPosition(c, { x: c.ox + c.ax * s, y: c.oy - c.ay * s }, true);
      }
      M.Engine.update(this.engine, STEP);
      this.passos++;
      const pend = this.pendente;
      if (pend.manterVel) { M.Body.setVelocity(pend.manterVel.body, pend.manterVel.v); pend.manterVel = null; }
      if (pend.molaVel) { M.Body.setVelocity(pend.molaVel.body, pend.molaVel.v); pend.molaVel = null; }
      // remover o que quebrou (explosivos explodem, podendo quebrar mais coisas)
      let guarda = 0;
      while (pend.remover.size && guarda++ < 10) {
        const lista = [...pend.remover]; pend.remover.clear();
        for (const c of lista) {
          this.remover(c, true);
          if (c.mat === 'tnt') this.explodir(c.position.x, c.position.y);
        }
      }
      // fora da tela ou caiu na água
      for (const c of this.blocos.slice()) { const s = this.saiu(c); if (s) this.remover(c, s === 'agua' ? 'agua' : false); }
      for (const c of this.inimigos.slice()) { const s = this.saiu(c); if (s) this.remover(c, s === 'agua' ? 'agua' : true); }

      if (this.estado === 'voando') {
        this.voo++;
        if (p && this.voo % 3 === 0 && !p.parou) this.rastro.push({ x: p.position.x, y: p.position.y });
        if (p && !p.parou && p.tocou && p.speed < 1.5) p.parou = true;
        const tudoCalmo = this.todos().every(c => c.isSleeping || (c.speed < 0.25 && Math.abs(c.angularSpeed) < 0.02));
        this.calmo = tudoCalmo ? this.calmo + 1 : 0;
        const pSaiu = p && this.saiu(p);
        if (pSaiu === 'agua' && !p.splash) { p.splash = true; this.eventos.push({ t: 'agua', x: p.position.x, y: CHAO }); }
        if (pSaiu || (this.voo > 60 && this.calmo > 30) || this.voo > 720) this.fimDoTurno();
      }
    }

    naAgua(x) { return this.agua.some(([a, b]) => x > a && x < b); }
    saiu(c) {
      const x = c.position.x, y = c.position.y;
      if (y > CHAO + 40 && this.naAgua(x)) return 'agua';
      if (x < -400 || x > this.W + 400 || y > H + 400 || y < -4000) return 'fora';
      return null;
    }

    todos() { const l = this.blocos.concat(this.inimigos); if (this.proj) l.push(this.proj); return l; }

    remover(c, efeito) {
      const lista = c.label === 'bloco' ? this.blocos : this.inimigos;
      const i = lista.indexOf(c); if (i < 0) return;
      lista.splice(i, 1); M.Composite.remove(this.engine.world, c);
      for (const o of this.todos()) if (o.isSleeping) M.Sleeping.set(o, false);
      if (efeito === 'agua') this.eventos.push({ t: 'agua', x: c.position.x, y: CHAO });
      if (efeito === true || (efeito === 'agua' && c.label === 'inimigo'))
        this.eventos.push({ t: c.label === 'bloco' ? 'quebrou' : 'pof', x: c.position.x, y: efeito === 'agua' ? CHAO - 30 : c.position.y, mat: c.mat, w: c.w, h: c.h, chefe: c.tipo === 'chefe' });
    }

    fimDoTurno() {
      if (this.proj) { M.Composite.remove(this.engine.world, this.proj); this.proj = null; }
      this.ultimoRastro = this.rastro; this.rastro = [];
      if (this.inimigos.length === 0) {
        this.estado = 'fim'; this.resultado = 'venceu';
        const sobra = this.fila.length;
        this.estrelas = sobra >= 2 ? 3 : sobra === 1 ? 2 : 1;
      } else if (this.fila.length === 0) {
        this.estado = 'fim'; this.resultado = 'perdeu'; this.estrelas = 0;
      } else this.estado = 'mirar';
      this.eventos.push({ t: 'turno', resultado: this.resultado });
    }
  }

  G.Nucleo = { H, CHAO, STEP, GRAV, SLING, PUXAO_MAX, VEL_MAX, MATERIAIS, PERSONAGENS, ORDEM, ILHAS, FASES, Mundo, multiplicador };
})(typeof window !== 'undefined' ? window : globalThis);
