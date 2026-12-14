// Núcleo do jogo: física, materiais, personagens e fases. Sem DOM (dá para testar no Node).
(function (G) {
  const M = G.Matter;
  const W = 1600, H = 900, CHAO = 820;
  const STEP = 1000 / 60;
  const GRAV = 0.001 * STEP * STEP;          // aceleração da gravidade em px por passo²
  const SLING = { x: 240, y: 640 };
  const PUXAO_MAX = 160, VEL_MAX = 22;

  const MATERIAIS = {
    madeira: { nome: 'Madeira', hp: 70, dens: 0.0012 },
    gelo:    { nome: 'Gelo',    hp: 50, dens: 0.001 },
    pedra:   { nome: 'Pedra',   hp: 170, dens: 0.0028 },
    predio:  { nome: 'Prédio',  hp: 120, dens: 0.002 },
    cristal: { nome: 'Cristal', hp: 200, dens: 0.0018 },
    metal:   { nome: 'Metal',   hp: 260, dens: 0.004 },
  };

  // Personagens criados a partir dos desenhos do Bernardo.
  const PERSONAGENS = {
    lasca:   { nome: 'Lasca',   alvo: 'madeira', r: 30, dens: 0.004, peso: 1.0 },
    gelinho: { nome: 'Gelinho', alvo: 'gelo',    r: 26, dens: 0.004, peso: 0.8 },
    rocha:   { nome: 'Rocha',   alvo: 'pedra',   r: 42, dens: 0.010, peso: 1.6 },
    ovao:    { nome: 'Ovão',    alvo: 'predio',  r: 34, dens: 0.006, peso: 1.2 },
    faisca:  { nome: 'Faísca',  alvo: 'metal',   r: 26, dens: 0.010, peso: 1.3 },
    furao:   { nome: 'Furão',   alvo: 'cristal', r: 32, dens: 0.007, peso: 1.2 },
    brasa:   { nome: 'Brasa',   alvo: 'tudo',    r: 40, dens: 0.006, peso: 1.3 },
  };
  const ORDEM = ['lasca', 'gelinho', 'rocha', 'ovao', 'faisca', 'furao', 'brasa'];

  function multiplicador(p, mat) {
    if (p.alvo === 'tudo') return 1.7;
    return p.alvo === mat ? 4 : 0.35;
  }

  // ---------- Fases ----------
  // b(material, xCentro, alturaDaBase, largura, altura); e(x, alturaDaBase, raio); plat(x, alturaDaBase, largura, altura)
  function predio(f, x, andares, inimigos) {
    let base = 0;
    for (let i = 0; i < andares; i++) {
      f.b('predio', x - 62, base, 28, 100); f.b('predio', x + 62, base, 28, 100);
      if (inimigos.includes(i)) f.e(x, base, 22);
      f.b('predio', x, base + 100, 160, 24);
      base += 124;
    }
    if (inimigos.includes(andares)) f.e(x, base, 22);
  }

  const FASES = [
    { nome: 'Casinha de madeira', hpInimigo: 10, dica: 'Puxe o personagem para trás e solte. A Lasca quebra madeira!',
      chars: ['lasca', 'lasca', 'lasca'], mira: 1,
      montar(f) {
        f.b('madeira', 1150, 0, 24, 130); f.b('madeira', 1290, 0, 24, 130); f.b('madeira', 1220, 130, 190, 22);
        f.e(1220, 0); f.e(1220, 152);
        f.b('madeira', 1430, 0, 60, 60); f.e(1430, 60);
      } },
    { nome: 'Iglus de gelo', hpInimigo: 12, dica: 'O Gelinho é pequeno, mas quebra gelo fácil.',
      chars: ['gelinho', 'gelinho', 'gelinho', 'lasca'], mira: 1,
      montar(f) {
        f.b('gelo', 1100, 0, 26, 110); f.b('gelo', 1200, 0, 26, 110); f.b('gelo', 1150, 110, 150, 22); f.e(1150, 0, 22);
        f.b('gelo', 1150, 132, 60, 60); f.e(1150, 192, 20);
        f.b('gelo', 1330, 0, 26, 110); f.b('gelo', 1430, 0, 26, 110); f.b('gelo', 1380, 110, 150, 22); f.e(1380, 0, 22);
        f.b('gelo', 1380, 132, 60, 60); f.e(1380, 192, 20);
      } },
    { nome: 'Muralha de pedra', hpInimigo: 14, dica: 'O Rocha é pesado e quebra pedra. Quanto mais pesado, mais ele empurra.',
      chars: ['rocha', 'rocha', 'lasca', 'lasca'], mira: 1,
      montar(f) {
        f.b('pedra', 1040, 0, 50, 100); f.b('pedra', 1040, 100, 50, 100);
        f.e(1150, 0);
        f.b('madeira', 1250, 0, 24, 140); f.b('madeira', 1370, 0, 24, 140); f.b('madeira', 1310, 140, 170, 22);
        f.e(1310, 0); f.e(1310, 162);
        f.b('pedra', 1310, 162, 26, 26);
      } },
    { nome: 'Tudo misturado', hpInimigo: 16, dica: 'Agora a mira mostra só o começo do caminho. Imagine o resto da curva!',
      chars: ['lasca', 'gelinho', 'rocha', 'brasa'], mira: 0.6,
      montar(f) {
        f.b('pedra', 1100, 0, 30, 120); f.b('pedra', 1240, 0, 30, 120); f.b('madeira', 1170, 120, 180, 22);
        f.b('gelo', 1120, 142, 26, 100); f.b('gelo', 1220, 142, 26, 100); f.b('gelo', 1170, 242, 140, 22);
        f.e(1170, 0); f.e(1170, 142);
        f.b('madeira', 1420, 0, 60, 60); f.b('madeira', 1420, 60, 60, 60); f.e(1420, 120);
      } },
    { nome: 'Cidade dos Bagunços', hpInimigo: 18, dica: 'O Ovão é especialista em derrubar prédios.',
      chars: ['ovao', 'ovao', 'ovao', 'rocha'], mira: 0.6,
      montar(f) { predio(f, 1120, 2, [0, 2]); predio(f, 1400, 3, [1, 3]); } },
    { nome: 'Fortaleza de metal', hpInimigo: 20, dica: 'Metal é duro! Só a Faísca quebra metal de verdade.',
      chars: ['faisca', 'faisca', 'faisca', 'brasa'], mira: 0.45,
      montar(f) {
        f.b('metal', 1150, 0, 30, 100); f.b('metal', 1300, 0, 30, 100); f.b('metal', 1225, 100, 210, 24); f.e(1225, 0);
        f.b('madeira', 1170, 124, 22, 90); f.b('madeira', 1280, 124, 22, 90); f.b('madeira', 1225, 214, 150, 20); f.e(1225, 124);
        f.b('metal', 1460, 0, 60, 60); f.e(1460, 60);
      } },
    { nome: 'Caverna de cristal', hpInimigo: 22, dica: 'O Furão atravessa cristais. Mire alto para passar por cima!',
      chars: ['furao', 'furao', 'furao', 'faisca'], mira: 0.35,
      montar(f) {
        f.plat(1310, 0, 480, 120);
        f.b('cristal', 1120, 120, 30, 120); f.b('cristal', 1240, 120, 30, 120); f.b('cristal', 1180, 240, 160, 24); f.e(1180, 120);
        f.b('cristal', 1380, 120, 30, 140); f.b('cristal', 1500, 120, 30, 140); f.b('cristal', 1440, 260, 160, 24);
        f.e(1440, 120); f.e(1440, 284);
      } },
    { nome: 'Grande final', hpInimigo: 24, dica: 'Todos juntos! Escolha o personagem certo para cada material.',
      chars: ['gelinho', 'lasca', 'ovao', 'rocha', 'faisca', 'furao', 'brasa'], mira: 0.3,
      montar(f) {
        f.b('gelo', 930, 0, 26, 100); f.b('gelo', 1030, 0, 26, 100); f.b('gelo', 980, 100, 140, 22); f.e(980, 0, 20);
        predio(f, 1200, 2, [0, 2]);
        f.plat(1450, 0, 260, 100);
        f.b('metal', 1370, 100, 26, 90); f.b('metal', 1530, 100, 26, 90); f.b('cristal', 1450, 190, 200, 22); f.e(1450, 100);
        f.b('madeira', 1450, 212, 60, 60); f.e(1450, 272, 20);
      } },
  ];

  // ---------- Mundo ----------
  class Mundo {
    constructor(idx) {
      this.idx = idx; this.fase = FASES[idx];
      const e = this.engine = M.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
      this.blocos = []; this.inimigos = []; this.estaticos = []; this.eventos = [];
      this.passos = 0; this.fila = this.fase.chars.slice(); this.sel = 0;
      this.estado = 'mirar'; this.resultado = null; this.proj = null;
      this.rastro = []; this.ultimoRastro = []; this.quebrasNoVoo = [];
      const chao = M.Bodies.rectangle(W / 2, CHAO + 200, W * 4, 400, { isStatic: true, friction: 1, label: 'chao' });
      M.Composite.add(e.world, chao);
      const f = {
        b: (mat, x, base, w, h) => {
          const m = MATERIAIS[mat];
          const c = M.Bodies.rectangle(x, CHAO - base - h / 2, w, h, { density: m.dens, friction: 0.8, frictionStatic: 1, restitution: 0.05, label: 'bloco' });
          c.mat = mat; c.hp = m.hp; c.hpMax = m.hp; c.w = w; c.h = h;
          this.blocos.push(c); M.Composite.add(e.world, c);
        },
        e: (x, base, r = 24) => {
          const c = M.Bodies.circle(x, CHAO - base - r, r, { density: 0.002, friction: 0.8, restitution: 0.1, label: 'inimigo' });
          c.hp = this.fase.hpInimigo || 12; c.r = r; this.inimigos.push(c); M.Composite.add(e.world, c);
        },
        plat: (x, base, w, h) => {
          const c = M.Bodies.rectangle(x, CHAO - base - h / 2, w, h, { isStatic: true, friction: 1, label: 'plat' });
          c.w = w; c.h = h; this.estaticos.push(c); M.Composite.add(e.world, c);
        },
      };
      this.fase.montar(f);
      this.chao = chao;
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

    // Mesma integração do motor: a mira é a física de verdade.
    prever(vx, vy, x0, y0, fracao) {
      const pts = []; let x = x0, y = y0;
      const max = Math.max(8, Math.round(200 * fracao));
      for (let i = 0; i < max; i++) {
        vy += GRAV; x += vx; y += vy;
        if (y > CHAO || x > W + 50) break;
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
      b.chave = key; b.p = p;
      M.Composite.add(this.engine.world, b);
      M.Body.setVelocity(b, { x: v.vx, y: v.vy });
      this.proj = b; this.estado = 'voando'; this.voo = 0; this.calmo = 0; this.rastro = [{ x: b.position.x, y: b.position.y }];
      this.eventos.push({ t: 'lancou', chave: key });
      return true;
    }

    colisoes(pairs) {
      if (this.passos < 90) return; // estrutura se acomodando
      for (const pr of pairs) {
        const a = pr.bodyA, b = pr.bodyB;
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
        dmg = r * r * 0.6;
      }
      if (dmg < 0.5) return;
      alvo.hp -= dmg;
      if (alvo.hp <= 0) {
        this.pendente.remover.add(alvo);
        // Especialista atravessa o material que quebrou, sem perder muita velocidade.
        if (outro.label === 'proj' && alvo.label === 'bloco' && (outro.p.alvo === alvo.mat || outro.p.alvo === 'tudo')) {
          const keep = outro.p.alvo === 'tudo' ? 0.55 : 0.75;
          this.pendente.manterVel = { body: outro, v: { x: outro.velocity.x * keep, y: outro.velocity.y * keep } };
        }
      }
    }

    passo() {
      M.Engine.update(this.engine, STEP);
      this.passos++;
      const pend = this.pendente;
      if (pend.manterVel) { M.Body.setVelocity(pend.manterVel.body, pend.manterVel.v); pend.manterVel = null; }
      for (const c of pend.remover) this.remover(c, true);
      pend.remover.clear();
      // fora da tela
      for (const c of this.blocos.slice()) if (fora(c)) this.remover(c, false);
      for (const c of this.inimigos.slice()) if (fora(c)) this.remover(c, true);

      if (this.estado === 'voando') {
        this.voo++;
        const p = this.proj;
        if (p && this.voo % 3 === 0 && !p.parou) this.rastro.push({ x: p.position.x, y: p.position.y });
        if (p && !p.parou && (p.position.y > CHAO - p.p.r - 2 && p.speed < 2)) p.parou = true;
        const tudoCalmo = this.todos().every(c => c.isSleeping || (c.speed < 0.25 && Math.abs(c.angularSpeed) < 0.02));
        this.calmo = tudoCalmo ? this.calmo + 1 : 0;
        const saiu = p && fora(p);
        if (saiu || (this.voo > 60 && this.calmo > 30) || this.voo > 600) this.fimDoTurno();
      }
    }

    todos() { const l = this.blocos.concat(this.inimigos); if (this.proj) l.push(this.proj); return l; }

    remover(c, efeito) {
      const lista = c.label === 'bloco' ? this.blocos : this.inimigos;
      const i = lista.indexOf(c); if (i < 0) return;
      lista.splice(i, 1); M.Composite.remove(this.engine.world, c);
      // acorda vizinhos
      for (const o of this.todos()) if (o.isSleeping) M.Sleeping.set(o, false);
      if (efeito) this.eventos.push({ t: c.label === 'bloco' ? 'quebrou' : 'pof', x: c.position.x, y: c.position.y, mat: c.mat, w: c.w, h: c.h, ang: c.angle });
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
  function fora(c) { return c.position.x < -200 || c.position.x > W + 200 || c.position.y > H + 200; }

  G.Nucleo = { W, H, CHAO, STEP, GRAV, SLING, PUXAO_MAX, VEL_MAX, MATERIAIS, PERSONAGENS, ORDEM, FASES, Mundo, multiplicador };
})(typeof window !== 'undefined' ? window : globalThis);
