/* Pista rolante: acordes e setas de palhetada passam pela linha de toque.
 * Avalia o acorde de cada bloco (pelo cromagrama) e o tempo de cada batida
 * (pelo detector de ataques). Usada em ritmo, desafios e músicas.
 */
(function () {
  'use strict';
  const { el, icone, diagrama } = window.UI;
  const T = window.Teoria, C = window.Conteudo, DSP = window.DSP, M = window.Motor;

  const TOL_PERFEITO = 0.075, TOL_BOM = 0.15;

  function gerarBatidas(slots, total, blocos) {
    const mapa = new Map();
    const fantasmas = [];
    const nComp = Math.ceil(total / 4 - 1e-6);
    for (let c = 0; c < nComp; c++) {
      slots.forEach((s, i) => {
        const tempo = c * 4 + i * 0.5;
        if (tempo > total - 1e-6) return;
        if (s === '-') fantasmas.push({ tempo, dir: i % 2 === 0 ? 'baixo' : 'cima' });
        else mapa.set(tempo.toFixed(3), { tempo, dir: s === 'B' ? 'baixo' : 'cima' });
      });
    }
    (blocos || []).forEach((b) => {
      const k = b.inicio.toFixed(3);
      if (!mapa.has(k)) mapa.set(k, { tempo: b.inicio, dir: 'baixo' });
    });
    const batidas = [...mapa.values()].sort((a, b) => a.tempo - b.tempo).map((b) => Object.assign(b, { estado: null }));
    const fant = fantasmas.filter((f) => !mapa.has(f.tempo.toFixed(3)));
    return { batidas, fantasmas: fant };
  }

  function cores() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    return {
      fundo: v('--superficie'), linha: v('--linha'), texto: v('--texto'), texto2: v('--texto-2'),
      acento: v('--acento'), ouro: v('--ouro'), ok: v('--ok'), bom: v('--bom'), erro: v('--erro'), sup2: v('--superficie-2'),
      fonteNome: v('--fonte-acorde') || 'sans-serif'
    };
  }

  // cfg: {blocos, total, padrao, bpm, capo, avaliarAcordes, avaliarRitmo, marcas, metronomo, candidatos, abafado}
  function rodarPista(palco, cfg) {
    return new Promise((resolver) => {
      const corpo = palco.corpo;
      corpo.innerHTML = '';
      const capo = cfg.capo || 0;
      const blocos = (cfg.blocos || []).map((b) => Object.assign({}, b, { quadros: 0, ok: 0, estado: null, viu: null }));
      const slots = C.PADROES[cfg.padrao].slots;
      const { batidas, fantasmas } = cfg.batidas ? { batidas: cfg.batidas.map((b) => Object.assign({ estado: null }, b)), fantasmas: cfg.fantasmas || [] } : gerarBatidas(slots, cfg.total, blocos);
      const batida = 60 / cfg.bpm;
      const contagem = 4;
      const candidatos = cfg.candidatos || [...new Set(blocos.map((b) => b.id))];
      const temColcheias = slots.some((x, i) => i % 2 === 1 && x !== '-');
      const mostrarMao = cfg.padrao !== 'q1' && cfg.padrao !== 'q2' && cfg.padrao !== 'livre' && cfg.padrao !== 'dedilhado';
      let extras = 0;
      const desvios = [];

      // ---------- DOM ----------
      const cartaoAgora = el('div', { class: 'pista-agora' });
      const cartaoDepois = el('div', { class: 'pista-depois' });
      const acordeUnico = new Set(blocos.map((b) => b.id)).size <= 1;
      if (acordeUnico) cartaoDepois.hidden = true;
      const painel = el('div', { class: 'pista-acordes' + (acordeUnico ? ' so-ritmo' : '') }, cartaoAgora, cartaoDepois);
      const canvas = el('canvas', { class: 'pista-canvas', 'aria-label': 'Pista com os acordes e as batidas' });
      const contagemEl = el('div', { class: 'pista-contagem', 'aria-live': 'polite' });
      const julgamento = el('div', { class: 'pista-julgamento' });
      const caixaCanvas = el('div', { class: 'pista-canvas-caixa' }, canvas, contagemEl, julgamento);
      const barra = el('div', { class: 'pista-progresso' }, el('div'));
      const medidor = el('div', { class: 'medidor', title: 'Volume do microfone' }, el('div'));
      const btParar = el('button', { class: 'bt bt-secundario' }, 'Parar');
      const padraoTxt = el('div', { class: 'pista-padrao' }, el('span', { class: 'rotulo' }, 'Ritmo'), C.PADROES[cfg.padrao].curto);
      const rodape = el('div', { class: 'pista-rodape' }, padraoTxt, barra, el('div', { class: 'pista-linha' }, el('span', { class: 'rotulo' }, icone('mic')), medidor, btParar));
      if (cfg.abafado) painel.appendChild(el('div', { class: 'pista-abafado' }, el('b', null, 'Cordas abafadas'), el('span', null, 'Encoste a mão do braço nas cordas, sem apertar. A bolinha ao lado da linha é a sua mão: suba e desça junto com ela, sem parar.')));
      corpo.append(el('div', { class: 'pista-tela' }, painel, caixaCanvas, rodape));

      const g = canvas.getContext('2d');
      const cor = cores();
      let W = 0, H = 0;
      function ajustar() {
        const r = canvas.getBoundingClientRect();
        const dpr = Math.min(2.5, window.devicePixelRatio || 1);
        W = r.width; H = r.height;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ajustar();
      window.addEventListener('resize', ajustar);

      // ---------- Tempo ----------
      const tInicio = M.agora() + 0.6;
      const t0 = tInicio + contagem * batida;
      const nCliques = cfg.metronomo && !cfg.banda ? contagem + Math.ceil(cfg.total) : contagem;
      const pararMetronomo = M.metronomo(tInicio, batida, nCliques, 4, cfg.banda || cfg.relogio ? 0.35 : 0);
      if (cfg.aoIniciar) cfg.aoIniciar(t0);
      const pararBanda = cfg.banda && blocos.length ? M.banda(t0, batida, blocos, cfg.total, capo, {}) : null;

      // ---------- Robô (modo demonstração) ----------
      if (M.simulado) {
        const erradoPorBloco = new Map();
        blocos.forEach((b) => {
          if (Math.random() < 0.08) {
            const outros = (candidatos.length > 1 ? candidatos : ['Em', 'Am', 'C', 'G', 'D']).filter((id) => id !== b.id);
            erradoPorBloco.set(b, outros[Math.floor(Math.random() * outros.length)]);
          }
        });
        batidas.forEach((bt) => {
          if (Math.random() < 0.04) return;
          const bl = blocos.find((b) => bt.tempo >= b.inicio - 1e-6 && bt.tempo < b.inicio + b.dur - 1e-6);
          const id = bl ? (erradoPorBloco.get(bl) || bl.id) : (cfg.acordeRobo || 'Em');
          const jitter = (Math.random() + Math.random() + Math.random() - 1.5) * 0.03;
          M.roboBatida(id, capo, t0 + bt.tempo * batida + jitter, bt.dir, bt.dir === 'baixo' ? 0.75 : 0.4);
        });
      }

      function blocoEm(tb) {
        for (const b of blocos) if (tb >= b.inicio && tb < b.inicio + b.dur) return b;
        return null;
      }

      // ---------- Escuta ----------
      let tempoAcum = 0;
      let ultimoOk = 0;
      const offQuadro = (r) => {
        const fr = Math.max(0, Math.min(1, (r.db + 60) / 50));
        medidor.firstChild.style.width = (fr * 100).toFixed(0) + '%';
        nivelMic = r.temSinal ? nivelMic * 0.4 + fr * 0.6 : nivelMic * 0.6;
        if (r.temSinal) { tempoAcum += 0.07; if (tempoAcum > 5) { window.Estado.somarTempo(tempoAcum); tempoAcum = 0; } }
        if (!cfg.avaliarAcordes || !blocos.length) return;
        const tb = cfg.relogio ? cfg.relogio() - (M.agora() - r.t + 0.17) / batida : (r.t - 0.17 - t0) / batida;
        const bl = blocoEm(tb);
        if (!bl || bl.estado) return;
        if ((tb - bl.inicio) * batida < 0.3) return;
        bl.quadros++;
        if (r.temSinal && !r.silenciado) {
          const av = DSP.avaliarAlvo(r.chroma, bl.id, capo, candidatos);
          if (av.ok) { bl.ok++; ultimoOk = performance.now(); }
          bl.viu = av.melhor.id !== bl.id ? av.melhor.nome : bl.viu;
        }
      };
      const offAtaque = (ev) => {
        kickCordas = 1;
        if (!cfg.avaliarRitmo) return;
        const tb = cfg.relogio ? cfg.relogio() - (M.agora() - ev.tAjustado) / batida : (ev.tAjustado - t0) / batida;
        if (tb < -0.5 || tb > cfg.total + 0.5) return;
        let melhor = null, dm = Infinity;
        for (const b of batidas) {
          if (b.estado) continue;
          const d = Math.abs(b.tempo - tb) * batida;
          if (d < dm) { dm = d; melhor = b; }
        }
        if (melhor && dm <= TOL_BOM) {
          melhor.estado = dm <= TOL_PERFEITO ? 'perfeito' : 'bom';
          const desvio = (tb - melhor.tempo) * batida;
          desvios.push(desvio);
          mostrarJulgamento(melhor.estado, desvio);
          acertou(melhor.estado, melhor);
        } else if (tb > -0.3) {
          extras++;
        }
      };
      M.ouvQuadro.add(offQuadro);
      M.ouvAtaque.add(offAtaque);

      let timerJulg = null;
      function mostrarJulgamento(estado, desvio) {
        const txt = estado === 'perfeito' ? 'Perfeito' : desvio < 0 ? 'Adiantado' : 'Atrasado';
        julgamento.textContent = txt;
        julgamento.className = 'pista-julgamento mostrar ' + estado;
        clearTimeout(timerJulg);
        timerJulg = setTimeout(() => { julgamento.className = 'pista-julgamento'; }, 450);
      }

      // ---------- Painel agora/depois ----------
      let agoraId = null, depoisId = null;
      function atualizarPainel(tb) {
        if (!blocos.length) {
          if (agoraId !== 'ritmo') {
            agoraId = 'ritmo';
            cartaoAgora.innerHTML = '';
            cartaoAgora.append(el('div', { class: 'rotulo' }, cfg.acordeRotulo || 'Só ritmo'), el('div', { class: 'pista-nome' }, C.PADROES[cfg.padrao].curto));
          }
          return;
        }
        let idx = blocos.findIndex((b) => tb < b.inicio + b.dur);
        if (idx < 0) idx = blocos.length - 1;
        const atual = blocos[Math.max(0, idx)];
        let prox = null;
        for (let k = idx + 1; k < blocos.length; k++) if (blocos[k].id !== atual.id) { prox = blocos[k]; break; }
        if (atual.id !== agoraId) {
          agoraId = atual.id;
          cartaoAgora.innerHTML = '';
          cartaoAgora.append(el('div', { class: 'rotulo' }, tb < 0 ? 'Primeiro' : 'Agora'), el('div', { class: 'pista-nome' }, T.ACORDES[atual.id].nome), diagrama(atual.id, { largura: 118 }));
        }
        const pid = prox ? prox.id : '';
        if (pid !== depoisId) {
          depoisId = pid;
          cartaoDepois.innerHTML = '';
          if (prox) cartaoDepois.append(el('div', { class: 'rotulo' }, 'Depois'), el('div', { class: 'pista-nome pequeno' }, T.ACORDES[prox.id].nome), diagrama(prox.id, { largura: 74 }));
          else cartaoDepois.append(el('div', { class: 'rotulo' }, 'Depois'), el('div', { class: 'pista-nome pequeno' }, idx < blocos.length - 1 ? 'mesmo' : 'fim'));
        }
        cartaoAgora.classList.toggle('ouvindo-ok', performance.now() - ultimoOk < 350);
        cartaoAgora.style.setProperty('--prog', Math.max(0, Math.min(1, (tb - atual.inicio) / atual.dur)).toFixed(3));
        cartaoDepois.classList.toggle('iminente', !!prox && prox === blocos[idx + 1] && tb >= 0 && (atual.inicio + atual.dur - tb) * batida < 1.1);
      }

      // ---------- Efeitos: partículas, sequência, cordas ----------
      const particulas = [], textos = [];
      let combo = 0, maiorCombo = 0, kickCordas = 0, nivelMic = 0, pulsoLinha = 0, tremor = 0, ultimoMs = performance.now(), tempoAnim = 0;
      const geo = { cx: 0, yHit: 0, wHit: 0 };
      let esperando = null; // bloco pelo qual a música está esperando (modo espera)
      const reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const vibrar = (p) => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* sem vibração */ } };
      function hexA(h, a) {
        const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec((h || '').trim());
        if (!m) return h;
        return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
      }
      function explodir(x, y, c, n, forca) {
        if (reduzir) n = Math.ceil(n / 4);
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random()) * forca;
          particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * 0.55, vida: 1, cor: c, tam: 1.2 + Math.random() * 2.8 });
        }
        if (particulas.length > 600) particulas.splice(0, particulas.length - 600);
      }
      function flutuar(txt, c, grande) { textos.push({ txt, cor: c, vida: 1, grande: !!grande }); if (textos.length > 5) textos.shift(); }
      function multiplicador() { return Math.min(4, 1 + Math.floor(combo / 8)); }
      function acertou(estado, b, rotulo) {
        combo++; maiorCombo = Math.max(maiorCombo, combo); pulsoLinha = 1;
        const c = estado === 'perfeito' ? cor.ok : cor.bom;
        const x = b && b.xAlvo !== undefined ? b.xAlvo : geo.cx;
        explodir(x, geo.yHit, c, estado === 'perfeito' ? 26 : 14, estado === 'perfeito' ? 5 : 3.5);
        flutuar(rotulo || (estado === 'perfeito' ? 'Perfeito' : 'Bom'), c);
        if (combo % 8 === 0) {
          flutuar(combo + ' seguidas · x' + multiplicador(), cor.ouro, true);
          if (!reduzir) tremor = 7;
          vibrar([15, 40, 15]);
          explodir(geo.cx, geo.yHit, cor.ouro, 50, 7);
        } else if (estado === 'perfeito') vibrar(8);
      }
      function errou(b) {
        if (combo >= 8) flutuar('Sequência perdida', cor.erro);
        combo = 0;
        explodir(b && b.xAlvo !== undefined ? b.xAlvo : geo.cx, geo.yHit, cor.erro, 6, 1.5);
      }
      function fechouBloco(bl) {
        if (bl.estado === 'ok') {
          for (let i = 0; i < 5; i++) explodir(geo.cx + (i - 2) * geo.wHit * 0.2, geo.yHit, cor.ok, 6, 3);
          if (!cfg.avaliarRitmo) acertou('perfeito', null, T.ACORDES[bl.id].nome + ' ✓');
        } else if (!cfg.avaliarRitmo) {
          flutuar(T.ACORDES[bl.id].nome + (bl.viu ? ': soou ' + bl.viu : ': não ouvi'), cor.erro);
          errou(null);
        }
      }
      function seta(x, y, dir, tam, corS, larg) {
        g.strokeStyle = corS; g.lineWidth = larg; g.lineCap = 'round'; g.lineJoin = 'round';
        const s = dir === 'baixo' ? 1 : -1;
        g.beginPath();
        g.moveTo(x, y - s * tam); g.lineTo(x, y + s * tam);
        g.moveTo(x - tam * 0.6, y + s * tam * 0.4); g.lineTo(x, y + s * tam); g.lineTo(x + tam * 0.6, y + s * tam * 0.4);
        g.stroke();
      }
      const POS_CORDA = (i) => -0.72 + i * 0.288; // 0 = 6ª corda (esquerda) ... 5 = 1ª corda

      // ---------- Desenho: estrada em perspectiva ----------
      function desenhar(tb) {
        const agoraMs = performance.now();
        const dt = Math.min(0.05, (agoraMs - ultimoMs) / 1000); ultimoMs = agoraMs; tempoAnim += dt;
        g.clearRect(0, 0, W, H);
        g.save();
        if (tremor > 0.3) { g.translate((Math.random() - 0.5) * tremor, (Math.random() - 0.5) * tremor); tremor *= 0.86; } else tremor = 0;
        const fase = cfg.grade ? fracBatida(tb) : ((tb % 1) + 1) % 1;
        const luz = Math.pow(1 - fase, 3);
        const emChamas = combo >= 16;
        const cx = W / 2, yH = Math.max(8, H * 0.04), yHit = H * 0.8;
        const wHit = Math.min(W * 0.94, 640), wFar = wHit * 0.15;
        geo.cx = cx; geo.yHit = yHit; geo.wHit = wHit;
        const VIS = 2.9 / (cfg.zoom || 1), K = 3.4, UMAX = 1.25;
        const pMin = 1 / (1 + UMAX * K);
        const q = (u) => (u >= 0 ? (1 / (1 + u * K) - pMin) / (1 - pMin) : 1 + (-u) * 1.6);
        const Y = (qq) => yH + (yHit - yH) * qq;
        const Wd = (qq) => wFar + (wHit - wFar) * qq;
        const uDe = (b) => (b - tb) * batida / VIS;
        const qFundo = (H - yH) / (yHit - yH), wFundo = Wd(qFundo);

        // luzes de palco que pulsam no tempo
        const spot = (x, c) => {
          const rg = g.createRadialGradient(x, -H * 0.05, 0, x, -H * 0.05, H * 0.95);
          rg.addColorStop(0, hexA(c, 0.08 + 0.16 * luz)); rg.addColorStop(1, hexA(c, 0));
          g.fillStyle = rg; g.fillRect(0, 0, W, H);
        };
        spot(W * 0.12, cor.acento); spot(W * 0.88, emChamas ? cor.acento : cor.bom);

        // a estrada
        g.beginPath(); g.moveTo(cx - wFar / 2, yH); g.lineTo(cx + wFar / 2, yH); g.lineTo(cx + wFundo / 2, H); g.lineTo(cx - wFundo / 2, H); g.closePath();
        const gr = g.createLinearGradient(0, yH, 0, H);
        gr.addColorStop(0, hexA(cor.sup2, 0)); gr.addColorStop(0.3, hexA(cor.sup2, 0.75)); gr.addColorStop(1, hexA(cor.fundo, 0.98));
        g.fillStyle = gr; g.fill();
        const trilho = (lado) => { g.beginPath(); g.moveTo(cx + lado * wFar / 2, yH); g.lineTo(cx + lado * wFundo / 2, H); };
        g.lineWidth = emChamas ? 3.5 : 2.5;
        g.strokeStyle = emChamas ? cor.acento : hexA(cor.texto2, 0.35);
        g.shadowColor = cor.acento; g.shadowBlur = emChamas ? 14 + 8 * Math.sin(tempoAnim * 14) : 0;
        trilho(-1); g.stroke(); trilho(1); g.stroke(); g.shadowBlur = 0;
        if (emChamas && !reduzir && Math.random() < 0.7) { const lado = Math.random() < 0.5 ? -1 : 1, qq = 0.4 + Math.random() * 0.6; explodir(cx + lado * Wd(qq) / 2, Y(qq), cor.acento, 1, 1.4); }

        // as 6 cordas, que vibram com o som do microfone
        const amp = reduzir ? 0 : nivelMic * 3.2 + kickCordas * 8; kickCordas *= 0.9;
        for (let i = 0; i < 6; i++) {
          const rel = POS_CORDA(i), a = amp * (1 - i * 0.07);
          g.beginPath();
          for (let k = 0; k <= 30; k++) {
            const qq = (k / 30) * qFundo, y = Y(qq), xb = cx + rel * Wd(qq) / 2;
            const env = Math.exp(-Math.pow((y - yHit) / (H * 0.2), 2));
            const off = a * env * Math.sin(tempoAnim * (40 + i * 9) + k * 0.9);
            if (k === 0) g.moveTo(xb + off, y); else g.lineTo(xb + off, y);
          }
          g.lineWidth = 2.4 - i * 0.28;
          g.strokeStyle = hexA('#e3c79b', 0.16 + Math.min(0.55, a * 0.05));
          g.stroke();
        }

        // tempos e compassos
        const linhaTempo = (b, forte, rotulo) => {
          const u = uDe(b); if (u < -0.3 || u > UMAX) return;
          const qq = q(u), y = Y(qq), w = Wd(qq);
          g.strokeStyle = hexA(cor.texto2, (forte ? 0.5 : 0.2) * Math.min(1, qq * 2 + 0.2));
          g.lineWidth = forte ? 2 : 1;
          g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx + w / 2, y); g.stroke();
          if (rotulo && u >= 0) {
            g.fillStyle = hexA(cor.texto2, 0.15 + 0.7 * qq);
            g.font = '600 ' + Math.round(9 + 7 * qq) + 'px ' + cor.fonteNome; g.textAlign = 'right';
            g.fillText(rotulo, cx - w / 2 - 6, y + 4);
          }
        };
        if (cfg.grade) { for (const gb of cfg.grade) linhaTempo(gb.t, gb.n === 1, String(gb.n)); }
        else if (!cfg.semGrade) {
          for (let b = Math.max(-contagem, Math.floor(tb) - 1); b <= Math.min(cfg.total, Math.ceil(tb) + 14); b++) linhaTempo(b, ((b % 4) + 4) % 4 === 0, b >= 0 ? String((b % 4) + 1) : '');
        }
        (cfg.marcas || []).forEach((m) => {
          const u = uDe(m.inicio); if (u < 0 || u > UMAX) return;
          const qq = q(u);
          g.fillStyle = cor.acento; g.font = '700 ' + Math.round(10 + 9 * qq) + 'px ' + cor.fonteNome; g.textAlign = 'center';
          g.fillText(m.nome.toUpperCase(), cx, Y(qq) - 10);
        });

        // blocos de acorde: placas na estrada, com a linha de troca
        for (const bl of blocos) {
          const u0 = uDe(bl.inicio), u1 = uDe(bl.inicio + bl.dur);
          if (u1 < -0.3 || u0 > UMAX) continue;
          const qa = q(Math.max(-0.3, u0)), qb = q(Math.min(UMAX, u1));
          const ya = Y(qa), yb = Y(qb), wa = Wd(qa), wb = Wd(qb);
          const atual = tb >= bl.inicio && tb < bl.inicio + bl.dur;
          let c = cor.sup2, alfa = 0.3;
          if (bl.estado === 'ok') { c = cor.ok; alfa = 0.15; } else if (bl.estado === 'erro') { c = cor.erro; alfa = 0.15; } else if (atual) { c = cor.acento; alfa = 0.1 + 0.1 * luz; }
          g.beginPath(); g.moveTo(cx - wb / 2, yb); g.lineTo(cx + wb / 2, yb); g.lineTo(cx + wa / 2, ya); g.lineTo(cx - wa / 2, ya); g.closePath();
          g.fillStyle = hexA(c, alfa); g.fill();
          if (u0 >= -0.3 && u0 <= UMAX) {
            const qq = q(u0), y = Y(qq), w = Wd(qq);
            const corL = bl.estado === 'ok' ? cor.ok : bl.estado === 'erro' ? cor.erro : cor.acento;
            g.strokeStyle = corL; g.lineWidth = 1.5 + 3.5 * Math.min(1, qq); g.shadowColor = corL; g.shadowBlur = 10 * Math.min(1, qq);
            g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx + w / 2, y); g.stroke(); g.shadowBlur = 0;
            if (u0 >= 0) {
              g.font = '700 ' + Math.round(12 + 36 * qq) + 'px ' + cor.fonteNome; g.textAlign = 'left'; g.textBaseline = 'bottom';
              g.fillStyle = bl.estado === 'ok' ? cor.ok : bl.estado === 'erro' ? cor.erro : cor.texto;
              g.globalAlpha = Math.min(1, 0.25 + qq);
              g.fillText(T.ACORDES[bl.id].nome, cx - w / 2 + 8, y - 4);
              g.globalAlpha = 1; g.textBaseline = 'alphabetic';
            }
          }
        }

        // batidas: gemas que descem pela estrada
        for (const fa of fantasmas) {
          const u = uDe(fa.tempo); if (u < -0.05 || u > UMAX) continue;
          const qq = q(u);
          g.strokeStyle = hexA(cor.texto2, 0.2 + 0.4 * qq); g.lineWidth = 1.5;
          g.beginPath(); g.arc(cx, Y(qq), 2 + 5 * qq, 0, Math.PI * 2); g.stroke();
        }
        let proxima = null;
        const xCorda = (rot, w) => (rot ? cx + POS_CORDA(6 - Number(rot)) * w / 2 : cx);
        for (let i = batidas.length - 1; i >= 0; i--) {
          const b = batidas[i], u = uDe(b.tempo);
          b.xAlvo = xCorda(b.rotulo, wHit);
          if (u > UMAX || u < -0.3) continue;
          if ((b.estado === 'perfeito' || b.estado === 'bom') && u < 0.02) continue;
          const qq = q(u), y = Y(qq), w = Wd(qq), x = xCorda(b.rotulo, w);
          const r = 5 + 16 * Math.min(1.2, qq);
          let c = b.dir === 'baixo' ? cor.texto : cor.acento;
          if (b.estado === 'perfeito') c = cor.ok; else if (b.estado === 'bom') c = cor.bom; else if (b.estado === 'perdeu') c = cor.erro;
          g.globalAlpha = b.estado === 'perdeu' ? 0.4 : Math.min(1, 0.2 + qq * 1.2);
          const gg = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
          gg.addColorStop(0, hexA(c, 1)); gg.addColorStop(1, hexA(c, 0.45));
          g.fillStyle = gg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          if (b.rotulo) {
            g.fillStyle = cor.fundo; g.font = '700 ' + Math.round(r * 1.15) + 'px ' + cor.fonteNome; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(b.rotulo, x, y + 1); g.textBaseline = 'alphabetic';
          } else seta(x, y, b.dir, r * 0.5, cor.fundo, Math.max(1.6, r * 0.2));
          g.globalAlpha = 1;
          if (!b.estado && u >= 0) proxima = b;
        }

        // linha de toque, alvos e círculo de aproximação
        const pul = pulsoLinha; pulsoLinha *= 0.88;
        g.strokeStyle = cor.acento; g.lineWidth = 3 + 3 * pul + 2 * luz;
        g.shadowColor = cor.acento; g.shadowBlur = 12 + 22 * pul;
        g.beginPath(); g.moveTo(cx - wHit / 2, yHit); g.lineTo(cx + wHit / 2, yHit); g.stroke();
        g.shadowBlur = 0;
        const alvos = cfg.padrao === 'dedilhado' ? [0, 1, 2, 3, 4, 5].map((i) => cx + POS_CORDA(i) * wHit / 2) : [cx];
        alvos.forEach((xa) => { g.beginPath(); g.arc(xa, yHit, 21 + 3 * pul, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = hexA(cor.acento, 0.45 + 0.45 * luz); g.stroke(); });
        if (proxima) {
          const u = uDe(proxima.tempo);
          if (u < 0.32) {
            const k = Math.max(0, u / 0.32);
            g.beginPath(); g.arc(proxima.xAlvo, yHit, 21 + 58 * k, 0, Math.PI * 2);
            g.lineWidth = 2.5; g.strokeStyle = hexA(proxima.dir === 'cima' ? cor.acento : cor.texto, 0.9 * (1 - k)); g.stroke();
          }
        }

        // a mão: sobe e desce no pulso, ao lado da linha
        if (mostrarMao) {
          const ang = 2 * Math.PI * fase;
          const ym = yHit + Math.sin(ang) * 34, descendo = Math.cos(ang) > 0;
          const xm = cx + wHit / 2 - 24;
          g.fillStyle = descendo ? cor.texto : cor.acento;
          g.beginPath(); g.arc(xm, ym, 13, 0, Math.PI * 2); g.fill();
          seta(xm, ym, descendo ? 'baixo' : 'cima', 6, cor.fundo, 2.4);
        }

        // partículas (brilho somado)
        g.globalCompositeOperation = 'lighter';
        for (let i = particulas.length - 1; i >= 0; i--) {
          const p = particulas[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.17; p.vx *= 0.98; p.vida -= dt * 1.5;
          if (p.vida <= 0) { particulas.splice(i, 1); continue; }
          g.globalAlpha = p.vida; g.fillStyle = p.cor;
          g.beginPath(); g.arc(p.x, p.y, p.tam * (0.4 + p.vida * 0.6), 0, Math.PI * 2); g.fill();
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

        // textos que sobem
        for (let i = textos.length - 1; i >= 0; i--) { textos[i].vida -= dt * (textos[i].grande ? 0.75 : 1.7); if (textos[i].vida <= 0) textos.splice(i, 1); }
        textos.forEach((t) => {
          const sub = (1 - t.vida) * 46;
          const esc = t.grande ? 1 + 0.3 * Math.sin(Math.min(1, (1 - t.vida) * 4) * Math.PI) : 1;
          g.globalAlpha = Math.min(1, t.vida * 2.2); g.fillStyle = t.cor;
          g.font = '700 ' + Math.round((t.grande ? 30 : 22) * esc) + 'px ' + cor.fonteNome; g.textAlign = 'center';
          g.shadowColor = '#000'; g.shadowBlur = 8;
          g.fillText(t.txt, cx, yHit - 50 - sub - (t.grande ? 38 : 0));
          g.shadowBlur = 0;
        });
        g.globalAlpha = 1;

        // placar da sequência
        if (combo >= 2) {
          g.textAlign = 'left'; g.fillStyle = emChamas ? cor.acento : cor.texto;
          g.font = '700 ' + Math.round(36 + 8 * pul) + 'px ' + cor.fonteNome; g.fillText(String(combo), 14, 46);
          g.font = '600 11px ' + cor.fonteNome; g.fillStyle = cor.texto2; g.fillText('SEGUIDAS', 14, 62);
          const mlt = multiplicador();
          if (mlt > 1) { g.fillStyle = cor.ouro; g.font = '700 20px ' + cor.fonteNome; g.fillText('x' + mlt, 14, 86); }
        }
        if (esperando) {
          const pz = 0.65 + 0.35 * Math.sin(tempoAnim * 5);
          g.fillStyle = hexA(cor.fundo, 0.7); g.fillRect(0, yHit - 150, W, 92);
          g.textAlign = 'center'; g.fillStyle = hexA(cor.acento, pz);
          g.font = '700 34px ' + cor.fonteNome; g.fillText('Toque ' + T.ACORDES[esperando.id].nome, cx, yHit - 104);
          g.font = '600 13px ' + cor.fonteNome; g.fillStyle = cor.texto2; g.fillText('a música espera você', cx, yHit - 80);
        }
        if (emChamas) { g.textAlign = 'right'; g.fillStyle = cor.acento; g.font = '700 14px ' + cor.fonteNome; g.fillText('EM CHAMAS', W - 14, 26); }
        g.restore();
      }

      // posição dentro do tempo atual quando o pulso vem da gravação (tempos de tamanho variável)
      let gi = 0;
      function fracBatida(tb) {
        const G = cfg.grade;
        if (!G.length || tb < G[0].t) return 0;
        while (gi + 1 < G.length && G[gi + 1].t <= tb) gi++;
        while (gi > 0 && G[gi].t > tb) gi--;
        const a = G[gi].t, b = gi + 1 < G.length ? G[gi + 1].t : a + 0.67;
        return Math.min(0.999, Math.max(0, (tb - a) / (b - a)));
      }

      // ---------- Laço ----------
      let rodando = true, raf = 0;
      function quadro() {
        if (!rodando) return;
        const saida = M.ctx.outputLatency || 0;
        const tb = cfg.relogio ? cfg.relogio() : (M.agora() - saida - t0) / batida;
        // contagem regressiva
        // modo espera: a gravação pausa até o acorde certo soar
        if (cfg.esperar && blocos.length && tb >= 0) {
          if (esperando) {
            if (esperando.ok >= 2) { explodir(geo.cx, geo.yHit, cor.ok, 30, 5); flutuar(T.ACORDES[esperando.id].nome + ' ✓', cor.ok); esperando = null; if (cfg.retomar) cfg.retomar(); }
          } else {
            const bl = blocoEm(tb);
            if (bl && !bl.estado && bl.ok < 2 && (tb - bl.inicio) * batida > Math.min(0.8, bl.dur * batida * 0.6)) { esperando = bl; if (cfg.pausar) cfg.pausar(); }
          }
        }
        if (tb < 0) { contagemEl.textContent = String(Math.min(contagem, Math.ceil(-tb))); contagemEl.classList.add('mostrar'); }
        else contagemEl.classList.remove('mostrar');
        // batidas perdidas
        for (const b of batidas) if (!b.estado && (tb - b.tempo) * batida > TOL_BOM + 0.06) { b.estado = cfg.avaliarRitmo ? 'perdeu' : 'neutro'; if (cfg.avaliarRitmo) errou(b); }
        // fecha blocos
        for (const bl of blocos) {
          if (!bl.estado && (tb - (bl.inicio + bl.dur)) * batida > 0.25) {
            bl.estado = bl.ok >= (cfg.esperar ? 2 : Math.max(2, 0.3 * bl.quadros)) ? 'ok' : 'erro';
            fechouBloco(bl);
          }
        }
        atualizarPainel(tb);
        barra.firstChild.style.width = (Math.max(0, Math.min(1, tb / cfg.total)) * 100).toFixed(1) + '%';
        desenhar(tb);
        if (tb > cfg.total + 0.8) { terminar(false); return; }
        raf = requestAnimationFrame(quadro);
      }
      raf = requestAnimationFrame(quadro);

      function limpar() {
        rodando = false;
        cancelAnimationFrame(raf);
        pararMetronomo();
        if (cfg.aoLimpar) cfg.aoLimpar();
        if (pararBanda) pararBanda();
        M.pararRobo();
        M.ouvQuadro.delete(offQuadro);
        M.ouvAtaque.delete(offAtaque);
        window.removeEventListener('resize', ajustar);
        if (tempoAcum > 0) window.Estado.somarTempo(tempoAcum);
        tempoAcum = 0;
      }
      palco.aoFechar(limpar);

      function terminar(interrompido) {
        if (!rodando) return;
        limpar();
        if (interrompido) { resolver(null); return; }
        const nB = batidas.length;
        const perf = batidas.filter((b) => b.estado === 'perfeito').length;
        const bom = batidas.filter((b) => b.estado === 'bom').length;
        const penalExtras = nB ? Math.min(0.3, 0.5 * extras / nB) : 0;
        const pctRitmo = nB ? Math.max(0, Math.min(1, (perf + 0.7 * bom) / nB - penalExtras)) : 0;
        const okB = blocos.filter((b) => b.estado === 'ok').length;
        const pctAcordes = blocos.length ? okB / blocos.length : 0;
        let pct;
        if (cfg.avaliarAcordes && cfg.avaliarRitmo && blocos.length) pct = 0.6 * pctAcordes + 0.4 * pctRitmo;
        else if (cfg.avaliarAcordes && blocos.length) pct = pctAcordes;
        else pct = pctRitmo;
        const estrelas = pct >= 0.9 ? 3 : pct >= 0.78 ? 2 : pct >= 0.6 ? 1 : 0;
        const errosPorAcorde = {};
        blocos.filter((b) => b.estado === 'erro').forEach((b) => { errosPorAcorde[b.id] = (errosPorAcorde[b.id] || 0) + 1; });
        const silencioso = blocos.filter((b) => b.estado === 'erro' && b.ok === 0 && !b.viu).length;
        const porSlot = Array.from({ length: 8 }, () => ({ total: 0, erros: 0 }));
        batidas.forEach((b) => { const i = b.slot !== undefined ? b.slot : Math.round((b.tempo % 4) * 2) % 8; porSlot[i].total++; if (b.estado !== 'perfeito' && b.estado !== 'bom') porSlot[i].erros++; });
        const mediaDesvio = desvios.length ? desvios.reduce((a, b) => a + b, 0) / desvios.length : 0;
        const contRuins = {};
        for (let i = 1; i < blocos.length; i++) {
          const a = blocos[i - 1], b = blocos[i];
          if (b.estado === 'erro' && a.id !== b.id) { const k = a.id + '>' + b.id; contRuins[k] = (contRuins[k] || 0) + 1; }
        }
        const trocasRuins = Object.entries(contRuins).map(([k, n]) => { const [de, para] = k.split('>'); return { de, para, n }; }).sort((x, y) => y.n - x.n);
        window.Pista.ultimo = { maiorCombo, trocasRuins, capo, quando: Date.now() };
        resolver({
          maiorCombo, pct, estrelas, pctAcordes, pctRitmo, perf, bom, perdidas: nB - perf - bom, extras, nBatidas: nB,
          okBlocos: okB, nBlocos: blocos.length, errosPorAcorde, silencioso, mediaDesvio, porSlot,
          avaliouAcordes: !!(cfg.avaliarAcordes && blocos.length), avaliouRitmo: !!cfg.avaliarRitmo
        });
      }
      btParar.addEventListener('click', () => terminar(true));
    });
  }

  // Texto de dicas a partir do resultado
  function dicasDoResultado(r) {
    const dicas = [];
    if (r.avaliouAcordes) {
      const piores = Object.entries(r.errosPorAcorde).sort((a, b) => b[1] - a[1]).slice(0, 2);
      piores.forEach(([id, n]) => dicas.push(`O acorde ${T.ACORDES[id].nome} não soou certo ${n} ${n > 1 ? 'vezes' : 'vez'}. Treine a troca para ele.`));
      if (r.silencioso > 2) dicas.push('Em alguns compassos o app não ouviu nada. Toque mais forte ou aproxime o celular.');
    }
    if (r.avaliouRitmo) {
      if (Math.abs(r.mediaDesvio) > 0.035) dicas.push(`Você tende a tocar ${r.mediaDesvio < 0 ? 'adiantado' : 'atrasado'} (${Math.round(Math.abs(r.mediaDesvio) * 1000)} ms). ${r.mediaDesvio < 0 ? 'Segure um pouco' : 'Antecipe um pouco'}, ou refaça a sincronização no Treino.`);
      if (r.porSlot && r.perdidas < r.nBatidas * 0.6) {
        let pior = -1, taxa = 0.34;
        r.porSlot.forEach((p, i) => { if (p.total >= 2 && p.erros / p.total > taxa) { taxa = p.erros / p.total; pior = i; } });
        if (pior >= 0) dicas.push('A batida que mais escapa é a ' + (pior % 2 === 0 ? '↓ do tempo ' + (pior / 2 + 1) : '↑ do "e" depois do ' + ((pior - 1) / 2 + 1)) + '. Conte em voz alta "1 e 2 e 3 e 4 e" e ouça o exemplo de novo.');
      }
      if (r.perdidas > r.nBatidas * 0.25) dicas.push('Várias batidas passaram sem som. Mantenha a mão subindo e descendo sem parar.');
      if (r.extras > Math.max(4, r.nBatidas * 0.12)) dicas.push('Teve batidas fora do lugar. Nos espaços (·) a mão passa sem encostar nas cordas.');
    }
    return dicas;
  }

  window.Pista = { rodarPista, dicasDoResultado, gerarBatidas };
})();
