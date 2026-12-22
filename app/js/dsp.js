/* Processamento de sinal: FFT, cromagrama, comparação com acordes,
 * afinador (YIN), detector de batidas (ataques) e sintetizador de violão
 * (Karplus-Strong). Funções puras: rodam no navegador e no Node (testes).
 */
(function (raiz) {
  'use strict';
  const T = raiz.Teoria || (typeof require !== 'undefined' ? require('./teoria.js') : null);

  // ---------- FFT radix-2 ----------
  function criarFFT(n) {
    const niveis = Math.round(Math.log2(n));
    if (1 << niveis !== n) throw new Error('FFT: tamanho precisa ser potência de 2');
    const cos = new Float64Array(n / 2), sen = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sen[i] = Math.sin(2 * Math.PI * i / n); }
    const inv = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0, x = i;
      for (let j = 0; j < niveis; j++) { r = (r << 1) | (x & 1); x >>>= 1; }
      inv[i] = r;
    }
    const re = new Float64Array(n), im = new Float64Array(n);
    return function fft(entrada) {
      for (let i = 0; i < n; i++) { re[inv[i]] = entrada[i]; im[inv[i]] = 0; }
      for (let tam = 2; tam <= n; tam <<= 1) {
        const meio = tam >> 1, passo = n / tam;
        for (let i = 0; i < n; i += tam) {
          for (let j = i, k = 0; j < i + meio; j++, k += passo) {
            const l = j + meio;
            const tre = re[l] * cos[k] + im[l] * sen[k];
            const tim = im[l] * cos[k] - re[l] * sen[k];
            re[l] = re[j] - tre; im[l] = im[j] - tim;
            re[j] += tre; im[j] += tim;
          }
        }
      }
      return { re, im };
    };
  }

  function janelaHann(n) {
    const w = new Float32Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
    return w;
  }

  // ---------- Análise espectral + cromagrama ----------
  class AnalisadorEspectral {
    constructor(n, sr) {
      this.n = n; this.sr = sr;
      this.fft = criarFFT(n);
      this.janela = janelaHann(n);
      this.buf = new Float32Array(n);
      this.mags = new Float32Array(n / 2);
      this.kmin = Math.max(2, Math.floor(T.FMIN * n / sr));
      this.kmax = Math.min(n / 2 - 2, Math.ceil(T.FMAX * n / sr));
      this.faixaDb = 38; // picos até 38 dB abaixo do maior contam
    }

    analisar(amostras) {
      const n = this.n, buf = this.buf, w = this.janela;
      const ini = amostras.length - n;
      let soma = 0;
      for (let i = 0; i < n; i++) { const x = amostras[ini + i]; soma += x * x; }
      // RMS só do trecho mais recente (~85 ms) para reagir rápido ao silêncio
      let somaRec = 0; const nRec = Math.min(n, 4096);
      for (let i = n - nRec; i < n; i++) { const x = amostras[ini + i]; somaRec += x * x; }
      const rms = Math.sqrt(somaRec / nRec);
      for (let i = 0; i < n; i++) buf[i] = amostras[ini + i] * w[i];
      const { re, im } = this.fft(buf);
      const mags = this.mags;
      let max = 0;
      for (let k = 0; k <= this.kmax + 1; k++) {
        const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
        mags[k] = m;
        if (k >= this.kmin && k <= this.kmax && m > max) max = m;
      }
      const picos = this.encontrarPicos(max);
      const chroma = chromaDePicos(picos);
      return { rms, rmsTotal: Math.sqrt(soma / n), max, picos, chroma };
    }

    encontrarPicos(max) {
      const mags = this.mags, picos = [];
      if (max <= 0) return picos;
      const limiar = max * Math.pow(10, -this.faixaDb / 20);
      const fatorHz = this.sr / this.n;
      for (let k = this.kmin; k <= this.kmax; k++) {
        const b = mags[k];
        if (b < limiar || b <= mags[k - 1] || b < mags[k + 1]) continue;
        // piso local: média de vizinhos afastados
        let piso = 0, cnt = 0;
        for (let d = 5; d <= 12; d++) {
          if (k - d >= 1) { piso += mags[k - d]; cnt++; }
          if (k + d < mags.length) { piso += mags[k + d]; cnt++; }
        }
        piso /= cnt || 1;
        if (b < piso * 2.5) continue;
        const a = Math.log(mags[k - 1] + 1e-12), bb = Math.log(b + 1e-12), c = Math.log(mags[k + 1] + 1e-12);
        const den = a - 2 * bb + c;
        const p = den !== 0 ? 0.5 * (a - c) / den : 0;
        const mag = Math.exp(bb - 0.25 * (a - c) * p);
        picos.push({ f: (k + p) * fatorHz, mag });
      }
      return picos;
    }
  }

  function chromaDePicos(picos) {
    const v = new Float64Array(12);
    for (const pk of picos) {
      const midi = T.midiDeFreq(pk.f);
      const prox = Math.round(midi);
      const desvio = midi - prox;
      const w = Math.sqrt(pk.mag) * Math.exp(-(desvio * desvio) / (2 * 0.2 * 0.2));
      v[((prox % 12) + 12) % 12] += w;
    }
    return T.normalizar(v);
  }

  const DSP = { criarFFT, janelaHann, AnalisadorEspectral, chromaDePicos };
  raiz.DSP = DSP;
  if (typeof module !== 'undefined' && module.exports) module.exports = DSP;
})(typeof window !== 'undefined' ? window : globalThis);
