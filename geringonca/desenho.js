// Geringonça: desenho da cena e das peças no canvas (coordenadas lógicas: 480 x 360, casa = 40).
(function () {
  const { C, W, H } = Fisica;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function estrelaPath(ctx, r1, r2, n) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath();
  }

  // fundo: céu, nuvens e pontinhos da grade (na hora de montar)
  const nuvens = [[1.5, 1.2, 1], [6.5, 0.8, 1.3], [10.5, 1.6, 0.9]];
  function fundo(ctx, grade) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9fd3ff'); g.addColorStop(1, '#e8f5ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, s] of nuvens) {
      ctx.beginPath(); const cx = x * C, cy = y * C, r = 14 * s;
      ctx.arc(cx, cy, r, 0, 7); ctx.arc(cx + r, cy - r * 0.5, r * 1.2, 0, 7); ctx.arc(cx + r * 2.2, cy, r * 0.95, 0, 7); ctx.fill();
    }
    if (grade) {
      ctx.fillStyle = 'rgba(79,70,229,.16)';
      for (let x = 1; x < 12; x++) for (let y = 1; y < 9; y++) { ctx.beginPath(); ctx.arc(x * C, y * C, 1.6, 0, 7); ctx.fill(); }
    }
  }

  // cano verde que solta a bola/biscoito/peso lá de cima
  function cano(ctx, p) {
    const x = p.x * C, y = p.y * C - 0.45 * C;
    if (y <= 2) return;
    const g = ctx.createLinearGradient(x - 0.5 * C, 0, x + 0.5 * C, 0);
    g.addColorStop(0, '#15803d'); g.addColorStop(0.4, '#4ade80'); g.addColorStop(1, '#166534');
    ctx.fillStyle = g; ctx.fillRect(x - 0.42 * C, -2, 0.84 * C, y + 2);
    rr(ctx, x - 0.55 * C, y - 0.3 * C, 1.1 * C, 0.36 * C, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(20,83,45,.6)'; ctx.lineWidth = 2; ctx.stroke();
  }

  // desenha uma peça em (x, y) com ângulo ang (radianos). p = definição da peça; o = { solta, roda, fantasma, ruim, ganhou, t }
  function peca(ctx, p, x, y, ang, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    switch (p.t) {
      case 'bloco': {
        const w = p.w * C, h = p.h * C;
        if (p.chao) {
          ctx.fillStyle = '#b7793f'; rr(ctx, -w / 2, -h / 2, w, h + 6, 4); ctx.fill();
          ctx.fillStyle = 'rgba(120,70,30,.35)';
          for (let i = -w / 2 + 14; i < w / 2; i += 34) { ctx.beginPath(); ctx.arc(i, 4, 3, 0, 7); ctx.arc(i + 15, 12, 2.2, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#4ade80'; rr(ctx, -w / 2, -h / 2 - 2, w, 11, 5); ctx.fill();
          ctx.fillStyle = '#22c55e'; ctx.fillRect(-w / 2 + 2, -h / 2 + 6, w - 4, 3);
        } else {
          ctx.fillStyle = '#7c8aa5'; rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fill();
          ctx.fillStyle = '#a3b1c9'; rr(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, Math.min(7, h / 2), 4); ctx.fill();
          ctx.strokeStyle = '#5b6882'; ctx.lineWidth = 2; rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.stroke();
        }
        break;
      }
      case 'rampa': {
        const w = (p.l || 3) * C, h = 0.3 * C;
        ctx.fillStyle = o.solta ? '#fbbf24' : '#a8a29e'; rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fill();
        ctx.strokeStyle = o.solta ? '#b45309' : '#78716c'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = o.solta ? 'rgba(180,83,9,.35)' : 'rgba(87,83,78,.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-w / 2 + 8, 0); ctx.lineTo(w / 2 - 8, 0); ctx.stroke();
        ctx.fillStyle = o.solta ? '#92400e' : '#57534e';
        for (const sx of [-w / 2 + 9, w / 2 - 9]) { ctx.beginPath(); ctx.arc(sx, 0, 2.4, 0, 7); ctx.fill(); }
        break;
      }
      case 'trampolim': {
        const w = 1.6 * C;
        ctx.fillStyle = '#475569'; rr(ctx, -w / 2, 4, w, 4, 2); ctx.fill();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
        for (const sx of [-w / 2 + 12, w / 2 - 12]) {
          ctx.beginPath(); ctx.moveTo(sx, 4); ctx.lineTo(sx - 5, 1); ctx.lineTo(sx + 5, -2); ctx.lineTo(sx - 5, -5); ctx.lineTo(sx, -7); ctx.stroke();
        }
        const sq = o.mola ? 3 : 0;
        ctx.fillStyle = '#ef4444'; rr(ctx, -w / 2, -9 + sq, w, 6, 3); ctx.fill();
        ctx.fillStyle = '#fca5a5'; rr(ctx, -w / 2 + 3, -8.5 + sq, w - 6, 2, 1); ctx.fill();
        break;
      }
      case 'bola': {
        const r = 0.4 * C;
        ctx.rotate(o.roda || 0);
        const cores = ['#ef4444', '#facc15', '#3b82f6', '#22c55e'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = cores[i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * Math.PI / 2, (i + 1) * Math.PI / 2); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill();
        ctx.rotate(-(o.roda || 0));
        ctx.strokeStyle = 'rgba(30,27,75,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.28, r * 0.16, -0.6, 0, 7); ctx.fill();
        break;
      }
      case 'basquete': {
        const r = 0.42 * C;
        ctx.rotate(o.roda || 0);
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#3b1d0a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
        ctx.beginPath(); ctx.arc(-r * 1.05, 0, r * 0.75, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(r * 1.05, 0, r * 0.75, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
        ctx.rotate(-(o.roda || 0));
        ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.25, r * 0.14, -0.6, 0, 7); ctx.fill();
        break;
      }
      case 'boliche': {
        const r = 0.4 * C;
        const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
        g.addColorStop(0, '#6366f1'); g.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
        ctx.rotate(o.roda || 0);
        ctx.fillStyle = '#0b0a24';
        for (const [hx, hy] of [[-4, -5], [3, -6], [0, 2]]) { ctx.beginPath(); ctx.arc(hx, hy, 2.4, 0, 7); ctx.fill(); }
        break;
      }
      case 'balao': {
        const r = 0.4 * C;
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, r + 2);
        ctx.quadraticCurveTo(5, r + 10, -2, r + 18); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.88, r, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-3, r); ctx.lineTo(3, r); ctx.lineTo(0, r + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.2, r * 0.3, -0.4, 0, 7); ctx.fill();
        break;
      }
      case 'esteira': {
        const w = 3 * C, h = 0.36 * C, dir = (p.a || 0) === 180 ? -1 : 1;
        ctx.rotate(-(ang || 0));
        ctx.fillStyle = '#334155'; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-w / 2 + h / 2 + i * (w - h) / 4, 0, h * 0.3, 0, 7); ctx.fill(); }
        // setinhas: andam quando a esteira está ligada
        const anda = o.ligada && o.ligado ? ((o.t || 0) * 40 * dir) % 24 : 0;
        ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.clip();
        ctx.strokeStyle = o.ligada ? '#facc15' : '#64748b'; ctx.lineWidth = 2;
        for (let x0 = -w / 2 - 24; x0 < w / 2 + 24; x0 += 24) {
          const xx = x0 + anda; ctx.beginPath(); ctx.moveTo(xx - 3 * dir, -h / 2 + 1); ctx.lineTo(xx + 3 * dir, -h / 2 + 3.5); ctx.lineTo(xx - 3 * dir, -h / 2 + 6); ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'hamster': {
        const r = 0.52 * C;
        ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(-6, r * 0.2); ctx.lineTo(-14, r + 1); ctx.lineTo(14, r + 1); ctx.lineTo(6, r * 0.2); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.rotate((o.t || 0) * (o.ligado ? 6 : 0.4));
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
        ctx.lineWidth = 1.5; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, 0); ctx.stroke(); }
        ctx.restore();
        // o hamster correndo no fundo da roda
        const pas = o.ligado ? Math.sin((o.t || 0) * 30) * 1.5 : 0;
        ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.ellipse(0, r * 0.45, 9, 6, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(7, r * 0.35, 4.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(5, r * 0.18, 2, 0, 7); ctx.fill();
        ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.arc(9, r * 0.32, 1, 0, 7); ctx.fill();
        ctx.fillStyle = '#92400e'; ctx.fillRect(-6 + pas, r * 0.45 + 4, 2.5, 3); ctx.fillRect(4 - pas, r * 0.45 + 4, 2.5, 3);
        break;
      }
      case 'aro': {
        const v = p.vira ? -1 : 1;
        // tabela
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
        rr(ctx, v * 0.8 * C - 0.13 * C, -1.65 * C, 0.26 * C, 1.9 * C, 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5; ctx.strokeRect(v * 0.8 * C - 0.07 * C, -0.75 * C, 0.14 * C, 0.6 * C);
        // rede
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5;
        const topo = [-0.62, -0.31, 0, 0.31, 0.62].map(k => k * C), base = [-0.36, -0.18, 0, 0.18, 0.36].map(k => k * C);
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(topo[i], 0); ctx.lineTo(base[i], 0.8 * C); ctx.stroke(); }
        for (const yy of [0.27, 0.54]) { const k = 1 - yy * 0.55; ctx.beginPath(); ctx.moveTo(-0.62 * C * k, yy * C); ctx.lineTo(0.62 * C * k, yy * C); ctx.stroke(); }
        // aro
        ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-0.66 * C, 0); ctx.lineTo(v * 0.74 * C, 0); ctx.stroke();
        break;
      }
      case 'biscoito': {
        const r = 0.36 * C;
        ctx.rotate(o.roda || 0);
        ctx.fillStyle = '#e0a458'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#b7793f'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#5b3416';
        for (const [cx, cy] of [[-5, -5], [5, -2], [-2, 6], [6, 6], [-7, 3]]) { ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, 7); ctx.fill(); }
        break;
      }
      case 'caixa': {
        const s = 0.9 * C;
        ctx.fillStyle = '#d97706'; rr(ctx, -s / 2, -s / 2, s, s, 4); ctx.fill();
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-s / 2 + 5, -s / 2 + 5); ctx.lineTo(s / 2 - 5, s / 2 - 5); ctx.moveTo(s / 2 - 5, -s / 2 + 5); ctx.lineTo(-s / 2 + 5, s / 2 - 5); ctx.stroke();
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2; rr(ctx, -s / 2 + 4, -s / 2 + 4, s - 8, s - 8, 2); ctx.stroke();
        break;
      }
      case 'bigorna': {
        const w = 1.1 * C, h = 0.7 * C;
        ctx.fillStyle = '#374151';
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2 + 8);
        ctx.lineTo(w / 4, -h / 2 + 12); ctx.lineTo(w / 4, h / 2 - 6); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2);
        ctx.lineTo(-w / 4, h / 2 - 6); ctx.lineTo(-w / 4, -h / 2 + 12); ctx.lineTo(-w / 2, -h / 2 + 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6b7280'; ctx.fillRect(-w / 2 + 2, -h / 2 + 1, w - 4, 3);
        ctx.fillStyle = '#fff'; ctx.font = '900 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('10t', 0, 2);
        break;
      }
      case 'gangorra': {
        const w = 4 * C, h = 0.25 * C;
        // base (não gira com a prancha)
        ctx.rotate(-(ang || 0));
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(14, 30); ctx.lineTo(-14, 30); ctx.closePath(); ctx.fill();
        ctx.rotate(ang || 0);
        ctx.fillStyle = o.solta ? '#a78bfa' : '#818cf8'; rr(ctx, -w / 2, -h / 2, w, h, 5); ctx.fill();
        ctx.strokeStyle = o.solta ? '#6d28d9' : '#4f46e5'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 7); ctx.fill();
        break;
      }
      case 'cesta': {
        ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#c2410c'; ctx.lineWidth = 2;
        rr(ctx, -0.9 * C, -0.2 * C, 1.8 * C, 0.2 * C, 3); ctx.fill(); ctx.stroke();
        for (const sx of [-0.8, 0.8]) { rr(ctx, sx * C - 0.1 * C, -1.2 * C, 0.2 * C, 1.2 * C, 3); ctx.fill(); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(249,115,22,.45)'; ctx.lineWidth = 1.5;
        for (let i = -0.6; i <= 0.61; i += 0.3) { ctx.beginPath(); ctx.moveTo(i * C, -1.1 * C); ctx.lineTo(i * C, -0.2 * C); ctx.stroke(); }
        for (let j = -1; j <= -0.3; j += 0.3) { ctx.beginPath(); ctx.moveTo(-0.7 * C, j * C); ctx.lineTo(0.7 * C, j * C); ctx.stroke(); }
        break;
      }
      case 'cachorro': {
        const pulo = o.ganhou ? -Math.abs(Math.sin((o.t || 0) * 8)) * 8 : Math.sin((o.t || 0) * 2) * 1.5;
        ctx.translate(0, pulo);
        // orelhas
        ctx.fillStyle = '#7c4a1e';
        ctx.beginPath(); ctx.ellipse(-20, -6, 8, 17, 0.35, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(20, -6, 8, 17, -0.35, 0, 7); ctx.fill();
        // cabeça
        ctx.fillStyle = '#d9a066'; ctx.beginPath(); ctx.ellipse(0, -4, 20, 19, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f3d3a8'; ctx.beginPath(); ctx.ellipse(0, 6, 13, 10, 0, 0, 7); ctx.fill();
        // olhos
        ctx.fillStyle = '#1e1b4b';
        if (o.ganhou) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#1e1b4b'; for (const ex of [-8, 8]) { ctx.beginPath(); ctx.arc(ex, -8, 4, Math.PI, 0); ctx.stroke(); } }
        else for (const ex of [-8, 8]) { ctx.beginPath(); ctx.arc(ex, -8, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 1, -9, 1.1, 0, 7); ctx.fill(); ctx.fillStyle = '#1e1b4b'; }
        // focinho e boca aberta esperando o biscoito
        ctx.beginPath(); ctx.ellipse(0, 1, 4.5, 3.2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9f1239'; ctx.beginPath(); ctx.ellipse(0, 10, 6, o.ganhou ? 3 : 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.ellipse(0, 13, 3.5, o.ganhou ? 4 : 2.5, 0, 0, Math.PI); ctx.fill();
        if (o.ganhou) {
          ctx.fillStyle = '#ef4444'; ctx.save(); ctx.translate(24, -26); ctx.scale(0.9, 0.9);
          ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -4, -6, -12, 0, -5); ctx.bezierCurveTo(6, -12, 12, -4, 0, 6); ctx.fill(); ctx.restore();
        }
        break;
      }
      case 'ventilador': {
        const s2 = 0.9 * C;
        ctx.fillStyle = '#0ea5e9'; rr(ctx, -s2 / 2, -s2 / 2, s2, s2, 8); ctx.fill();
        ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(0, 0, s2 * 0.38, 0, 7); ctx.fill();
        ctx.save(); ctx.rotate((o.t || 0) * (o.ligado ? 25 : 1.5));
        ctx.fillStyle = '#0284c7';
        for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -6, 3.5, 6.5, 0.4, 0, 7); ctx.fill(); }
        ctx.restore();
        ctx.fillStyle = '#0369a1'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.fill();
        // setinhas do vento
        ctx.strokeStyle = o.ligado ? 'rgba(14,165,233,.55)' : 'rgba(14,165,233,.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        const mov = ((o.t || 0) * (o.ligado ? 90 : 20)) % 30;
        for (const ly of [-9, 0, 9]) for (let k = 0; k < 4; k++) {
          const x0 = s2 / 2 + 6 + k * 30 + mov + (ly ? 8 : 0);
          if (x0 > 0.3 * C + 4.6 * C) continue;
          ctx.beginPath(); ctx.moveTo(x0, ly); ctx.lineTo(x0 + 12, ly); ctx.stroke();
        }
        break;
      }
      case 'estrela': {
        if (o.pegou) break;
        const b = 1 + Math.sin((o.t || 0) * 4) * 0.08;
        ctx.scale(b, b);
        ctx.shadowColor = 'rgba(250,204,21,.8)'; ctx.shadowBlur = 10;
        ctx.fillStyle = '#facc15'; estrelaPath(ctx, 0.42 * C, 0.19 * C, 5); ctx.fill();
        ctx.shadowBlur = 0; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2; ctx.stroke();
        break;
      }
    }
    ctx.restore();
    if (o.fantasma || o.ruim !== undefined) {
      // contorno de "pode soltar aqui" (verde) ou "não cabe" (vermelho)
      const [hw, hh] = meia(p);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
      ctx.strokeStyle = o.ruim ? '#ef4444' : (o.fantasma === 'dica' ? '#facc15' : '#22c55e');
      ctx.lineWidth = 3; ctx.setLineDash([6, 5]); rr(ctx, -hw - 5, -hh - 5, hw * 2 + 10, hh * 2 + 10, 8); ctx.stroke();
      ctx.restore();
    }
  }

  // metade da largura/altura de cada peça que a criança mexe (para tocar e contornar)
  function meia(p) {
    switch (p.t) {
      case 'rampa': return [(p.l || 3) * C / 2, 0.15 * C];
      case 'trampolim': return [0.8 * C, 0.25 * C];
      case 'caixa': return [0.45 * C, 0.45 * C];
      case 'bigorna': return [0.55 * C, 0.35 * C];
      case 'gangorra': return [2 * C, 0.2 * C];
      case 'ventilador': return [0.45 * C, 0.45 * C];
      case 'esteira': return [1.5 * C, 0.18 * C];
      case 'hamster': return [0.55 * C, 0.55 * C];
      default: return [0.4 * C, 0.4 * C];
    }
  }

  // desenha a cena inteira a partir do mundo da física
  function cena(ctx, s, o) {
    o = o || {};
    fundo(ctx, o.grade);
    // canos primeiro (atrás de tudo)
    for (const it of s.itens) if (it.p.cano) cano(ctx, it.p);
    const ordem = { bloco: 0, cesta: 1, cachorro: 1, estrela: 2, rampa: 3, trampolim: 3, gangorra: 3, ventilador: 3, esteira: 3, hamster: 3, aro: 1, balao: 4, boliche: 5, basquete: 5, caixa: 4, bigorna: 4, biscoito: 5, bola: 5 };
    const itens = s.itens.slice().sort((a, b) => (ordem[a.p.t] || 0) - (ordem[b.p.t] || 0));
    for (const it of itens) {
      const p = it.p, b = it.corpos[0];
      if (p === o.escondida) continue;
      if (p.t === 'estrela') { peca(ctx, p, p.x * C, p.y * C, 0, { t: o.t, pegou: s.pegouEstrela }); continue; }
      if (p.t === 'cachorro') { peca(ctx, p, p.x * C, p.y * C, 0, { t: o.t, ganhou: s.ganhou }); continue; }
      if (p.t === 'cesta' || p.t === 'aro') { peca(ctx, p, p.x * C, p.y * C, 0, {}); continue; }
      let roda = 0;
      if (['bola', 'biscoito', 'basquete', 'boliche'].includes(p.t)) { roda = (b.position.x - p.x * C) / 16; }
      const solta = !!p.solta;
      peca(ctx, p, b.position.x, b.position.y, b.angle, { solta, roda, t: o.t, ligado: o.ligado, ligada: b.esteira && b.esteira.ligada, mola: p.t === 'trampolim' && o.molaAte > (o.t || 0) });
      if (solta && o.grade) {
        const [hw, hh] = meia(p);
        ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        rr(ctx, -hw - 4, -hh - 4, hw * 2 + 8, hh * 2 + 8, 7); ctx.stroke(); ctx.restore();
      }
    }
    // setinha em cima do alvo enquanto monta
    if (o.grade && s.alvo) {
      const a = s.alvo.p, by = Math.sin((o.t || 0) * 4) * 4;
      const ty = (a.t === 'cesta' ? a.y - 1.25 : a.t === 'aro' ? a.y - 0.25 : a.y - 0.85) * C - 14 + by;
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(a.x * C - 9, ty - 10); ctx.lineTo(a.x * C + 9, ty - 10); ctx.lineTo(a.x * C, ty); ctx.closePath(); ctx.fill();
    }
  }

  // ícone de uma peça para a bandeja
  function icone(cv, p) {
    const d = 2, ctx = cv.getContext('2d');
    cv.width = 64 * d; cv.height = 64 * d;
    const [hw, hh] = meia(p);
    const giro = p.t === 'rampa' ? 0.45 : (p.t === 'trampolim' ? 0 : 0);
    const larg = Math.abs(hw * Math.cos(giro)) + Math.abs(hh * Math.sin(giro));
    const esc = Math.min(1.4, 26 / larg);
    ctx.scale(d * esc, d * esc);
    peca(ctx, p, 32 / esc, (p.t === 'gangorra' ? 24 : 32) / esc, giro, { solta: true });
  }

  window.Desenho = { cena, peca, meia, icone, rr };
})();
