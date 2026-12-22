// Confere a análise automática contra a linha do tempo de Hurt medida e revisada à mão.
// Precisa do arquivo de Hurt em musicas-originais/ e do ffmpeg.
// Rode com:  node testes/teste-analise.js
'use strict';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const T = require(path.join(__dirname, '..', 'app', 'js', 'teoria.js'));
globalThis.Teoria = T;
globalThis.DSP = require(path.join(__dirname, '..', 'app', 'js', 'dsp.js'));
const Analise = require(path.join(__dirname, '..', 'app', 'js', 'analise.js'));

const pasta = path.join(__dirname, '..', 'musicas-originais');
const arq = fs.existsSync(pasta) && fs.readdirSync(pasta).find((n) => /hurt/i.test(n));
if (!arq) { console.log('Sem a gravação de Hurt em musicas-originais/: teste pulado.'); process.exit(0); }

// linha do tempo de referência, tirada do conteúdo do app
const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'js', 'minhas.js'), 'utf8');
const ref = /acordes: '(0\.1 Am [^']+)'/.exec(src)[1].split(' ').reduce((l, v, i) => { if (i % 2) l[l.length - 1].push(v === '-' ? null : v); else l.push([Number(v)]); return l; }, []);
const ids = ['Am', 'C', 'Dsus2', 'G', 'Fmaj7'];
const SR = 22050;

function ler(extra) {
  const args = ['-v', 'error', '-i', path.join(pasta, arq)].concat(extra || []).concat(['-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']);
  const b = execFileSync('ffmpeg', args, { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4));
}
function acordeEm(lista, t) { let id = null; for (const [ti, i] of lista) { if (ti <= t) id = i; else break; } return id; }

(async () => {
  let falhas = 0;
  const r = await Analise.analisarAmostras(ler(), SR, ids, { bpm: 88 });
  let iguais = 0, total = 0;
  for (let t = 1; t < 214; t += 0.25) { const a = acordeEm(ref, t); if (!a) continue; total++; if (acordeEm(r.acordes, t) === a) iguais++; }
  const pct = iguais / total;
  console.log(`Hurt original: capo ${r.capo}, afinação ${r.afinacaoCents} cents, confiança ${r.confianca}, ${r.acordes.length} trocas`);
  console.log(`  concordância com a linha do tempo revisada: ${(pct * 100).toFixed(1)}% do tempo`);
  console.log('  partes:', r.marcas.map((m) => `${m.nome} ${m.ini.toFixed(0)}-${m.fim.toFixed(0)}s`).join(', '));
  if (r.capo !== 0) { falhas++; console.log('  FALHOU: capotraste deveria ser 0'); }
  if (pct < 0.8) { falhas++; console.log('  FALHOU: concordância abaixo de 80%'); }

  // mesma música 2 semitons acima: o app tem que pedir capotraste na casa 2
  const subir = Math.pow(2, 2 / 12);
  const r2 = await Analise.analisarAmostras(ler(['-af', `asetrate=${SR}*${subir.toFixed(6)},aresample=${SR},atempo=${(1 / subir).toFixed(6)}`]), SR, ids, { bpm: 88 });
  console.log(`Hurt 2 semitons acima: capo ${r2.capo} (esperado 2), confiança ${r2.confianca}`);
  if (r2.capo !== 2) { falhas++; console.log('  FALHOU: não achou o capotraste'); }
  console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.');
  process.exitCode = falhas ? 1 : 0;
})();
