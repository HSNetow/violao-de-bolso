/* O conteúdo do treino: node testes/teste-treino.js
 * Confere o que a tela promete ao aluno contra o desenho real dos acordes. */
'use strict';
const T = globalThis.Teoria = require('../app/js/teoria.js'), R = require('../app/js/treino.js'), A = require('../app/js/aulas.js'), X = T.ACORDES;
let falhas = 0; const diz = (ok, t) => { console.log((ok ? 'certo   ' : 'FALHOU  ') + t); if (!ok) falhas++; };
const cam = (t) => R.caminho(X, t.a, t.b), k = (a, b) => [a, b].sort().join('-');
diz(R.TROCAS.every((t) => X[t.a] && X[t.b]) && new Set(R.TROCAS.map((t) => k(t.a, t.b))).size === R.TROCAS.length, `${R.TROCAS.length} trocas, sem repetir e com desenho para todos os acordes`);
// "o dedo N fica/escorrega" tem de ser verdade, na corda que o texto cita
for (const t of R.TROCAS) {
  const c = cam(t), m = /O dedo (\d) (fica|escorrega)(?:[^.]*?(\d)ª corda)?/.exec(t.como), corda = (id, d) => 6 - X[id].dedos.indexOf(Number(d));
  if (m) diz((m[2] === 'fica' ? c.ficam : c.escorregam).includes(Number(m[1])) && (!m[3] || (corda(t.a, m[1]) === Number(m[3]) && corda(t.b, m[1]) === Number(m[3]))), `${t.a} e ${t.b}: ${t.como}`);
  else if (t.g === 3) diz(!c.ficam.length && !c.escorregam.length, `${t.a} e ${t.b}: nenhum dedo ajuda mesmo`);
}
const desl = (t) => R.caminho(X, t.a, t.b).andam.map((d) => { const p = (id) => { const i = X[id].dedos.indexOf(d); return [i, X[id].casas[i]]; }, a = p(t.a), b = p(t.b); return `${b[0] - a[0]},${b[1] - a[1]}`; }), acha = (a, b) => R.TROCAS.find((t) => t.a === a && t.b === b);
diz(R.TROCAS.filter((t) => t.g === 1).every((t) => new Set(desl(t)).size === 1 && desl(t)[0] === '1,0') && new Set(desl(acha('C', 'Fmaj7'))).size === 1, 'nas trocas de "mesmo desenho" os dedos andam todos juntos uma corda');
diz(cam(acha('E', 'Em')).saem.join() === '1' && cam(acha('E', 'Em')).ficam.join() === '2,3' && cam(acha('Am', 'C')).andam.join() === '3' && cam(acha('Am', 'C')).ficam.join() === '1,2', 'E–Em e Am–C mexem um dedo só');
{ const p = (id) => X[id].casas[X[id].dedos.indexOf(3)]; diz(p('G') === 3 && p('D') === 3 && X.G.dedos.indexOf(3) === 5 && X.D.dedos.indexOf(3) === 4, 'G–D: o dedo 3 vai da 1ª para a 2ª corda na mesma casa'); diz(X.G.dedos.indexOf(1) === 1 && X.A.dedos.indexOf(1) === 3 && X.G.casas[1] === 2 && X.A.casas[3] === 2, 'G–A: o dedo 1 vai da 5ª para a 3ª corda na mesma casa'); }
const tem = new Set(R.TROCAS.map((t) => k(t.a, t.b))); for (const q of R.SEQS) { const fal = q.ac.map((a, i) => [a, q.ac[(i + 1) % q.ac.length]]).filter(([a, b]) => a !== b && !tem.has(k(a, b))); diz(!fal.length, `${q.ac.join(' ')}: ${fal.length ? 'falta treinar ' + fal.join(' ') : 'todas as trocas têm treino'}`); }
diz(['E-Em', 'D-E', 'D-G', 'A-G', 'A-D', 'A-C', 'C-Fmaj7'].every((x) => R.TROCAS.some((t) => k(t.a, t.b).replace('Em12', 'Em') === x)), 'as trocas pedidas estão todas na lista');
for (const b of R.BATIDAS) { const sl = A.RITMOS[b.id].slots[4], fala = [...sl].filter((x) => x !== '.').map((x) => (x === 'B' ? 'baixo' : 'cima')).join(' '); diz(sl.length === 8 && [...sl].every((x, i) => x === '.' || (x === 'C') === (i % 2 === 1)) && (b.id === 'sobe' || b.nome.toLowerCase().replace(/[,-]/g, ' ').replace(/ +/g, ' ') === fala), `${sl}: ${b.nome}`); }
{ const m = { batida: {}, minuto: {} }; let d = R.montarDia(m); diz(d.batida.id === 'r4' && d.trocas[0] === R.TROCAS[0] && d.trocas[1] === R.TROCAS[1] && d.seq === R.SEQS[0] && d.ritmo === 'r4', 'primeiro dia: começa pelo mais fácil');
  m.batida.r4 = 82; m.minuto['E-Em'] = [20, 34]; m.minuto['Am-C'] = [12]; m.batida['seq:emam:r4'] = 76; d = R.montarDia(m); diz(d.batida.id === 'uma' && R.chaveTroca(d.trocas[0]) === 'Am-C' && R.chaveTroca(d.trocas[1]) === 'E-Em' && d.seq.id === 'amcf', 'dias seguintes: avança e volta ao que ainda está fraco');
  R.TROCAS.forEach((t) => { m.minuto[R.chaveTroca(t)] = [70]; }); R.BATIDAS.forEach((b) => { m.batida[b.id] = 150; }); R.SEQS.forEach((q) => { m.batida[`seq:${q.id}:pop`] = 150; }); d = R.montarDia(m); diz(d.batida && d.trocas.length === 2 && d.trocas[0] !== d.trocas[1] && d.trocas.every(Boolean) && d.seq, 'com tudo feito, o treino ainda se monta'); }
console.log(falhas ? falhas + ' falha(s).' : 'Tudo certo.'); process.exit(falhas ? 1 : 0);
