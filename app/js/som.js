/* Som: violão de notas reais, banda de acompanhamento, microfone.
 * Tudo que o app toca passa por "saida", que também alimenta o cancelador de eco.
 */
(function () {
  'use strict';
  const T = window.Teoria;
  const LO = 40, HI = 79, SLOT = 2.2;

  const Som = {
    ctx: null, saida: null, banco: null, stream: null, ouvido: null, aberto: false,
    ouvintes: new Set(), volume: 0.9, nivelViolao: 0, clipes: null,

    // Chamar sempre a partir de um toque na tela (regra do iPhone)
    async preparar() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) throw new Error('Este navegador não tem suporte a áudio.');
        // toca mesmo com a chave lateral do iPhone no silencioso
        try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { /* opcional */ }
        const c = this.ctx = new AC({ latencyHint: 'interactive' });
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
        this.mestre = c.createGain(); this.mestre.gain.value = this.volume;
        this.saida = c.createGain(); // ponto de referência: exatamente o que vai ao alto-falante
        // sala: um pouco de reverberação para o violão respirar
        const rev = c.createConvolver(); rev.buffer = this.sala(1.3); const gr = c.createGain(); gr.gain.value = 0.16;
        this.mestre.connect(comp); this.mestre.connect(rev); rev.connect(gr); gr.connect(comp); comp.connect(this.saida); this.saida.connect(c.destination);
        c.addEventListener('statechange', () => { if (c.state === 'interrupted' || c.state === 'suspended') this.precisaRetomar = true; });
        document.addEventListener('touchend', () => { if (this.precisaRetomar) { this.precisaRetomar = false; c.resume().catch(() => {}); } }, { passive: true });
      }
      if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch (e) { /* segue */ } }
      if (!this.banco) await this.carregarBanco();
      return this.ctx;
    },
    sala(seg) {
      const c = this.ctx, n = Math.round(c.sampleRate * seg), b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += ((Math.random() * 2 - 1) - y) * (0.5 - 0.42 * k); d[i] = y * Math.pow(1 - k, 2.6) * (i < 300 ? i / 300 : 1); } }
      return b;
    },
    async carregarBanco() {
      const r = await fetch('sons/violao.mp3'); if (!r.ok) throw new Error('Não consegui carregar os sons.');
      const ab = await r.arrayBuffer();
      const buf = await new Promise((ok, x) => { const p = this.ctx.decodeAudioData(ab, ok, x); if (p && p.catch) p.catch(x); });
      const d = buf.getChannelData(0), sr = buf.sampleRate; this.banco = [];
      for (let m = LO; m <= HI; m++) {
        // cada navegador decodifica o mp3 com um atraso diferente: procura o ataque de verdade
        const a = Math.max(0, Math.round(((m - LO) * SLOT - 0.03) * sr)), z = Math.min(d.length, a + Math.round(SLOT * sr));
        let pico = 0; for (let i = a; i < a + 0.4 * sr && i < z; i++) pico = Math.max(pico, Math.abs(d[i]));
        let i = a; while (i < z && Math.abs(d[i]) < pico * 0.12) i++;
        const ini = Math.max(a, i - Math.round(0.004 * sr)), n = Math.max(1, z - ini - Math.round(0.03 * sr));
        const b = this.ctx.createBuffer(1, n, sr); b.getChannelData(0).set(d.subarray(ini, ini + n)); this.banco[m] = b;
      }
    },
    agora() { return this.ctx ? this.ctx.currentTime : 0; },

    // ---------- instrumentos ----------
    nota(midi, t, dur, vol, destino, op) {
      const c = this.ctx, m = Math.max(LO, Math.min(HI, midi)), s = c.createBufferSource(), g = c.createGain();
      s.buffer = this.banco[m]; s.playbackRate.value = Math.pow(2, (midi - m) / 12);
      t = Math.max(t, c.currentTime);
      g.gain.setValueAtTime(vol, t);
      if (dur) { g.gain.setValueAtTime(vol, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.09); }
      let fim = g;
      if (op && op.corte) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = op.corte; g.connect(f); fim = f; }
      s.connect(g); fim.connect(destino || this.mestre); s.start(t); if (dur) s.stop(t + dur + 0.6); return s;
    },
    baixo(midi, t, dur, vol, destino) { // nota real uma oitava abaixo, com um toque de corpo
      while (midi > 47) midi -= 12;
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      const m = midi + 12; s.buffer = this.banco[m]; s.playbackRate.value = 0.5; f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, 0.12); s.connect(f); f.connect(g); g.connect(destino); s.start(t); s.stop(t + dur + 0.8);
    },
    ruido() { if (!this._r) { const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this._r = b; } return this._r; },
    escova(t, dur, vol, corte, destino) { // vassourinha: som de banda largo, que também ensina o eco da sala ao cancelador
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = this.ruido(); f.type = 'highpass'; f.frequency.value = corte; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0002, t + dur);
      s.connect(f); f.connect(g); g.connect(destino); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    bumbo(t, vol, destino) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.09);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(destino); o.start(t); o.stop(t + 0.2);
    },
    tique(t, forte, destino, vol) { // agudo, fora da faixa que o app escuta
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = forte ? 7600 : 6600; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || (forte ? 0.5 : 0.32), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.05);
      o.connect(g); g.connect(destino || this.mestre); o.start(t); o.stop(t + 0.06);
    },
    acorde(id, t, vol, destino, op) {
      const o = op || {}, ac = T.ACORDES[id]; let k = 0; const cima = o.dir === 'cima';
      const cs = ac.casas.map((c, i) => (c >= 0 ? T.CORDAS_SOLTAS[i] + c + (o.capo || 0) : null)).filter((x) => x !== null);
      const usa = cima ? cs.slice(-4).reverse() : cs;
      usa.forEach((m) => { this.nota(m, t + k * (o.espalhar || 0.014), o.dur || 0, vol * (cima ? 0.75 : 1) * (1 - 0.04 * k), destino); k++; });
    },
    abertura() {
      const t = this.agora() + 0.05, b = 0.29;
      [0, 1, 1.5, 2, 3, 3.5, 4, 5, 5.5, 6, 7, 7.5, 8].forEach((k) => this.escova(t + k * b, k % 2 === 1 ? 0.2 : 0.12, k % 2 === 1 ? 0.42 : 0.3, 400, this.mestre));
      [[0, 40], [0, 47], [0.5, 52], [1, 55], [1.5, 59], [2, 64], [4, 45], [4.5, 52], [5, 57], [5.5, 60], [6, 64], [8, 40], [8, 52], [8, 56], [8, 59], [8, 64]].forEach(([k, m]) => this.nota(m, t + k * b, k === 8 ? 1.2 : 0.8, 0.34));
    },
    aplauso() {
      const c = this.ctx, t = c.currentTime + 0.02;
      [60, 64, 67, 72].forEach((m, i) => this.nota(m, t + i * 0.07, 1.6, 0.5));
    },

    // ---------- banda ----------
    /* p: {bpm, comp, pulso, total, anacruse, acordes, solo, guia, base:'dedilha'|'bate'|null, baixo, perc, contagem}
     * tempos em batidas; devolve um relógio */
    tocar(p) {
      this.parar();
      const c = this.ctx, bt = 60 / p.bpm, g = c.createGain(); g.gain.value = 1; g.connect(this.mestre);
      const ev = [], comp = p.comp, an = p.anacruse || 0, pulso = p.pulso || 1;
      const passoCont = pulso; // compasso composto conta de 3 em 3
      let cont = 0;
      if (p.contagem !== false) { cont = comp; while (cont * bt < 2.3) cont += comp; }
      const inicio = c.currentTime + 0.18, t0 = inicio + (cont ? cont - an : 0) * bt;
      // contagem termina onde a anacruse começa
      for (let k = 0; k < cont - an - 1e-6; k += passoCont) { const forte = k % comp === 0; ev.push([k - (cont - an), (t) => { this.escova(t, 0.13, forte ? 0.5 : 0.34, 500, g); this.tique(t, forte, g); }]); }
      const cordas = (id) => T.ACORDES[id].casas.map((x, i) => (x >= 0 ? T.CORDAS_SOLTAS[i] + x + (p.capo || 0) : null)).filter((x) => x !== null);
      const raiz = (id) => { const n = /^([A-G]#?)/.exec(T.ACORDES[id].nome)[1]; return T.NOMES_NOTAS.indexOf(n) + (p.capo || 0); };
      (p.acordes || []).forEach((a) => {
        for (let b = 0; b < a.dur - 1e-6; b += 1) {
          const pos = a.t + b, noComp = ((pos - an) % comp + comp) % comp, i = Math.round(noComp * 100) / 100;
          const forte = i === 0, resto = a.dur - b;
          if (p.baixo) {
            if (pulso === 3 ? i % 3 === 0 : (forte || b === 0 || (comp === 4 && i === 2))) { const r = raiz(a.id); let m = 36 + r; if (m > 45) m -= 12; const quinta = !forte && b !== 0; ev.push([pos, (t) => this.baixo(m + (quinta ? 7 : 0), t, bt * Math.min(resto, pulso === 3 ? 2.6 : comp === 3 ? 2.6 : 1.7), 0.75 * p.baixo, g)]); }
          }
          if (p.base === 'dedilha') {
            const cs = cordas(a.id), alto = cs.slice(-3), seq = pulso === 3 ? [null, alto[0], alto[1], alto[2], alto[1], alto[0]] : null;
            if (seq) { const m = seq[Math.round(i) % 6] || cs[0]; ev.push([pos, (t) => this.nota(m, t, bt * 2, 0.26, g)]); } else {
              const x = Math.round(i); const m1 = x === 0 ? cs[Math.max(0, cs.length - 4)] : alto[(x * 2 - 1) % 3], m2 = alto[(x * 2) % 3];
              ev.push([pos, (t) => this.nota(m1, t, bt * 1.6, 0.24, g)]); ev.push([pos + 0.5, (t) => this.nota(m2, t, bt * 1.4, 0.19, g)]);
            }
          } else if (p.base === 'bate') { if (forte || b === 0 || (comp === 4 && i === 2)) ev.push([pos, (t) => this.acorde(a.id, t, 0.2, g, { dur: bt * 1.8, capo: p.capo })]); }
        }
      });
      if (p.perc) for (let b = 0; b < p.total - an - 1e-6; b += pulso === 3 ? 1.5 : 0.5) {
        const pos = an + b, i = b % comp, v = p.perc;
        if (pulso === 3) { if (i % 3 === 0) ev.push([pos, (t) => this.bumbo(t, (i === 0 ? 0.5 : 0.3) * v, g)]); ev.push([pos, (t) => this.escova(t, 0.09, 0.05 * v, 3500, g)]); continue; }
        if (i === 0 || (comp === 4 && i === 2)) ev.push([pos, (t) => this.bumbo(t, (i === 0 ? 0.55 : 0.4) * v, g)]);
        if (comp === 4 ? (i === 1 || i === 3) : (i === 1 || i === 2)) ev.push([pos, (t) => this.escova(t, 0.16, (comp === 4 ? 0.17 : 0.09) * v, 900, g)]);
        ev.push([pos, (t) => this.escova(t, 0.045, (i % 1 === 0 ? 0.055 : 0.035) * v, 4200, g)]);
      }
      if (p.tique) for (let b = 0; b < p.total - an - 1e-6; b += pulso) ev.push([an + b, (t) => this.tique(t, b % comp === 0, g)]);
      (p.solo || []).forEach((n) => ev.push([n.t, (t) => { this.nota(n.midi, t, n.dur * bt * 0.96, 0.85, g); if (n.midi + 12 <= HI + 5) this.nota(n.midi + 12, t + 0.008, n.dur * bt * 0.9, 0.2, g); }]));
      (p.guia || []).forEach((n) => ev.push([n.t, (t) => this.nota(n.midi, t, n.dur * bt * 0.96, p.volGuia || 0.3, g)]));
      (p.batidas || []).forEach((b) => ev.push([b.t, (t) => (b.id ? this.acorde(b.id, t, 0.5, g, { dir: b.dir, dur: bt * 1.5, capo: p.capo }) : this.escova(t, 0.07, b.dir === 'cima' ? 0.25 : 0.45, b.dir === 'cima' ? 2200 : 1100, g))]));
      ev.sort((a, b) => a[0] - b[0]);
      const at = { t0, bt, inicio, cont, vivo: true, g, pos: () => (this.agora() - t0 - (c.outputLatency || 0)) / bt, posBruta: (t) => (t - t0) / bt };
      let k = 0;
      const agenda = () => {
        if (!at.vivo) return;
        const lim = c.currentTime + 0.4;
        while (k < ev.length && t0 + ev[k][0] * bt < lim) { const t = Math.max(c.currentTime + 0.002, t0 + ev[k][0] * bt); try { ev[k][1](t); } catch (e) { console.error(e); } k++; }
        if (k < ev.length) at.timer = setTimeout(agenda, 90);
      };
      agenda();
      at.parar = () => { if (!at.vivo) return; at.vivo = false; clearTimeout(at.timer); try { g.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => g.disconnect(), 500); } catch (e) { /* ok */ } if (this.atual === at) this.atual = null; };
      this.atual = at; return at;
    },
    /* Laço sem fim: cada volta pode ter outra velocidade e outro acorde, sem parar a música.
     * p: {bpm, tempos, contagem, volta(i) -> {bpm, sons: [[tempo, f(t, bt, destino)]]} ou null para acabar} */
    laco(p) {
      this.parar();
      const c = this.ctx, g = c.createGain(), bt0 = 60 / p.bpm, cont = p.contagem || 0, t0 = c.currentTime + 0.18 + cont * bt0, vs = []; g.connect(this.mestre);
      for (let k = 0; k < cont; k++) { const t = t0 - (cont - k) * bt0, forte = k % Math.max(2, p.tempos) === 0; this.escova(t, 0.13, forte ? 0.5 : 0.34, 500, g); this.tique(t, forte, g); }
      const at = { vivo: true, g, vs, cont, t0 };
      const agenda = () => {
        if (!at.vivo) return;
        for (;;) {
          const u = vs[vs.length - 1], ini = u ? u.t0 + u.bt * p.tempos : t0; if (ini > c.currentTime + 0.45) break;
          const v = p.volta(vs.length); if (!v) { at.acabou = ini; return; }
          const bt = 60 / v.bpm; vs.push({ t0: ini, bt }); v.sons.forEach(([b, f]) => { try { f(Math.max(c.currentTime + 0.002, ini + b * bt), bt, g); } catch (e) { console.error(e); } });
        }
        at.timer = setTimeout(agenda, 90);
      };
      // em que volta e em que tempo cai um instante
      at.em = (t) => { let i = vs.length - 1; if (i < 0) return { i: 0, b: (t - t0) / bt0, bt: bt0 }; while (i > 0 && vs[i].t0 > t) i--; return { i, b: (t - vs[i].t0) / vs[i].bt, bt: vs[i].bt }; };
      at.pos = () => { const e = at.em(this.agora() - (c.outputLatency || 0)); return e.i * p.tempos + e.b; };
      at.parar = () => { if (!at.vivo) return; at.vivo = false; clearTimeout(at.timer); try { g.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => g.disconnect(), 500); } catch (e) { /* ok */ } if (this.atual === at) this.atual = null; };
      this.atual = at; agenda(); return at;
    },
    parar() { if (this.atual) this.atual.parar(); },

    // ---------- gravação original (arquivo do aluno) ----------
    async abrirGravacao(blob) {
      const a = new Audio(); a.src = URL.createObjectURL(blob); a.preload = 'auto'; a.setAttribute('playsinline', '');
      try { a.preservesPitch = true; a.webkitPreservesPitch = true; } catch (e) { /* ok */ }
      const no = this.ctx.createMediaElementSource(a), g = this.ctx.createGain(); g.gain.value = 0.9; no.connect(g); g.connect(this.saida);
      return { a, fechar: () => { a.pause(); try { no.disconnect(); g.disconnect(); } catch (e) { /* ok */ } URL.revokeObjectURL(a.src); } };
    },

    // ---------- microfone ----------
    async abrirMic() {
      await this.preparar();
      if (this.aberto) return;
      const c = this.ctx; let fonte;
      if (window.__micFalso) fonte = window.__micFalso(c, this); // só nos testes automáticos
      else {
        if (!window.isSecureContext || !navigator.mediaDevices) throw Object.assign(new Error('O navegador só libera o microfone em endereço https.'), { codigo: 'inseguro' });
        try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) {
          throw Object.assign(new Error(e && e.name === 'NotAllowedError' ? 'O microfone está bloqueado para este site.' : 'Não consegui abrir o microfone.'), { codigo: e && e.name === 'NotAllowedError' ? 'negado' : 'falhou' });
        }
        fonte = c.createMediaStreamSource(this.stream);
        if (c.state !== 'running') { try { await c.resume(); } catch (e) { /* ok */ } }
      }
      this.fonte = fonte;
      if (!this.no) {
        const junta = this.junta = c.createChannelMerger(2), mono = c.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit';
        this.entrada = c.createGain(); this.entrada.channelCount = 1; this.entrada.channelCountMode = 'explicit';
        this.entrada.connect(junta, 0, 0); this.saida.connect(mono); mono.connect(junta, 0, 1);
        try {
          await c.audioWorklet.addModule('js/captura.js');
          this.no = new AudioWorkletNode(c, 'captura', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'discrete' });
          this.no.port.onmessage = (e) => this.receber(e.data.f / c.sampleRate, e.data.a, e.data.b);
        } catch (err) {
          this.no = c.createScriptProcessor(1024, 2, 1);
          this.no.onaudioprocess = (e) => this.receber(c.currentTime - 1024 / c.sampleRate, Float32Array.from(e.inputBuffer.getChannelData(0)), Float32Array.from(e.inputBuffer.getChannelData(1)));
        }
        junta.connect(this.no); const mudo = c.createGain(); mudo.gain.value = 0; this.no.connect(mudo); mudo.connect(c.destination);
      }
      fonte.connect(this.entrada);
      this.ouvido = null; this.aberto = true;
      try { if (navigator.wakeLock) this.trava = await navigator.wakeLock.request('screen'); } catch (e) { /* opcional */ }
    },
    fecharMic() {
      this.aberto = false; this.parar();
      if (this.fonte) { try { this.fonte.disconnect(); } catch (e) { /* ok */ } this.fonte = null; }
      if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
      if (this.trava) { this.trava.release().catch(() => {}); this.trava = null; }
    },
    receber(t, mic, ref) {
      if (!this.aberto) return;
      if (!this.ouvido) { const can = this._can; this.ouvido = new window.Escuta.Ouvido(this.ctx.sampleRate, t); this.ouvido.can = can || null; }
      this.guardar(mic);
      for (const q of this.ouvido.alimentar(mic, ref)) this.ouvintes.forEach((f) => { try { f(q); } catch (e) { console.error(e); } });
      this._can = this.ouvido.can;
    },
    // quanto tempo entre o app tocar e o microfone ouvir: medido pelo próprio eco
    latencia() {
      const c = this.ctx, d = this.ouvido && this.ouvido.can && this.ouvido.can.ganhoDb > 5 ? this.ouvido.can.atraso() : -1;
      if (d >= 0) { const v = d / this.ouvido.rm.sr; if (v > 0.004 && v < 0.29) { this._lat = v; return v; } }
      return this._lat !== undefined ? this._lat : Math.min(0.25, (c.outputLatency || 0) + (c.baseLatency || 0) + 0.02);
    },
    // últimos ~8 s do microfone, para o botão "eu toquei certo"
    guardar(b) { const N = 8 * this.ctx.sampleRate; if (!this.fita || this.fita.length !== N) { this.fita = new Float32Array(N); this.pf = 0; } for (let i = 0; i < b.length; i++) { this.fita[this.pf] = b[i]; if (++this.pf === N) this.pf = 0; } },
    ultimosSegundos() { const N = this.fita ? this.fita.length : 0, x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = this.fita[(this.pf + i) % N]; return x; }
  };
  window.Som = Som;
})();
