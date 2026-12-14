// Geringonça: telas, bandeja, arrastar/girar peças, ligar a máquina, estrelas e progresso.
(function () {
  const { C, W, H, ANGULOS } = Fisica;
  const $ = (s) => document.querySelector(s);
  const CHAVE = 'geringonca-v1';
  let salvo = {};
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { }
  salvo.estrelas = salvo.estrelas || {};
  const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) { } };

  // ---------- sons (bem curtinhos, feitos na hora) ----------
  let ac = null;
  function som(tipo) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      const nota = (f, ini, dur, forma, vol) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = forma || 'sine'; o.frequency.setValueAtTime(f, t + ini);
        g.gain.setValueAtTime(0.0001, t + ini); g.gain.exponentialRampToValueAtTime(vol || 0.18, t + ini + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + ini + dur);
        o.connect(g).connect(ac.destination); o.start(t + ini); o.stop(t + ini + dur + 0.02);
        return o;
      };
      if (tipo === 'poe') nota(520, 0, 0.12, 'triangle');
      else if (tipo === 'gira') nota(760, 0, 0.07, 'square', 0.06);
      else if (tipo === 'tira') nota(300, 0, 0.12, 'triangle');
      else if (tipo === 'mola') { const o = nota(300, 0, 0.25, 'sine', 0.15); o.frequency.exponentialRampToValueAtTime(900, t + 0.2); }
      else if (tipo === 'estrela') { nota(1046, 0, 0.12, 'triangle', 0.12); nota(1568, 0.07, 0.18, 'triangle', 0.12); }
      else if (tipo === 'ganhou') [523, 659, 784, 1046].forEach((f, i) => nota(f, i * 0.11, 0.3, 'triangle', 0.16));
      else if (tipo === 'erro') { nota(330, 0, 0.18, 'triangle', 0.12); nota(262, 0.15, 0.25, 'triangle', 0.12); }
      else if (tipo === 'liga') nota(392, 0, 0.1, 'square', 0.06);
    } catch (e) { }
  }

  // ---------- telas ----------
  function mostra(id) {
    for (const t of document.querySelectorAll('.tela')) t.classList.toggle('oculta', t.id !== id);
    demoLigada = id === 'inicio';
    if (id === 'fases') montaFases();
    if (id === 'jogo') ajusta();
  }
  Telas.voltar('#inicio');
  $('#bt-jogar').onclick = () => { som('poe'); mostra('fases'); };
  $('#bt-inicio').onclick = () => mostra('inicio');
  $('#bt-fases').onclick = () => { modo = 'editar'; mostra('fases'); };

  const MUNDOS = { 1: ['Mundo 1', 'Rampas e molas', '🛝'], 2: ['Mundo 2', 'Gangorras e pesos', '⚖️'], 3: ['Mundo 3', 'Ventania', '🌬️'], 4: ['Mundo 4', 'Desafios', '🏆'], 5: ['Mundo 5', 'Oficina maluca', '🏀'] };
  function liberada(i) {
    if (i === 0 || (salvo.estrelas[i - 1] || 0) > 0) return true;
    // os mundos 3, 4 e 5 abrem juntos quando o Mundo 2 termina
    const ini = FASES.findIndex(f => f.mundo === FASES[i].mundo), fim2 = FASES.map(f => f.mundo).lastIndexOf(2);
    return FASES[i].mundo >= 3 && ini === i && (salvo.estrelas[fim2] || 0) > 0;
  }
  function montaFases() {
    const box = $('#mundos'); box.innerHTML = '';
    for (const m of Object.keys(MUNDOS)) {
      const d = document.createElement('div'); d.className = 'mundo';
      d.innerHTML = `<h3>${MUNDOS[m][2]} ${MUNDOS[m][0]} <small>${MUNDOS[m][1]}</small></h3><div class="botoes-fase"></div>`;
      const g = d.querySelector('.botoes-fase');
      FASES.forEach((f, i) => {
        if (String(f.mundo) !== m) return;
        const b = document.createElement('button');
        const est = salvo.estrelas[i] || 0;
        if (liberada(i)) {
          b.className = 'bt-fase m' + m;
          b.innerHTML = `${i + 1}<span class="est">${'<b>★</b>'.repeat(est)}${'★'.repeat(3 - est)}</span>`;
          b.onclick = () => { som('poe'); abre(i); };
        } else { b.className = 'bt-fase trancada'; b.textContent = '🔒'; }
        g.appendChild(b);
      });
      box.appendChild(d);
    }
  }

  // ---------- estado da fase ----------
  let atual = 0, fase = null, colocadas = [], modo = 'editar', sim = null, mundoEdicao = null, usouDica = false;
  let arrasto = null, dica = null, tFalha = 0, parado = 0, ultimoPulo = 0, molaAte = 0, confete = [], pegouAntes = false;
  const cv = $('#cv'), ctx = cv.getContext('2d');
  let escala = 1;

  function abre(i) {
    atual = i; fase = FASES[i]; colocadas = []; modo = 'editar'; sim = null; usouDica = false; dica = null; confete = [];
    $('#num-fase').textContent = `Fase ${i + 1} de ${FASES.length}`;
    $('#nome-fase').textContent = fase.nome;
    const alvo = fase.cena.find(p => ['cesta', 'cachorro', 'aro'].includes(p.t));
    const obj = fase.cena.find(p => p.obj) || fase.cena.find(p => ['bola', 'biscoito', 'basquete'].includes(p.t));
    $('#meta').textContent = obj && obj.t === 'basquete' ? '🏀 → cesta' : `${obj && obj.t === 'biscoito' ? '🍪' : '⚽'} → ${alvo && alvo.t === 'cachorro' ? '🐶' : '🧺'}`;
    $('#fim').classList.add('oculta');
    montaBandeja(); refaz(); mostra('jogo'); atualizaBotoes();
    if (fase.sobra) setTimeout(() => aviso('Desafio: nem todas as peças são necessárias! 🤔'), 400);
    else if (fase.bandeja.some(p => p.t === 'ventilador') && !FASES.slice(0, i).some(f => f.bandeja.some(p => p.t === 'ventilador'))) setTimeout(() => aviso('Peça nova: o ventilador sopra a bola! 🌬️'), 400);
  }

  function refaz() { mundoEdicao = Fisica.mundo(fase, colocadas); }

  function montaBandeja() {
    const b = $('#bandeja'); b.innerHTML = '';
    fase.bandeja.forEach((p, i) => {
      const el = document.createElement('div'); el.className = 'peca'; el.dataset.i = i;
      const c = document.createElement('canvas'); el.appendChild(c); Desenho.icone(c, p);
      el.addEventListener('pointerdown', (e) => pegaDaBandeja(e, i));
      b.appendChild(el);
    });
    atualizaBandeja();
  }
  function atualizaBandeja() {
    const usadas = new Set(colocadas.map(p => p.ib));
    const els = document.querySelectorAll('#bandeja .peca');
    els.forEach(el => el.classList.toggle('usada', usadas.has(+el.dataset.i)));
    // a primeira peça ainda não usada fica pulando, chamando a criança (só no começo)
    const livre = [...els].find(el => !usadas.has(+el.dataset.i));
    els.forEach(el => el.classList.toggle('puxe', el === livre && colocadas.length === 0 && modo === 'editar'));
  }
  function atualizaBotoes() {
    $('#bt-play').textContent = modo === 'rodando' ? '■' : '▶';
    $('#bt-play').classList.toggle('rodando', modo === 'rodando');
    $('#bt-reset').classList.toggle('pisca', false);
  }

  // ---------- tamanho do palco ----------
  function ajusta() {
    const area = document.querySelector('#jogo .area'), pain = document.querySelector('#jogo .painel');
    if ($('#jogo').classList.contains('oculta')) return;
    const deitado = Telas.deitado(), m = 8 * Telas.u();
    const lw = area.clientWidth - (deitado ? pain.offsetWidth : 0) - 2 * m;
    const lh = area.clientHeight - (deitado ? 0 : pain.offsetHeight) - m;
    escala = Math.max(0.3, Math.min(lw / W, lh / H));
    const d = Telas.dpr();
    cv.style.width = Math.floor(W * escala) + 'px'; cv.style.height = Math.floor(H * escala) + 'px';
    cv.width = Math.floor(W * escala * d); cv.height = Math.floor(H * escala * d);
  }
  Telas.aoMudar(ajusta);

  // ---------- arrastar e girar ----------
  function paraCena(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, dentro: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
  }
  const enc = (v, max) => Math.max(0.5, Math.min(max - 0.5, Math.round(v / C * 2) / 2));
  function cabe(p, k) {
    const lista = colocadas.slice(); if (k === undefined) { lista.push(p); k = lista.length - 1; } else lista[k] = p;
    return !Fisica.sobrepoe(fase, lista, k);
  }

  function pegaDaBandeja(e, i) {
    if (modo !== 'editar') return voltaEditar();
    if (colocadas.some(p => p.ib === i)) return;
    e.preventDefault();
    const p = Object.assign({}, fase.bandeja[i], { ib: i, solta: true });
    p.a = (ANGULOS[p.t] || [0])[0];
    // no toque, a peça fica um pouco acima do dedo para a criança ver onde vai soltar
    arrasto = { p, novo: true, sobe: e.pointerType === 'touch' ? 50 : 0, id: e.pointerId, moveu: true };
    moveArrasto(e);
  }

  cv.addEventListener('pointerdown', (e) => {
    if (modo !== 'editar') { if (modo === 'rodando') voltaEditar(); return; }
    const q = paraCena(e);
    // procura a peça solta mais perto do toque
    let melhor = -1, dist = 1e9;
    colocadas.forEach((p, k) => {
      const [hw, hh] = Desenho.meia(p), a = (p.a || 0) * Math.PI / 180;
      const dx = q.x - p.x * C, dy = q.y - p.y * C;
      const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
      const folga = 16;
      if (Math.abs(lx) < hw + folga && Math.abs(ly) < hh + folga + 6) { const d = Math.hypot(lx / (hw + 1), ly); if (d < dist) { dist = d; melhor = k; } }
    });
    if (melhor < 0) return;
    e.preventDefault();
    const p = colocadas[melhor];
    arrasto = { p: Object.assign({}, p), k: melhor, orig: Object.assign({}, p), sobe: 0, id: e.pointerId, moveu: false, x0: e.clientX, y0: e.clientY,
      dx: p.x * C - q.x, dy: p.y * C - q.y };
  });

  function moveArrasto(e) {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    if (!arrasto.moveu && Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) < 8) return;
    arrasto.moveu = true;
    const q = paraCena(e), r = cv.getBoundingClientRect();
    const sobe = arrasto.sobe * (W / r.width);
    arrasto.dentro = q.dentro;
    arrasto.p.x = enc(q.x + (arrasto.dx || 0), 12); arrasto.p.y = enc(q.y + (arrasto.dy || 0) - sobe, 9);
    arrasto.px = q.x + (arrasto.dx || 0); arrasto.py = q.y + (arrasto.dy || 0) - sobe;
    arrasto.ok = q.dentro && cabe(arrasto.p, arrasto.k);
  }
  addEventListener('pointermove', moveArrasto);
  addEventListener('pointerup', soltaArrasto);
  addEventListener('pointercancel', soltaArrasto);
  function soltaArrasto(e) {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const a = arrasto; arrasto = null;
    if (!a.moveu) { gira(a.k); return; }
    if (a.novo) {
      if (a.ok) { colocadas.push(a.p); som('poe'); dica = null; }
    } else if (!a.dentro) { colocadas.splice(a.k, 1); som('tira'); }
    else if (a.ok) { colocadas[a.k] = a.p; som('poe'); }
    refaz(); atualizaBandeja();
  }
  function gira(k) {
    const p = colocadas[k], lista = ANGULOS[p.t];
    if (!lista) { aviso('Essa peça não gira. Arraste para mudar de lugar.'); return; }
    let i = lista.indexOf(p.a);
    for (let n = 1; n <= lista.length; n++) {
      const q = Object.assign({}, p, { a: lista[(i + n) % lista.length] });
      if (cabe(q, k)) { colocadas[k] = q; som('gira'); refaz(); return; }
    }
  }

  // ---------- ligar a máquina ----------
  $('#bt-play').onclick = () => { if (modo === 'rodando') voltaEditar(); else if (modo === 'editar') liga(); };
  $('#bt-reset').onclick = () => {
    if (modo === 'rodando') return voltaEditar();
    if (colocadas.length) { colocadas = []; som('tira'); refaz(); atualizaBandeja(); }
  };
  $('#bt-dica').onclick = () => {
    if (modo !== 'editar') voltaEditar();
    // mostra onde vai a primeira peça da resposta que ainda não está no lugar
    const falta = fase.solucao.find(s => !colocadas.some(p => p.t === s.t && p.x === s.x && p.y === s.y && (p.a || 0) === (s.a || 0)));
    if (!falta) { aviso('Tudo no lugar! Aperte ▶'); return; }
    usouDica = true; dica = { p: Object.assign({ solta: true }, falta), ate: performance.now() + 3500 };
    aviso(colocadas.length ? 'Tente colocar a peça aqui 👆' : 'Arraste a peça para o lugar amarelo');
    som('estrela');
  };
  function liga() {
    if (!fase.sobra && colocadas.length < fase.bandeja.length) {
      const falta = fase.bandeja.length - colocadas.length;
      aviso(falta === 1 ? 'Ainda falta colocar 1 peça! (mas pode testar)' : `Ainda faltam ${falta} peças! (mas pode testar)`);
    }
    sim = Fisica.mundo(fase, colocadas); modo = 'rodando'; tFalha = 0; parado = 0; ultimoPulo = 0; pegouAntes = false; acum = 0;
    som('liga'); atualizaBotoes(); atualizaBandeja();
  }
  function voltaEditar() {
    modo = 'editar'; sim = null; confete = []; $('#fim').classList.add('oculta'); refaz(); atualizaBotoes(); atualizaBandeja();
  }
  let avisoT = 0;
  function aviso(txt) {
    const a = $('#aviso'); a.textContent = txt; a.classList.add('mostra');
    clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('mostra'), 2600);
  }

  function ganhou() {
    modo = 'fim';
    const est = 1 + (sim.pegouEstrela ? 1 : 0) + (usouDica ? 0 : 1);
    salvo.estrelas[atual] = Math.max(salvo.estrelas[atual] || 0, est); guarda();
    som('ganhou');
    for (let i = 0; i < 70; i++) confete.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.45, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 3,
      c: ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7'][i % 5], r: Math.random() * 6, g: Math.random() * 6 });
    setTimeout(() => {
      if (modo !== 'fim') return;
      const spans = document.querySelectorAll('#fim-estrelas span');
      spans.forEach((s, i) => { s.classList.remove('on'); void s.offsetWidth; s.classList.toggle('on', i < est); });
      const ultima = atual === FASES.length - 1;
      $('#fim-titulo').textContent = ultima ? 'Você terminou! 🏆' : ['Conseguiu! 🎉', 'Que máquina! 🤩', 'Muito bem! 🎉'][atual % 3];
      $('#fim-texto').textContent = est === 3 ? 'Três estrelas!' : (!sim.pegouEstrela ? 'Dá para pegar a ⭐ no caminho?' : 'Agora tente sem a dica 💡');
      $('#bt-proxima').textContent = ultima ? 'Fases ▶' : 'Próxima ▶';
      $('#fim').classList.remove('oculta');
    }, 900);
  }
  $('#bt-denovo').onclick = () => { voltaEditar(); };
  $('#bt-proxima').onclick = () => { if (atual < FASES.length - 1) abre(atual + 1); else mostra('fases'); };

  // ---------- laço de desenho ----------
  let acum = 0, antes = performance.now();
  function quadro(agora) {
    const dt = Math.min(100, agora - antes); antes = agora;
    if (!$('#jogo').classList.contains('oculta') && fase) {
      if ((modo === 'rodando' || modo === 'fim') && sim) {
        acum += dt; let n = 0;
        while (acum >= 1000 / 60 && n < 5) {
          sim.passo(); acum -= 1000 / 60; n++;
          if (sim.pulou !== ultimoPulo) { ultimoPulo = sim.pulou; som('mola'); molaAte = agora / 1000 + 0.12; }
          if (sim.pegouEstrela && !pegouAntes) { pegouAntes = true; som('estrela'); }
          if (modo === 'rodando' && sim.ganhou) ganhou();
        }
        if (modo === 'rodando') verificaFalha();
      }
      desenha(agora / 1000);
    }
    if (demoLigada) demo(agora, dt);
    requestAnimationFrame(quadro);
  }
  function verificaFalha() {
    const lento = sim.dinamicos.every(b => b.speed < 0.08 && Math.abs(b.angularSpeed) < 0.01);
    parado = lento ? parado + 1 : 0;
    if (sim.perdido || parado > 50 || sim.passos > 60 * 12) {
      if (!tFalha) {
        tFalha = 1; som('erro');
        aviso(['Quase! Mexa nas peças e tente de novo 💪', 'Ops! Gire ou mude uma peça 🔧', 'Não foi dessa vez. Tente outro jeito!'][Math.floor(Math.random() * 3)]);
        $('#bt-reset').classList.add('pisca');
        setTimeout(() => { if (modo === 'rodando' && tFalha) voltaEditar(); }, 1600);
      }
    }
  }
  function desenha(t) {
    const d = Telas.dpr();
    ctx.setTransform(escala * d, 0, 0, escala * d, 0, 0);
    const s = sim || mundoEdicao;
    const escondida = arrasto && !arrasto.novo ? colocadas[arrasto.k] : null;
    // durante o arrasto, a peça que está sendo movida sai do desenho e aparece seguindo o dedo
    Desenho.cena(ctx, s, { grade: modo === 'editar', t, molaAte, escondida: escondida, ligado: modo !== 'editar' });
    if (modo === 'editar' && dica && performance.now() < dica.ate) {
      ctx.globalAlpha = 0.55 + Math.sin(t * 8) * 0.2;
      Desenho.peca(ctx, dica.p, dica.p.x * C, dica.p.y * C, (dica.p.a || 0) * Math.PI / 180, { solta: true, fantasma: 'dica' });
      ctx.globalAlpha = 1;
    }
    if (arrasto && arrasto.moveu && arrasto.px !== undefined) {
      const p = arrasto.p, a = (p.a || 0) * Math.PI / 180;
      if (arrasto.dentro) {
        ctx.globalAlpha = 0.45; Desenho.peca(ctx, p, p.x * C, p.y * C, a, { solta: true, ruim: !arrasto.ok }); ctx.globalAlpha = 1;
      }
      Desenho.peca(ctx, p, arrasto.px, arrasto.py, a, { solta: true });
    }
    if (confete.length) {
      for (const c of confete) {
        c.x += c.vx; c.y += c.vy; c.vy += 0.25; c.vx *= 0.99; c.g += 0.2;
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.g); ctx.fillStyle = c.c; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore();
      }
      confete = confete.filter(c => c.y < H + 20);
    }
  }

  // ---------- demonstração na tela inicial (a catapulta funcionando sozinha) ----------
  const dcv = $('#demo'), dctx = dcv.getContext('2d');
  let demoLigada = true, demoSim = null, demoFim = 0, demoAcum = 0;
  const demoFase = FASES[5];
  function demo(agora, dt) {
    const r = dcv.getBoundingClientRect(), d = Telas.dpr();
    if (!r.width) return;
    if (dcv.width !== Math.round(r.width * d)) { dcv.width = Math.round(r.width * d); dcv.height = Math.round(r.height * d); }
    if (!demoSim) { demoSim = Fisica.mundo(demoFase, demoFase.solucao.map(p => Object.assign({ solta: true }, p))); demoFim = 0; demoAcum = -600; }
    demoAcum += dt;
    while (demoAcum >= 1000 / 60) { demoSim.passo(); demoAcum -= 1000 / 60; if (demoSim.ganhou && !demoFim) demoFim = agora; }
    dctx.setTransform(dcv.width / W, 0, 0, dcv.height / H, 0, 0);
    Desenho.cena(dctx, demoSim, { t: agora / 1000 });
    if (demoFim && agora - demoFim > 1800) demoSim = null;
  }

  window.__colocadas = () => colocadas; // usado pelo teste automático
  mostra('inicio');
  requestAnimationFrame(quadro);
  Telas.instalar('sw.js');
})();
