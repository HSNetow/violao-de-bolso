// Testa a escuta com notas reais de violão no volume em que o celular as recebe.
// Precisa do ffmpeg (para abrir app/sons/violao.mp3). Rode: node testes/teste-escuta.js
'use strict';
const path = require('path'), { execFileSync } = require('child_process');
const js = (n) => require(path.join(__dirname, '..', 'app', 'js', n));
const T = globalThis.Teoria = js('teoria.js'); globalThis.DSP = js('dsp.js'); const E = js('escuta.js'), M = js('musicas.js');
const SR = 48000, SLOT = 2.2;
const b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, '..', 'app', 'sons', 'violao.mp3'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
const X = new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
const amostra = (m) => { const a = Math.round((m - 40) * SLOT * SR), z = a + Math.round((SLOT - 0.05) * SR); let i = a, pico = 0; for (let k = a; k < a + SR * 0.4; k++) pico = Math.max(pico, Math.abs(X[k])); while (Math.abs(X[i]) < pico * 0.12) i++; return X.subarray(i, z); };
let s = 11; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const somar = (y, x, t, g) => { const i0 = Math.round(t * SR); for (let i = 0; i < x.length && i0 + i < y.length; i++) y[i0 + i] += x[i] * g; };
let falhas = 0; const conferir = (nome, valor, ok) => { console.log((ok ? '  ok      ' : '  FALHOU  ') + nome + ': ' + valor); if (!ok) falhas++; };
const ruido = (y, db) => { const a = Math.pow(10, db / 20) * 1.7; for (let i = 0; i < y.length; i++) y[i] += (rnd() * 2 - 1) * a; };
function correr(y, ref, cada) { const o = new E.Ouvido(SR, 0); for (let i = 0; i + 1024 <= y.length; i += 1024) for (const q of o.alimentar(y.subarray(i, i + 1024), ref ? ref.subarray(i, i + 1024) : null)) cada(q); return o; }

// 1) mais de um minuto sem parar: a escuta não pode ficar surda (já aconteceu)
const mel = []; { let t = 0.6; while (t < 72) { for (const n of M.montar('ode').notas) { mel.push({ m: n.midi, t: t + n.t * 0.62, r: null }); } t += M.montar('ode').total * 0.62; } }
function notas(titulo, vol, eco, minimo) {
  const dur = mel[mel.length - 1].t + 1.5, y = new Float32Array(Math.round(dur * SR)); mel.forEach((n) => { somar(y, amostra(n.m).subarray(0, SR * 0.75), n.t, vol); });
  let ref = null;
  if (eco) { // música do app no alto-falante, chegando ao microfone 55 ms depois
    ref = new Float32Array(y.length); for (let i = 0; i < SR * 2; i++) if (i % 12000 < 5000) ref[i] = (rnd() * 2 - 1) * 0.2; for (let t = 2.4; t < dur - 2; t += 1.24) [45, 52, 57, 60, 64].forEach((m, k) => somar(ref, amostra(m), t + k * 0.155, 0.3));
    const d = Math.round(0.055 * SR); let ant = 0; for (let i = d; i < y.length; i++) { const v = ref[i - d] * eco; y[i] += v - 0.7 * ant; ant = v; }
  }
  ruido(y, -72); const js2 = mel.map((n) => ({ n, c: new E.JuizNota(), e: new E.JuizNota() })); let ini = 0; const erradas = new Set();
  const o = correr(y, ref, (q) => { for (let i = ini; i < js2.length; i++) { const a = js2[i]; if (q.t < a.n.t - 0.06) break; if (q.t > a.n.t + 0.5) { if (i === ini) ini++; continue; } if (!a.on) { a.on = 1; a.c.reiniciar(a.n.m, a.n.t - 0.07); a.e.reiniciar(a.n.m + (i % 2 ? 2 : -2), a.n.t - 0.07); } let v = a.c.ouvir(q); if (v && v.ok) a.r = 1; v = a.e.ouvir(q); if (v && v.ok) erradas.add(i); } });
  const uteis = js2.filter((a) => !eco || a.n.t > 3), fim = uteis.slice(-30); const p = uteis.filter((a) => a.r).length / uteis.length, pf = fim.filter((a) => a.r).length / fim.length, e = [...erradas].length / uteis.length;
  console.log(titulo); conferir('nota certa aceita', (p * 100).toFixed(1) + '%', p >= minimo); conferir('idem, nas 30 últimas', (pf * 100).toFixed(1) + '%', pf >= minimo - 0.06); conferir('nota errada aceita', (e * 100).toFixed(1) + '%', e <= 0.06);
  if (eco) { const d = o.can.atraso() / o.rm.sr; conferir('atraso do alto-falante medido', Math.round(d * 1000) + ' ms (real: 55)', Math.abs(d - 0.055) < 0.012); }
}
notas('Notas, violão perto (-28 dB)', 0.2, 0, 0.95);
notas('Notas, volume de celular (-45 dB)', 0.03, 0, 0.95);
notas('Notas, celular + música no alto-falante no mesmo volume do violão', 0.03, 0.035, 0.85);

// 2) acordes
{
  const ids = ['Em', 'G', 'D', 'C', 'Am', 'E', 'A', 'Dm', 'Fmaj7', 'G1'], fila = []; let t = 0.6; for (let v = 0; v < 5; v++) for (const id of ids) { fila.push({ id, t }); t += 1.3; }
  const y = new Float32Array(Math.round((t + 1) * SR)); fila.forEach((f) => T.notasDoAcorde(T.ACORDES[f.id]).forEach((m, k) => somar(y, amostra(m).subarray(0, SR * 1.15), f.t + k * 0.016, 0.02 * (0.8 + 0.4 * rnd())))); ruido(y, -72);
  const js2 = fila.map((f, i) => ({ f, c: new E.JuizAcorde(), e: new E.JuizAcorde(), er: ids[(ids.indexOf(f.id) + 3 + (i % 5)) % 9] })); let ini = 0;
  correr(y, null, (q) => { for (let i = ini; i < js2.length; i++) { const a = js2[i]; if (q.t < a.f.t - 0.06) break; if (q.t > a.f.t + 1.1) { if (i === ini) ini++; continue; } if (!a.on) { a.on = 1; a.c.reiniciar(a.f.id, ids, 0, a.f.t - 0.08); a.e.reiniciar(a.er, ids, 0, a.f.t - 0.08); } let v = a.c.ouvir(q); if (v && v.ok) a.r = 1; if (v && !v.ok) a.neg = 1; v = a.e.ouvir(q); if (v && v.ok && a.er !== a.f.id && !(a.er === 'G' && a.f.id === 'G1')) a.x = 1; } });
  const n = js2.length; console.log('Acordes, volume de celular'); conferir('acorde certo aceito', js2.filter((a) => a.r).length + ' de ' + n, js2.filter((a) => a.r).length >= n * 0.96); conferir('acorde certo acusado de errado', js2.filter((a) => a.neg).length, js2.filter((a) => a.neg).length <= 1); conferir('acorde errado aceito', js2.filter((a) => a.x).length + ' de ' + n, js2.filter((a) => a.x).length <= 2);
}
// 2b) corda por corda com o acorde montado: as cordas anteriores continuam soando ou já calaram
for (const soa of [9, 1.2]) {
  const ids = ['Em', 'G', 'D', 'C', 'Am', 'E', 'A', 'Dm', 'Fmaj7'], fila = []; let t = 0.6;
  for (const passo of [0.6, 0.9, 1.5]) for (const id of ids) { const ns = T.notasDoAcorde(T.ACORDES[id]); ns.forEach((m, k) => { fila.push({ m, t, outra: ns[(k + 2) % ns.length], ant: ns[k - 1] }); t += passo; }); t += 1.5; }
  const y = new Float32Array(Math.round((t + 1) * SR)); fila.forEach((f) => { const x = Float32Array.from(amostra(f.m).subarray(0, SR * soa)), g = Math.round(SR * 0.08); for (let i = 0; i < g; i++) x[x.length - 1 - i] *= i / g; somar(y, x, f.t, 0.03 * (0.35 + 0.65 * rnd())); }); ruido(y, -72); // força desigual, como a de quem está começando
  const js2 = fila.map((f) => ({ f, c: new E.JuizNota(), e: new E.JuizNota() })); let ini = 0;
  correr(y, null, (q) => { for (let i = ini; i < js2.length; i++) { const a = js2[i]; if (q.t < a.f.t - 0.06) break; if (q.t > a.f.t + 0.55) { if (i === ini) ini++; continue; } if (!a.on) { a.on = 1; a.c.ultima = a.e.ultima = a.f.ant; a.c.reiniciar(a.f.m, a.f.t - 0.08); a.e.reiniciar(a.f.outra, a.f.t - 0.08); } if (!a.r) { const v = a.c.ouvir(q); if (v && v.ok) a.r = 1; else if (v) a.neg = v.ouvido; } const v = a.e.ouvir(q); if (v && v.ok) a.x = 1; } });
  const n = js2.length, c = (k) => js2.filter((a) => a[k]).length; const x2 = js2.filter((a) => a.x && Math.abs(a.f.m - a.f.outra) % 12).length; console.log('Corda por corda, cada uma soando ' + (soa > 2 ? 'até o fim' : soa + ' s')); conferir('corda certa aceita', c('r') + ' de ' + n, c('r') >= n * 0.95); conferir('corda certa acusada de errada', c('neg'), c('neg') <= 1); if (process.env.VER) js2.forEach((a) => { if (!a.r || a.neg || a.x) console.log(`    pedida ${a.f.m} anterior ${a.f.ant || '-'} ${a.r ? '' : 'PERDIDA'} ${a.neg ? 'acusou ' + a.neg : ''} ${a.x ? 'aceitou no lugar de ' + a.f.outra : ''}`); }); conferir('corda errada aceita', x2 + ' de ' + n + ' (e ' + (c('x') - x2) + ' na mesma nota, em outra oitava)', x2 <= n * 0.03);
}
// 2c) ritmo sem parar por um minuto: a escuta não pode confundir a batida com o ruído da sala
for (const [nome, bpm, desenho] of [['para baixo, 88 bpm', 88, 'B.B.B.B.'], ['baixo e cima, 80 bpm', 80, 'BCBCBCBC'], ['↓ ↓↑ ↑↓↑, 100 bpm', 100, 'B.BC.CBC']]) {
  const bt = 60 / bpm, prog = ['G', 'D', 'Em', 'C', 'Am', 'G'], bat = [], comps = []; let t = 1; for (let c = 0; t < 62; c++) { const id = prog[c % 6]; comps.push({ id, t, fim: t + 4 * bt }); [...desenho].forEach((d, i) => { if (d !== '.') bat.push({ id, dir: d, t: t + i * bt / 2 + (rnd() - 0.5) * 0.03 }); }); t += 4 * bt; }
  const y = new Float32Array(Math.round((t + 1) * SR)); bat.forEach((b, i) => { const ns = T.notasDoAcorde(T.ACORDES[b.id]), l = b.dir === 'C' ? ns.slice(-4).reverse() : ns, prox = bat[i + 1] ? bat[i + 1].t - b.t : 1.5, f = b.dir === 'C' ? 0.6 : 1; l.forEach((m, k) => { const x = Float32Array.from(amostra(m).subarray(0, Math.round(SR * Math.min(2, prox + 0.05)))), g = 1500; for (let z = 0; z < g; z++) x[x.length - 1 - z] *= z / g; somar(y, x, b.t + k * 0.011, 0.02 * f * (0.75 + 0.5 * rnd())); }); }); ruido(y, -72);
  const ids = ['G', 'D', 'Em', 'C', 'Am', 'A', 'E'], ata = []; let ci = -1; const j = new E.JuizAcorde(), e = new E.JuizAcorde(); const er = { G: 'C', D: 'Am', Em: 'D', C: 'E', Am: 'G' };
  correr(y, null, (q) => { if (q.ataque) ata.push(q.ataque.t); const i = comps.findIndex((c) => q.t >= c.t - 0.12 && q.t < c.fim - 0.12); if (i !== ci) { ci = i; if (i >= 0) { j.reiniciar(comps[i].id, ids, 0, q.t - 0.1); e.reiniciar(er[comps[i].id], ids, 0, q.t - 0.1); } } if (i < 0) return; let v = j.ouvir(q); if (v && v.ok) comps[i].r = 1; v = e.ouvir(q); if (v && v.ok) comps[i].x = 1; });
  const ouv = (l) => l.filter((b) => ata.some((a) => Math.abs(a - b.t) < 0.1)).length / l.length, fim = bat.slice(-Math.round(bat.length / 4)), certos = comps.filter((c) => c.r).length;
  console.log('Ritmo contínuo, ' + nome); if (process.env.VER) for (const d of ['B', 'C']) { const l = bat.filter((b) => b.dir === d); if (l.length) console.log('    ' + (d === 'B' ? 'para baixo' : 'para cima') + ' ' + (ouv(l) * 100).toFixed(0) + '%, toques a mais ' + ata.filter((a) => !bat.some((b) => Math.abs(a - b.t) < 0.1)).length); } conferir('batidas ouvidas', (ouv(bat) * 100).toFixed(0) + '%', ouv(bat) >= 0.9); conferir('idem, nos últimos 15 s', (ouv(fim) * 100).toFixed(0) + '%', ouv(fim) >= 0.9); conferir('compassos com o acorde aceito', certos + ' de ' + comps.length, certos >= comps.length * 0.93); conferir('compassos com acorde errado aceito', comps.filter((c) => c.x).length, comps.filter((c) => c.x).length <= comps.length * 0.06);
}
// 3) silêncio e barulho de sala não são violão
{ const y = new Float32Array(SR * 20); ruido(y, -50); const j = new E.JuizNota(), c = new E.JuizAcorde(); j.reiniciar(64, 0); c.reiniciar('G', ['G', 'D', 'C'], 0, 0); let n = 0; correr(y, null, (q) => { const a = j.ouvir(q), k = c.ouvir(q); if ((a && a.ok) || (k && k.ok)) n++; }); console.log('Sala barulhenta sem violão'); conferir('aceitou sozinho', n + ' vezes em 20 s', n === 0); }
console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.'); process.exitCode = falhas ? 1 : 0;
