/* A pauta que corre: tablatura para melodias e dedilhados, blocos e setas para acordes. */
(function () {
  'use strict';
  const T = window.Teoria;
  const lerCor = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const a = (hex, al) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${al})`; };

  class Pauta {
    constructor() {
      this.el = document.createElement('canvas'); this.el.className = 'pauta'; this.g = this.el.getContext('2d');
      this.c = {}; ['fundo', 'superficie', 'superficie-2', 'linha', 'texto', 'texto-2', 'acento', 'ok', 'erro', 'd0', 'd1', 'd2', 'd3', 'd4'].forEach((k) => { this.c[k] = lerCor('--' + k); });
      this.brilhos = []; this.W = 0;
      if (window.ResizeObserver) { this.ro = new ResizeObserver(() => { this.medir(); this.desenhar(this.pos || 0, this.op); }); this.ro.observe(this.el); }
    }
    medir() { const r = this.el.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; this.W = r.width; this.H = r.height; this.el.width = Math.round(r.width * d); this.el.height = Math.round(r.height * d); this.g.setTransform(d, 0, 0, d, 0, 0); }
    // p: {tipo:'melodia'|'acordes', notas, acordes, batidas, comp, anacruse, total, pulso}
    definir(p) {
      this.p = p; this.brilhos = [];
      const min = (p.notas || p.batidas || []).reduce((m, n, i, v) => (i ? Math.min(m, n.t - v[i - 1].t || 9) : m), 1);
      this.ppb = p.tipo === 'melodia' ? (min <= 0.25 ? 100 : min <= 0.5 ? 74 : 62) : (min <= 0.5 ? 66 : 52);
      if (p.pulso === 3) this.ppb = p.tipo === 'melodia' && min < 1 ? 80 : 46;
      if (p.ppb) this.ppb = p.ppb;
      // a mão só aparece quando há batida em todo tempo (com uma por compasso ela atrapalharia)
      const bs = p.tipo === 'acordes' && p.pulso !== 3 ? p.batidas || [] : [], vaos = bs.slice(1).map((b, i) => b.t - bs[i].t).sort((x, y) => x - y);
      this.mao = vaos.length > 2 && vaos[vaos.length >> 1] <= 1.2; this.temE = this.mao && !p.livre && bs.some((b) => b.dir === 'cima');
      this.medir();
    }
    brilhar(x, y, cor) { if (window.UI.calmo()) return; this.brilhos.push({ x, y, cor, k: 0 }); if (this.brilhos.length > 12) this.brilhos.shift(); }
    acertou(n) { const y = n.corda ? this.yCorda(n.corda) : this.H * 0.66; this.brilhar(this.xT(), y, this.c.ok); }
    xT() { return Math.max(74, this.W * 0.27); }
    yCorda(c) { const m = 26, h = this.H - m * 2; return m + h * (c - 1) / 5; }
    caixa(x, y, w, h, r) { const g = this.g; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

    desenhar(pos, op) {
      this.pos = pos; this.op = op; if (!this.p) return; if (!this.W) { this.medir(); if (!this.W) return; }
      const { g, W, H, c, p } = this, xT = this.xT(), X = (t) => xT + (t - pos) * this.ppb, o = op || {};
      g.clearRect(0, 0, W, H);
      const fonte = (t, p2) => `${p2 || 700} ${t}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      // compassos
      const an = p.anacruse || 0;
      const linhas = p.livre ? p.acordes.map((k) => k.t) : null;
      for (let i = 0, t = an; linhas ? i < linhas.length : t <= p.total + 0.01; i++, t += p.comp) { if (linhas) t = linhas[i]; const x = X(t) - 17; if (x < 34 || x > W) continue; g.strokeStyle = a(c['texto-2'], 0.28); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 14); g.lineTo(x, H - 14); g.stroke(); }
      if (p.tipo === 'melodia') {
        for (let k = 1; k <= 6; k++) { const y = this.yCorda(k); g.strokeStyle = a(c['texto-2'], 0.34); g.lineWidth = 0.8 + (k - 1) * 0.3; g.beginPath(); g.moveTo(30, y); g.lineTo(W, y); g.stroke(); }
        // nomes dos acordes (só no dedilhado, em que a mão esquerda segura um acorde)
        if (p.mostrarAcordes) (p.acordes || []).forEach((k) => { const x = X(k.t), x2 = X(k.t + k.dur); if (x2 < 40 || x > W) return; g.font = fonte(19); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = pos >= k.t - 0.02 && pos < k.t + k.dur ? c.acento : c['texto-2']; g.fillText(T.ACORDES[k.id].nome, Math.max(40, Math.min(x - 8, x2 - 44)), 15); });
        p.notas.forEach((n, i) => {
          const x = X(n.t), w = Math.max(30, n.dur * this.ppb - 6); if (x + w < 20 || x > W + 20) return;
          const y = this.yCorda(n.corda), cor = c['d' + (n.casa ? n.dedo : 0)], at = i === o.atual;
          let al = 1, cr = cor; if (n.est === 'certa') { cr = c.ok; al = 0.55; } else if (n.est === 'perdida') { cr = c.erro; al = 0.35; } else if (x + 15 < xT - 24) al = 0.35;
          g.globalAlpha = al;
          if (n.dur * this.ppb > 40) { this.caixa(x - 15, y - 6, w, 12, 6); g.fillStyle = a(cr, 0.3); g.fill(); }
          if (at) { g.shadowColor = cr; g.shadowBlur = 22; }
          g.beginPath(); g.arc(x, y, at ? 17 : 15, 0, 7); g.fillStyle = cr; g.fill(); g.shadowBlur = 0;
          g.fillStyle = '#17110c'; g.font = fonte(at ? 21 : 19); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n.casa), x, y + 1);
          g.globalAlpha = 1;
        });
        g.fillStyle = c.superficie; g.fillRect(0, 0, 30, H); g.font = fonte(14, 600); g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let k = 1; k <= 6; k++) { g.fillStyle = c['texto-2']; g.fillText(String(k), 16, this.yCorda(k)); }
      } else {
        const yA = 16, hA = p.acordes && p.acordes.length ? Math.min(74, H * 0.36) : 0, yB = hA ? yA + hA + (H - yA - hA) * 0.42 : H * 0.46;
        (p.acordes || []).forEach((k) => {
          const x = X(k.t) - 17, x2 = X(k.t + k.dur) - 21; if (x2 < 0 || x > W) return; const at = pos >= k.t - 0.05 && pos < k.t + k.dur - 0.05;
          this.caixa(x, yA, x2 - x, hA, 12); g.fillStyle = k.est === 'certa' ? a(c.ok, 0.2) : k.est === 'perdida' ? a(c.erro, 0.14) : at ? a(c.acento, 0.18) : c['superficie-2']; g.fill();
          g.lineWidth = at ? 2.5 : 1.2; g.strokeStyle = k.est === 'certa' ? c.ok : at ? c.acento : c.linha; g.stroke();
          g.save(); g.clip(); const nm = T.ACORDES[k.id].nome; let tam = Math.round(hA * 0.58); g.font = fonte(tam); const lt = g.measureText(nm).width, cabe = x2 - x - 18; if (lt > cabe) { tam = Math.max(14, Math.floor(tam * cabe / lt)); g.font = fonte(tam); } const lf = Math.min(lt, cabe); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = k.est === 'certa' ? c.ok : c.texto; g.fillText(nm, Math.max(x + 9, Math.min(xT - 6, x2 - lf - 9)), yA + hA / 2 + 2); g.restore();
        });
        const passo = p.pulso === 3 ? 1 : 1;
        g.textBaseline = 'alphabetic';
        for (let t = 0; !p.livre && t < p.total - 0.01; t += passo) { const x = X(t); if (x < -10 || x > W + 10) continue; const n = (((t - an) % p.comp) + p.comp) % p.comp; g.font = fonte(15, 600); g.textAlign = 'center'; g.fillStyle = n < 0.01 ? c.texto : a(c['texto-2'], 0.75); g.fillText(String(Math.round(n) + 1), x, H - 10); if (this.temE) { g.font = fonte(14, 600); g.fillStyle = a(c.acento, 0.8); g.fillText('e', x + this.ppb / 2, H - 10); } }
        (p.batidas || []).forEach((b, i) => {
          const x = X(b.t); if (x < -20 || x > W + 20) return; const cima = b.dir === 'cima', at = i === o.atual;
          if (b.vazia) { g.strokeStyle = a(c['texto-2'], 0.35); g.setLineDash([3, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(x, yB - 13); g.lineTo(x, yB + 13); g.stroke(); g.setLineDash([]); return; }
          const cr = b.est === 'certa' ? c.ok : b.est === 'perdida' ? a(c.erro, 0.6) : cima ? c.acento : c.texto; const h = cima ? 17 : 23, q = cima ? -1 : 1;
          g.strokeStyle = cr; g.lineWidth = cima ? 4 : 5; g.lineCap = 'round'; g.lineJoin = 'round'; if (at) { g.shadowColor = cr; g.shadowBlur = 16; }
          g.beginPath(); g.moveTo(x, yB - h * q); g.lineTo(x, yB + h * q); g.moveTo(x - 10, yB + (h - 11) * q); g.lineTo(x, yB + h * q); g.lineTo(x + 10, yB + (h - 11) * q); g.stroke(); g.shadowBlur = 0;
        });
        if (this.mao) { // a palheta desce e sobe com a mão, sem parar
          const f = Pauta.fase(p.batidas, pos), y = yB + Math.sin(f.fase * 2 * Math.PI) * 30, x = xT + (f.toca ? 0 : 9);
          g.globalAlpha = f.toca ? 1 : 0.5; g.fillStyle = c.acento; g.strokeStyle = c.fundo; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 13, y); g.quadraticCurveTo(x - 2, y - 13, x + 13, y - 10); g.quadraticCurveTo(x + 19, y, x + 13, y + 10); g.quadraticCurveTo(x - 2, y + 13, x - 13, y); g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1;
        }
      }
      // onde tocar
      g.strokeStyle = a(c.acento, 0.85); g.lineWidth = 2.5; g.beginPath(); g.moveTo(xT, 8); g.lineTo(xT, H - (p.tipo === 'melodia' ? 8 : 28)); g.stroke();
      for (let i = this.brilhos.length - 1; i >= 0; i--) { const b = this.brilhos[i]; b.k += 0.05; if (b.k >= 1) { this.brilhos.splice(i, 1); continue; } g.strokeStyle = a(b.cor, 1 - b.k); g.lineWidth = 5 * (1 - b.k) + 1; g.beginPath(); g.arc(b.x, b.y, 16 + 34 * b.k, 0, 7); g.stroke(); }
    }
    fechar() { if (this.ro) this.ro.disconnect(); }
  }
  /* Onde está a mão: 0 = descendo pelas cordas, 0,5 = subindo. Entre duas batidas para baixo ela sobe
   * sem tocar. Serve a qualquer ritmo, até com a gravação original, em que os tempos não são iguais. */
  Pauta.fase = (bs, pos) => {
    if (!bs || bs.length < 2) return { fase: 0, toca: false };
    const f0 = (b) => (b.dir === 'cima' ? 0.5 : 0), passo = (x, y) => { const d = (f0(y) - f0(x) + 1) % 1; return d || 1; };
    let i = 0; while (i < bs.length - 2 && bs[i + 1].t <= pos) i++;
    const x = bs[i], y = bs[i + 1], d = passo(x, y), fase = f0(x) + d * (pos - x.t) / Math.max(1e-6, y.t - x.t), k = Math.round(fase * 2) / 2;
    const perto = Math.abs(k - f0(x)) < 0.1 ? x : Math.abs(k - f0(x) - d) < 0.1 ? y : null; return { fase, toca: !!perto && !perto.vazia };
  };
  window.Pauta = Pauta;
})();
