// O app toca a banda no alto-falante e o microfone ouve tudo. Com o aluno MUDO, nada pode
// contar como acorde ou nota dele; com o aluno tocando, o que é certo tem de continuar valendo.
// Rode: node testes/teste-eco.js   (outra versão da escuta: node testes/teste-eco.js <pasta js>)
'use strict';
const path = require('path'), { execFileSync } = require('child_process');
const JS = path.resolve(process.argv[2] || path.join(__dirname, '..', 'app', 'js')), APP = path.join(__dirname, '..', 'app');
const T = globalThis.Teoria = require(path.join(JS, 'teoria.js')); globalThis.DSP = require(path.join(JS, 'dsp.js')); globalThis.Cancelador = require(path.join(JS, 'cancelador.js'));
const E = require(path.join(JS, 'escuta.js')), SR = 48000, SLOT = 2.2, LAT = 0.06, BPM = 66, BT = 60 / BPM;
const b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(APP, 'sons', 'violao.mp3'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), X = new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
const guarda = {}; const amostra = (m) => { if (guarda[m]) return guarda[m]; const a = Math.round((m - 40) * SLOT * SR), z = a + Math.round((SLOT - 0.05) * SR); let i = a, p = 0; for (let k = a; k < a + SR * 0.4; k++) p = Math.max(p, Math.abs(X[k])); while (Math.abs(X[i]) < p * 0.12) i++; return (guarda[m] = X.subarray(i, z)); };
let s = 5; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const somar = (y, m, t, dur, g) => { const x = amostra(m), n = Math.min(x.length, Math.round(dur * SR)), i0 = Math.round(t * SR); for (let i = 0; i < n && i0 + i < y.length; i++) y[i0 + i] += x[i] * g * Math.min(1, (n - i) / 2400); };

// a banda: baixo, acorde batido em ↓ ↓↑ e uma melodia por cima, com os mesmos acordes pedidos ao aluno
const PROG = ['G', 'D', 'Em', 'C', 'G', 'Am', 'D', 'G', 'C', 'Em'], comps = PROG.map((id, i) => ({ id, t: 2.6 + i * 4 * BT })), FIM = 2.6 + PROG.length * 4 * BT + 0.5;
const ref = new Float32Array(Math.round(FIM * SR)), refBanda = ref;
for (let i = 0; i < SR * 2; i++) if (i % 12000 < 5000) ref[i] = (rnd() * 2 - 1) * 0.15; // abertura, para aprender a sala
for (const c of comps) { const ns = T.notasDoAcorde(T.ACORDES[c.id]); [0, 2].forEach((k) => somar(ref, ns[0], c.t + k * BT, 1.6, 0.25)); [0, 1, 1.5, 2, 3, 3.5].forEach((k) => ns.slice(-4).forEach((m, j) => somar(ref, m, c.t + k * BT + j * 0.012, 0.8, 0.1))); [0, 1, 2, 3].forEach((k) => somar(ref, ns[ns.length - 1 - (k % 3)] + 12 > 81 ? ns[ns.length - 1 - (k % 3)] : ns[ns.length - 1 - (k % 3)] + 12, c.t + k * BT, 0.9, 0.16)); }

// alto-falante de celular (sem graves, um pouco distorcido) e as reflexões da sala
const ECOS = [[0.060, 1], [0.0613, -0.25], [0.0645, 0.35], [0.071, 0.28], [0.079, -0.22], [0.088, 0.16], [0.101, 0.1], [0.118, 0.07]];
function sala(ganho, dist, r) {
  const ref = r || refBanda, n = ref.length, x = new Float32Array(n), y = new Float32Array(n), c = Math.exp(-2 * Math.PI * 280 / SR); let a = 0, ant = 0;
  for (let i = 0; i < n; i++) { a = c * (a + ref[i] - ant); ant = ref[i]; x[i] = dist ? Math.tanh(a * dist) / dist + 0.03 * dist * a * a : a; }
  for (const [t, k] of ECOS) { const d = Math.round(t * SR); for (let i = d; i < n; i++) y[i] += x[i - d] * k * ganho; }
  return y;
}
let falhas = 0; const conferir = (nome, valor, ok) => { console.log((ok ? '  ok      ' : '  FALHOU  ') + nome + ': ' + valor); if (!ok) falhas++; };
function correr(ganho, dist, toca) {
  s = 9; const y = sala(ganho, dist), ids = ['G', 'D', 'Em', 'C', 'Am'];
  if (toca) for (const c of comps) { const id = toca === 'certo' ? c.id : { G: 'Am', D: 'C', Em: 'D', C: 'D', Am: 'G' }[c.id]; for (const [k, cima] of [[0], [1], [1.5, 1], [2], [3], [3.5, 1]]) { let ns = T.notasDoAcorde(T.ACORDES[id]); if (cima) ns = ns.slice(-4).reverse(); const t = c.t + k * BT + LAT + (rnd() - 0.5) * 0.05; ns.forEach((m, j) => somar(y, m, t + j * 0.016, 0.85, 0.02 * (cima ? 0.7 : 1) * (0.8 + 0.4 * rnd()))); } }
  for (let i = 0; i < y.length; i++) y[i] += (rnd() * 2 - 1) * 0.0006;
  const o = new E.Ouvido(SR, 0), j = new E.JuizAcorde(), nota = new E.JuizNota(), r = comps.map(() => 0); let at = -1, notas = 0, em4 = null;
  for (let i = 0; i + 1024 <= y.length; i += 1024) for (const q of o.alimentar(y.subarray(i, i + 1024), ref.subarray(i, i + 1024))) {
    const ts = q.t - LAT, k = comps.findIndex((c) => ts >= c.t - 0.12 && ts < c.t + 4 * BT - 0.12); if (em4 === null && q.t > 4.6) em4 = o.can.ganhoDb;
    if (k !== at) { at = k; if (k >= 0) { j.reiniciar(comps[k].id, ids, 0, q.t - 0.12); nota.reiniciar(T.notasDoAcorde(T.ACORDES[comps[k].id]).slice(-1)[0], q.t - 0.12); } }
    if (k < 0) continue; let v = j.ouvir(q); if (v && v.ok) r[k] = 1; v = nota.ouvir(q); if (v && v.ok) notas++;
  }
  return { ac: r.reduce((a, v) => a + v, 0), notas, em4 };
}
for (const [nome, ganho, dist] of [['Alto-falante limpo', 0.1, 0], ['Alto-falante distorcido', 0.1, 2.5]]) {
  const n = comps.length, m = correr(ganho, dist, null), c = correr(ganho, dist, 'certo'), e = correr(ganho, dist, 'errado'); console.log(nome);
  conferir('aluno mudo: acordes aceitos', m.ac + ' de ' + n, m.ac === 0); conferir('aluno mudo: notas aceitas', m.notas, m.notas <= 1);
  conferir('música tirada depois de 2 s de banda', m.em4.toFixed(0) + ' dB', m.em4 >= 8);
  conferir('aluno certo: acordes aceitos', c.ac + ' de ' + n, c.ac >= n * 0.9); conferir('aluno no acorde errado: aceitos', e.ac + ' de ' + n, e.ac <= n * 0.2);
}
const FORCA = +(process.env.FORCA || 0.008); // batida abafada de quem ainda bate com medo
// treino da batida: cordas abafadas exatamente junto com o tique do app, por mais de um minuto.
// O tique do 1 é mais forte; se o app o descontasse demais, a batida do aluno no 1 sumiria.
for (const [nome, ganho, bpm] of [['Batida abafada com o tique', 0.1, 66], ['Batida abafada com o tique, app mais alto', 0.3, 66]]) {
  s = 21; const bt = 60 / bpm, DUR = 78, tq = new Float32Array(DUR * SR), bat = [];
  for (let i = 0; i < SR * 2; i++) if (i % 12000 < 5000) tq[i] = (rnd() * 2 - 1) * 0.15;
  for (let k = 0; 2.6 + k * bt < DUR - 1; k++) { const t = 2.6 + k * bt, forte = k % 4 === 0, i0 = Math.round(t * SR), f = forte ? 7600 : 6600; for (let i = 0; i < 0.05 * SR; i++) tq[i0 + i] += Math.sin(2 * Math.PI * f * i / SR) * Math.min(1, i / (0.003 * SR)) * Math.exp(-i / (0.0066 * SR)) * (forte ? 0.5 : 0.32); bat.push({ t, um: forte }); }
  const y = sala(ganho, 1.5, tq);
  for (const b of bat) { const t = b.t + LAT + (rnd() - 0.5) * 0.04, i0 = Math.round(t * SR); [40, 45, 50, 55, 59, 64].forEach((m, j) => somar(y, m, t + j * 0.009, 0.06, FORCA * (0.7 + 0.6 * rnd()))); for (let i = 0; i < 0.05 * SR && i0 + i < y.length; i++) y[i0 + i] += (rnd() * 2 - 1) * 0.3 * FORCA * Math.exp(-i / (0.02 * SR)); }
  for (let i = 0; i < y.length; i++) y[i] += (rnd() * 2 - 1) * 0.0006;
  const mudo = sala(ganho, 1.5, tq); for (let i = 0; i < mudo.length; i++) mudo[i] += (rnd() * 2 - 1) * 0.0006;
  const conta = (sinal) => { const o = new E.Ouvido(SR, 0), at = []; for (let i = 0; i + 1024 <= sinal.length; i += 1024) for (const q of o.alimentar(sinal.subarray(i, i + 1024), tq.subarray(i, i + 1024))) if (q.ataque) at.push(q.ataque.t - LAT); return (l) => l.filter((b) => at.some((a) => Math.abs(a - b.t) < 0.12)).length / l.length * 100; };
  const c = conta(y), m = conta(mudo), um = bat.filter((b) => b.um), fim = um.filter((b) => b.t > 40), cedo = bat.filter((b) => b.t > 5); console.log(nome);
  conferir('batidas ouvidas', c(bat).toFixed(0) + '%', c(bat) >= 93); conferir('no 1, depois de 40 s', c(fim).toFixed(0) + '%', c(fim) >= 90); conferir('aluno mudo: tiques que passam por batida', m(cedo).toFixed(0) + '%', m(cedo) <= 15);
}
console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.'); process.exitCode = falhas ? 1 : 0;
