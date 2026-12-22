// Roda na thread de áudio: junta microfone (canal 0) e o que o app toca (canal 1)
// em blocos simultâneos e manda para a análise.
class Captura extends AudioWorkletProcessor {
  constructor() { super(); this.zerar(); }
  zerar() { this.a = new Float32Array(1024); this.b = new Float32Array(1024); this.n = 0; this.f = 0; }
  process(entradas) {
    const e = entradas[0], m = e && e[0], r = e && e[1];
    if (this.n === 0) this.f = currentFrame;
    if (m) this.a.set(m, this.n);
    if (r) this.b.set(r, this.n);
    this.n += 128;
    if (this.n >= 1024) { this.port.postMessage({ f: this.f, a: this.a, b: this.b }, [this.a.buffer, this.b.buffer]); this.zerar(); }
    return true;
  }
}
registerProcessor('captura', Captura);
