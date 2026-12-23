/* Escuta: transforma o som do microfone em "que nota/acorde foi tocado".
 *
 * Princípios (aprendidos medindo com gravações reais de violão):
 *  - Nada depende do volume. O microfone do celular entrega o violão muito
 *    baixo; todos os limites são relativos ao próprio sinal.
 *  - Som afinado nunca conta como ruído de fundo, mesmo soando sem parar.
 *  - O app sempre sabe o que o aluno deveria tocar, então a pergunta é
 *    "foi isto?", e não "o que é isto?".
 *
 * Código puro: o mesmo arquivo roda no app e nos testes com gravações reais.
 */
(function (raiz) {
  'use strict';
  const T = raiz.Teoria || (typeof require !== 'undefined' ? require('./teoria.js') : null);
  const DSP = raiz.DSP || (typeof require !== 'undefined' ? require('./dsp.js') : null);

  const SR_ALVO = 24000;       // o sinal é reduzido para perto disto (basta até 5 kHz)
  const HOP = 512;             // ~21 ms
  const N_CURTO = 1024;        // espectro para achar ataques
  const N_LONGO = 4096;        // espectro para notas e acordes (~170 ms)
  const YIN_JAN = 1024, FMIN = 75, FMAX = 1100;

  // reduz a taxa de amostragem (com passa-baixas antes)
  class Redutor {
    constructor(sr) {
      this.fator = Math.max(1, Math.round(sr / SR_ALVO));
      this.sr = sr / this.fator;
      this.nf = this.fator * 8 + 1;
      this.h = new Float32Array(this.nf);
      let soma = 0;
      for (let i = 0; i < this.nf; i++) {
        const x = (i - (this.nf - 1) / 2) / this.fator;
        const sinc = x === 0 ? 1 : Math.sin(Math.PI * x * 0.9) / (Math.PI * x * 0.9);
        this.h[i] = sinc * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (this.nf - 1)));
        soma += this.h[i];
      }
      for (let i = 0; i < this.nf; i++) this.h[i] /= soma;
      this.cauda = new Float32Array(this.nf);
      this.pc = 0; this.fase = 0;
    }
    reduzir(bloco) {
      if (this.fator === 1) return bloco;
      const out = new Float32Array(Math.floor((this.fase + bloco.length) / this.fator)), nf = this.nf, c = this.cauda, h = this.h;
      let n = 0;
      for (let i = 0; i < bloco.length; i++) {
        c[this.pc] = bloco[i]; if (++this.pc === nf) this.pc = 0;
        if (++this.fase < this.fator) continue;
        this.fase = 0;
        let y = 0, p = this.pc; for (let k = 0; k < nf; k++) { y += c[p] * h[k]; if (++p === nf) p = 0; }
        out[n++] = y;
      }
      return out;
    }
  }

  // 1 = chiado puro, 0 = só notas (média geométrica sobre a aritmética da energia)
  function planura(mags, sr) {
    const hz = sr / (mags.length * 2), a = Math.ceil(100 / hz), b = Math.min(mags.length - 1, Math.floor(3000 / hz)); let lg = 0, s = 0;
    for (let k = a; k <= b; k++) { const e = mags[k] * mags[k] + 1e-20; lg += Math.log(e); s += e; }
    const n = b - a + 1; return Math.exp(lg / n) / (s / n);
  }

  // O cancelador nunca tira a música toda. O que escapa dele é tratado como ruído, por faixa
  // de frequência; sem isto, o app ouvia a própria banda e dava o acorde como certo.
  const FAIXAS = [0, 160, 260, 400, 600, 900, 1300, 1900, 2800, 4200, 1e9];
  const FOLGA_ECO = 3;         // margem sobre o que se mede que escapa
  const ESCAPA_INI = 0.05, ESCAPA_SOBE = 1.0005;

  class Extrator {
    constructor(sr) {
      this.sr = sr;
      this.anelE = new Float32Array(N_LONGO * 2); this.bufE = new Float32Array(N_LONGO); this.ecoAte = -N_LONGO;
      this.escapa = new Float64Array(FAIXAS.length - 1).fill(ESCAPA_INI);
      const faixas = (n) => Uint8Array.from({ length: n / 2 + 1 }, (_, k) => { let b = 0; while (k * sr / n >= FAIXAS[b + 1]) b++; return b; });
      this.fxC = faixas(N_CURTO); this.fxL = faixas(N_LONGO);
      this.anel = new Float32Array(N_LONGO * 2);
      this.escrito = 0;        // amostras (já reduzidas) recebidas
      this.desdeHop = 0;
      this.fftC = DSP.criarFFT(N_CURTO); this.fftL = DSP.criarFFT(N_LONGO);
      this.janC = DSP.janelaHann(N_CURTO); this.janL = DSP.janelaHann(N_LONGO);
      this.passado = Array.from({ length: 5 }, () => new Float32Array(N_LONGO / 2)); this.ip = 0;
      this.bufC = new Float32Array(N_CURTO); this.bufL = new Float32Array(N_LONGO);
      this.magL = new Float32Array(N_LONGO / 2);
      this.k0 = Math.ceil(120 * N_CURTO / this.sr); this.k1 = Math.floor(5000 * N_CURTO / this.sr);
      this.specs = Array.from({ length: 4 }, () => new Float32Array(this.k1 - this.k0 + 1)); this.si = 0;
      this.ref = 1e-4;         // maior magnitude recente: referência de volume
      this.fluxos = new Float32Array(20); this.fi = 0;
      this.f1 = 0; this.f2 = 0; this.t1 = 0;
      this.ultAtaque = -9; this.ultFirme = -9;
      this.piso = null;        // ruído de fundo (RMS)
      this.quadros = 0;
      const tauMax = Math.floor(this.sr / FMIN);
      this.tauMax = tauMax; this.tauMin = Math.max(2, Math.floor(this.sr / FMAX));
      this.d = new Float32Array(tauMax + 2);
    }

    // recebe amostras já reduzidas; devolve a lista de quadros prontos.
    // eco: a música do app como o cancelador a estimou, amostra a amostra (ou null)
    alimentar(bloco, eco) {
      const prontos = [];
      for (let i = 0; i < bloco.length; i++) {
        const p = this.escrito % this.anel.length;
        this.anel[p] = bloco[i]; this.anelE[p] = eco ? eco[i] : 0;
        this.escrito++; if (eco) this.ecoAte = this.escrito;
        if (++this.desdeHop >= HOP) { this.desdeHop = 0; prontos.push(this.quadro()); }
      }
      return prontos;
    }

    ultimas(n, destino, anel) {
      const A = anel || this.anel, L = A.length; let p = ((this.escrito - n) % L + L) % L;
      for (let i = 0; i < n; i++) { destino[i] = this.escrito - n + i >= 0 ? A[p] : 0; if (++p === L) p = 0; }
      return destino;
    }

    quadro() {
      const t = this.escrito / this.sr;
      const q = { t, ataque: null, firme: null, f0: 0, conf: 0, rms: 0, mags: this.magL, sr: this.sr };
      // --- volume ---
      const b = this.ultimas(N_CURTO, this.bufC);
      let e = 0; for (let i = 0; i < N_CURTO; i++) e += b[i] * b[i];
      q.rms = Math.sqrt(e / N_CURTO);

      // --- a música do app dentro desta janela, como o cancelador a estimou ---
      const comEco = this.escrito - this.ecoAte < N_LONGO; let ec = null, eEco = 0;
      if (comEco) {
        const y = this.ultimas(N_CURTO, this.bufE, this.anelE);
        for (let i = 0; i < N_CURTO; i++) y[i] *= this.janC[i];
        const r = this.fftC(y.subarray(0, N_CURTO)); ec = this.ec || (this.ec = new Float32Array(N_CURTO / 2 + 1));
        for (let k = this.k0; k <= this.k1; k++) { ec[k] = FOLGA_ECO * this.escapa[this.fxC[k]] * (r.re[k] * r.re[k] + r.im[k] * r.im[k]); eEco += ec[k]; }
        eEco *= 2 / (0.375 * N_CURTO * N_CURTO); // energia média do que escapa, só na faixa em que o app escuta (o tique, de 7 kHz, fica de fora)
      }

      // --- ataque: fluxo espectral relativo ao volume recente ---
      for (let i = 0; i < N_CURTO; i++) b[i] *= this.janC[i];
      const s = this.fftC(b), at = this.specs[this.si], a2 = this.specs[(this.si + 2) % 4];
      let mx = 0;
      for (let k = this.k0; k <= this.k1; k++) {
        let m = Math.hypot(s.re[k], s.im[k]);
        if (ec) m = Math.sqrt(Math.max(m * m * 0.0025, m * m - ec[k]));
        at[k - this.k0] = m; if (m > mx) mx = m;
      }
      this.ref = Math.max(mx, this.ref * 0.997, 1e-6);
      const g = 60 / this.ref;
      let fl = 0;
      for (let k = 0; k < at.length; k++) { at[k] = Math.log(1 + g * at[k]); const df = at[k] - a2[k]; if (df > 0) fl += df; }
      fl /= at.length;
      this.si = (this.si + 1) % 4;
      const ord = Float32Array.from(this.fluxos).sort();
      // dois detectores: o sensível ouve a palhetada leve para cima (acordes e ritmo);
      // o firme serve às notas, onde um toque inventado faria a mesma nota contar duas vezes
      const med = ord[ord.length >> 1], pico = this.quadros > 6 && this.f1 >= this.f2 && this.f1 > fl;
      if (pico && this.f1 > med * 1.25 + 0.05 && this.t1 - this.ultAtaque > 0.085) { this.ultAtaque = this.t1; q.ataque = { t: this.t1 - 1.2 * HOP / this.sr, forca: this.f1 }; }
      if (pico && this.f1 > med * 1.5 + 0.10 && this.t1 - this.ultFirme > 0.085) { this.ultFirme = this.t1; q.firme = { t: this.t1 - 1.2 * HOP / this.sr, forca: this.f1 }; }
      this.fluxos[this.fi] = this.f1; this.fi = (this.fi + 1) % this.fluxos.length;
      this.f2 = this.f1; this.f1 = fl; this.t1 = t;

      // --- altura (YIN) ---
      const y = this.yin(); q.f0 = y.f; q.conf = y.c;

      // --- ruído de fundo: só sobe com som sem notas (chiado). Um acorde batido sem parar
      // não é uma nota só, mas tem picos no espectro: se contasse como ruído, a escuta
      // ficaria surda no meio da música.
      if (this.quadros % 4 === 0) this.chiado = planura(this.magL, this.sr) > 0.3;
      if (this.piso === null) this.piso = q.rms || 1e-6;
      if (q.rms < this.piso) this.piso += (q.rms - this.piso) * 0.4;
      else if (this.chiado && q.conf < 0.45) this.piso += (Math.min(q.rms, this.piso * 4) - this.piso) * 0.02;
      this.piso = Math.max(this.piso, 1e-6);
      const fundo = Math.sqrt(this.piso * this.piso + eEco);
      q.somDb = 20 * Math.log10((q.rms + 1e-9) / (fundo + 1e-9));
      q.temSom = q.somDb > 7;
      if (!q.temSom) { if (q.ataque) { q.ataque = null; this.ultAtaque = -9; } if (q.firme) { q.firme = null; this.ultFirme = -9; } } // tremor do silêncio não é toque

      // --- espectro longo, para notas e acordes ---
      this.passado[this.ip].set(this.magL); this.ip = (this.ip + 1) % 5; q.magsAntes = this.passado[this.ip]; // ~100 ms atrás
      const L = this.ultimas(N_LONGO, this.bufL);
      for (let i = 0; i < N_LONGO; i++) L[i] *= this.janL[i];
      const sl = this.fftL(L);
      for (let k = 0; k < N_LONGO / 2; k++) this.magL[k] = Math.hypot(sl.re[k], sl.im[k]);
      if (comEco) this.descontar();
      this.quadros++;
      return q;
    }

    // Quanto escapa em cada faixa: a menor razão recente entre o que sobrou e a música estimada.
    // Quando o violão soa a razão sobe; por isso o número desce rápido e só sobe bem devagar.
    descontar() {
      const y = this.ultimas(N_LONGO, this.bufE, this.anelE), nb = this.escapa.length, mag = this.magL;
      const E = this.eFx || (this.eFx = new Float64Array(nb)), Y = this.yFx || (this.yFx = new Float64Array(nb)), pot = this.potE || (this.potE = new Float32Array(N_LONGO / 2));
      for (let i = 0; i < N_LONGO; i++) y[i] *= this.janL[i];
      const r = this.fftL(y); E.fill(0); Y.fill(0);
      for (let k = 1; k < N_LONGO / 2; k++) { const b = this.fxL[k]; pot[k] = r.re[k] * r.re[k] + r.im[k] * r.im[k]; Y[b] += pot[k]; E[b] += mag[k] * mag[k]; }
      for (let b = 0; b < nb; b++) if (Y[b] > 1e-7) { const z = E[b] / Y[b], l = this.escapa[b]; this.escapa[b] = z < l ? l + (z - l) * 0.3 : Math.min(z, 1, l * ESCAPA_SOBE); }
      for (let k = 1; k < N_LONGO / 2; k++) { const e = mag[k] * mag[k]; mag[k] = Math.sqrt(Math.max(e * 0.0025, e - FOLGA_ECO * this.escapa[this.fxL[k]] * pot[k])); }
    }

    yin() {
      const n = YIN_JAN + this.tauMax + 1;
      const L = this.anel.length; let base = this.escrito - n; if (base < 0) return { f: 0, c: 0 };
      const x = this.xb || (this.xb = new Float32Array(n));
      let p = base % L; for (let i = 0; i < n; i++) { x[i] = this.anel[p]; if (++p === L) p = 0; }
      const d = this.d; let soma = 0, melhor = -1;
      d[0] = 1;
      // a janela mais recente fica no fim: compara x[i+tau] (novo) com x[i]
      for (let tau = 1; tau <= this.tauMax; tau++) {
        let v = 0; const off = this.tauMax - tau;
        for (let i = 0; i < YIN_JAN; i++) { const df = x[i + this.tauMax] - x[i + off]; v += df * df; }
        soma += v; d[tau] = soma > 0 ? v * tau / soma : 1;
      }
      for (let tau = this.tauMin; tau < this.tauMax; tau++) {
        if (d[tau] < 0.18) { while (tau + 1 < this.tauMax && d[tau + 1] < d[tau]) tau++; melhor = tau; break; }
      }
      if (melhor < 0) { let m = 1; for (let tau = this.tauMin; tau < this.tauMax; tau++) if (d[tau] < m) { m = d[tau]; melhor = tau; } }
      if (melhor < 1) return { f: 0, c: 0 };
      const a = d[melhor - 1], b = d[melhor], c = d[Math.min(this.tauMax, melhor + 1)], den = a - 2 * b + c;
      const tau = den > 0 ? melhor + 0.5 * (a - c) / den : melhor;
      return { f: this.sr / tau, c: Math.max(0, 1 - b) };
    }
  }

  // ---------- Notas no espectro ----------
  // força de uma nota: soma dos harmônicos (picos perto de f0·h), com pesos decrescentes
  const PESO = [1, 0.8, 0.6, 0.45, 0.35, 0.25];
  function forcaNota(mags, sr, midi, desvio) {
    const f0 = T.freqDeMidi(midi + (desvio || 0)), hz = sr / (mags.length * 2);
    let s = 0;
    for (let h = 1; h <= PESO.length; h++) {
      const f = f0 * h; if (f > 5000) break;
      const larg = Math.max(1, f * 0.02 / hz), c = f / hz;
      let m = 0; for (let k = Math.max(1, Math.floor(c - larg)); k <= Math.ceil(c + larg); k++) if (mags[k] > m) m = mags[k];
      s += PESO[h - 1] * Math.sqrt(m);
    }
    return s;
  }

  // ---------- Juiz de nota: "foi esta nota?" ----------
  // Duas testemunhas: a altura do som (YIN) e o que NASCEU no espectro depois do
  // ataque. A segunda resolve quando outras cordas ainda estão soando.
  const RENASCE = 0.8; // medido em gravações reais: abaixo disto, a corda só continua soando
  const CAND_MIN = 38, CAND_MAX = 81;
  class JuizNota {
    constructor() { this.afin = 0; this.ultima = null; this.antes = null; this.nova = null; this.reiniciar(null); }
    // novo alvo: só vale som que nasça depois deste momento
    reiniciar(midi, t) {
      this.midi = midi; this.desde = t || 0; this.tAtaque = -9; this.notaAntes = this.ultima;
      this.certos = 0; this.outro = null; this.nOutro = 0; this.avisou = false; this.esp = 0;
    }
    // qual nota nasceu depois do ataque, pelo que cresceu no espectro
    nascida(q) {
      const n = q.mags.length;
      if (!this.nova || this.nova.length !== n) this.nova = new Float32Array(n);
      for (let k = 0; k < n; k++) this.nova[k] = Math.max(0, q.mags[k] - 0.9 * this.antes[k]);
      let melhor = -1, mx = 0; const f = [];
      for (let m = CAND_MIN; m <= CAND_MAX; m++) {
        const v = forcaNota(this.nova, q.sr, m, this.afin); f.push(v);
        if (v > mx) { mx = v; melhor = m; }
      }
      return { melhor, alvo: mx ? f[this.midi - CAND_MIN] / mx : 0 };
    }
    // devolve null, {ok:true, t} ou {ok:false, ouvido}
    ouvir(q) {
      if (q.firme && q.firme.t > this.desde + 0.02) {
        this.tAtaque = q.firme.t; this.certos = 0; this.esp = 0; this.nOutro = 0; this.outro = null; this.avisou = false;
        this.antes = Float32Array.from(q.magsAntes); this.renasceu = false;
        this.f0antes = this.midi === null ? 0 : forcaNota(this.antes, q.sr, this.midi, this.afin);
      }
      const afinado = q.temSom && q.conf >= 0.72 && q.f0 > 0;
      const m = afinado ? T.midiDeFreq(q.f0) - this.afin : 0;
      let r = null;
      if (this.midi !== null && q.temSom) r = this.julgar(q, afinado, m);
      if (afinado && q.conf > 0.85) this.ultima = Math.round(m);
      return r;
    }
    julgar(q, afinado, m) {
      const idade = q.t - this.tAtaque, comAtaque = idade > 0.035 && idade < 1.6;
      const dif = m - this.midi;
      // mesma nota de antes, ainda soando: só vale se as vibrações dela cresceram de novo
      const repetida = this.notaAntes === this.midi, tq = idade > 0.25 ? q.t - 0.06 : this.tAtaque;
      if (repetida && comAtaque && !this.renasceu) this.renasceu = idade < 0.24 && forcaNota(q.mags, q.sr, this.midi, this.afin) >= RENASCE * this.f0antes;
      if (repetida && !this.renasceu && idade < 1.6) return null;
      let certa = afinado && Math.abs(dif) < 0.6;
      if (afinado && !certa && (Math.abs(dif - 12) < 0.4 || Math.abs(dif + 12) < 0.4)) certa = forcaNota(q.mags, q.sr, this.midi, this.afin) >= 0.85 * forcaNota(q.mags, q.sr, Math.round(m), this.afin);
      if (certa) {
        this.certos++; this.nOutro = 0;
        if (comAtaque ? this.certos >= 2 : (this.notaAntes !== this.midi && this.certos >= 4 && q.t - this.desde > 0.1)) {
          if (Math.abs(dif) < 0.5) this.afin += dif * 0.08; // aprende a afinação do violão
          return { ok: true, t: comAtaque ? tq : q.t };
        }
        return null;
      }
      this.certos = 0;
      if (!comAtaque || !this.antes) return null;
      // segunda testemunha: a nota esperada é a que nasceu?
      if (idade > 0.075 && idade < 0.4) {
        const n = this.nascida(q);
        if (n.alvo >= 0.97) { if (++this.esp >= 3) return { ok: true, t: this.tAtaque }; } else this.esp = Math.max(0, this.esp - 1);
        if (n.alvo >= 0.88) return null; // dúvida: não acusa erro
      }
      if (idade < 0.12 || !afinado) return null;
      const o = Math.round(m);
      if (o === this.outro) this.nOutro++; else { this.outro = o; this.nOutro = 1; }
      // corda que só continua soando de antes não é erro: a nota acusada precisa ter crescido
      if (this.nOutro >= 5 && !this.avisou && forcaNota(q.mags, q.sr, o, this.afin) > 1.1 * forcaNota(this.antes, q.sr, o, this.afin)) { this.avisou = true; return { ok: false, ouvido: o }; }
      return null;
    }
  }

  // ---------- Acordes ----------
  function chromaDe(mags, sr, afin) {
    const hz = sr / (mags.length * 2), v = new Float64Array(12);
    const k0 = Math.ceil(75 / hz), k1 = Math.min(mags.length - 2, Math.floor(1700 / hz));
    let mx = 0; for (let k = k0; k <= k1; k++) if (mags[k] > mx) mx = mags[k];
    if (mx <= 0) return v;
    for (let k = k0; k <= k1; k++) {
      const b = mags[k]; if (b < mx * 0.012 || b <= mags[k - 1] || b < mags[k + 1]) continue;
      const a = Math.log(mags[k - 1] + 1e-12), bb = Math.log(b + 1e-12), c = Math.log(mags[k + 1] + 1e-12), den = a - 2 * bb + c;
      const p = den ? 0.5 * (a - c) / den : 0;
      const m = T.midiDeFreq((k + p) * hz) - (afin || 0), r = Math.round(m), d = m - r;
      v[((r % 12) + 12) % 12] += Math.sqrt(b) * Math.exp(-d * d / 0.09);
    }
    return T.normalizar(v);
  }

  // Pesos treinados com 2.451 acordes reais de 6 violonistas (GuitarSet, CC-BY 4.0),
  // independentes do tom: posição 0 = tônica, 4 = terça maior, 7 = quinta...
  const PESOS = [
    [3.51, 0.3, 0.69, -2.09, 2.31, -0.81, 0.21, 2.66, -0.6, -1.95, 0.06, 0.61, -4.29],
    [3.82, 0.9, 0.7, 2.11, -1.19, -1.27, -0.06, 2.8, -1.66, -0.56, 0.33, -0.03, -4.83]
  ];
  // nota de cada um dos 24 acordes (0-11 maiores, 12-23 menores) para um cromagrama
  function pontuar(chroma, dest) {
    let mx = 1e-9; for (let i = 0; i < 12; i++) if (chroma[i] > mx) mx = chroma[i];
    const f = new Float64Array(12); for (let i = 0; i < 12; i++) f[i] = Math.log(1 + 8 * chroma[i] / mx) / Math.LN10 * 1.0479516;
    for (let q = 0; q < 2; q++) for (let r = 0; r < 12; r++) { let v = PESOS[q][12]; for (let i = 0; i < 12; i++) v += PESOS[q][i] * f[(i + r) % 12]; dest[r + 12 * q] = v; }
    return dest;
  }
  // que tríades cada acorde do app representa, e quanta folga merece (acordes sem terça são ambíguos)
  const TRIADES = {
    E: [[4]], A: [[9]], D: [[2]], G: [[7]], C: [[0]], Em: [[16]], Em12: [[16]], Am: [[21]], Dm: [[14]], G1: [[7]], C1: [[0]], F: [[5]], Gww: [[7]],
    Fmaj7: [[5], 0.6], Am7: [[21, 0], 0.4], Bm7: [[23, 2], 0.6], Dsus2: [[2], 1.6], D69: [[2, 23], 1], Em7: [[16, 7], 0.6], Dsus4: [[2, 7], 1.6], A7sus4: [[9, 2], 1.8], Cadd9: [[0], 0.8]
  };
  const triades = (id, capo) => TRIADES[id][0].map((k) => (k % 12 + (capo || 0)) % 12 + (k > 11 ? 12 : 0));

  // ---------- Juiz de acorde: "foi este acorde?" ----------
  class JuizAcorde {
    constructor() { this.afin = 0; this.tmp = new Float64Array(24); this.media = new Float64Array(24); this.reiniciar(null); }
    // id: acorde esperado; outros: acordes que o aluno conhece e poderia ter tocado no lugar
    // justo: quanto o esperado precisa ganhar dos outros; no treino de troca, ficar no mesmo acorde não pode contar
    reiniciar(id, outros, capo, t, justo) {
      this.justo = justo;
      this.novo = this.aceito !== id; this.id = id; this.capo = capo || 0; this.desde = t || 0; this.tAtaque = -9; this.n = 0; this.media.fill(0); this.decidiu = false; this.firme = 0;
      if (!id) return;
      this.alvo = triades(id, this.capo); this.folga = 0.5 + (TRIADES[id][1] || 0);
      this.outros = (outros || []).filter((o) => o !== id && TRIADES[o]).map((o) => ({ id: o, k: triades(o, this.capo) })).filter((o) => !o.k.some((k) => this.alvo.includes(k)));
    }
    // devolve null, {ok:true, t} ou {ok:false, ouvido: id|null}
    ouvir(q) {
      if (q.ataque && q.ataque.t > this.desde + 0.02) { this.tAtaque = q.ataque.t; this.n = 0; this.media.fill(0); this.decidiu = false; }
      if (!this.id || this.decidiu || !q.temSom) return null;
      const semBatida = this.tAtaque < 0, idade = semBatida ? q.t - this.desde : q.t - this.tAtaque;
      if (semBatida && !this.novo) return null; // o mesmo acorde pode ser só a batida anterior ainda soando
      if (idade < (semBatida ? 0.18 : 0.11) || idade > (semBatida ? 3 : 0.75)) return null;
      const p = pontuar(chromaDe(q.mags, q.sr, this.afin), this.tmp);
      this.n++; for (let i = 0; i < 24; i++) this.media[i] += (p[i] - this.media[i]) / this.n;
      if (semBatida && this.n > 6) this.n = 6; // média curta: acompanha o som que muda
      if (this.n < (semBatida ? 6 : 4)) return null;
      const nota = (ks) => Math.max(...ks.map((k) => this.media[k]));
      const a = nota(this.alvo); let mo = -99, qual = null;
      for (const o of this.outros) { const v = nota(o.k); if (v > mo) { mo = v; qual = o.id; } }
      if (semBatida) { this.firme = a > -0.5 && a >= mo + 0.4 ? (this.firme || 0) + 1 : 0; if (this.firme < 5) return null; this.firme = 0; this.decidiu = true; this.aceito = this.id; return { ok: true, t: q.t - 0.25 }; }
      if (a > -1.5 - this.folga && a >= mo + (this.justo === undefined ? -this.folga : this.justo)) { this.decidiu = true; this.aceito = this.id; return { ok: true, t: this.tAtaque }; }
      if (this.n >= 16) { this.decidiu = true; return { ok: false, ouvido: mo > -0.5 && mo > a + this.folga + 0.8 ? qual : null }; }
      return null;
    }
  }

  // Junta tudo: microfone -> (tira a música do alto-falante) -> quadros analisados.
  class Ouvido {
    constructor(sr, tInicial) {
      this.rm = new Redutor(sr); this.rr = new Redutor(sr); this.ext = new Extrator(this.rm.sr);
      this.t0 = tInicial || 0; this.can = null; this.fm = []; this.fr = []; this.mudo = 99; this.usarCancelador = true;
      this.bm = new Float32Array(HOP); this.br = new Float32Array(HOP); this.n = 0;
    }
    // mic e ref: blocos simultâneos do mesmo relógio; ref = o que o app está tocando (ou null)
    alimentar(mic, ref) {
      const m = this.rm.reduzir(mic), r = this.rr.reduzir(ref || new Float32Array(mic.length)), saida = [];
      for (let i = 0; i < m.length; i++) {
        this.bm[this.n] = m[i]; this.br[this.n] = r[i];
        if (++this.n < HOP) continue;
        this.n = 0;
        let e = 0; for (let k = 0; k < HOP; k++) e += Math.abs(this.br[k]);
        this.mudo = e / HOP > 1e-5 ? 0 : this.mudo + 1;
        let x = this.bm, eco = null;
        if (this.usarCancelador && this.mudo < 14) { // tocando agora (ou ainda há eco no ar)
          if (!this.can) this.can = new (raiz.Cancelador || require('./cancelador.js'))(HOP, 14);
          x = this.can.processar(this.bm, this.br); eco = this.can.eco;
        }
        for (const q of this.ext.alimentar(x, eco)) { q.t += this.t0; if (q.ataque) q.ataque.t += this.t0; if (q.firme) q.firme.t += this.t0; q.comMusica = this.mudo < 14; q.ecoDb = this.can ? this.can.ganhoDb : 0; saida.push(q); }
      }
      return saida;
    }
  }

  const Escuta = { Ouvido, Redutor, Extrator, JuizNota, JuizAcorde, chromaDe, forcaNota, pontuar, TRIADES, HOP };
  raiz.Escuta = Escuta;
  if (typeof module !== 'undefined' && module.exports) module.exports = Escuta;
})(typeof window !== 'undefined' ? window : globalThis);
