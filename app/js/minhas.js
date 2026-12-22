/* As músicas do aluno, com a gravação original (arquivo dele, que fica só no aparelho).
 * Cada música vira um mini-curso: acordes -> trocas -> com a gravação esperando -> ritmo.
 */
(function () {
  'use strict';
  const { el } = window.UI, S = window.Som, E = window.Estado, T = window.Teoria, A = window.Aulas, L = window.Aula;
  const nomeAc = L.nomeAc;

  const LISTA = [
    { id: 'hurt', titulo: 'Hurt', autor: 'Johnny Cash', bpm: 89.5, ritmo: 'r4', dedilha: true, acordes: ['Am', 'C', 'Dsus2', 'G', 'Fmaj7'], volta: 'Am C Dsus2 Am C Dsus2',
      linha: { duracao: 218.4, batida: 0.67, marcas: [['Verso 1', 0, 52.6], ['Refrão', 52.6, 95.6], ['Verso 2', 95.6, 147.7], ['Refrão final', 147.7, 215]],
        acordes: '0.1 Am 2.7 C 4 Dsus2 5.4 Am 8 C 9.4 Dsus2 10.8 Am 13.4 C 14.8 Dsus2 16.3 Am 19 C 20.2 Dsus2 21.7 Am 24.2 C 25.4 Dsus2 26.8 Am 29.5 C 30.8 Dsus2 32.1 Am 34.8 C 36.1 Dsus2 37.5 Am 40.2 C 41.4 Dsus2 42.9 Am 45.4 C 46.7 Dsus2 48 Am 50.7 C 52.6 G 56 Am 58.6 Fmaj7 60.9 C 63.5 G 66.6 Am 69.2 Fmaj7 71.7 C 74.2 G 77.3 Am 79.7 Fmaj7 82.2 G 87.8 Am 90.2 Fmaj7 92.7 G 95.6 Am 98 C 99.4 Dsus2 100.7 Am 103.3 C 104.7 Dsus2 106 Am 108.6 C 109.9 Dsus2 111.2 Am 114 C 115.1 Dsus2 116.4 Am 119.2 C 120.5 Dsus2 121.8 Am 124.3 C 125.8 Dsus2 127.2 Am 129.8 C 131 Dsus2 132.4 Am 135 C 136.5 Dsus2 137.7 Am 140.2 C 141.7 Dsus2 143 Am 145.2 C 146.6 Dsus2 147.7 G 151.2 Am 153.6 Fmaj7 156.2 C 158.8 G 161.7 Am 164.1 Fmaj7 166.8 C 169.2 G 172.1 Am 174.9 Fmaj7 177.3 G 182.7 Am 185.4 Fmaj7 187.8 G 192.7 Am 195.5 Fmaj7 197.9 G 203.1 Am 205.8 Fmaj7 208.3 G 214.9 -' } },
    { id: 'knockin', titulo: "Knockin' on Heaven's Door", autor: 'Bob Dylan', bpm: 68, ritmo: 'dbc', acordes: ['G', 'D', 'Am', 'C'], volta: 'G D Am G D C' },
    { id: 'horse', titulo: 'A Horse With No Name', autor: 'America', bpm: 122, ritmo: 'pop', acordes: ['Em', 'D69'], volta: 'Em D69 Em D69' },
    { id: 'wonderwall', titulo: 'Wonderwall', autor: 'Oasis', bpm: 87, ritmo: 'pop', acordes: ['Em7', 'Gww', 'Dsus4', 'A7sus4', 'Cadd9'], volta: 'Em7 Gww Dsus4 A7sus4' },
    { id: 'tempoperdido', titulo: 'Tempo Perdido', autor: 'Legião Urbana', bpm: 120, ritmo: 'dbc', acordes: ['C', 'Am7', 'Bm7', 'Em'], volta: 'C Am7 Bm7 Em' },
    { id: 'paisefilhos', titulo: 'Pais e Filhos', autor: 'Legião Urbana', bpm: 116, ritmo: 'dbc', acordes: ['C', 'D', 'G', 'Fmaj7', 'Em', 'Bm7', 'Am'], volta: 'C D G C D G' },
    { id: 'standbyme', titulo: 'Stand By Me', autor: 'Ben E. King', bpm: 118, ritmo: 'dbc', acordes: ['G', 'Em', 'C', 'D'], volta: 'G Em C D G' },
    { id: 'letitbe', titulo: 'Let It Be', autor: 'The Beatles', bpm: 72, ritmo: 'r4', acordes: ['C', 'G', 'Am', 'Fmaj7'], volta: 'C G Am Fmaj7 C G Fmaj7 C' }
  ];
  const todas = () => LISTA.concat(Object.values(E.d.outras || {}));
  const achar = (id) => todas().find((m) => m.id === id);

  // ---------- arquivos ----------
  const Arquivos = {
    db: () => new Promise((ok, x) => { const r = indexedDB.open('violao-gravacoes', 1); r.onupgradeneeded = () => r.result.createObjectStore('arquivos'); r.onsuccess = () => ok(r.result); r.onerror = () => x(r.error); }),
    async ler(id) { try { const db = await this.db(); return await new Promise((ok) => { const q = db.transaction('arquivos').objectStore('arquivos').get(id); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch (e) { return null; } },
    async gravar(id, b) { const db = await this.db(); return new Promise((ok, x) => { const tx = db.transaction('arquivos', 'readwrite'); if (b) tx.objectStore('arquivos').put(b, id); else tx.objectStore('arquivos').delete(id); tx.oncomplete = () => ok(); tx.onerror = () => x(tx.error); }); },
    async obter(id) {
      const b = await this.ler(id); if (b) return b;
      if (/github\.io$/.test(location.hostname)) return null;
      try { const r = await fetch('/gravacoes/' + id, { cache: 'no-store' }); if (r.ok && (r.headers.get('content-type') || '').startsWith('audio')) { const n = await r.blob(); this.gravar(id, n).catch(() => {}); return n; } } catch (e) { /* sem servidor do PC */ }
      return null;
    }
  };

  // ---------- linha do tempo ----------
  function linha(m) {
    const a = E.d.analises[m.id];
    if (m.linha) { const t = m.linha.acordes.split(' '), ac = []; for (let i = 0; i < t.length; i += 2) ac.push([Number(t[i]), t[i + 1] === '-' ? null : t[i + 1]]); return { duracao: m.linha.duracao, batida: m.linha.batida, capo: 0, marcas: m.linha.marcas.map(([nome, ini, fim]) => ({ nome, ini, fim })), acordes: ac }; }
    return a && a.acordes ? a : null;
  }
  // sem capotraste: a gravação desce o tom (e fica um pouco mais lenta) para casar com os acordes abertos
  const semCapo = (g) => (g.capo && !E.d.config.capo ? Math.pow(2, -g.capo / 12) : 0);

  // um trecho da gravação em segundos, no formato da pauta
  function trecho(m, op) {
    const g = linha(m), mk = op.marca === 'tudo' ? { ini: 0, fim: g.duracao } : g.marcas[Math.min(op.marca || 0, g.marcas.length - 1)]; let ac = [];
    g.acordes.forEach(([t, id], i) => { const f = i + 1 < g.acordes.length ? g.acordes[i + 1][0] : g.duracao; if (id && t >= mk.ini - 0.05 && t < mk.fim - 0.3) ac.push({ id, t, dur: Math.min(f, Math.max(mk.fim, t + 1)) - t }); });
    if (op.ate) ac = ac.slice(0, op.ate); const ini = Math.max(0, ac[0].t - 0.02), fim = ac[ac.length - 1].t + ac[ac.length - 1].dur;
    ac.forEach((a) => { a.t = Math.round((a.t - ini) * 1000) / 1000; });
    const seq = { livre: true, comp: 1e9, pulso: 1, total: fim - ini, anacruse: 0, acordes: ac, solo: [], ini, fim, capo: semCapo(g) ? 0 : g.capo || 0, batida: g.batida };
    const batidas = [], notas = []; let cont = 0;
    ac.forEach((a) => {
      const n = Math.max(1, Math.round(a.dur / g.batida)), p = a.dur / n; if (n >= 4) cont = 0;
      if (op.nivel === 'dedilha') { const k = T.ACORDES[a.id], cs = k.casas.map((c, i) => ({ i, c })).filter((x) => x.c >= 0), o = [cs[0], ...cs.slice(-3)]; for (let b = 0; b < n; b++) { const x = o[b % 4]; notas.push({ t: a.t + b * p, dur: p, midi: T.CORDAS_SOLTAS[x.i] + x.c + seq.capo, corda: 6 - x.i, casa: x.c, dedo: k.dedos[x.i] || 0, acorde: a.id }); } return; }
      if (!op.nivel || op.nivel === 'r1') { batidas.push({ t: a.t, dir: 'baixo' }); return; }
      const sl = A.RITMOS[op.nivel].slots[4];
      for (let b = 0; b < n; b++, cont++) for (let h = 0; h < 2; h++) { const v = sl[(cont % 4) * 2 + h]; const t = a.t + (b + h / 2) * p; if (v !== '.' || (b === 0 && h === 0)) batidas.push({ t, dir: h ? 'cima' : 'baixo' }); else if (!h && sl.includes('C')) batidas.push({ t, dir: 'baixo', vazia: true }); }
    });
    seq.batidas = batidas; if (notas.length) { seq.notas = notas; seq.mostrarAcordes = true; }
    const menor = Math.min(...ac.map((a) => a.dur)); seq.ppb = op.nivel === 'dedilha' ? 72 / g.batida : !op.nivel || op.nivel === 'r1' ? Math.max(34, Math.min(80, 74 / menor)) : (batidas.some((b) => b.dir === 'cima') ? 76 : 50) / g.batida;
    return seq;
  }

  // relógio preso à gravação: conta 3 segundos, solta a música e acompanha a posição dela
  function relogio(s, m, seq, vel) {
    return async () => {
      const blob = s.gravacao || (s.gravacao = await Arquivos.obter(m.id)); if (!blob) throw new Error('não achei a gravação de ' + m.titulo);
      const g = linha(m), desce = semCapo(g), v = desce || vel; const { a, fechar } = await S.abrirGravacao(blob);
      if (desce) { try { a.preservesPitch = false; a.webkitPreservesPitch = false; } catch (e) { /* ok */ } } a.playbackRate = v; a.defaultPlaybackRate = v;
      await new Promise((ok) => { if (a.readyState >= 1) ok(); else { a.onloadedmetadata = ok; a.onerror = ok; setTimeout(ok, 6000); } });
      a.currentTime = seq.ini; await new Promise((ok) => { a.onseeked = ok; setTimeout(ok, 700); });
      const bt = g.batida / v, n = Math.max(4, Math.ceil(2.6 / bt)), c0 = S.agora() + 0.15, t1 = c0 + n * bt;
      for (let k = 0; k < n; k++) { S.escova(c0 + k * bt, 0.13, k % 4 ? 0.34 : 0.5, 500, S.mestre); S.tique(c0 + k * bt, k % 4 === 0); }
      const at = { bt: 1 / v, t0: t1, cont: n * g.batida, vivo: true, parado: false, soltou: false };
      at.conta = () => { const x = S.agora(); return x < t1 - 0.05 && x >= c0 ? String(Math.floor((x - c0) / bt) % 4 + 1) : ''; };
      const solta = () => { if (!at.vivo || at.parado) return; a.play().catch(() => { if (at.vivo) { at.preso = 0; at.parado = true; s.retorno('O iPhone segurou o áudio. Toque em "Toquei certo" para soltar a música.', 'dica'); } }); at.soltou = true; };
      at.timer = setTimeout(solta, Math.max(0, (t1 - S.agora()) * 1000));
      const acerta = () => { if (!at.soltou || a.paused || a.currentTime <= seq.ini + 0.01) return; const alvo = S.agora() - (a.currentTime - seq.ini) / v; at.t0 = Math.abs(alvo - at.t0) > 0.12 ? alvo : at.t0 + (alvo - at.t0) * 0.08; };
      at.pos = () => { if (at.parado) return at.preso; acerta(); return Math.min((S.agora() - at.t0 - (S.ctx.outputLatency || 0)) * v, seq.total + 1); };
      at.pausar = () => { if (at.parado) return; at.preso = at.pos(); at.parado = true; a.pause(); };
      at.retomar = () => { if (!at.parado) return; at.t0 = S.agora() - at.preso / v; at.parado = false; a.play().catch(() => {}); at.soltou = true; };
      at.parar = () => { if (!at.vivo) return; at.vivo = false; clearTimeout(at.timer); fechar(); };
      s.limpezas.push(at.parar); return at;
    };
  }

  // ---------- passos ----------
  const cabecalho = { r1: 'Uma batida em cada acorde', r4: 'Para baixo em cada tempo', dedilha: 'Uma corda por tempo' };
  const titNivel = (n) => cabecalho[n || 'r1'] || 'Ritmo: ' + A.RITMOS[n].nome;

  async function passoSolto(s, p) { // a sequência de acordes sem relógio nenhum
    const m = achar(p.musica), ids = m.volta.split(' '); let pular = false; const faixa = el('div', { class: 'au-par longo' });
    s.cena({ titulo: 'A volta da música', texto: 'Um acorde de cada vez, no seu tempo.', braco: true, meio: faixa });
    const bts = (x) => s.botoes([x, { texto: 'Pular', icone: 'seta', acao: () => { pular = true; if (s.aceitar) { const a = s.aceitar; s.aceitar = null; a(); } } }]);
    for (let v = 0; v < 2 && !pular; v++) { if (v) { s.dizer('De novo, emendando', 'Tente não parar entre um acorde e outro.'); s.retorno(''); } for (let i = 0; i < ids.length && !pular; i++) { faixa.replaceChildren(...ids.map((k, j) => el('b', { class: j < i ? 'ok' : j === i ? 'on' : '' }, nomeAc(k)))); s.braco.acorde(ids[i]); await L.esperarAcorde(s, ids[i], m.acordes, () => pular, bts); s.braco.certo(); } }
  }
  function cenaGrav(s, m, seq, titulo, sub, mel) {
    s.cena({ titulo, texto: sub, pauta: true, braco: true }); if (!mel) { s.prox = el('b'); s.sub.append(' · depois: ', s.prox); } else s.prox = null;
    s.pauta.definir(Object.assign({ tipo: mel ? 'melodia' : 'acordes' }, seq)); s.pauta.desenhar(-2, {}); s.braco.acorde(seq.acordes[0].id, mel ? seq.notas[0].corda : 0);
  }
  async function passoGravacao(s, p) {
    const m = achar(p.musica), g = linha(m), mel = p.nivel === 'dedilha', seq = trecho(m, p), fixo = !!semCapo(g); let v = p.vel || 1, falhas = 0;
    if (mel) { s.cena({ titulo: 'Uma corda por vez', texto: 'Segure o acorde. Eu espero cada nota.', pauta: true, braco: true }); const c = Object.assign({}, seq, { notas: seq.notas.slice(0, 16) }); c.total = c.notas[c.notas.length - 1].t + 1; s.pauta.definir(Object.assign({ tipo: 'melodia' }, c)); await L.semPressa(s, c, 0, c.notas.length); }
    for (;;) {
      cenaGrav(s, m, seq, p.esperar ? 'Com a gravação. Ela espera você.' : 'Com a gravação', `${titNivel(p.nivel)}${!fixo && v < 1 ? ` · ${Math.round(v * 100)}%` : ''}`, mel);
      const r = await L.comBanda(s, seq, { relogio: relogio(s, m, seq, v), modo: mel ? 'melodia' : 'acordes', ritmo: p.nivel, outros: m.acordes, esperar: p.esperar, maisDevagar: !fixo && v > 0.7 });
      if (r && r.devagar) { v = Math.max(0.6, v - 0.15); continue; }
      if (!r) { const e = await s.escolher([{ texto: 'Pular', v: 0 }, { texto: 'Recomeçar', forte: true, v: 1 }]); if (!e) return; continue; }
      const esp = p.esperar ? seq.acordes.filter((a) => a.esperou).length : 0; seq.acordes.forEach((a) => { a.esperou = false; });
      const ok = p.esperar ? esp <= seq.acordes.length * 0.35 : !r.confia || r.pct >= 0.7; falhas = ok ? 0 : falhas + 1;
      const oque = p.esperar ? '' : mel ? 'notas no lugar' : 'acordes certos' + (r.batidas ? ` · ${r.batidas[0]} de ${r.batidas[1]} batidas` : '');
      s.cena({ titulo: ok ? (v < 1 && !fixo ? 'Boa! Agora na velocidade normal' : 'É a música!') : p.esperar ? 'Você chegou ao fim' : 'Quase', texto: p.esperar ? (esp ? `A música parou ${esp} ${esp > 1 ? 'vezes' : 'vez'} para esperar você. Cada volta, menos.` : 'Ela não precisou parar nenhuma vez.') : '', meio: p.esperar ? null : L.placar(r, oque) });
      const e = await s.escolher(ok ? [{ texto: 'Repetir', icone: 'repetir', v: 'rep' }, { texto: 'Continuar', forte: true, v: 'ir' }] : [{ texto: 'Seguir assim mesmo', v: 'fim' }, { texto: 'De novo', icone: 'repetir', forte: true, v: 'rep' }], 6);
      if (e === 'fim' || (e === 'ir' && (v >= 1 || fixo || p.esperar))) return; if (e === 'ir') v = 1; else if (!ok && falhas > 1 && !fixo) v = Math.max(0.6, v - 0.1);
    }
  }
  async function passoShowGrav(s, p) {
    const m = achar(p.musica), seq = trecho(m, p), mel = p.nivel === 'dedilha';
    s.cena({ titulo: m.titulo, texto: 'Do começo ao fim, com a gravação original. Eu gravo para você ouvir depois.', meio: el('div', { class: 'au-capa' }, el('b', null, m.titulo), el('span', null, m.autor), el('span', null, titNivel(p.nivel))) });
    if (!(await s.escolher([{ texto: 'Agora não', v: 0 }, { texto: 'Começar', icone: 'play', forte: true, v: 1 }]))) return { estrelas: 1 };
    for (;;) {
      cenaGrav(s, m, seq, 'Sua apresentação', m.titulo, mel); const gr = L.gravador(); const r = await L.comBanda(s, seq, { relogio: relogio(s, m, seq, 1), modo: mel ? 'melodia' : 'acordes', ritmo: p.nivel, outros: m.acordes }); const blob = await s.seguir(gr.parar());
      if (!r) { if (!(await s.escolher([{ texto: 'Encerrar', v: 0 }, { texto: 'Recomeçar', forte: true, v: 1 }]))) return { estrelas: 1 }; continue; }
      const f = await L.final(s, m.titulo, r, blob, mel ? 'notas' : 'acordes'); if (f) return f;
    }
  }
  Object.assign(L.PASSOS, { solto: passoSolto, gravacao: passoGravacao, showg: passoShowGrav });

  // ---------- mini-curso de cada música ----------
  function aulas(id) {
    const m = achar(id); if (!m) return []; const g = linha(m), v = m.volta.split(' '), pares = []; const capo = g && g.capo && E.d.config.capo ? g.capo : 0;
    v.forEach((x, i) => { const y = v[(i + 1) % v.length]; if (x !== y && !pares.some((p) => [...p].sort().join() === [x, y].sort().join())) pares.push([x, y]); });
    const usados = [...new Set(v)], resto = m.acordes.filter((a) => !usados.includes(a)), fala = capo ? [{ t: 'fala', titulo: `Capotraste na casa ${capo}`, texto: 'Coloque o capotraste antes de começar. As casas dos desenhos contam a partir dele.', fig: 'acorde', acorde: v[0] }] : [];
    const L1 = [
      { titulo: 'Os acordes', resumo: usados.map(nomeAc).join(', '), passos: [...usados.map((a) => ({ t: 'acorde', id: a })), ...pares.slice(0, 3).map(([a, b]) => ({ t: 'troca', a, b })), { t: 'solto', musica: id }] },
      { titulo: 'O começo, com a gravação', resumo: 'A música espera você trocar', grav: 1, passos: [...fala, { t: 'solto', musica: id }, { t: 'gravacao', musica: id, marca: 0, ate: 8, esperar: true }, { t: 'gravacao', musica: id, marca: 0, ate: 8, vel: 0.8 }] }
    ];
    if (m.dedilha) L1.push({ titulo: 'Dedilhado', resumo: 'Uma corda por vez, como na gravação', grav: 1, passos: [...fala, { t: 'gravacao', musica: id, marca: 0, ate: 6, nivel: 'dedilha', vel: 0.8 }, { t: 'gravacao', musica: id, marca: 0, nivel: 'dedilha' }] });
    if (resto.length) L1.push({ titulo: 'A outra parte', resumo: resto.map(nomeAc).join(', '), grav: 1, passos: [...resto.map((a) => ({ t: 'acorde', id: a })), { t: 'gravacao', musica: id, marca: 1, ate: 8, esperar: true }, { t: 'gravacao', musica: id, marca: 1, vel: 0.8 }] });
    L1.push({ titulo: 'Batida em cada tempo', resumo: 'A mão direita entra no pulso', grav: 1, passos: [...fala, { t: 'ritmo', ritmo: 'r4', bpm: Math.min(90, m.bpm) }, { t: 'gravacao', musica: id, marca: 0, ate: 8, nivel: 'r4', vel: 0.8 }, { t: 'gravacao', musica: id, marca: 1, nivel: 'r4' }] });
    if (m.ritmo !== 'r4') L1.push({ titulo: 'O ritmo da música', resumo: A.RITMOS[m.ritmo].nome, grav: 1, passos: [...fala, { t: 'ritmo', ritmo: m.ritmo, bpm: Math.min(76, m.bpm * 0.7) }, { t: 'gravacao', musica: id, marca: 0, ate: 8, nivel: m.ritmo, vel: 0.75 }, { t: 'gravacao', musica: id, marca: 1, nivel: m.ritmo }] });
    L1.push({ titulo: 'A música inteira', resumo: 'Do começo ao fim, gravada', grav: 1, passos: [...fala, { t: 'showg', musica: id, marca: 'tudo', nivel: 'r1' }] });
    return L1.map((a, i) => Object.assign(a, { id: id + '.' + (i + 1), musica: id, acordes: m.acordes }));
  }
  window.Minhas = {
    todas, achar, linha, aulas, Arquivos, trecho, semCapo, aula: (k) => (k.includes('.') ? aulas(k.split('.')[0]).find((a) => a.id === k) : null),
    proxima: (k) => { const l = aulas(k.split('.')[0]), i = l.findIndex((a) => a.id === k); return l[i + 1] || null; },
    async analisar(id, blob, prog) { const m = achar(id); if (m.linha) return null; const r = await window.Analise.analisarBlob(blob, m, prog); E.d.analises[id] = r; E.salvar(); return r; }
  };
})();
