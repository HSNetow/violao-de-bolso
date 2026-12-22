/* Cancelador de eco: tira do microfone a música que o próprio app está
 * tocando no alto-falante, para sobrar só o violão.
 * Filtro adaptativo de Kalman no domínio da frequência, em blocos (PBFDKF):
 * continua estável mesmo com o violão tocando por cima da música.
 */
(function (raiz) {
  'use strict';
  // FFT complexa pequena, no lugar
  function fftDe(n) {
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2), rev = new Uint32Array(n), nb = Math.log2(n);
    for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); }
    for (let i = 0; i < n; i++) { let r = 0, x = i; for (let j = 0; j < nb; j++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    return function (re, im, inversa) {
      for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      const sg = inversa ? -1 : 1;
      for (let t = 2; t <= n; t <<= 1) {
        const m = t >> 1, p = n / t;
        for (let i = 0; i < n; i += t) for (let j = i, k = 0; j < i + m; j++, k += p) {
          const l = j + m, wr = c[k], wi = -sg * s[k], a = re[l] * wr - im[l] * wi, b = re[l] * wi + im[l] * wr;
          re[l] = re[j] - a; im[l] = im[j] - b; re[j] += a; im[j] += b;
        }
      }
      if (inversa) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
    };
  }

  class Cancelador {
    // M: tamanho do bloco; P: quantos blocos de eco (atraso + sala) o filtro cobre
    constructor(M, P) {
      this.M = M; this.P = P; this.N = 2 * M; this.F = M + 1;
      this.fft = fftDe(this.N);
      const z = () => Array.from({ length: P }, () => new Float64Array(M + 1));
      this.Xr = z(); this.Xi = z(); this.Hr = z(); this.Hi = z(); this.C = z();
      this.nIni = 0; this.iMic = 0; this.iRef = 0;
      this.x0 = new Float64Array(M); this.Pss = new Float64Array(M + 1).fill(1e-6);
      this.re = new Float64Array(this.N); this.im = new Float64Array(this.N);
      this.Er = new Float64Array(M + 1); this.Ei = new Float64Array(M + 1);
      this.k = 0; this.vez = 0;
      this.eMic = 1e-9; this.eSaida = 1e-9; // energias para medir quanto eco foi tirado
    }
    // atraso do eco em amostras: o pico da resposta aprendida
    atraso() {
      const { M, N, P, F, re, im } = this; let pico = 0, onde = -1;
      for (let p = 0; p < P; p++) {
        for (let f = 0; f < F; f++) { re[f] = this.Hr[p][f]; im[f] = this.Hi[p][f]; }
        for (let f = 1; f < M; f++) { re[N - f] = re[f]; im[N - f] = -im[f]; }
        this.fft(re, im, true);
        for (let i = 0; i < M; i++) { const v = Math.abs(re[i]); if (v > pico) { pico = v; onde = p * M + i; } }
      }
      return onde;
    }
    get ganhoDb() { return 10 * Math.log10(this.eMic / this.eSaida); }

    // Quanto do alto-falante chega ao microfone, medido nos primeiros blocos com música.
    // É a confiança inicial do filtro: com um valor fixo grande demais ele errava feio no
    // começo e levava uns 20 s para tirar a música; assim tira ~18 dB em 4 s.
    medirVolume(mic, ref) {
      const M = this.M; let a = 0, b = 0;
      for (let i = 0; i < M; i++) { a += mic[i] * mic[i]; b += ref[i] * ref[i]; }
      if (b / M < 1e-7) return;
      this.iMic += a; this.iRef += b;
      if (++this.nIni < 6) return;
      const v = Math.min(1, Math.max(1e-4, this.iMic / this.iRef));
      for (let p = 0; p < this.P; p++) { this.C[p].fill(v); this.Hr[p].fill(0); this.Hi[p].fill(0); }
    }

    // mic e ref: blocos de M amostras. Devolve o microfone sem a música.
    // this.eco fica com a música como o filtro a estimou no microfone.
    processar(mic, ref) {
      const { M, P, N, F, re, im } = this;
      if (this.nIni < 6) this.medirVolume(mic, ref);
      // espectro da referência
      for (let i = 0; i < M; i++) { re[i] = this.x0[i]; re[M + i] = ref[i]; this.x0[i] = ref[i]; }
      im.fill(0); this.fft(re, im, false);
      this.k = (this.k + P - 1) % P;
      const Xr = this.Xr[this.k], Xi = this.Xi[this.k];
      for (let f = 0; f < F; f++) { Xr[f] = re[f]; Xi[f] = im[f]; }
      // eco estimado
      re.fill(0); im.fill(0);
      for (let p = 0; p < P; p++) {
        const q = (this.k + p) % P, a = this.Xr[q], b = this.Xi[q], c = this.Hr[p], d = this.Hi[p];
        for (let f = 0; f < F; f++) { re[f] += a[f] * c[f] - b[f] * d[f]; im[f] += a[f] * d[f] + b[f] * c[f]; }
      }
      for (let f = 1; f < M; f++) { re[N - f] = re[f]; im[N - f] = -im[f]; }
      this.fft(re, im, true);
      const out = new Float32Array(M), eco = this.eco = new Float32Array(M);
      let eM = 0, eS = 0;
      for (let i = 0; i < M; i++) { eco[i] = re[M + i]; out[i] = mic[i] - eco[i]; eM += mic[i] * mic[i]; eS += out[i] * out[i]; }
      this.eMic = 0.97 * this.eMic + 0.03 * (eM + 1e-12); this.eSaida = 0.97 * this.eSaida + 0.03 * (eS + 1e-12);
      // erro no domínio da frequência
      for (let i = 0; i < M; i++) { re[i] = 0; re[M + i] = out[i]; }
      im.fill(0); this.fft(re, im, false);
      const Er = this.Er, Ei = this.Ei, S = this.Pss;
      for (let f = 0; f < F; f++) { Er[f] = re[f]; Ei[f] = im[f]; S[f] = 0.8 * S[f] + 0.2 * (Er[f] * Er[f] + Ei[f] * Ei[f]); }
      // ganho de Kalman por frequência
      const A2 = 0.998, den = this.den || (this.den = new Float64Array(F));
      den.fill(0);
      for (let p = 0; p < P; p++) { const q = (this.k + p) % P, a = this.Xr[q], b = this.Xi[q], c = this.C[p]; for (let f = 0; f < F; f++) den[f] += c[f] * (a[f] * a[f] + b[f] * b[f]); }
      for (let p = 0; p < P; p++) {
        const q = (this.k + p) % P, a = this.Xr[q], b = this.Xi[q], c = this.C[p], hr = this.Hr[p], hi = this.Hi[p];
        for (let f = 0; f < F; f++) {
          const mu = c[f] / (0.5 * den[f] + S[f] + 1e-9), px = a[f] * a[f] + b[f] * b[f];
          hr[f] += mu * (a[f] * Er[f] + b[f] * Ei[f]); hi[f] += mu * (a[f] * Ei[f] - b[f] * Er[f]);
          c[f] = A2 * Math.max(0, 1 - 0.5 * mu * px) * c[f] + (1 - A2) * (hr[f] * hr[f] + hi[f] * hi[f]) + 1e-12;
        }
      }
      // restrição causal: um bloco do filtro por vez (barato e suficiente)
      for (let r = 0; r < 4; r++) {
        const p = this.vez = (this.vez + 1) % P, hr = this.Hr[p], hi = this.Hi[p];
        for (let f = 0; f < F; f++) { re[f] = hr[f]; im[f] = hi[f]; }
        for (let f = 1; f < M; f++) { re[N - f] = hr[f]; im[N - f] = -hi[f]; }
        this.fft(re, im, true);
        for (let i = M; i < N; i++) re[i] = 0;
        im.fill(0); this.fft(re, im, false);
        for (let f = 0; f < F; f++) { hr[f] = re[f]; hi[f] = im[f]; }
      }
      return out;
    }
  }
  raiz.Cancelador = Cancelador;
  if (typeof module !== 'undefined' && module.exports) module.exports = Cancelador;
})(typeof window !== 'undefined' ? window : globalThis);
