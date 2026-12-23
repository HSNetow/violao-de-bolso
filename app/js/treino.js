/* O treino: batidas da mão direita, trocas de acordes e os dois juntos.
 *
 * As trocas vão da mais fácil para a mais difícil pelo quanto os dedos andam:
 * primeiro as que quase não mexem, depois as que levam o desenho inteiro para a corda ao
 * lado, depois as que têm um dedo guia e, por fim, as que não têm ajuda nenhuma.
 */
(function (raiz) {
  'use strict';
  const BATIDAS = [
    { id: 'r4', alvo: 80, nome: 'Baixo, baixo, baixo, baixo', dica: 'Uma batida para baixo em cada número.' },
    { id: 'uma', alvo: 76, nome: 'Baixo, baixo, baixo, baixo-cima', dica: 'Só uma subida, no fim da volta.' },
    { id: 'dbc', alvo: 76, nome: 'Baixo, baixo-cima, baixo, baixo-cima', dica: 'A mesma ideia duas vezes: uma longa, duas curtas.' },
    { id: 'duas', alvo: 72, nome: 'Baixo, baixo, cima, cima', dica: 'Entre as duas subidas a mão desce sem encostar nas cordas.' },
    { id: 'pop', alvo: 72, nome: 'Baixo, baixo-cima, cima-baixo-cima', dica: 'A anterior, com um baixo-cima no fim.' },
    { id: 'sobe', alvo: 80, nome: 'Baixo-cima, sem parar', dica: 'Todas as descidas e todas as subidas.' }
  ];
  const GRUPOS = [
    { nome: 'Quase nada se mexe', texto: 'Um dedo de diferença, ou dois que andam juntos.' },
    { nome: 'O mesmo desenho muda de corda', texto: 'A mão anda inteira, sem abrir os dedos.' },
    { nome: 'Um dedo mostra o caminho', texto: 'Ele fica parado ou escorrega, e os outros pousam em volta.' },
    { nome: 'Todos os dedos saltam', texto: 'Sem ajuda. Aqui vale levantar e pousar tudo de uma vez.' }
  ];
  const TROCAS = [
    { g: 0, a: 'E', b: 'Em', como: 'Só o dedo 1 levanta e volta. Os outros dois ficam.' },
    { g: 0, a: 'Am', b: 'C', como: 'Só o dedo 3 se mexe. Os dedos 1 e 2 ficam.' },
    { g: 0, a: 'C', b: 'Fmaj7', como: 'O dedo 1 fica. Os dedos 2 e 3 andam juntos uma corda.' },
    { g: 1, a: 'Em', b: 'Am', como: 'Os dedos 2 e 3 andam juntos uma corda, e o dedo 1 entra.' },
    { g: 1, a: 'E', b: 'Am', como: 'É o mesmo desenho, uma corda ao lado.' },
    { g: 2, a: 'A', b: 'D', como: 'O dedo 1 fica parado na 3ª corda.' },
    { g: 2, a: 'E', b: 'A', como: 'O dedo 1 escorrega uma casa na 3ª corda, sem soltar.' },
    { g: 2, a: 'E', b: 'D', como: 'O dedo 1 escorrega uma casa na 3ª corda, sem soltar.' },
    { g: 2, a: 'Em12', b: 'G', como: 'O dedo 1 fica parado na 5ª corda.' },
    { g: 2, a: 'Em12', b: 'A', como: 'O dedo 2 fica parado na 4ª corda.' },
    { g: 2, a: 'Em12', b: 'C', como: 'O dedo 2 fica parado na 4ª corda.' },
    { g: 2, a: 'A', b: 'C', como: 'O dedo 2 fica parado na 4ª corda.' },
    { g: 2, a: 'Am', b: 'Fmaj7', como: 'O dedo 1 fica parado na 2ª corda.' },
    { g: 2, a: 'G', b: 'D', como: 'O dedo 3 continua na casa 3: só muda da 1ª para a 2ª corda.' },
    { g: 3, a: 'G', b: 'A', como: 'O dedo 1 continua na casa 2: vai da 5ª para a 3ª corda.' },
    { g: 3, a: 'G', b: 'C', como: 'Levante os três juntos. No C, pouse primeiro o dedo 3, na 5ª corda.' },
    { g: 3, a: 'D', b: 'Em12', como: 'No D, pouse primeiro o dedo 1. No Em, os dois dedos juntos.' },
    { g: 3, a: 'C', b: 'D', como: 'Levante os três juntos. No D, pouse primeiro o dedo 1, na 3ª corda.' },
    { g: 3, a: 'Am', b: 'G', como: 'Levante os três juntos. No G, pouse primeiro os dedos 1 e 2.' },
    { g: 3, a: 'Am', b: 'D', como: 'Levante os três juntos. No D, pouse primeiro o dedo 1, na 3ª corda.' }
  ];
  // um acorde por compasso; toda troca usada aqui existe na lista de cima
  const SEQS = [
    { id: 'emam', ac: ['Em', 'Em', 'Am', 'Am'], alvo: 76, sobre: 'Tempo de sobra para trocar' },
    { id: 'amcf', ac: ['Am', 'C', 'Fmaj7', 'C'], alvo: 76, sobre: 'Os dedos quase não saem do lugar' },
    { id: 'eda', ac: ['E', 'D', 'A', 'A'], alvo: 80, sobre: 'Som de rock, com o dedo 1 de guia' },
    { id: 'wonder', ac: ['Em12', 'G', 'D', 'A'], alvo: 87, sobre: 'Wonderwall, com os acordes simples' },
    { id: 'edga', ac: ['E', 'D', 'G', 'A'], alvo: 80, sobre: 'As trocas que você pediu' },
    { id: 'hurt2', ac: ['Am', 'Fmaj7', 'C', 'G'], alvo: 89, sobre: 'O refrão de Hurt' },
    { id: 'gdec', ac: ['G', 'D', 'Em12', 'C'], alvo: 80, sobre: 'Quatro acordes que servem para muita música' },
    { id: 'hurt1', ac: ['Am', 'Am', 'C', 'D'], alvo: 89, sobre: 'O verso de Hurt, na metade da velocidade' },
    { id: 'gdacf', ac: ['G', 'D', 'A', 'C', 'Fmaj7', 'C', 'G', 'D'], alvo: 80, sobre: 'Do G ao F e de volta' }
  ];
  // 30 por minuto = um acorde a cada 2 segundos; 60 = um por segundo
  const META = [30, 60], JUSTO = 0.6;

  // o que cada dedo faz entre dois acordes
  function caminho(ACORDES, a, b) {
    const pos = (id) => { const r = {}; ACORDES[id].casas.forEach((c, i) => { if (c > 0) r[ACORDES[id].dedos[i]] = [6 - i, c]; }); return r; }, p = pos(a), q = pos(b), r = { ficam: [], escorregam: [], andam: [], entram: [], saem: [] };
    for (const d of [1, 2, 3, 4]) { if (p[d] && q[d]) (p[d][0] !== q[d][0] ? r.andam : p[d][1] !== q[d][1] ? r.escorregam : r.ficam).push(d); else if (q[d]) r.entram.push(d); else if (p[d]) r.saem.push(d); } return r;
  }
  const semRepetir = (ac) => ac.filter((x, i) => x !== ac[i - 1]);
  const chaveTroca = (t) => t.a + '-' + t.b;
  /* O treino do dia. m: {batida: {}, minuto: {}} guardados pelo app */
  function montarDia(m) {
    const rec = (t) => Math.max(0, ...(m.minuto[chaveTroca(t)] || [])), bat = BATIDAS.find((b) => !(m.batida[b.id] >= b.alvo)) || BATIDAS[4];
    const t1 = TROCAS.find((t) => rec(t) < META[0]) || TROCAS.reduce((x, t) => (rec(t) < rec(x) ? t : x)), i = TROCAS.indexOf(t1);
    // a segunda é a mais fraca entre as já treinadas; sem nenhuma, a próxima da lista
    const feitas = TROCAS.filter((t) => t !== t1 && rec(t) > 0 && rec(t) < META[1]).sort((x, y) => rec(x) - rec(y)), t2 = feitas[0] || TROCAS[(i + 1) % TROCAS.length];
    const prontas = BATIDAS.filter((b) => m.batida[b.id] >= b.alvo * 0.8), ritmo = (prontas[prontas.length - 1] || BATIDAS[0]).id, seq = SEQS.find((q) => !Object.keys(m.batida).some((k) => k.startsWith('seq:' + q.id + ':') && m.batida[k] >= q.alvo)) || SEQS[SEQS.length - 1];
    return { batida: bat, trocas: [t1, t2], seq, ritmo };
  }
  const Dados = { BATIDAS, GRUPOS, TROCAS, SEQS, META, JUSTO, caminho, semRepetir, chaveTroca, montarDia };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Dados; return; }

  // ==================== exercícios ====================
  const { el, icone, espera } = raiz.UI, S = raiz.Som, E = raiz.Estado, L = raiz.Aula, B = raiz.Batida, T = raiz.Teoria;
  const nome = (id) => T.ACORDES[id].nome, titulo = (t) => `${nome(t.a)} e ${nome(t.b)}`, virg = (x) => x.toFixed(1).replace('.', ',');
  const recTroca = (t) => Math.max(0, ...(E.d.minuto[chaveTroca(t)] || [])), recBatida = (b) => E.d.batida[b.id] || 0;
  const recSeq = (q, ritmo) => Math.max(0, ...Object.keys(E.d.batida).filter((k) => k.startsWith(`seq:${q.id}:${ritmo || ''}`)).map((k) => E.d.batida[k]));
  const anel = (n, oque, p) => el('div', { class: 'au-anel', style: { '--p': Math.min(100, Math.round(p)) } }, el('b', null, n), el('span', null, oque));
  // passou do alvo? ele anda um pouco
  const meta = (rec, alvo) => (rec >= alvo ? Math.min(150, Math.round(rec) + 12) : alvo);

  /* Fim de um exercício de batida: mostra a velocidade e devolve 'rep' ou 'ir' */
  async function resultado(s, r, o) {
    const n = Math.round(r.provado), novo = n > o.antes; if (novo) S.aplauso();
    const frase = r.motivo === 'surdo' ? 'Parei porque não estava ouvindo o violão. Chegue o celular a uns 50 cm da boca dele.' : !n ? `São ${o.pedir} voltas certas seguidas para valer uma velocidade. Tente de novo, mais devagar.` : novo && o.antes ? `Antes você chegava a ${o.antes}.` : novo ? 'Primeira marca. Agora é bater esta.' : `Seu melhor é ${o.antes}.`;
    s.cena({ titulo: novo ? (n >= o.alvo ? 'Chegou ao alvo!' : 'Nova marca') : r.motivo === 'surdo' ? 'Não ouvi o violão' : 'Fim da rodada', texto: frase, meio: r.motivo === 'surdo' && !n ? el('div', { class: 'au-fig' }, raiz.Figuras.posicao()) : el('div', { class: 'au-placar' }, anel(n || Math.round(r.bpm), n ? 'por minuto' : 'velocidade', 100 * n / o.alvo), o.pe) });
    return { v: await s.escolher([{ texto: 'De novo', icone: 'repetir', v: 'rep' }, { texto: o.adiante, forte: true, v: 'ir' }]), n };
  }

  // ---------- só a mão direita ----------
  async function fazerBatida(s, b, adiante) {
    for (;;) {
      const antes = recBatida(b), alvo = meta(antes, b.alvo), pedir = 3;
      const r = await B.comPulso(s, { ritmo: b.id, de: 0, ate: 8, bpm: antes ? antes * 0.88 : 54, alvo, demo: 2, livre: true, pedir, max: 32, titulo: b.nome, texto: b.dica });
      B.guardar(b.id, r.provado); const x = await resultado(s, r, { antes, alvo, pedir, adiante, pe: el('p', null, B.setas(b.id)) }); if (x.v === 'ir') return `Batida: ${Math.max(x.n, antes) || Math.round(r.bpm)} por minuto`;
    }
  }

  // ---------- um minuto trocando dois acordes ----------
  async function fazerTroca(s, t, adiante) {
    const outro = (id) => (id === t.a ? t.b : t.a), cam = caminho(T.ACORDES, t.a, t.b);
    for (;;) {
      const antes = recTroca(t), num = el('b', null, '0'), rel = el('i'), pa = el('b', null, nome(t.a)), pb = el('b', null, nome(t.b)), tempos = [];
      s.cena({ titulo: titulo(t), texto: t.como, braco: true, meio: el('div', { class: 'tr' }, el('div', { class: 'tr-conta' }, num, el('span', null, 'trocas'), el('small', null, antes ? `melhor ${antes}` : 'em 1 minuto')), el('div', { class: 'tr-par' }, pa, icone('troca'), pb), el('div', { class: 'tr-rel' }, rel)) });
      const mostra = (id) => { pa.className = id === t.a ? 'on' : ''; pb.className = id === t.b ? 'on' : ''; s.braco.acorde(id); s.braco.proximo(outro(id)); s.braco.ficam(cam.ficam); };
      // enquanto o aluno não começa, os dedos mostram o caminho
      let id = t.a, k = 0; const passo = () => { mostra(id); if (k++ < 4) S.acorde(id, S.agora() + 0.04, 0.4, S.mestre, { dur: 1.1 }); id = outro(id); }; passo(); const tm = setInterval(passo, 1500); s.limpezas.push(() => clearInterval(tm));
      s.retorno(cam.ficam.length ? 'O dedo com anel branco não sai do lugar.' : 'O contorno mostra para onde os dedos vão.');
      await s.escolher([{ texto: 'Começar', icone: 'play', forte: true, v: 1 }]); clearInterval(tm); S.parar();

      let vez = t.a, n = -1, t0 = 0, tv = 0, som = 0, mudo = S.agora(), erros = 0, acabou; const fim = new Promise((r) => { acabou = r; });
      const espere = (desde) => { mostra(vez); s.ja.reiniciar(vez, [t.a, t.b], 0, desde, JUSTO); };
      const valeu = (quando, agora) => { n++; if (!n) { t0 = agora; s.retorno(''); } else { tempos.push(quando - tv); num.textContent = n; if (erros) s.retorno(''); } tv = quando; erros = 0; s.braco.certo(); vez = outro(vez); espere(agora + 0.12); };
      s.botoes([{ texto: 'Parar', icone: 'parar', acao: () => acabou('parou') }, { texto: 'Toquei certo', icone: 'check', acao: () => { L.discordar(nome(vez)); valeu(S.agora(), S.agora()); } }]);
      s.retorno(`Toque ${nome(t.a)}. O relógio só anda depois.`, 'dica'); espere(S.agora() + 0.25);
      s.ouvir((q) => {
        if (q.temSom) { som++; mudo = q.t; } const v = s.ja.ouvir(q); if (t0 && q.t - t0 >= 60) { acabou('tempo'); return; }
        if (v && v.ok) { s.subiuNivel(q); valeu(v.t, q.t); } else if (v) { erros++; s.retorno(v.ouvido === outro(vez) ? `Ainda soou ${nome(v.ouvido)}. Falta o ${nome(vez)}.` : erros > 1 ? 'Não ficou claro. Aperte perto do traste e solte as outras cordas.' : 'Não ficou claro. Toque de novo.', 'nao'); }
        if (q.t - mudo > 7) { mudo = q.t; s.retorno(som < 6 ? 'Não estou ouvindo o violão. Chegue o celular mais perto.' : `Sua vez: ${nome(vez)}.`, 'dica'); }
      });
      s.quadro(() => { const f = t0 ? Math.min(1, (S.agora() - t0) / 60) : 0; rel.style.transform = `scaleX(${1 - f})`; });
      const motivo = await s.seguir(fim); n = Math.max(0, n); const l = E.d.minuto[chaveTroca(t)] = E.d.minuto[chaveTroca(t)] || [];
      if (motivo === 'parou') { s.cena({ titulo: 'Paramos por aqui', texto: 'Só o minuto inteiro vale como marca.', meio: el('div', { class: 'au-placar' }, anel(n, n === 1 ? 'troca' : 'trocas', 0)) }); if (await s.escolher([{ texto: 'De novo', icone: 'repetir', v: 0 }, { texto: adiante, forte: true, v: 1 }])) return null; continue; }
      const marca = n; l.push(marca); if (l.length > 20) l.shift(); E.salvar(); if (marca > antes) S.aplauso();
      // qual direção pesa mais: posições pares são a ida (a -> b)
      const md = (r) => { const o = tempos.filter((_, i) => i % 2 === r).sort((x, y) => x - y); return o.length > 2 ? o[o.length >> 1] : 0; }, ida = md(0), volta = md(1), lenta = ida && volta && Math.max(ida, volta) > Math.min(ida, volta) * 1.25 ? (ida > volta ? [t.b, ida, volta] : [t.a, volta, ida]) : null;
      const alvo = antes >= META[0] || marca >= META[0] ? META[1] : META[0], mx = Math.max(...l, 1);
      s.cena({ titulo: marca > antes ? (antes ? 'Nova marca!' : 'Primeira marca') : 'Um minuto feito', texto: lenta ? `Chegar no ${nome(lenta[0])} demora mais: ${virg(lenta[1])} s, contra ${virg(lenta[2])} s na volta.` : marca < 12 ? 'Vá sem pressa: um acorde limpo vale mais que um rápido.' : marca >= META[1] ? 'Um acorde por segundo. Esta troca está pronta.' : `O próximo alvo é ${alvo} por minuto.`,
        meio: el('div', { class: 'au-placar' }, anel(marca, 'em 1 minuto', 100 * marca / alvo), l.length > 1 ? el('div', { class: 'au-graf', role: 'img', 'aria-label': 'Suas marcas: ' + l.slice(-10).join(', ') }, l.slice(-10).map((x) => el('i', { style: { height: Math.max(8, 100 * x / mx) + '%' }, class: x === mx ? 'melhor' : '' }))) : null) });
      if ((await s.escolher([{ texto: 'De novo', icone: 'repetir', v: 'rep' }, { texto: adiante, forte: true, v: 'ir' }])) === 'ir') return `${titulo(t)}: ${marca} trocas`;
    }
  }

  // ---------- batida e troca juntas ----------
  async function fazerSeq(s, q, adiante, ritmo0) {
    let ritmo = ritmo0 || E.d.ritmos[q.id] || montarDia(E.d).ritmo;
    for (;;) {
      const faixa = new B.Faixa(q.ac), grupo = el('div', { class: 'sq-ritmos', role: 'group', 'aria-label': 'Batida' }); let at = null, u = -1;
      const pintar = () => grupo.replaceChildren(...BATIDAS.map((b) => el('button', { 'aria-pressed': String(b.id === ritmo), 'aria-label': b.nome, onclick: () => { ritmo = b.id; pintar(); if (at) ouvir(); } }, B.setas(b.id))));
      s.cena({ titulo: semRepetir(q.ac).map(nome).join(' '), texto: q.sobre + '. Um compasso em cada acorde.', braco: true, meio: el('div', { class: 'sq' }, faixa.el, grupo) }); pintar(); s.braco.acorde(q.ac[0]); s.retorno('Escolha a batida.');
      const ouvir = () => { if (at) at.parar(); u = -1; const bpm = q.alvo * 0.9, sl = raiz.Aulas.RITMOS[ritmo].slots[4]; at = S.laco({ bpm, tempos: 4, volta: (i) => (i >= Math.max(8, q.ac.length) ? null : { bpm, sons: B.sons(sl, 0, 8, (t, k, g) => S.acorde(q.ac[i % q.ac.length], t, 0.42, g, { dir: k % 2 ? 'cima' : 'baixo', dur: 1.2 })).concat(B.baixos(q.ac[i % q.ac.length], 4)) }) }); };
      s.quadro(() => { if (!at || !at.vivo) return; const i = Math.floor(at.pos() / 4 + 0.02); if (i >= 0 && i !== u && i < Math.max(8, q.ac.length)) { u = i; faixa.aqui(i % q.ac.length); s.braco.acorde(q.ac[i % q.ac.length]); } });
      while ((await s.escolher([{ texto: 'Ouvir', icone: 'som', v: 0 }, { texto: 'Tocar', icone: 'play', forte: true, v: 1 }])) === 0) ouvir();
      if (at) at.parar(); E.d.ritmos[q.id] = ritmo; E.salvar();
      const antes = recSeq(q, ritmo), alvo = meta(antes, q.alvo), pedir = 4;
      const r = await B.comPulso(s, { ritmo, de: 0, ate: 8, bpm: antes ? antes * 0.88 : 50, alvo, acordes: q.ac, porAcorde: 1, faixa: true, comAcorde: true, livre: true, pedir, max: 40, titulo: '', texto: '' });
      B.guardar(`seq:${q.id}:${ritmo}`, r.provado); const x = await resultado(s, r, { antes, alvo, pedir, adiante, pe: el('p', null, B.setas(ritmo)) }); if (x.v === 'ir') return `${semRepetir(q.ac).map(nome).join(' ')}: ${x.n || Math.round(r.bpm)} por minuto`;
    }
  }

  // ---------- como se entra em cada um ----------
  const lista = (nomeT, l, i0, faz) => L.abrir(nomeT, async (s) => { for (let i = i0; i < l.length; i++) { s.progresso(i, l.length); await faz(s, l[i], i + 1 < l.length ? 'Próxima' : 'Concluir'); } });
  const batida = (b) => lista('Batidas', BATIDAS, BATIDAS.indexOf(b), fazerBatida), troca = (t) => lista('Trocas', TROCAS, TROCAS.indexOf(t), fazerTroca), seq = (q) => lista('Sequências', SEQS, SEQS.indexOf(q), fazerSeq);
  const dia = () => montarDia(E.d);
  const hoje = () => L.abrir('Treino de hoje', async (s) => {
    const d = dia(), feito = [], n = 4;
    if (Date.now() - E.d.afinadoEm > 12 * 36e5) { s.progresso(0, n); await L.passoAfinar(s); }
    s.progresso(0, n); feito.push(await fazerBatida(s, d.batida, 'Agora as trocas'));
    s.progresso(1, n); feito.push(await fazerTroca(s, d.trocas[0], 'Mais uma troca')); s.progresso(2, n); feito.push(await fazerTroca(s, d.trocas[1], 'Juntar tudo'));
    s.progresso(3, n); feito.push(await fazerSeq(s, d.seq, 'Terminar', d.ritmo)); s.progresso(n, n);
    s.cena({ titulo: 'Treino feito', texto: 'Pouco e todo dia funciona melhor que muito de uma vez.', meio: el('ul', { class: 'tr-resumo' }, feito.filter(Boolean).map((f) => { const [a, b] = f.split(': '); return el('li', null, el('span', null, a), el('b', null, b)); })) });
    await s.escolher([{ texto: 'Concluir', forte: true, v: 1 }]);
  });

  raiz.Treino = Object.assign(Dados, { batida, troca, seq, hoje, dia, recTroca, recBatida, recSeq, titulo });
})(typeof window !== 'undefined' ? window : globalThis);
