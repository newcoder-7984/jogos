// Geringonça: monta o mundo da física (Matter.js) a partir de uma fase e das peças colocadas.
// Usado pelo jogo (navegador) e pelo teste das fases (node), para dar o mesmo resultado nos dois.
(function (raiz) {
  const M = raiz.Matter || require('./matter.min.js');
  const C = 40, COLS = 12, LINS = 9, W = COLS * C, H = LINS * C;
  const RAD = Math.PI / 180;
  // ângulos que cada peça percorre a cada toque
  const ANGULOS = { rampa: [20, 35, 0, -20, -35], trampolim: [30, 45, 0, -30, -45], gangorra: [-18, 18], ventilador: [0, 180, -90], esteira: [0, 180] };
  const MOVEIS = ['bola', 'biscoito', 'caixa', 'bigorna', 'gangorra'];
  const MOLA = 11.5; // impulso do trampolim
  const VENTO = 0.5, ALCANCE = 5; // força e alcance (em casas) do ventilador

  function corposDe(p) {
    const B = M.Bodies, x = p.x * C, y = p.y * C, a = (p.a || 0) * RAD, out = [];
    const est = (b) => { b.estatico = true; return b; };
    switch (p.t) {
      case 'bloco': out.push(B.rectangle(x, y, p.w * C, p.h * C, { isStatic: true, angle: a, friction: 0.4 })); break;
      case 'rampa': out.push(B.rectangle(x, y, (p.l || 3) * C, 0.3 * C, { isStatic: true, angle: a, friction: 0.05 })); break;
      case 'trampolim': { const b = B.rectangle(x, y, 1.6 * C, 0.4 * C, { isStatic: true, angle: a, friction: 0.2 }); b.mola = true; out.push(b); break; }
      // bola desliza sem girar na física (rola de verdade só no desenho): fica previsível e não perde velocidade à toa
      case 'bola': out.push(B.circle(x, y, 0.4 * C, { restitution: 0.4, friction: 0, frictionStatic: 0, frictionAir: 0.004, density: 0.0015, inertia: Infinity })); break;
      case 'basquete': out.push(B.circle(x, y, 0.42 * C, { restitution: 0.72, friction: 0, frictionStatic: 0, frictionAir: 0.002, density: 0.0012, inertia: Infinity })); break;
      case 'boliche': out.push(B.circle(x, y, 0.4 * C, { restitution: 0.05, friction: 0, frictionStatic: 0, frictionAir: 0.002, density: 0.02, inertia: Infinity })); break;
      case 'balao': { const b = B.circle(x, y, 0.4 * C, { restitution: 0.3, friction: 0, frictionStatic: 0, frictionAir: 0.04, density: 0.0008, inertia: Infinity }); b.sobe = true; out.push(b); break; }
      case 'esteira': { const b = B.rectangle(x, y, 3 * C, 0.36 * C, { isStatic: true, friction: 0.8 }); b.esteira = { dir: (p.a || 0) === 180 ? -1 : 1, ligada: !!p.ligada }; out.push(b); break; }
      case 'hamster': { const b = B.rectangle(x, y, 1.1 * C, 1.1 * C, { isStatic: true, friction: 0.3 }); b.hamster = true; out.push(b); break; }
      case 'aro': {
        // cesta de basquete: tabela + aro (duas pontinhas). vira = tabela do lado esquerdo
        const v = p.vira ? -1 : 1, o = { isStatic: true, restitution: 0.4, friction: 0.05 };
        out.push(B.rectangle(x + v * 0.8 * C, y - 0.7 * C, 0.16 * C, 1.9 * C, o));
        out.push(B.circle(x - v * 0.62 * C, y, 0.07 * C, o));
        out.push(B.circle(x + v * 0.66 * C, y, 0.07 * C, o));
        break;
      }
      case 'biscoito': out.push(B.circle(x, y, 0.36 * C, { restitution: 0.25, friction: 0, frictionStatic: 0, frictionAir: 0.006, density: 0.0015, inertia: Infinity })); break;
      case 'caixa': out.push(B.rectangle(x, y, 0.9 * C, 0.9 * C, { angle: a, friction: 0.5, density: 0.002 })); break;
      case 'bigorna': out.push(B.rectangle(x, y, 1.1 * C, 0.7 * C, { angle: a, friction: 0.6, density: 0.03 })); break;
      case 'ventilador': { const b = B.rectangle(x, y, 0.9 * C, 0.9 * C, { isStatic: true, angle: a, friction: 0.3 }); b.vento = true; out.push(b); break; }
      case 'gangorra': out.push(B.rectangle(x, y, 4 * C, 0.25 * C, { angle: a, friction: 0.15, density: 0.002 })); break;
      case 'cesta': {
        const o = { isStatic: true, friction: 0.3 };
        out.push(B.rectangle(x, y - 0.1 * C, 1.8 * C, 0.2 * C, o));
        out.push(B.rectangle(x - 0.8 * C, y - 0.6 * C, 0.2 * C, 1.2 * C, o));
        out.push(B.rectangle(x + 0.8 * C, y - 0.6 * C, 0.2 * C, 1.2 * C, o));
        break;
      }
    }
    return out;
  }

  function mundo(fase, colocadas) {
    const E = M.Engine.create();
    E.gravity.y = 1; E.positionIterations = 10; E.velocityIterations = 8;
    const itens = [], molas = [], dinamicos = [], ventos = [], esteiras = [], hamsters = [], baloes = [];
    let obj = null, alvo = null, estrela = null;
    for (const p of fase.cena.concat(colocadas || [])) {
      const it = { p, corpos: corposDe(p) };
      for (const b of it.corpos) { M.Composite.add(E.world, b); if (b.mola) molas.push(b); if (b.vento) ventos.push(b); if (b.esteira) esteiras.push(b); if (b.hamster) hamsters.push(b); if (b.sobe) baloes.push(b); if (!b.isStatic) dinamicos.push(b); }
      if (p.t === 'gangorra') {
        it.eixo = { x: p.x * C, y: p.y * C };
        M.Composite.add(E.world, M.Constraint.create({ bodyA: it.corpos[0], pointB: it.eixo, length: 0, stiffness: 1 }));
      }
      if (['bola', 'biscoito', 'basquete'].includes(p.t) && (p.obj || !obj)) obj = it.corpos[0];
      if (p.t === 'cesta' || p.t === 'cachorro' || p.t === 'aro') alvo = it;
      if (p.t === 'estrela') estrela = it;
      itens.push(it);
    }
    // a roda de hamster liga a esteira que estiver perto dela
    for (const e of esteiras) if (hamsters.some(h => Math.hypot(h.position.x - e.position.x, h.position.y - e.position.y) < 2.6 * C)) e.esteira.ligada = true;
    const pulos = new Set();
    M.Events.on(E, 'collisionStart', ev => {
      for (const par of ev.pairs) {
        if (par.bodyA.mola && !par.bodyB.isStatic) { par.bodyB.parent._mola = par.bodyA; pulos.add(par.bodyB.parent); }
        if (par.bodyB.mola && !par.bodyA.isStatic) { par.bodyA.parent._mola = par.bodyB; pulos.add(par.bodyA.parent); }
      }
    });
    const st = { E, ventos, esteiras, itens, obj, alvo, estrela, dinamicos, passos: 0, noAlvo: 0, ganhou: false, pegouEstrela: false, pulou: 0 };
    st.passo = function () {
      // ventilador: empurra o que estiver na frente dele (mais forte perto)
      for (const v of ventos) {
        const dx = Math.cos(v.angle), dy = Math.sin(v.angle);
        for (const b of dinamicos) {
          const rx = b.position.x - v.position.x, ry = b.position.y - v.position.y;
          const frente = rx * dx + ry * dy, lado = Math.abs(-rx * dy + ry * dx);
          if (frente > 0.3 * C && frente < ALCANCE * C && lado < 0.75 * C) {
            const f = VENTO * (1 - frente / ((ALCANCE + 0.5) * C)) * (b.density > 0.01 ? 0.15 : 1);
            M.Body.setVelocity(b, { x: b.velocity.x + dx * f, y: b.velocity.y + dy * f });
          }
        }
      }
      // balão sobe
      for (const b of baloes) M.Body.setVelocity(b, { x: b.velocity.x, y: Math.max(b.velocity.y - 0.42, -2.2) });
      M.Engine.update(E, 1000 / 60);
      // esteira ligada carrega o que está em cima
      for (const par of E.pairs.list) {
        if (!par.isActive) continue;
        const a = par.bodyA, b = par.bodyB, e = a.esteira ? a : (b.esteira ? b : null), o = e === a ? b.parent : a.parent;
        if (!e || !e.esteira.ligada || o.isStatic) continue;
        if (o.position.y > e.position.y) continue;
        const alvoV = e.esteira.dir * 3.2;
        M.Body.setVelocity(o, { x: o.velocity.x + (alvoV - o.velocity.x) * 0.25, y: o.velocity.y });
      }
      // trampolim: empurra para fora com força fixa
      for (const b of pulos) {
        const ang = b._mola.angle, nx = Math.sin(ang), ny = -Math.cos(ang);
        const v = b.velocity, vn = v.x * nx + v.y * ny;
        const vt = 0.3;
        M.Body.setVelocity(b, { x: (v.x - vn * nx) * vt + nx * MOLA, y: (v.y - vn * ny) * vt + ny * MOLA });
        st.pulou++;
      }
      pulos.clear();
      st.passos++;
      if (estrela && !st.pegouEstrela) {
        const ex = estrela.p.x * C, ey = estrela.p.y * C;
        for (const b of dinamicos) if (Math.hypot(b.position.x - ex, b.position.y - ey) < 0.75 * C) st.pegouEstrela = true;
      }
      if (obj && alvo && !st.ganhou) {
        if (alvo.p.t === 'aro') {
          // só vale cesta se a bola entrou por cima do aro
          const ax = alvo.p.x * C, ay = alvo.p.y * C, px = obj.position.x, py = obj.position.y;
          if (Math.abs(px - ax) < 0.6 * C && py < ay) st.acima = true;
          else if (Math.abs(px - ax) >= 0.6 * C || py > ay + 1.2 * C) st.acima = false;
          if (st.acima && dentro(alvo.p, obj.position)) st.noAlvo++; else st.noAlvo = 0;
        } else if (dentro(alvo.p, obj.position)) st.noAlvo++; else st.noAlvo = 0;
        if (st.noAlvo >= 20 || (alvo.p.t === 'aro' && st.noAlvo >= 2 && obj.velocity.y > 0)) st.ganhou = true;
      }
      st.perdido = !obj || obj.position.y > H + 3 * C || obj.position.x < -3 * C || obj.position.x > W + 3 * C;
    };
    return st;
  }

  function dentro(p, pos) {
    const x = p.x * C, y = p.y * C;
    if (p.t === 'aro') return Math.abs(pos.x - x) < 0.45 * C && pos.y > y + 0.05 * C && pos.y < y + 0.9 * C;
    if (p.t === 'cesta') return Math.abs(pos.x - x) < 0.72 * C && pos.y < y - 0.05 * C && pos.y > y - 1.25 * C;
    if (p.t === 'cachorro') return Math.hypot(pos.x - (x + (p.vira ? 0.55 : -0.55) * C), pos.y - (y + 0.25 * C)) < 0.7 * C;
    return false;
  }

  // peça colocada encosta em outra coisa? (não deixa sobrepor)
  function sobrepoe(fase, colocadas, i) {
    const novo = corposDe(colocadas[i]);
    const outros = [];
    fase.cena.concat(colocadas).forEach((p, j) => {
      if (j !== fase.cena.length + i && !['estrela', 'cachorro'].includes(p.t)) outros.push(...corposDe(p));
      // o cano que solta a bola também ocupa lugar
      if (p.cano && p.y > 1) { const h = (p.y - 0.4) * C; outros.push(M.Bodies.rectangle(p.x * C, h / 2, 1.1 * C, h, { isStatic: true })); }
    });
    const p = colocadas[i];
    if (p.x < 0.3 || p.x > COLS - 0.3 || p.y < 0.3 || p.y > LINS - 0.3) return true;
    for (const b of novo) for (const o of outros) { const c = M.Collision.collides(b, o); if (c && c.collided && c.depth > 1) return true; }
    return false;
  }

  // simula até ganhar ou acabar o tempo (para o teste das fases)
  function simular(fase, colocadas, max) {
    const s = mundo(fase, colocadas);
    while (s.passos < (max || 900) && !s.ganhou) s.passo();
    return { ganhou: s.ganhou, estrela: s.pegouEstrela, passos: s.passos };
  }

  const G = { C, COLS, LINS, W, H, ANGULOS, MOVEIS, corposDe, mundo, dentro, sobrepoe, simular, M };
  if (typeof module !== 'undefined') module.exports = G; else raiz.Fisica = G;
})(typeof window !== 'undefined' ? window : globalThis);
