/* Aula piloto: a batida ↓ ↓↑, do balanço da mão até uma música.
 *
 * O app toca com o aluno, vai baixando o próprio som, some, e volta quando faz falta.
 * A bateria não para: a cada compasso o Guia decide o seguinte. Enquanto os dois tocam
 * juntos não há nota, porque sem fone o microfone ouve o app.
 *
 * A melodia anda no dobro da mão: com a mão a 54 por minuto, a música soa a 108, que é
 * a velocidade dela.
 */
(function (raiz) {
  'use strict';
  const BATIDA = 'B.BCB.BC', NADA = '........', PISO = 44, TETO = 63;
  // um acorde por meia volta (dois tempos da mão). O aluno só toca no Mi; o resto é do app
  const MUSICA = ['E', 'E', 'E', 'E', 'E', 'E', 'B7', 'B7', 'E', 'E', 'A', 'A', 'E', 'B7', 'E', 'E'];
  const VOLTAS = MUSICA.length / 2;
  // os slots do aluno numa volta da música; o último acorde é uma batida só, que fica soando
  const doAluno = (i) => [0, 1].map((h) => (MUSICA[i * 2 + h] !== 'E' ? '....' : i * 2 + h === MUSICA.length - 1 ? 'B...' : 'B.BC')).join('');

  const AJUDAS = {
    surdo: { dica: 'Não ouvi o violão. Chegue o celular mais perto.', fala: 'denovo', foco: null },
    leve: { dica: 'Depois da primeira, a mão sobe sem encostar.', fala: 'leve', foco: [0, 4] },
    finas: { dica: 'Na subida, pegue só as cordas finas.', fala: 'finas', foco: [3, 7] },
    cair: { dica: 'Deixe a mão cair junto com o bumbo.', fala: 'cair', foco: [0, 2, 4, 6] },
    calma: { dica: 'Espere a mão voltar para cima antes da próxima.', fala: 'calma', foco: null },
    geral: { dica: 'Quase. Mais uma vez comigo.', fala: 'denovo', foco: null }
  };
  /* r: {esperados: {slot: n}, certos: {slot: n}, ar: {slot: n}, atrasos: [s], voltas} */
  function diagnosticar(r) {
    const soma = (o, ks) => ks.reduce((a, k) => a + (o[k] || 0), 0), pct = (ks) => { const e = soma(r.esperados, ks); return e ? soma(r.certos, ks) / e : 1; };
    const todos = Object.keys(r.esperados).map(Number), ord = [...r.atrasos].sort((a, b) => a - b), med = ord.length >= 5 ? ord[ord.length >> 1] : 0, noAr = soma(r.ar, [1, 5]) / Math.max(1, r.voltas), p = pct(todos);
    // o bumbo do app cai no 1 e no 3: um som só ali não prova que o aluno tocou
    if (!soma(r.certos, [2, 3, 6, 7])) return Object.assign({ ok: false, tipo: 'surdo', pct: p }, AJUDAS.surdo);
    const tipo = noAr > 1 ? 'leve' : p >= 0.7 && pct([3, 7]) > 0.34 && Math.abs(med) < 0.12 ? null : pct([3, 7]) <= 0.5 && pct([3, 7]) < pct([0, 2, 4, 6]) - 0.2 ? 'finas' : med < -0.08 ? 'calma' : med > 0.08 || pct([0, 2, 4, 6]) < 0.6 ? 'cair' : 'geral';
    return tipo ? Object.assign({ ok: false, tipo, pct: p }, AJUDAS[tipo]) : { ok: true, tipo: null, pct: p };
  }

  const DEPOIS = { ouvir: 'balanca', balanca: 'baixos', baixos: 'junto', junto: 'monta', monta: 'juntoE', juntoE: 'ponte1', ponte1: 'ponte2', ponte2: 'fim' };
  /* Decide volta por volta. Não toca em som nem em tela, para poder ser testado sozinho. */
  class Guia {
    constructor(o) { this.bpm = Math.max(PISO, Math.min(TETO, o.bpm || 54)); this.bloco = o.inicio || 'ouvir'; this.fila = null; this.ajudas = 0; this.noBloco = 0; this.surdo = false; this.pronto = false; this.tipos = []; }
    devagar() { this.bpm = Math.max(PISO, this.bpm * 0.9); }
    recomecar() { this.fila = null; }
    pular() { this.ir(DEPOIS[this.bloco] || 'fim'); }
    ir(b) { this.bloco = b; this.fila = null; this.noBloco = 0; this.elogio = false; }
    // r: o que o microfone ouviu desde que o aluno ficou sozinho
    proxima(r) {
      for (let k = 0; k < 9; k++) {
        if (this.bloco === 'fim') return null;
        if (!this.fila) this.fila = this.encher();
        const v = this.fila.shift(); if (!v) { this.ir(DEPOIS[this.bloco]); continue; }
        if (v.decidir) { this.decidir(r); continue; }
        if (v.espera) { if (this.pronto || v.espera > 9) { this.ir('juntoE'); this.elogio = this.pronto; continue; } this.fila.unshift({ fase: 'monta', slots: NADA, app: 0, acorde: 'E', espera: v.espera + 1, mostra: v.espera % 3 === 0 }); }
        if (this.elogio) { this.elogio = false; v.isso = true; } return Object.assign({ bloco: this.bloco, bpm: this.bpm }, v);
      }
      return null;
    }
    // o app some aos poucos e o aluno fica sozinho por duas voltas
    solta(vols, ac, x) { const j = vols.map((app, i) => Object.assign({ fase: 'junto', slots: BATIDA, app, acorde: ac, voz: i < 2 && !ac ? 1 : i === 2 && !ac ? 0.5 : 0, fala: i === 0 ? 'comigo' : null, avisa: i === vols.length - 1 ? 'sovoce' : null }, i < 2 ? x : null)); return j.concat([0, 1].map((i) => ({ fase: 'voce', slots: BATIDA, app: 0, acorde: ac, julga: true, zera: !i })), { decidir: true }); }
    encher() {
      const m = (de, o) => Array.from({ length: VOLTAS - de }, (_, k) => Object.assign({ musica: de + k, slots: doAluno(de + k), acorde: 'E' }, o));
      switch (this.bloco) {
        case 'ouvir': return [{ fase: 'ouvir', slots: NADA, app: 1, musica: -1 }].concat(m(0, { fase: 'ouvir', app: 1, slots: BATIDA }).slice(0, 4));
        case 'balanca': return [{ fase: 'balanca', slots: NADA, app: 0, fala: 'balance', voz: 1, vozDe: 4, resolve: true }, { fase: 'balanca', slots: NADA, app: 0, voz: 1 }];
        case 'baixos': return [0, 1].map((i) => ({ fase: 'baixos', slots: 'B.B.B.B.', app: 1, voz: 1, fala: i ? null : 'comigo' }));
        case 'junto': return this.solta([1, 1, 0.7, 0.7, 0.4, 0.4], null);
        case 'monta': this.pronto = false; return [{ fase: 'monta', slots: NADA, app: 0, acorde: 'E', fala: 'mi', mostra: true, espera: 1 }];
        case 'juntoE': return this.solta([0.8, 0.6, 0.4, 0.25], 'E');
        case 'ponte1': return [{ fase: 'ponte', slots: NADA, app: 0, acorde: 'E', musica: -1, fala: 'musica' }].concat(m(0, { fase: 'musica1', app: 0.5 }));
        case 'ponte2': return [{ fase: 'ponte', slots: NADA, app: 0, acorde: 'E', musica: -1, fala: 'semmim', grava: true }].concat(m(0, { fase: 'musica2', app: 0, julga: true }).map((v, i) => Object.assign(v, { zera: !i })));
        default: return [];
      }
    }
    decidir(r) {
      const d = this.ultimo = diagnosticar(r), ac = this.bloco === 'juntoE' ? 'E' : null;
      if (d.tipo === 'surdo' && this.surdo) { this.ir(DEPOIS[this.bloco]); return; } this.surdo = d.tipo === 'surdo';
      if (d.ok) { this.ir(DEPOIS[this.bloco]); this.elogio = true; return; }
      this.ajudas++; this.tipos.push(d.tipo); if (++this.noBloco >= 3) { this.ir(DEPOIS[this.bloco]); this.elogio = false; return; } // ninguém fica preso
      if (this.noBloco === 2 || d.tipo === 'calma') this.devagar();
      this.fila = this.solta([0.95, 0.95, 0.4], ac, { fase: 'ajuda', foco: d.foco, dica: d.dica, voz: d.foco ? 1 : 0.8 }); this.fila[0].fala = d.fala; this.fila[1].fala = null;
    }
  }
  // junta o que foi ouvido nas batidas [de, ate) contadas desde o começo
  function resumir(regs, de, ate) {
    const r = { esperados: {}, certos: {}, ar: {}, atrasos: [], voltas: (ate - de) / 8 }, mais = (o, k) => { o[k] = (o[k] || 0) + 1; };
    for (let g = de; g < ate; g++) { const v = regs[Math.floor(g / 8)], k = g % 8; if (!v) continue; if (v.sl[k] !== '.') { mais(r.esperados, k); if (v.ok[k] !== undefined) { mais(r.certos, k); r.atrasos.push(v.ok[k]); } } for (let n = v.ar[k] || 0; n > 0; n--) mais(r.ar, k); }
    return r;
  }
  // a qual batida pertence um toque: {g, d} se era esperada, {g, ar} se a mão devia passar no ar
  function casar(g, meio, slot, jaTem) {
    const jan = Math.min(0.2, meio * 0.44), g0 = Math.round(g); let m = null;
    for (let k = g0 - 1; k <= g0 + 1; k++) { const d = (g - k) * meio; if (k >= 0 && slot(k) !== '.' && Math.abs(d) < jan && !jaTem(k) && (!m || Math.abs(d) < Math.abs(m.d))) m = { g: k, d }; }
    return m || (g0 >= 0 && slot(g0) === '.' && Math.abs(g - g0) * meio < jan ? { g: g0, ar: true } : null);
  }
  const Puro = { BATIDA, NADA, MUSICA, VOLTAS, AJUDAS, doAluno, diagnosticar, Guia, resumir, casar };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Puro; return; }

  // ==================== som ====================
  const { el, icone } = raiz.UI, S = raiz.Som, E = raiz.Estado, L = raiz.Aula, B = raiz.Batida, M = raiz.Musicas;
  const FALAS = ['baixo', 'cima', 'balance', 'comigo', 'sovoce', 'denovo', 'mi', 'musica', 'semmim', 'isso', 'finas', 'calma', 'leve', 'cair'], VAO = 3.2; let voz = null;
  async function carregarVoz() {
    if (voz) return; const v = {}; try {
      const ab = await (await fetch('sons/voz.mp3')).arrayBuffer(), buf = await new Promise((ok, x) => { const p = S.ctx.decodeAudioData(ab, ok, x); if (p && p.catch) p.catch(x); }), d = buf.getChannelData(0), sr = buf.sampleRate;
      FALAS.forEach((n, i) => { const a = Math.max(0, Math.round((i * VAO - 0.02) * sr)), z = Math.min(d.length, a + Math.round((VAO - 0.1) * sr)); let ini = a, fim = z - 1; while (ini < z && Math.abs(d[ini]) < 0.02) ini++; while (fim > ini && Math.abs(d[fim]) < 0.01) fim--; ini = Math.max(a, ini - 60); const b = S.ctx.createBuffer(1, Math.max(1, fim - ini + 200), sr); b.getChannelData(0).set(d.subarray(ini, Math.min(d.length, fim + 200))); v[n] = b; });
      voz = v;
    } catch (e) { console.warn('Sem voz nesta aula:', e); voz = {}; }
  }
  function falar(n, t, vol, g) { if (!voz || !voz[n]) return; const c = S.ctx, s = c.createBufferSource(), v = c.createGain(); s.buffer = voz[n]; v.gain.value = vol; s.connect(v); v.connect(g); s.start(Math.max(c.currentTime, n === 'cima' ? t - 0.09 : t)); } // o "c" chia antes da vogal: adiantado, a sílaba cai no tempo

  const NOTAS = { E: [40, 47, 52, 56, 59, 64], A: [45, 52, 57, 61, 64], B7: [47, 51, 57, 59, 66] }, RAIZ = { E: 40, A: 45, B7: 35 };
  function batida(id, t, cima, vol, g) { const ns = NOTAS[id]; (cima ? ns.slice(-4).reverse() : ns).forEach((m, k) => S.nota(m, t + k * 0.013, 1.5, vol * (cima ? 0.4 : 0.55) * (1 - 0.04 * k), g)); }
  function abafada(t, cima, vol, g) { (cima ? [64, 59, 55] : [40, 45, 50, 55, 59]).forEach((m, k) => S.nota(m, t + k * 0.008, 0.025, vol * (cima ? 0.3 : 0.42), g)); S.escova(t, 0.07, Math.max(0.01, vol * (cima ? 0.26 : 0.4)), cima ? 2200 : 1000, g); }
  const melodia = (() => { const { notas } = M.lerMelodia(M.MUSICAS.saints.emSol.mel); return notas.map((n) => ({ midi: n.midi - 3, p: (n.t - 3) / 2, dur: n.dur / 2 })); })();

  // tudo que o app toca numa volta: [[tempo, f(t, bt, destino)]]
  function sonsDe(v) {
    const r = [], em = (b, f) => r.push([b, f]), mus = v.musica !== undefined && v.musica >= 0;
    for (let k = 0; k < 8; k++) em(k / 2, (t, bt, g) => S.tique(t, k === 0, g, k % 2 ? 0.08 : 0.26));
    em(0, (t, bt, g) => S.bumbo(t, 0.42, g)); em(2, (t, bt, g) => S.bumbo(t, 0.32, g)); if (!v.julga || mus) [1, 3].forEach((b) => em(b, (t, bt, g) => S.escova(t, 0.13, 0.11, 900, g)));
    if (v.fala) em(v.isso ? 0.75 : 0, (t, bt, g) => falar(v.fala, t, 0.95, g)); if (v.isso) em(0, (t, bt, g) => falar('isso', t, 0.95, g)); if (v.avisa) em(2.45, (t, bt, g) => falar(v.avisa, t, 0.95, g));
    // a fala do começo e a do fim não disputam com as sílabas
    const meio = 30 / v.bpm, livre = v.fala ? Math.ceil((voz && voz[v.fala] ? voz[v.fala].duration + 0.1 : 0.6) / meio + (v.isso ? 1.5 : 0)) : 0;
    if (v.voz) for (let k = Math.max(v.vozDe || 0, livre); k < (v.avisa ? 5 : 8); k++) if (v.slots === NADA || (v.slots[k] !== '.' && (!v.foco || v.foco.includes(k)))) em(k / 2, (t, bt, g) => falar(k % 2 ? 'cima' : 'baixo', t, 0.75 * v.voz, g));
    if (v.app && !mus) for (let k = 0; k < 8; k++) if (v.slots[k] !== '.') { const vol = v.app * (v.foco && !v.foco.includes(k) ? 0.4 : 1); em(k / 2, (t, bt, g) => (v.acorde ? batida(v.acorde, t, k % 2, vol, g) : abafada(t, k % 2, vol, g))); }
    if (v.resolve || v.mostra) em(v.resolve ? 0 : 2, (t, bt, g) => batida('E', t, 0, 0.7, g));
    if (v.musica !== undefined) melodia.forEach((n) => { const b = n.p - v.musica * 4; if (b >= -1e-6 && b < 4 - 1e-6) em(b, (t, bt, g) => { S.nota(n.midi, t, n.dur * bt * 0.96, 0.8, g); S.nota(n.midi + 12, t + 0.008, n.dur * bt * 0.9, 0.18, g); }); });
    if (mus) [0, 1].forEach((h) => {
      const id = MUSICA[v.musica * 2 + h], fim = v.musica * 2 + h === MUSICA.length - 1, vol = id !== 'E' ? 0.75 : v.app; em(h * 2, (t, bt, g) => S.baixo(RAIZ[id], t, bt * (fim ? 3 : 1.7), 0.6, g));
      if (vol) (fim ? 'B...' : 'B.BC').split('').forEach((x, k) => { if (x !== '.') em(h * 2 + k / 2, (t, bt, g) => batida(id, t, k % 2, vol, g)); });
    });
    return r;
  }

  // ==================== tela ====================
  const TITULO = { ouvir: 'Escute', balanca: 'Só a mão', baixos: 'Comigo', junto: 'Comigo', voce: 'Só você', ajuda: 'Comigo de novo', monta: 'Monte o Mi', ponte: 'A música', musica1: 'A música, comigo', musica2: 'A música, você' };
  const DICA = { ouvir: 'É isto que você vai tocar.', balanca: 'Não encoste nas cordas.', baixos: 'Mão esquerda deitada nas cordas, abafando.', junto: 'Vou baixando o meu som.', voce: 'A mão não para.', monta: 'Toque quando estiver pronto. Eu espero.', ponte: 'Prepare a mão.', musica1: 'Toque nas partes acesas. O resto é comigo.', musica2: 'Toque nas partes acesas.' };
  const seta = (sobe) => `<svg viewBox="0 0 24 34" aria-hidden="true"><path d="${sobe ? 'M12 31V6M4 14l8-9 8 9' : 'M12 3V30M4 21l8 9 8-9'}"/></svg>`;

  /* Toca do bloco "inicio" até o fim. Devolve {certas, total, blob} */
  async function rodar(s, guia) {
    const mao = new B.Mao(), palavra = el('div', { class: 'bt-conta palavra' }), casas = Array.from({ length: 8 }, (_, k) => el('div', { class: `bt-casa ${k % 2 ? 'cima' : 'baixo'} ar` }, el('i', { html: seta(k % 2) }), el('b', null, k % 2 ? 'e' : (k >> 1) + 1)));
    const nivel = el('i'), quem = el('div', { class: 'pl-quem', 'aria-hidden': 'true' }, el('span', null, 'App'), el('div', null, nivel), el('span', null, 'Você')), partes = MUSICA.map((id) => el('i', { class: id === 'E' ? 'eu' : '' }, id === 'E' ? '' : 'app')), fita = el('div', { class: 'pl-fita', 'aria-hidden': 'true' }, partes);
    s.cena({ titulo: '', texto: '', braco: true, meio: el('div', { class: 'bat pl' }, el('div', { class: 'bat-palco' }, mao.el, palavra), el('div', { class: 'bat-pe' }, el('div', { class: 'bt-grade', style: { '--n': 8 }, 'aria-hidden': 'true' }, casas), quem, fita)) });
    const cena = s.corpo.querySelector('.au-cena'); s.braco.acorde('E'); let grav = null;
    for (;;) {
      const voltas = [], regs = []; let at, sair, inicioSo = 0, fechou = 0, dita = -1, cas = -1, jaV = -1, difs = [], desvio = 0, calado = 0; const tirar = [], slot = (g) => { const v = voltas[Math.floor(g / 8)]; return v ? v.slots[g % 8] : '.'; };
      const fim = new Promise((r) => { sair = r; }), reg = (i) => regs[i] || (regs[i] = { sl: voltas[i].slots, ok: {}, ar: {}, ac: false });
      s.botoes([{ texto: 'Pausar', icone: 'parar', acao: () => sair('pausa') }, { texto: 'Devagar', icone: 'lento', acao: () => { guia.devagar(); s.retorno('Mais devagar a partir da próxima volta.', 'dica'); } }, { texto: 'Pular', icone: 'seta', acao: () => sair('pular') }]);
      const volta = (i) => { const v = guia.proxima(resumir(regs, inicioSo * 8, fechou)); if (!v) return null; if (v.zera) inicioSo = i; voltas[i] = v; Piloto.aoDecidir(v, guia); return { bpm: v.bpm, sons: sonsDe(v) }; };
      at = S.laco({ bpm: guia.bpm, tempos: 4, aluno: { porVolta: (i) => { const v = voltas[i]; return !v || v.fase === 'ouvir' || v.fase === 'balanca' || v.fase === 'ponte' ? null : v.fase === 'monta' ? { sl: v.espera > 1 ? 'B.......' : NADA, ac: 'E' } : { sl: v.slots, ac: v.acorde, v }; } }, volta });
      const lat = S.latencia(), medida = S._lat !== undefined;
      tirar.push(s.ouvir((q) => {
        const e = at.em(q.t - lat), v = voltas[e.i]; if (!v || q.t - lat < at.t0) return; const g = (e.i * 4 + e.b) * 2, meio = e.bt / 2;
        if (v.acorde && (v.julga || v.fase === 'monta')) {
          if (jaV !== e.i) { jaV = e.i; if (v.fase !== 'monta' || v.espera === 1 || v.mostra) s.ja.reiniciar('E', s.conhecidos, 0, q.t + (v.mostra ? e.bt * 2 + 0.5 : -0.1)); } const x = s.ja.ouvir(q);
          if (x && x.ok) { if (v.fase === 'monta') { if (!guia.pronto) { guia.pronto = true; s.subiuNivel(q); s.braco.certo(); s.retorno('Isso! Segure o acorde.', 'sim'); } } else reg(e.i).ac = true; } else if (x && v.fase === 'monta' && !guia.pronto) { s.retorno('Não ficou claro. Aperte perto do traste e toque de novo.', 'nao'); s.ja.reiniciar('E', s.conhecidos, 0, q.t + 0.1); }
        }
        if (q.ataque) {
          const ea = at.em(q.ataque.t - lat - desvio), va = voltas[ea.i], m = va && va.julga ? casar((ea.i * 4 + ea.b) * 2, ea.bt / 2, slot, (k) => { const r = regs[Math.floor(k / 8)]; return !!r && r.ok[k % 8] !== undefined; }) : null;
          if (m && voltas[Math.floor(m.g / 8)] && voltas[Math.floor(m.g / 8)].julga) { const i = Math.floor(m.g / 8), k = m.g % 8, r = reg(i); if (m.ar) r.ar[k] = (r.ar[k] || 0) + 1; else { r.ok[k] = medida ? m.d + desvio : 0; if (i === dita) casas[k].classList.add('ok'); mao.ouviu(k % 2 === 1); difs.push(m.d + desvio); if (difs.length > 12) difs.shift(); if (difs.length >= 6) { const o = [...difs].sort((a, b) => a - b); desvio = Math.max(-0.08, Math.min(0.08, o[o.length >> 1])); } } }
        }
        const jan = Math.min(0.2, meio * 0.44) + 0.08; while ((g - fechou) * meio > jan + Math.abs(desvio)) { const i = Math.floor(fechou / 8), v2 = voltas[i]; if (v2 && v2.julga && slot(fechou) !== '.') { const r = reg(i); if (r.ok[fechou % 8] === undefined && i === dita) casas[fechou % 8].classList.add('nao'); } fechou++; }
      }));
      const pintar = (v, i) => {
        s.dizer(TITULO[v.fase], v.dica || (guia.surdo && v.julga ? 'Ainda não ouço o violão. Siga assim mesmo.' : DICA[v.fase])); if (v.fase !== 'monta') s.retorno(v.isso ? 'Isso!' : '', 'sim');
        cena.classList.toggle('pl-acorde', !!v.acorde && v.fase !== 'ouvir'); cena.classList.toggle('pl-musica', v.musica !== undefined && v.fase !== 'ouvir');
        casas.forEach((c, k) => { const toca = v.slots[k] !== '.', doApp = v.musica >= 0 && MUSICA[v.musica * 2 + (k >> 2)] !== 'E' && v.fase !== 'ouvir'; c.className = `bt-casa ${k % 2 ? 'cima' : 'baixo'}${toca ? '' : ' ar'}${doApp ? ' fora' : ''}${v.foco && toca && v.foco.includes(k) ? ' foco' : ''}${regs[i] && regs[i].ok[k] !== undefined ? ' ok' : ''}`; });
        const meu = v.fase === 'ouvir' ? 1 : v.app * 0.55; nivel.style.width = Math.round(meu * 100) + '%'; quem.classList.toggle('so', v.fase === 'voce' || v.fase === 'musica2'); quem.style.visibility = /balanca|monta|ponte/.test(v.fase) ? 'hidden' : '';
        if (v.grava && !grav) grav = L.gravador(); if (v.fase === 'monta') s.retorno(guia.pronto ? 'Isso! Segure o acorde.' : '', 'sim');
      };
      tirar.push(s.quadro(() => {
        const f = at.pos(); if (f < 0) { mao.por(f, false); return; } const i = Math.floor(f / 4), v = voltas[i];
        if (!v) { if (at.acabou && S.agora() > at.acabou + 1.6) sair('fim'); mao.por(f, false); return; }
        if (i !== dita) { dita = i; pintar(v, i); } const k = Math.round(f * 2), kk = Math.floor(f * 2) % 8;
        mao.por(f, slot(k) !== '.' && v.fase !== 'balanca'); if (kk !== cas) { casas.forEach((c, n) => c.classList.toggle('at', n === kk)); cas = kk; const diz = v.fase !== 'voce' && v.fase !== 'musica2' && (v.slots[kk] !== '.' || v.fase === 'balanca'); palavra.textContent = diz ? (kk % 2 ? 'cima' : 'baixo') : ''; palavra.classList.toggle('cima', kk % 2 === 1); }
        if (v.musica >= 0) { const h = v.musica * 2 + (f % 4 >= 2 ? 1 : 0); partes.forEach((p, n) => p.classList.toggle('on', n === h)); }
      }));
      Piloto.guia = guia; const m = await s.seguir(fim); at.parar(); tirar.forEach((t) => t());
      if (m === 'fim') { const p = resumir(regs, inicioSo * 8, (voltas.length) * 8), soma = (o) => Object.values(o).reduce((a, b) => a + b, 0), blob = grav ? await s.seguir(grav.parar()) : null; return { certas: soma(p.certos), total: soma(p.esperados), blob, ouviu: diagnosticar(p).tipo !== 'surdo' && soma(p.certos) >= soma(p.esperados) * 0.25 }; }
      if (grav) { grav.parar(); grav = null; } palavra.textContent = '';
      if (m === 'pular') { guia.pular(); if (guia.bloco === 'fim') return null; continue; }
      s.dizer('Pausa', 'Solte o ombro e o pulso.'); s.retorno(''); await s.escolher([{ texto: 'Continuar', icone: 'play', forte: true, v: 1 }]); guia.recomecar();
    }
  }

  const abrir = () => L.abrir('A batida', async (s) => {
    s.conhecidos = ['E', 'Em', 'A', 'D', 'G', 'C', 'Am']; await s.seguir(carregarVoz()); if (Date.now() - E.d.afinadoEm > 12 * 36e5) await L.passoAfinar(s);
    let inicio = 'ouvir', bpm = E.d.piloto.bpm || 54;
    for (;;) {
      const guia = new Guia({ inicio, bpm }), r = await rodar(s, guia), p = E.d.piloto; bpm = guia.bpm;
      if (inicio === 'ouvir') { p.vezes = (p.vezes || 0) + 1; p.bpm = Math.round(!guia.ajudas && r ? Math.min(TETO, guia.bpm + 3) : guia.bpm); p.tipos = guia.tipos; p.data = Date.now(); } E.salvar(); if (!r) return;
      if (await L.final(s, 'When the Saints', { confia: r.ouviu, aviso: r.ouviu ? '' : 'Mas não ouvi o seu violão na música. Chegue o celular mais perto e tente de novo.', pct: r.total ? r.certas / r.total : 0, certas: r.certas, total: r.total }, r.blob, 'batidas')) return; inicio = 'ponte2';
    }
  });

  const Piloto = raiz.Piloto = Object.assign({ abrir, rodar, sonsDe, aoDecidir() {}, guia: null }, Puro);
})(typeof window !== 'undefined' ? window : globalThis);
