// Confere a partitura de cada música: compassos fechando, notas no braço, melodia combinando com a harmonia.
'use strict';
const T = require('../app/js/teoria.js'); globalThis.Teoria = T; const M = require('../app/js/musicas.js');
let erros = 0; const erro = (m) => { erros++; console.log('  ERRO: ' + m); };
for (const [id, m] of Object.entries(M.MUSICAS)) {
  const mels = []; (m.partes || []).concat(m.extra || []).forEach((p) => { if (p.mel) mels.push([p.nome, p.mel, p.anacruse !== undefined ? p.anacruse : (m.anacruse || 0), true]); });
  if (m.emSol && m.emSol.mel) mels.push(['solo', m.emSol.mel, m.anacruse || 0, false]);
  mels.forEach(([nome, txt, an, tocada]) => {
    const cs = txt.split('|').map((c) => M.lerMelodia(c).total);
    cs.forEach((d, i) => { const prim = i === 0 && an, ult = i === cs.length - 1; const esp = prim ? an : m.comp; if (Math.abs(d - esp) > 1e-6 && !(ult && d < m.comp)) erro(`${id}/${nome} compasso ${i + 1}: ${d} tempos, esperado ${esp}`); });
    M.lerMelodia(txt).notas.forEach((n) => { if (tocada && !M.LUGAR[n.nome]) erro(`${id}: ${n.nome} sem lugar no braço`); if (tocada && T.CORDAS_SOLTAS[6 - n.corda] + n.casa !== n.midi) erro(`${id}: ${n.nome} no lugar errado`); if (n.midi > 77 || n.midi < 40) erro(id + ': fora do banco de sons ' + n.nome); });
  });
  const combina = (notas, acordes, rot) => { let ok = 0, tot = 0; notas.forEach((n) => { if (n.dur < 1) return; const c = acordes.find((a) => n.t >= a.t - 1e-6 && n.t < a.t + a.dur - 1e-6); if (!c) return; if (!T.ACORDES[c.id]) { erro('acorde ' + c.id); return; } tot += n.dur; const pcs = T.notasDoAcorde(T.ACORDES[c.id], 0).map((x) => x % 12); if (pcs.includes(n.midi % 12)) ok += n.dur; }); console.log(`  ${rot}: ${notas.length} notas, melodia dentro do acorde em ${tot ? Math.round(100 * ok / tot) : '-'}% do tempo`); if (tot && ok / tot < 0.6 && !m.semAcorde) erro(id + ' ' + rot + ': melodia e acordes não combinam'); };
  console.log(m.titulo);
  if (m.partes && m.partes[0].mel) { const s = M.montar(id); if (Math.abs(s.acordes.reduce((a, c) => a + c.dur, 0) + s.anacruse - s.total) > m.comp) erro(id + ': cifra e melodia com tamanhos diferentes'); combina(s.notas, s.acordes, 'melodia do aluno'); }
  if (m.emSol || m.dedilha) { const s = M.acompanhar(id); const fim = s.acordes[s.acordes.length - 1]; if (s.solo.length && Math.abs(fim.t + fim.dur - s.total) > 1e-6) erro(`${id}: solo termina em ${s.total}, acordes em ${fim.t + fim.dur}`); combina(s.solo, s.acordes, 'app sola, aluno acompanha'); }
}
console.log(erros ? erros + ' erro(s)' : 'Tudo certo.'); process.exitCode = erros ? 1 : 0;
