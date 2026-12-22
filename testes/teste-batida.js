/* A decisão do treino da batida, sem som nem tela: node testes/teste-batida.js */
'use strict';
const B = require('../app/js/batida.js'), S = { r4: 'B.B.B.B.', sobe: 'BCBCBCBC', dbc: 'B.BCB.BC', pop: 'B.BC.CBC' };
let sem = 5, falhas = 0; const rnd = () => { sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
const diz = (ok, t) => { console.log((ok ? 'certo   ' : 'FALHOU  ') + t); if (!ok) falhas++; };
// aluno: (slot, bpm) -> atraso em segundos, ou null quando não bate
function treina(slots, aluno, op) {
  const r = new B.Ritmista(Object.assign({ slots, bpm: 50, alvo: 68, isolar: true }, op)); let x, seg = 0;
  for (let i = 0; i < 80; i++) { const erros = {}; let ar = 0; seg += (r.ate - r.de) / 2 * 60 / r.bpm; r.toques.forEach((k) => { const e = aluno(k, r.bpm); if (e !== null) erros[k] = e; }); if (aluno.ar) ar = 1; x = r.volta({ erros, ar }); (r.falas = r.falas || []).push(x.frase); if (!['segue', 'acelera', 'freia'].includes(x.acao)) break; } return { x, r, seg };
}
for (const k of Object.keys(S)) { const t = treina(S[k], () => 0); diz(t.x.acao === 'pronto' && t.seg < 75, `${k}: quem acerta tudo chega ao alvo em ${t.seg.toFixed(0)} s`); }
{ let ok = 0, seg = []; for (let i = 0; i < 200; i++) { const t = treina(S.pop, () => (rnd() < 0.095 ? null : 0)); if (t.x.acao === 'pronto') { ok++; seg.push(t.seg); } } seg.sort((a, b) => a - b); diz(ok >= 170, `pop: com a escuta perdendo 9,5% das batidas certas, ${ok} de 200 chegam ao alvo (metade em até ${seg[seg.length >> 1].toFixed(0)} s)`); }
for (const f of [3, 5, 7]) { const t = treina(S.pop, (k) => (k === f ? null : 0)); diz(t.x.acao === 'isolar' && t.x.slot === f, `pop: quem sempre esquece "${B.nomeSlot(f)}" é levado a treinar esse pedaço (volta ${t.r.n})`); }
{ const t = treina(S.pop, () => null); diz(t.x.acao === 'surdo', 'sem nenhuma batida, o app avisa que não ouve'); diz(treina(S.pop, (k) => (k === 0 ? 0 : null), { doApp: [0, 4] }).x.acao === 'surdo', 'o baixo do próprio app não passa por aluno'); }
{ const t = treina(S.pop, (k, b) => (b > 58 && rnd() < 0.5 ? null : 0)); diz(t.r.provado >= 50 && t.r.provado < 68 && t.r.bpm < 68, `quem só consegue até 58 por minuto fica perto disso (provou ${Math.round(t.r.provado)})`); }
{ const t = treina(S.pop, () => -0.1, { bpm: 60 }); diz(t.r.falas.some((f) => /antes/.test(f)), 'quem adianta é avisado'); const g = () => 0; g.ar = true; diz(treina(S.pop, g, { bpm: 60 }).r.falas.some((f) => /tracejada/.test(f)), 'quem bate no tempo vazio é avisado'); }
{ const ts = [0, 2, 3, 4, 6, 7, 8].map((k) => ({ k, t: k * 0.55 })), p = B.tempoProprio(ts); diz(Math.abs(p.bpm - 54.5) < 1 && !p.corrido, `velocidade própria: ${p.bpm.toFixed(1)} (esperado 54,5)`); diz(B.tempoProprio([0, 1, 2, 3, 4, 5, 6].map((i) => ({ k: [0, 2, 3, 4, 6, 7, 8][i], t: i * 0.5 }))).corrido, 'percebe quem bate tudo igual, sem o respiro depois do 1'); }
{ let certo = 0, tot = 0, ar = 0; for (let k = 0; k < 8; k++) for (const d of [-0.12, -0.05, 0, 0.05, 0.12]) { const m = B.casar(8 + k + d / 0.4, 0.4, S.pop, 0, 8, () => false); if (S.pop[k] === '.') { if (k === 4 && Math.abs(d) < 0.1 && m && m.ar) ar++; continue; } tot++; if (m && m.k === 8 + k && Math.abs(m.d - d) < 1e-6) certo++; } diz(certo === tot && ar === 3, `cada toque vai para a batida certa (${certo} de ${tot})`); diz(B.casar(8, 0.4, S.pop, 0, 8, (k) => k === 8) === null, 'a mesma batida não conta duas vezes'); }
console.log(falhas ? falhas + ' falha(s).' : 'Tudo certo.'); process.exit(falhas ? 1 : 0);
