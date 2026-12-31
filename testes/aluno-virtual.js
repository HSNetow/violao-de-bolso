/* Aluno virtual: toca o app inteiro sozinho, no navegador, para testar as aulas.
 * O "microfone" recebe violão real em volume de celular + o som do alto-falante
 * (com atraso e a cor da sala) + ruído. Uso: carregar /testes/aluno-virtual.js e chamar
 * Aluno.ligar({erra: 0.15}) antes de abrir uma aula.
 */
(function () {
  'use strict';
  const E = window.Escuta, S = window.Som, T = window.Teoria, P = window.Pauta;
  const A = window.Aluno = { op: { nivel: 0.03, eco: 0.1, ruido: 0.0006, atraso: 0.06, erra: 0, jitter: 0.03, pensa: 0.45, clica: true }, log: [], pauta: null, tocadas: 0, esperas: [] };
  let saida = null, sem = 7; const rnd = () => { sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
  const reg = (...x) => A.log.push([Math.round(performance.now() / 100) / 10, ...x].join(' '));

  window.__micFalso = (c, Som) => {
    const mix = c.createGain(); saida = c.createGain(); saida.gain.value = A.op.nivel; saida.connect(mix);
    const d = c.createDelay(0.5), hp = c.createBiquadFilter(), g = c.createGain(), d2 = c.createDelay(0.5), g2 = c.createGain(); d.delayTime.value = A.op.atraso; hp.type = 'highpass'; hp.frequency.value = 280; g.gain.value = A.op.eco; d2.delayTime.value = A.op.atraso + 0.013; g2.gain.value = A.op.eco * 0.3;
    Som.saida.connect(d); d.connect(hp); hp.connect(g); g.connect(mix); Som.saida.connect(d2); d2.connect(g2); g2.connect(mix);
    const r = c.createBufferSource(); r.buffer = Som.ruido(); r.loop = true; const gr = c.createGain(); gr.gain.value = A.op.ruido; r.connect(gr); gr.connect(mix); r.start(); return mix;
  };
  const nota = (m, t, dur, v) => { A.tocadas++; S.nota(m, t, dur, v || 0.9, saida); };
  const acorde = (id, t, dir, dur, capo) => { A.tocadas++; S.acorde(id, t, 0.7, saida, { dir, dur, espalhar: 0.018, capo }); };
  // para cima pega só as cordas finas e sai mais fraca, como na vida real
  const abafada = (t, dir) => { A.tocadas++; const c = dir === 'cima'; (c ? [64, 59, 55] : [40, 45, 50, 55, 59, 64]).forEach((m, i) => S.nota(m, t + i * 0.009, 0.02, c ? 0.3 : 0.5, saida)); S.escova(t, 0.05, c ? 0.28 : 0.5, 900, saida); };

  const defOrig = P.prototype.definir; P.prototype.definir = function (p) { A.pauta = p; return defOrig.call(this, p); };
  const noTempo = (at) => {
    const p = A.pauta, j = () => (rnd() - 0.5) * 2 * A.op.jitter, q = (t) => at.t0 + t * at.bt + j() + A.op.atraso; // quem toca junto com o que ouve chega ao microfone com o atraso do aparelho
    if (p.tipo === 'melodia') p.notas.forEach((n) => { if (rnd() < A.op.erra) { if (rnd() < 0.5) nota(n.midi + 2, q(n.t), n.dur * at.bt); } else nota(n.midi, q(n.t), n.dur * at.bt); });
    else p.batidas.filter((b) => !b.vazia).forEach((b) => { if (rnd() < A.op.erra) return; const a = (p.acordes || []).find((k) => b.t >= k.t - 0.01 && b.t < k.t + k.dur - 0.01); if (a) acorde(a.id, q(b.t), b.dir, 1.6, p.capo); else abafada(q(b.t), b.dir); });
  };
  const tocarOrig = S.tocar; S.tocar = function (p) { const at = tocarOrig.call(S, p); if (p.contagem === undefined && saida && !A.op.mudo) noTempo(at); return at; };
  // treino da batida: sem relógio, espera e bate; no laço, bate junto. op.cala(k, volta) = true faz o aluno pular aquela batida; op.ritmoProprio = meio tempo em segundos
  if (window.Batida) window.Batida.esperando = (k, g) => { if (!saida || A.op.mudo) return; const h = A.op.meio || 0.5; if (A._t0 === undefined || A._t0 + g * h < S.agora() + 0.05) A._t0 = S.agora() + 0.9 - g * h; clearTimeout(A.tb); const t = A._t0 + g * h + (rnd() - 0.5) * 2 * A.op.jitter, vai = () => { if (!S.aberto || !document.querySelector('.bt-conta.palavra')) return; abafada(S.agora() + 0.005, k % 2 ? 'cima' : 'baixo'); A.tb = setTimeout(vai, 1700); }; A.tb = setTimeout(vai, Math.max(5, (t - S.agora()) * 1000)); };
  const lacoOrig = S.laco; S.laco = function (p) {
    if (!p.aluno || !saida || A.op.mudo) return lacoOrig.call(S, p); const al = p.aluno, v0 = p.volta;
    // aula piloto: a cada volta muda o que o aluno toca. op.ar = bate também onde a mão devia subir vazia
    if (al.porVolta) return lacoOrig.call(S, Object.assign({}, p, { volta: (i) => { const v = v0(i), a = v && al.porVolta(i); if (!a) return v; const x = []; for (let k = 0; k < 8; k++) { const vazio = a.sl[k] === '.'; if (vazio && !(A.op.ar && (k === 1 || k === 5) && a.v && a.v.fase !== 'baixos')) continue; if (rnd() < A.op.erra || (A.op.cala && A.op.cala(k, a.v || {}, window.Piloto.guia))) continue; x.push([k / 2, (t) => { const u = t + A.op.atraso + (A.op.adianta || 0) + (rnd() - 0.5) * 2 * A.op.jitter, dir = k % 2 ? 'cima' : 'baixo'; if (a.ac) acorde(a.ac, u, dir, 1.6); else abafada(u, dir); }]); } return { bpm: v.bpm, sons: v.sons.concat(x) }; } }));
    return lacoOrig.call(S, Object.assign({}, p, { volta: (i) => { const v = v0(i); if (!v || i < (al.desde || 0)) return v; const x = []; for (let k = al.de; k < al.ate; k++) { const ar = al.sl[k] === '.'; if (ar && !(A.op.naoAr && k === 4)) continue; if (rnd() < A.op.erra || (A.op.cala && A.op.cala(k, i))) continue; x.push([(k - al.de) / 2, (t) => { const u = t + A.op.atraso + (A.op.adianta || 0) + (rnd() - 0.5) * 2 * A.op.jitter, dir = k % 2 ? 'cima' : 'baixo'; if (al.acorde) acorde(al.acorde(A.op.fica ? 0 : i), u, dir, 1.6); /* fica: não troca de acorde */ else abafada(u, dir); }]); } return { bpm: v.bpm, sons: v.sons.concat(x) }; } }));
  };
  // com a gravação não dá para agendar tudo antes: segue o relógio
  let gravando = null; const abrirOrig = S.abrirGravacao; S.abrirGravacao = async function (b) { const r = await abrirOrig.call(S, b), f = r.fechar; gravando = r.a; r.fechar = () => { gravando = null; f(); }; return r; };
  // junto da gravação: agenda cada toque um pouco antes, seguindo a posição da música
  const desOrig = P.prototype.desenhar; let parada = 0;
  P.prototype.desenhar = function (pos, o) {
    desOrig.call(this, pos, o); const p = this.p; if (!gravando || !p || !p.livre) return; const v = gravando.playbackRate, ac = (t) => p.acordes.find((k) => t >= k.t - 0.01 && t < k.t + k.dur - 0.01);
    if (gravando.paused) { if (pos > 0.1) { parada = parada || S.agora(); if (S.agora() - parada > 0.9) { parada = S.agora() + 1; const k = ac(pos); if (k) acorde(k.id, S.agora() + 0.02, 'baixo', 1.6, p.capo); } } if (pos > 0.1) return; } else parada = 0;
    (p.tipo === 'melodia' ? p.notas : p.batidas).forEach((b) => { if (b.vazia || b._ag === gravando || b.t > pos + 1.3 || b.t < pos - 0.05) return; b._ag = gravando; if (rnd() < A.op.erra) return; const t = S.agora() + (b.t - pos) / v + A.op.atraso + (rnd() - 0.5) * 2 * A.op.jitter; if (p.tipo === 'melodia') nota(b.midi, t, b.dur / v); else { const k = ac(b.t); if (k) acorde(k.id, t, b.dir, 1.6, p.capo); } });
  };
  A.banda = () => (S.atual && S.atual.vivo) || gravando;

  const jn = E.JuizNota.prototype.reiniciar; let tn = 0;
  E.JuizNota.prototype.reiniciar = function (m, t) { jn.call(this, m, t); if (m == null || !saida || A.op.mudo) return; if (A.banda()) return; clearTimeout(tn); let k = 0; A.esperas.push({ m, k: 0 }); const es = A.esperas[A.esperas.length - 1]; const vai = () => { if (this.midi !== m || !S.aberto || k++ > 6) return; es.k = k; if (rnd() < A.op.erra && k < 3) { nota(m + (rnd() < 0.5 ? 2 : -2), S.agora() + 0.01, 0.7); tn = setTimeout(vai, 1400); } else { nota(m, S.agora() + 0.01, 1.2); tn = setTimeout(vai, 1600); } }; tn = setTimeout(vai, 1000 * A.op.pensa * (0.6 + rnd())); };
  const ja = E.JuizAcorde.prototype.reiniciar; let ta = 0;
  E.JuizAcorde.prototype.reiniciar = function (id, o, c, t) { ja.call(this, id, o, c, t); if (!id || !saida || A.op.mudo) return; if (A.banda()) return; clearTimeout(ta); let k = 0; A.esperas.push({ m: id, k: 0 }); const es = A.esperas[A.esperas.length - 1]; const vai = () => { if (this.id !== id || !S.aberto || k++ > 5) return; es.k = k; const er = rnd() < A.op.erra && o && o.length > 1 ? o.find((x) => x !== id) : null; acorde(er || id, S.agora() + 0.01, 'baixo', 1.4, c); ta = setTimeout(vai, 1900); }; ta = setTimeout(vai, 1000 * A.op.pensa * (0.8 + rnd())); };

  // aceito, para de tocar: sem isto o robô repetia o acorde já aprovado em cima do passo seguinte
  const on = E.JuizNota.prototype.ouvir; E.JuizNota.prototype.ouvir = function (q) { const v = on.call(this, q); if (v && v.ok) clearTimeout(tn); return v; };
  const oa = E.JuizAcorde.prototype.ouvir; E.JuizAcorde.prototype.ouvir = function (q) { const v = oa.call(this, q); if (v && v.ok) clearTimeout(ta); return v; };

  A.ligar = (op) => {
    Object.assign(A.op, op || {}); let ult = '', rt = ''; clearInterval(A.tm);
    A.tm = setInterval(() => {
      const a = document.querySelector('.aula'); if (!a) return; const t = a.querySelector('.au-tit'), sb = a.querySelector('.au-sub'), pl = a.querySelector('.au-anel'), r = a.querySelector('.au-ret'); const x = (t ? t.textContent : '') + ' | ' + (sb ? sb.textContent : '') + (pl ? ' | PLACAR ' + pl.textContent : ''); if (x !== ult) { ult = x; reg('CENA', x); }
      const rr = r ? r.className.replace('au-ret', '').trim() + ': ' + r.textContent : ''; if (rr !== rt) { rt = rr; if (/nao|dica/.test(rr)) reg('  ', rr); }
      if (!A.op.clica) return; const b = [...a.querySelectorAll('.au-rodape .bt')].find((k) => /Entendi|Montei|Continuar|Começar|Aquecer|minha vez|Concluir|Já está afinado|Seguir assim|^Seguir$/.test(k.textContent)); if (b && !b._cl) { b._cl = 1; setTimeout(() => { if (b.isConnected) b.click(); }, 900); }
      if (/Aula concluída/.test(x) && A.op.umaSo) { const f = [...a.querySelectorAll('.au-rodape .bt')].find((k) => /Por hoje/.test(k.textContent)); if (f && !f._cl) { f._cl = 1; reg('FIM DA AULA'); setTimeout(() => f.click(), 500); } }
    }, 150);
    addEventListener('error', (e) => reg('ERRO', e.message)); addEventListener('unhandledrejection', (e) => reg('ERRO', e.reason && e.reason.stack || e.reason)); const ce = console.error; console.error = (...z) => { reg('ERRO', z.map((k) => (k && k.stack) || k).join(' ').slice(0, 400)); ce(...z); }; return 'ligado';
  };
})();
