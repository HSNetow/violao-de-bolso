// Troca de acordes contra o relógio: o app precisa separar os dois acordes de cada par.
// certo: o aluno troca de verdade. preso: ele fica no mesmo acorde e o app não pode contar troca.
// abafa: iniciante, com uma corda morta em cada batida (sorteada entre as que ele aperta).
// Rode: node testes/teste-trocas.js (PARES="E-Em A-D" testa só alguns)
'use strict';
const path = require('path'), { execFileSync } = require('child_process');
const js = (n) => require(path.join(__dirname, '..', 'app', 'js', n));
const T = globalThis.Teoria = js('teoria.js'); globalThis.DSP = js('dsp.js'); const E = js('escuta.js');
const SR = 48000, SLOT = 2.2, b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, '..', 'app', 'sons', 'violao.mp3'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), X = new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
const G = {}; const amostra = (m) => { if (G[m]) return G[m]; const a = Math.round((m - 40) * SLOT * SR), z = a + Math.round((SLOT - 0.05) * SR); let i = a, p = 0; for (let k = a; k < a + SR * 0.4; k++) p = Math.max(p, Math.abs(X[k])); while (Math.abs(X[i]) < p * 0.12) i++; return (G[m] = X.subarray(i, z)); };
const JUSTO = process.env.JUSTO ? Number(process.env.JUSTO) : 0.6;
let s = 3; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const R = js('treino.js'), PARES = process.env.PARES ? process.env.PARES.split(' ').map((x) => x.split('-')) : R.TROCAS.map((t) => [t.a, t.b]);
function sessao(a, b, modo, passo) {
  const n = 16, dur = 1 + n * passo + 1.5, y = new Float32Array(Math.round(dur * SR));
  for (let k = 0; k < n; k++) { const id = modo === 'preso' ? a : k % 2 ? b : a, t = 0.8 + k * passo + (rnd() - 0.5) * 0.12, ac = T.ACORDES[id], ns = T.notasDoAcorde(ac), ap = ac.casas.map((c, i) => (c > 0 ? T.CORDAS_SOLTAS[i] + c : 0)).filter(Boolean), morta = modo === 'abafa' ? ap[Math.floor(rnd() * ap.length)] : -1, esp = 0.012 + rnd() * 0.03; ns.forEach((m, j) => { if (m === morta) return; const x = amostra(m), len = Math.min(x.length, Math.round((passo - 0.12 - j * esp) * SR)), i0 = Math.round((t + j * esp) * SR), g = 0.02 * (0.55 + 0.9 * rnd()); for (let i = 0; i < len && i0 + i < y.length; i++) y[i0 + i] += x[i] * g * Math.min(1, (len - i) / 2400); }); }
  for (let i = 0; i < y.length; i++) y[i] += (rnd() * 2 - 1) * 0.0005;
  const o = new E.Ouvido(SR, 0), j = new E.JuizAcorde(); let vez = a, trocas = -1; j.reiniciar(vez, [a, b], 0, 0, JUSTO);
  for (let i = 0; i + 1024 <= y.length; i += 1024) for (const q of o.alimentar(y.subarray(i, i + 1024), null)) { const v = j.ouvir(q); if (v && v.ok) { trocas++; vez = vez === a ? b : a; j.reiniciar(vez, [a, b], 0, q.t + 0.12, JUSTO); } }
  return modo === 'preso' ? Math.max(0, trocas) : trocas; // no preso, a primeira batida é o próprio acorde a
}
let falhas = 0, C = 0, P = 0, AB = 0; const N = 15 * 2 * 2;
for (const [a, b] of PARES) {
  let c = 0, p = 0, ab = 0; for (const passo of [1.0, 1.7]) for (const [x, y] of [[a, b], [b, a]]) { c += sessao(x, y, 'certo', passo); p += sessao(x, y, 'preso', passo); ab += Math.min(15, sessao(x, y, 'abafa', passo)); }
  C += c; P += p; AB += ab; const ok = c >= N * 0.9 && p <= N * 0.05; if (!ok) falhas++; console.log((ok ? '  ok      ' : '  FALHOU  ') + `${a} e ${b}: ${c} de ${N} trocas certas contadas; ${p} contadas sem trocar; com uma corda abafada, ${ab}`);
}
console.log(`total: ${(100 * C / N / PARES.length).toFixed(1)}% contadas; ${(100 * P / N / PARES.length).toFixed(1)}% falsas; ${(100 * AB / N / PARES.length).toFixed(1)}% com uma corda abafada`); console.log(falhas ? `\n${falhas} par(es) falharam.` : '\nTudo certo.'); process.exitCode = falhas ? 1 : 0;
