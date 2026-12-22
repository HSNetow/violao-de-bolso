/* Análise automática de uma gravação: descobre a afinação, o tom (capotraste)
 * e o instante de cada troca de acorde, usando os acordes da música.
 * Roda no próprio aparelho; o áudio não sai dele.
 */
(function (raiz) {
  'use strict';
  const T = raiz.Teoria || (typeof require !== 'undefined' ? require('./teoria.js') : null);
  const DSP = raiz.DSP || (typeof require !== 'undefined' ? require('./dsp.js') : null);
  const pausa = () => new Promise((ok) => setTimeout(ok, 0));

  // x: amostras mono; ids: acordes da música; o: {bpm, nomesPartes}
  async function analisarAmostras(x, SR, ids, o, progresso) {
    const op = o || {};
    const avisar = progresso || (() => {});
    const N = 8192, HOP = Math.round(SR * 0.1);
    const an = new DSP.AnalisadorEspectral(N, SR);
    const jan = new Float32Array(N);
    const quadros = [];
    let somaSen = 0, somaCos = 0;
    for (let fim = N, k = 0; fim <= x.length; fim += HOP, k++) {
      jan.set(x.subarray(fim - N, fim));
      const r = an.analisar(jan);
      for (const p of r.picos) {
        const m = T.midiDeFreq(p.f), d = m - Math.round(m), w = Math.sqrt(p.mag);
        somaSen += w * Math.sin(2 * Math.PI * d); somaCos += w * Math.cos(2 * Math.PI * d);
      }
      quadros.push({ t: (fim - N / 2) / SR, picos: r.picos.map((p) => ({ f: p.f, mag: p.mag })), rms: r.rmsTotal });
      if (k % 30 === 0) { avisar(0.75 * fim / x.length); await pausa(); }
    }
    const duracao = x.length / SR;
    const desvio = Math.atan2(somaSen, somaCos) / (2 * Math.PI);
    const fator = Math.pow(2, -desvio / 12);
    const chromas = quadros.map((q) => DSP.chromaDePicos(q.picos.map((p) => ({ f: p.f * fator, mag: p.mag }))));
    const rmsMax = quadros.reduce((a, q) => Math.max(a, q.rms), 0);
    const ativos = [];
    quadros.forEach((q, i) => { if (q.rms > rmsMax * 0.05 && i % 2 === 0) ativos.push(i); });

    // tom: em que casa do capotraste os formatos da música combinam melhor com a gravação
    let melhorCapo = 0, melhorNota = -1;
    for (let capo = 0; capo <= 7; capo++) {
      const moldes = ids.map((id) => T.moldeDeAcorde(id, capo));
      let soma = 0;
      for (const i of ativos) { let m = 0; for (const mo of moldes) m = Math.max(m, T.cosseno(chromas[i], mo)); soma += m; }
      const nota = soma / (ativos.length || 1);
      if (nota > melhorNota + 0.004) { melhorNota = nota; melhorCapo = capo; }
    }
    avisar(0.85); await pausa();

    // Viterbi: segue o acorde mais provável, com custo para trocar (evita piscar)
    const moldes = ids.map((id) => T.moldeDeAcorde(id, melhorCapo));
    const K = ids.length + 1, PEN = 0.35;
    const emis = chromas.map((c, i) => {
      const s = moldes.map((m) => T.cosseno(c, m));
      s.push(quadros[i].rms < rmsMax * 0.02 ? 0.9 : 0.45);
      return s;
    });
    let custo = emis[0].map((v) => -v);
    const tras = [];
    for (let i = 1; i < emis.length; i++) {
      const novo = new Array(K), de = new Array(K);
      let melhor = 0; for (let k = 1; k < K; k++) if (custo[k] < custo[melhor]) melhor = k;
      for (let k = 0; k < K; k++) {
        if (custo[k] <= custo[melhor] + PEN) { novo[k] = custo[k] - emis[i][k]; de[k] = k; }
        else { novo[k] = custo[melhor] + PEN - emis[i][k]; de[k] = melhor; }
      }
      custo = novo; tras.push(de);
    }
    let k = 0; for (let j = 1; j < K; j++) if (custo[j] < custo[k]) k = j;
    const caminho = new Array(emis.length); caminho[emis.length - 1] = k;
    for (let i = emis.length - 1; i > 0; i--) { k = tras[i - 1][k]; caminho[i - 1] = k; }

    // trechos; some com os menores que 0,6 s
    let segs = [];
    for (let i = 0; i < caminho.length; i++) {
      const id = caminho[i] < ids.length ? ids[caminho[i]] : null;
      const t = Math.max(0, quadros[i].t - HOP / SR / 2);
      if (!segs.length || segs[segs.length - 1].id !== id) segs.push({ id, t });
    }
    segs.forEach((s, i) => { s.fim = i + 1 < segs.length ? segs[i + 1].t : duracao; });
    segs = segs.filter((s) => s.fim - s.t >= 0.6);
    const acordes = [];
    for (const s of segs) { if (acordes.length && acordes[acordes.length - 1][1] === s.id) continue; acordes.push([Math.round(s.t * 100) / 100, s.id]); }
    while (acordes.length && acordes[0][1] === null) acordes.shift();
    const ultimoSom = acordes.length && acordes[acordes.length - 1][1] === null ? acordes[acordes.length - 1][0] : duracao;
    if (!acordes.length || acordes[acordes.length - 1][1] !== null) acordes.push([Math.round(duracao * 100) / 100, null]);

    // partes: divide a música em 3, ajustando cada corte para uma troca de acorde
    const inicio = acordes.length ? acordes[0][0] : 0;
    const trocas = acordes.map((a) => a[0]);
    const perto = (t) => trocas.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), t);
    const c1 = perto(inicio + (ultimoSom - inicio) / 3), c2 = perto(inicio + 2 * (ultimoSom - inicio) / 3);
    const nomes = op.nomesPartes || ['Começo', 'Meio', 'Final'];
    const marcas = [{ nome: nomes[0], ini: inicio, fim: c1 }, { nome: nomes[1], ini: c1, fim: c2 }, { nome: nomes[2], ini: c2, fim: ultimoSom }].filter((mk) => mk.fim - mk.ini > 4);
    avisar(1);
    return {
      auto: true, duracao: Math.round(duracao * 10) / 10, batida: 60 / (op.bpm || 90), capo: melhorCapo,
      afinacaoCents: Math.round(desvio * 100), confianca: Math.round(melhorNota * 100) / 100, marcas, acordes
    };
  }

  // pulso da música: repetição mais forte das "pancadas" entre 58 e 152 bpm (ou perto do valor conhecido)
  function estimarBpm(x, SR, perto) {
    const N = 1024, H = Math.round(SR / 100), n = Math.floor((x.length - N) / H), env = new Float32Array(n), fft = DSP.criarFFT(N), jan = DSP.janelaHann(N), q = new Float32Array(N); let ant = null;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < N; i++) q[i] = x[k * H + i] * jan[i];
      const r = fft(q), at = new Float32Array(N / 2); let s = 0; for (let i = 1; i < N / 2; i++) { at[i] = Math.log(1 + 100 * Math.hypot(r.re[i], r.im[i])); if (ant && at[i] > ant[i]) s += at[i] - ant[i]; } env[k] = s; ant = at;
    }
    const L = 40, c = new Float32Array(n); let soma = 0; for (let i = 0; i < n; i++) { soma += env[i]; if (i >= L) soma -= env[i - L]; c[i] = Math.max(0, env[i] - soma / Math.min(i + 1, L)); }
    const ac = (l) => { const a = Math.floor(l), f = l - a; let s = 0; for (let i = 0; i + a + 1 < n; i++) s += c[i] * (c[i + a] * (1 - f) + c[i + a + 1] * f); return s / (n - a); };
    let melhor = 0, bpm = perto || 90; const lo = perto ? perto * 0.93 : 58, hi = perto ? perto * 1.07 : 152;
    for (let b = lo; b <= hi; b += 0.25) { const l = 6000 / b, v = (ac(l) + 0.7 * ac(2 * l) + 0.5 * ac(4 * l)) * (perto ? 1 : Math.exp(-Math.pow(Math.log2(b / 95), 2) / 0.7)); if (v > melhor) { melhor = v; bpm = b; } }
    return bpm;
  }

  async function analisarBlob(blob, m, progresso) {
    const AC = raiz.OfflineAudioContext || raiz.webkitOfflineAudioContext;
    if (!AC) throw new Error('este navegador não consegue decodificar áudio');
    const ctx = new AC(1, 2, 22050);
    const ab = await blob.arrayBuffer();
    const buf = await new Promise((ok, falha) => { const p = ctx.decodeAudioData(ab, ok, falha); if (p && p.catch) p.catch(falha); });
    // mistura todos os canais (o violão pode estar só de um lado do estéreo)
    let x = buf.getChannelData(0);
    if (buf.numberOfChannels > 1) {
      const mix = new Float32Array(buf.length);
      for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) mix[i] += d[i] / buf.numberOfChannels; }
      x = mix;
    }
    const r = await analisarAmostras(x, buf.sampleRate, m.acordes, { bpm: m.bpm }, progresso);
    r.batida = 60 / estimarBpm(x.subarray(0, Math.min(x.length, Math.round(buf.sampleRate * 90))), buf.sampleRate, m.bpm); return r;
  }

  const Analise = { estimarBpm, analisarAmostras, analisarBlob };
  raiz.Analise = Analise;
  if (typeof module !== 'undefined' && module.exports) module.exports = Analise;
})(typeof window !== 'undefined' ? window : globalThis);
