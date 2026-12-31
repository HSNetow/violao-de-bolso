/* As decisões da aula piloto, sem som nem tela: node testes/teste-piloto.js */
'use strict';
const P = require('../app/js/piloto.js');
let sem = 5, falhas = 0; const rnd = () => { sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
const diz = (ok, t) => { console.log((ok ? 'certo   ' : 'FALHOU  ') + t); if (!ok) falhas++; };
/* aluno(slot, volta, guia) -> atraso em segundos, ou null. ar(slot, guia) -> bateu no vazio?
 * Como no app, a última batida da volta ainda não foi ouvida quando se decide a seguinte. */
function aula(aluno, op) {
  const o = op || {}, g = new P.Guia({ bpm: o.bpm }), regs = [], voltas = []; let ini = 0, seg = 0;
  for (let i = 0; i < 400; i++) {
    const v = g.proxima(P.resumir(regs, ini * 8, i * 8 - 1)); if (!v) break; voltas.push(v); if (v.zera) ini = i; seg += 240 / v.bpm;
    if (v.fase === 'monta' && !o.semAcorde && v.espera >= 2) g.pronto = true;
    if (v.julga) { const r = regs[i] = { sl: v.slots, ok: {}, ar: {} }; for (let k = 0; k < 8; k++) { if (v.slots[k] !== '.') { const e = aluno(k, v, g); if (e !== null) r.ok[k] = e; } else if (o.ar && o.ar(k, g)) r.ar[k] = 1; } }
  }
  const fim = P.resumir(regs, ini * 8, voltas.length * 8), s = (x) => Object.values(x).reduce((a, b) => a + b, 0);
  return { g, voltas, seg, certas: s(fim.certos), total: s(fim.esperados), fases: voltas.map((v) => v.fase) };
}
const nBlocos = (t) => new Set(t.voltas.map((v) => v.bloco)).size;
{ const t = aula(() => 0); diz(nBlocos(t) === 8 && !t.g.ajudas, `quem acerta passa pelas 8 partes sem ajuda, em ${(t.seg / 60).toFixed(1)} min`); diz(t.seg > 150 && t.seg < 330, 'a aula cabe em uns 5 minutos'); diz(t.total === 31 && t.certas === 31, `na música o aluno tem 31 batidas (${t.certas} de ${t.total})`);
  const junto = t.voltas.filter((v) => v.fase === 'junto' && !v.acorde).map((v) => v.app); diz(junto.every((x, i) => !i || x <= junto[i - 1]) && junto[0] === 1 && junto[junto.length - 1] < 0.5, `o som do app só diminui: ${junto.join(' ')}`); diz(t.voltas.every((v) => !v.julga || !v.app), 'nunca dá nota enquanto o app toca junto'); }
{ let ok = 0; for (let i = 0; i < 300; i++) if (!aula(() => (rnd() < 0.1 ? null : 0)).g.ajudas) ok++; diz(ok >= 255, `com a escuta perdendo 10% das batidas certas, ${ok} de 300 alunos certos não recebem ajuda à toa`); }
const caso = (nome, tipo, aluno, op) => { const t = aula(aluno, op); diz(t.g.tipos[0] === tipo && t.fases[t.fases.indexOf('voce') + 2] === 'ajuda', `${nome}: a ajuda é "${P.AJUDAS[tipo].dica}" (veio ${t.g.tipos[0]})`); return t; };
caso('esquece as subidas', 'finas', (k) => (k % 2 ? null : 0)); caso('perde as descidas', 'cair', (k) => (k % 2 || k === 0 ? 0 : null)); caso('corre', 'calma', () => -0.15); caso('atrasa', 'cair', () => 0.15);
caso('bate onde a mão devia subir vazia', 'leve', () => 0, { ar: (k) => k === 1 || k === 5 }); caso('não toca nada', 'surdo', () => null); caso('só o bumbo do app soa', 'surdo', (k) => (k === 0 || k === 4 ? 0 : null)); { let n = 0; const pula = [0, 2, 4, 7]; caso('erra solto, cada vez num lugar', 'geral', () => (pula.includes(n++) ? null : 0)); }
{ const t = aula((k, v, g) => (k % 2 && g.ajudas < 1 ? null : 0)), a = t.voltas.filter((v) => v.fase === 'ajuda'); diz(t.g.ajudas === 1 && a[0].app > 0.9 && a[0].foco.join() === '3,7', 'errou: o app volta a tocar junto e destaca a subida; acertou depois: segue'); diz(t.fases.slice(t.fases.indexOf('ajuda')).join(' ').startsWith('ajuda ajuda junto voce voce monta'), 'depois da ajuda ele some de novo antes de ouvir'); }
{ const t = aula((k) => (k % 2 ? null : 0)); diz(t.fases.includes('musica2') && t.g.ajudas <= 6 && t.seg < 520, `quem nunca acerta a subida também chega à música (${t.g.ajudas} ajudas, ${(t.seg / 60).toFixed(1)} min)`); diz(t.g.bpm < 54, `e a velocidade cai para ${Math.round(t.g.bpm)}`); }
{ const t = aula(() => null, { semAcorde: true }); diz(t.fases.includes('musica2') && t.fases.filter((f) => f === 'monta').length <= 10, 'sem microfone a aula também chega ao fim'); }
{ const a = [...Array(P.VOLTAS).keys()].map(P.doAluno).join(''); let ok = true; P.MUSICA.forEach((id, h) => { const tem = /[BC]/.test(a.slice(h * 4, h * 4 + 4)); if (tem !== (id === 'E')) ok = false; }); diz(ok, 'o aluno só toca no Mi; Lá e Si são do app'); }
{ const s = (g) => P.BATIDA[((g % 8) + 8) % 8]; let certo = 0, tot = 0; for (let k = 0; k < 8; k++) for (const d of [-0.18, -0.08, 0, 0.08, 0.18]) { const m = P.casar(8 + k + d / 0.55, 0.55, s, () => false); tot++; if (m && m.g === 8 + k && !!m.ar === (P.BATIDA[k] === '.')) certo++; } diz(certo === tot, `cada toque vai para a batida certa (${certo} de ${tot})`); }
console.log(falhas ? falhas + ' falha(s).' : 'Tudo certo.'); process.exit(falhas ? 1 : 0);
