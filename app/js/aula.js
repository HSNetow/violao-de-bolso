/* A aula: conduz o aluno passo a passo. Uma instrução por tela, o app espera,
 * explica o que ouviu de errado e nunca prende ninguém num passo.
 */
(function () {
  'use strict';
  const { el, icone, estrelas, aviso, espera } = window.UI;
  const S = window.Som, E = window.Estado, T = window.Teoria, M = window.Musicas, A = window.Aulas, X = window.Escuta;
  const nomeAc = (id) => T.ACORDES[id].nome;
  const FIM = Symbol('fim');

  // ---------- sessão de tela cheia ----------
  class Sessao {
    constructor(titulo) {
      this.jn = new X.JuizNota(); this.ja = new X.JuizAcorde(); this.limpezas = []; this.vivo = true; this.nivel = 0; this.t0 = Date.now();
      this.barra = el('div', { class: 'au-barra' }); this.corpo = el('div', { class: 'au-corpo' }); this.rodape = el('div', { class: 'au-rodape' });
      this.el = el('div', { class: 'aula', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
        el('header', { class: 'au-topo' }, el('button', { class: 'redondo', 'aria-label': 'Sair da aula', onclick: () => this.sair() }, icone('fechar')), this.barra), this.corpo, this.rodape);
      document.body.append(this.el); document.body.classList.add('em-aula');
      this.saiu = new Promise((r) => { this._sair = () => r(FIM); });
      history.pushState({ aula: 1 }, ''); this._pop = () => this.sair(true); addEventListener('popstate', this._pop);
    }
    progresso(n, total) { this.barra.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < n ? 'feito' : i === n ? 'atual' : '' }))); }
    limpar() { this.limpezas.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } }); S.parar(); }
    ouvir(f) { S.ouvintes.add(f); const t = () => S.ouvintes.delete(f); this.limpezas.push(t); return t; }
    quadro(f) { let id, on = true; const p = () => { if (!on) return; f(); id = requestAnimationFrame(p); }; id = requestAnimationFrame(p); const t = () => { on = false; cancelAnimationFrame(id); }; this.limpezas.push(t); return t; }
    // corre junto com a saída da aula: se o aluno sair, tudo para
    async seguir(p) { const r = await Promise.race([p, this.saiu]); if (r === FIM) throw FIM; return r; }
    cena(o) {
      this.limpar(); const c = [];
      this.tit = el('h1', { class: 'au-tit' }, o.titulo || ''); this.sub = el('p', { class: 'au-sub' }, o.texto || ''); c.push(el('div', { class: 'au-cabeca' }, this.tit, this.sub));
      this.pauta = this.braco = null; const cena = el('div', { class: 'au-cena' });
      if (o.pauta) { this.pauta = new window.Pauta(); cena.append(this.pauta.el); const p = this.pauta; this.limpezas.push(() => p.fechar()); }
      if (o.meio) cena.append(o.meio);
      if (o.braco) { this.braco = new window.Braco(); cena.append(this.braco.el); }
      c.push(cena); this.ret = el('p', { class: 'au-ret', role: 'status' }); c.push(this.ret);
      this.corpo.replaceChildren(...c); this.botoes(o.botoes || []); this.corpo.scrollTop = 0;
    }
    dizer(t, sub) { this.tit.textContent = t; if (sub !== undefined) this.sub.textContent = sub; }
    retorno(t, tipo) { this.ret.textContent = t || ''; this.ret.className = 'au-ret ' + (tipo || ''); }
    botoes(bs) { this.rodape.replaceChildren(...bs.filter(Boolean).map((b) => el('button', { class: 'bt' + (b.forte ? '' : ' leve'), onclick: b.acao }, b.icone ? icone(b.icone) : null, b.texto))); }
    // espera um toque em um dos botões
    escolher(bs, seg) {
      return this.seguir(new Promise((r) => {
        let cont; const fim = (v) => { clearInterval(cont); r(v); };
        this.botoes(bs.map((b) => Object.assign({}, b, { acao: () => fim(b.v) })));
        if (seg) { const f = this.rodape.querySelector('.bt:not(.leve)'); const barra = el('span', { class: 'bt-tempo', style: { animationDuration: seg + 's' } }); if (f) f.append(barra); const forte = bs.find((b) => b.forte); const t0 = Date.now(); cont = setInterval(() => { if (Date.now() - t0 > seg * 1000) fim(forte.v); }, 100); this.limpezas.push(() => clearInterval(cont)); }
      }));
    }
    sair(veio) {
      if (!this.vivo) return; this.vivo = false; removeEventListener('popstate', this._pop); this.limpar(); S.fecharMic(); this._sair();
      const seg = (Date.now() - this.t0) / 1000; if (seg > 45) E.praticou(Math.min(seg, 3600));
      this.el.remove(); document.body.classList.remove('em-aula'); if (veio !== true && history.state && history.state.aula) history.back();
      if (window.App) window.App.desenhar();
    }
    subiuNivel(q) { this.nivel = this.nivel ? this.nivel * 0.8 + q.rms * 0.2 : q.rms; }
  }

  // ---------- o que dizer quando a nota sai errada ----------
  function explicar(ouvido, n) {
    const solta = T.CORDAS_SOLTAS[6 - n.corda], casa = ouvido - solta, nome = M.solfejoMidi(ouvido);
    if (casa === 0 && n.casa > 0) return { t: `A ${n.corda}ª corda soou solta. Aperte mais, encostado no traste da casa ${n.casa}.`, corda: n.corda, casa: 0 };
    if (n.casa > 0) for (let c = 1; c <= 6; c++) if (c !== n.corda && T.CORDAS_SOLTAS[6 - c] + n.casa === ouvido) return { t: `Casa certa, corda errada: essa foi a ${c}ª. Procure a ${n.corda}ª.`, corda: c, casa: n.casa };
    const i = T.CORDAS_SOLTAS.indexOf(ouvido); if (i >= 0) return { t: `Essa foi a ${6 - i}ª corda. Procure a ${n.corda}ª.`, corda: 6 - i, casa: 0 };
    if (casa > 0 && casa <= 5) { const d = n.casa - casa; return { t: `Você tocou a casa ${casa} (${nome}). ${d > 0 ? 'Avance' : 'Volte'} ${Math.abs(d)} ${Math.abs(d) > 1 ? 'casas' : 'casa'}.`, corda: n.corda, casa }; }
    return { t: `Ouvi ${nome}. O alvo é ${M.solfejoMidi(n.midi)}: ${n.corda}ª corda, ${n.casa ? 'casa ' + n.casa : 'solta'}.` };
  }
  const onde = (n) => `${n.corda}ª corda · ${n.casa ? 'casa ' + n.casa + ' · dedo ' + n.dedo : 'solta'}`;
  const nota = (nome) => { const l = M.LUGAR[nome]; return { nome, midi: M.midiDe(nome), corda: l[0], casa: l[1], dedo: l[2], t: 0, dur: 1 }; };

  // guarda o som quando o app erra, para eu poder corrigir com o violão de verdade do aluno
  function discordar(esperado) { try { window.Diario.guardar(esperado, S.ultimosSegundos(), S.ctx.sampleRate); } catch (e) { /* não atrapalha a aula */ } }

  // espera uma nota. Resolve com {seg, erros}
  function esperarNota(s, n, o) {
    const op = o || {};
    return s.seguir(new Promise((ok) => {
      let erros = 0, somDesde = 0, avisou = 0; const t0 = S.agora(); s.jn.reiniciar(n.midi, op.desde || t0);
      const fim = (r) => { tirar(); clearInterval(rel); s.aceitar = null; ok(r); };
      s.aceitar = () => { discordar(n.nome || String(n.midi)); fim({ seg: S.agora() - t0, erros, manual: true, t: S.agora() }); };
      const tirar = s.ouvir((q) => {
        if (q.temSom) somDesde++;
        const v = s.jn.ouvir(q); if (!v) return;
        if (v.ok) { s.subiuNivel(q); fim({ seg: q.t - t0, erros, t: q.t }); } else { erros++; const x = explicar(v.ouvido, n); s.retorno(x.t, 'nao'); if (s.braco && x.corda) s.braco.ondeErrou(x.corda, x.casa); }
      });
      const rel = setInterval(() => {
        const d = S.agora() - t0;
        if (d > 7 && somDesde < 6 && avisou < 1) { avisou = 1; s.retorno('Não estou ouvindo o violão. Chegue o celular mais perto, com a base dele virada para você.', 'dica'); }
        if (d > 13 && avisou < 2 && somDesde >= 6) { avisou = 2; s.retorno('Se você tocou certo e eu não entendi, toque em "Toquei certo". Eu guardo o som para melhorar.', 'dica'); }
      }, 500);
      s.limpezas.push(() => clearInterval(rel));
    }));
  }
  const btToquei = (s) => ({ texto: 'Toquei certo', icone: 'check', acao: () => s.aceitar && s.aceitar() });

  // ---------- passos ----------
  async function passoFala(s, p) {
    s.cena({ titulo: p.titulo, texto: p.texto, meio: el('div', { class: 'au-fig' }, window.Figuras[p.fig](p)) });
    await s.escolher([{ texto: 'Entendi', forte: true, v: 1 }]);
  }

  async function passoNotas(s, p) {
    const pontos = el('div', { class: 'au-pontos' }), grande = el('div', { class: 'au-grande' });
    s.cena({ titulo: '', braco: true, meio: el('div', { class: 'au-nota' }, grande, pontos) });
    let pular = false; const vez = (n, feitos, total) => { pontos.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < feitos ? 'on' : '' }))); };
    const bts = (n) => s.botoes([{ texto: 'Ouvir', icone: 'som', acao: () => S.nota(n.midi, S.agora(), 1.4, 0.9) }, btToquei(s), { texto: 'Pular', icone: 'seta', acao: () => { pular = true; if (s.aceitar) { const a = s.aceitar; s.aceitar = null; a(); } } }]);
    for (const nm of p.notas) {
      const n = nota(nm); grande.textContent = M.solfejo(nm); s.dizer(n.casa ? `Dedo ${n.dedo}, casa ${n.casa}` : 'Corda solta', onde(n)); s.braco.nota(n); vez(n, 0, 3); bts(n); s.retorno('Escute...', '');
      S.nota(n.midi, S.agora() + 0.1, 0.9, 0.85); await s.seguir(espera(1350)); s.retorno('Agora você.', '');
      let desde = S.agora();
      for (let k = 0; k < 3 && !pular; k++) { const r = await esperarNota(s, n, { desde }); if (pular) break; desde = r.t; s.braco.vibrar(n.corda); s.braco.certo(); vez(n, k + 1, 3); s.retorno(k < 2 ? 'Isso! De novo.' : 'Pronto!', 'sim'); }
      if (pular) return; await s.seguir(espera(500));
    }
    // mistura: fixar de verdade é achar a nota fora da ordem
    const todas = p.notas.concat(p.junto || []).map(nota); if (todas.length < 2) return;
    let ant = null, desde = S.agora(); const total = Math.min(10, todas.length * 2 + 1);
    s.dizer('Agora misturado', 'Ache cada nota no seu tempo.'); s.retorno('');
    for (let k = 0; k < total && !pular; k++) {
      let n; const op = todas.filter((x) => x !== ant); const novas = op.filter((x) => p.notas.includes(x.nome)); n = (k % 2 === 0 && novas.length ? novas : op)[Math.floor(Math.random() * (k % 2 === 0 && novas.length ? novas : op).length)]; ant = n;
      grande.textContent = M.solfejo(n.nome); s.sub.textContent = onde(n); s.braco.nota(n); vez(n, k, total); bts(n);
      const r = await esperarNota(s, n, { desde }); if (pular) break; desde = r.t; s.braco.vibrar(n.corda); s.braco.certo(); vez(n, k + 1, total); s.retorno('Isso!', 'sim');
    }
    if (!pular) await s.seguir(espera(500));
  }

  // dedilhado: transforma acordes em cordas tocadas uma a uma
  function dedilhar(seq) {
    const notas = [];
    seq.acordes.forEach((a) => { const ac = T.ACORDES[a.id], cs = ac.casas.map((c, i) => ({ i, c })).filter((x) => x.c >= 0), alto = cs.slice(-3), ord = seq.comp === 6 ? [cs[0], alto[0], alto[1], alto[2], alto[1], alto[0]] : [cs[0], alto[0], alto[1], alto[2]];
      for (let b = 0; b < a.dur - 1e-6; b++) { const x = ord[Math.round((a.t + b - (seq.anacruse || 0)) % ord.length + ord.length) % ord.length]; notas.push({ t: a.t + b, dur: 1, midi: T.CORDAS_SOLTAS[x.i] + x.c + (seq.capo || 0), corda: 6 - x.i, casa: x.c, dedo: ac.dedos[x.i] || 0, acorde: a.id }); } });
    return Object.assign({}, seq, { notas, mostrarAcordes: true });
  }
  const seqMelodia = (p) => { const q = M.montar(p.musica, p.partes); return p.dedilhado ? dedilhar(q) : q; };
  const mostrarMao = (s, n) => { if (!n) return; if (n.acorde) s.braco.acorde(n.acorde, n.corda); else s.braco.nota(n); };

  // toca a sequência para o aluno ver e ouvir
  async function demonstrar(s, seq, bpm, extra) {
    const at = S.tocar(Object.assign({ bpm, comp: seq.comp, pulso: seq.pulso, total: seq.total, anacruse: seq.anacruse, acordes: seq.semAcorde ? [] : seq.acordes, guia: seq.notas, volGuia: 0.9, base: seq.mostrarAcordes ? null : 'dedilha', baixo: 0.5, perc: 0, contagem: false }, extra));
    let ult = -1, pular; s.botoes([{ texto: 'Já ouvi, minha vez', icone: 'seta', forte: true, acao: () => pular() }]);
    await s.seguir(new Promise((ok) => { pular = ok; const t = s.quadro(() => { const pos = at.pos(); let i = -1; seq.notas.forEach((n, k) => { if (n.t <= pos + 0.02) i = k; }); if (i !== ult && i >= 0) { ult = i; mostrarMao(s, seq.notas[i]); s.braco.vibrar(seq.notas[i].corda); } s.pauta.desenhar(pos, { atual: i }); if (pos > seq.total + 0.4) { t(); ok(); } }); s._t = t; }));
    s._t(); at.parar();
  }

  // toca sem relógio: o app espera cada nota
  async function semPressa(s, seq, ini, fim) {
    const ns = seq.notas.slice(ini, fim); let vis = ns[0].t, alvo = ns[0].t, atual = ini, desde = S.agora() + 0.25, pulou = false; const dados = [];
    seq.notas.forEach((n, i) => { if (i >= ini) n.est = null; });
    const par = s.quadro(() => { vis += (alvo - vis) * 0.2; s.pauta.desenhar(vis, { atual }); });
    s.botoes([btToquei(s), { texto: 'Pular', icone: 'seta', acao: () => { pulou = true; if (s.aceitar) { const a = s.aceitar; s.aceitar = null; a(); } } }]);
    for (let i = 0; i < ns.length && !pulou; i++) {
      const n = ns[i]; alvo = n.t; atual = ini + i; mostrarMao(s, n);
      const r = await esperarNota(s, n, { desde }); if (pulou) break; desde = r.t; n.est = 'certa'; dados.push({ i: ini + i, seg: r.seg, erros: r.erros });
      s.pauta.acertou(n); s.braco.vibrar(n.corda); if (r.erros || s.ret.classList.contains('nao')) s.retorno('Isso!', 'sim'); else if (i % 4 === 3) s.retorno('', '');
    }
    await s.seguir(espera(350)); par(); return pulou ? null : dados;
  }
  // o pedaço de até 4 notas em que o aluno mais parou para pensar
  function trechoDificil(dados) {
    if (!dados || dados.length < 6) return null; const seg = dados.slice(1).map((d) => d.seg).sort((a, b) => a - b), med = seg[seg.length >> 1] || 1;
    let pior = 0, onde = -1; for (let i = 0; i + 3 < dados.length; i++) { const v = dados.slice(i, i + 4).reduce((a, d) => a + (i && d === dados[0] ? 0 : Math.min(d.seg / med, 6)) + d.erros * 1.5, 0); if (v > pior) { pior = v; onde = i; } }
    return pior > 8.5 ? [dados[onde].i, dados[onde].i + 4] : null;
  }

  async function passoFrase(s, p) {
    const m = M.MUSICAS[p.musica], seq = seqMelodia(p), nome = m.titulo + (p.partes.length === 1 && m.partes[p.partes[0]] ? ' · ' + m.partes[p.partes[0]].nome : '');
    s.cena({ titulo: 'Primeiro, escute', texto: p.texto || nome, pauta: true, braco: true }); s.pauta.definir(Object.assign({ tipo: 'melodia' }, seq)); s.pauta.desenhar(0, {}); mostrarMao(s, seq.notas[0]);
    await s.seguir(espera(350)); await demonstrar(s, seq, m.bpm * 0.72);
    s.dizer('Sua vez. Eu espero.', seq.mostrarAcordes ? 'Segure o acorde e toque uma corda por vez.' : 'Uma nota de cada vez, sem pressa.');
    const d1 = await semPressa(s, seq, 0, seq.notas.length); if (!d1) return;
    const dif = trechoDificil(d1);
    if (dif) { for (let k = 0; k < 2; k++) { s.dizer(k ? 'Mais uma vez' : 'Só este pedaço', k ? 'O mesmo pedaço.' : 'Foi aqui que você parou para pensar. Duas vezes, devagar.'); s.retorno(''); if (!(await semPressa(s, seq, dif[0], dif[1]))) return; } }
    s.dizer('Agora inteira', 'De novo, um pouco mais solta.'); s.retorno(''); const d2 = await semPressa(s, seq, 0, seq.notas.length); if (!d2) return;
    const tot = (d) => d.reduce((a, x) => a + x.seg, 0); const g = tot(d1) - tot(d2);
    s.retorno(g > 1.5 ? `Você foi ${Math.round(g)} segundos mais rápido que na primeira vez.` : 'Frase pronta!', 'sim'); await s.seguir(espera(1500));
  }

  // batidas da mão direita sobre a sequência
  function batidasDe(seq, ritmo) {
    const sl = A.RITMOS[ritmo].slots[seq.comp], out = [], an = seq.anacruse || 0, sobe = sl.includes('C');
    for (let c = an; c < seq.total - 1e-6; c += seq.comp) for (let i = 0; i < sl.length; i++) { const t = c + i / 2; if (t >= seq.total - 1e-6) break; const b = { t, dir: i % 2 ? 'cima' : 'baixo' }; if (sl[i] !== '.') out.push(b); else if (sobe && i % 2 === 0) out.push(Object.assign(b, { vazia: true })); }
    // troca de acorde no meio do compasso também pede batida
    (seq.acordes || []).forEach((a) => { if (!out.some((b) => !b.vazia && Math.abs(b.t - a.t) < 0.01)) out.push({ t: a.t, dir: 'baixo' }); }); return out.sort((a, b) => a.t - b.t);
  }

  /* Uma passada com a banda. c: {bpm, modo, base, guia, outros, gravar}
   * Devolve {pct, certas, total, confia} ou null se interrompida. */
  // cada compasso conta: um acorde de três compassos são três chances
  function porCompasso(seq) { return seq.livre ? seq.acordes.map((a) => ({ id: a.id, t: a.t, dur: a.dur, pai: a })) : seq.acordes.flatMap((a) => { const o = []; for (let b = 0; b < a.dur - 1e-6; b += seq.comp) o.push({ id: a.id, t: a.t + b, dur: Math.min(seq.comp, a.dur - b), pai: a }); return o; }); }
  async function comBanda(s, seq, c) {
    const mel = c.modo === 'melodia', itens = mel ? seq.notas : porCompasso(seq), marca = (k, v) => { k.est = v; if (v === 'certa') k.pai.est = v; else if (!k.pai.est && k.t + k.dur >= k.pai.t + k.pai.dur - 1e-6) k.pai.est = v; };
    if (!mel) seq.acordes.forEach((a) => { a.est = null; }); const bat = mel ? [] : seq.batidas.filter((b) => !b.vazia);
    itens.concat(bat).forEach((n) => { n.est = null; });
    const at = c.relogio ? await s.seguir(c.relogio()) : S.tocar({ bpm: c.bpm, comp: seq.comp, pulso: seq.pulso, total: seq.total, anacruse: seq.anacruse, acordes: seq.semAcorde ? [] : seq.acordes, capo: seq.capo, solo: seq.solo, guia: c.guia ? seq.notas : null, volGuia: c.guia, base: mel && !seq.mostrarAcordes ? 'dedilha' : null, baixo: mel ? 0.75 : 0.65, perc: c.perc === undefined ? 0.85 : c.perc, tique: c.tique });
    const cont = el('div', { class: 'au-cont' }); s.pauta.el.parentNode.append(cont); s.limpezas.push(() => cont.remove());
    let ult = -2, ultAc = null, confia = true, medido = false, parou = false; const eco = [], lat0 = S.latencia(); let lat = lat0;
    const juizes = mel ? itens.map((n) => ({ n, j: null })) : [];
    let bl = -1; const largo = 0.17;
    s.ouvir((q) => {
      const ts = q.t - lat, pos = at.parado ? at.preso : (ts - at.t0) / at.bt;
      if (!medido) { if (pos > -2 && pos < -0.25) eco.push(q.rms); if (pos > -0.2) { medido = true; lat = S.latencia(); if (s.nivel && eco.length > 8) { eco.sort((a, b) => a - b); confia = eco[eco.length >> 1] < s.nivel * 0.6; } } }
      if (mel) {
        for (const x of juizes) { const tn = at.t0 + x.n.t * at.bt, xa = tn - 0.2, xz = tn + Math.min(0.34, x.n.dur * at.bt * 0.5 + 0.12); if (x.fim) continue; if (ts < xa) break; if (ts > xz + 0.17) { x.fim = 1; if (!x.n.est) x.n.est = confia ? 'perdida' : null; continue; } if (!x.j) { x.j = new X.JuizNota(); x.j.afin = s.jn.afin; x.j.ultima = null; x.j.reiniciar(x.n.midi, xa + lat); } const v = x.j.ouvir(q); if (v && v.ok) { x.fim = 1; x.n.est = 'certa'; s.pauta.acertou(x.n); s.braco.vibrar(x.n.corda); } }
      } else {
        const i = itens.findIndex((k) => pos >= k.t - 0.3 && pos < k.t + k.dur - 0.3);
        if (i !== bl) { if (bl >= 0 && !itens[bl].est) marca(itens[bl], confia ? 'perdida' : null); bl = i; if (i >= 0) s.ja.reiniciar(itens[i].id, c.outros, seq.capo || 0, q.t - 0.12); }
        if (i >= 0 && (!itens[i].est || at.parado)) { const v = s.ja.ouvir(q); if (v && v.ok) { marca(itens[i], 'certa'); if (at.parado) { at.retomar(); s.retorno('Isso!', 'sim'); } s.pauta.brilhar(s.pauta.xT(), 50, s.pauta.c.ok); } } else if (i < 0 && bl < 0) s.ja.ouvir(q);
        if (q.ataque) { const pa = (q.ataque.t - lat - at.t0) / at.bt; let m = null, d = largo / at.bt; bat.forEach((b) => { if (!b.est && Math.abs(b.t - pa) < d) { d = Math.abs(b.t - pa); m = b; } }); if (m) { m.est = 'certa'; m.erro = (pa - m.t) * at.bt; } }
        bat.forEach((b) => { if (!b.est && pos > b.t + (largo + 0.12) / at.bt) b.est = confia ? 'perdida' : 'neutra'; });
      }
    });
    s.botoes([{ texto: 'Parar', icone: 'parar', acao: () => { parou = true; } }, c.esperar ? { texto: 'Toquei certo', icone: 'check', acao: () => { const k = seq.acordes.findIndex((a) => at.pos() >= a.t && at.pos() < a.t + a.dur); if (k >= 0 && !seq.acordes[k].est) { discordar(nomeAc(seq.acordes[k].id)); seq.acordes[k].est = 'certa'; } if (at.parado) at.retomar(); } } : null, c.maisDevagar ? { texto: 'Mais devagar', icone: 'lento', acao: () => { parou = 'devagar'; } } : null]);
    await s.seguir(new Promise((ok) => {
      const t = s.quadro(() => {
        const pos = at.pos(), an = seq.anacruse || 0; const falta = (an - pos);
        if (c.esperar && !at.parado && !mel) { const k = seq.acordes.findIndex((a) => pos >= a.t && pos < a.t + a.dur); if (k >= 0 && !seq.acordes[k].est && pos > seq.acordes[k].t + Math.min(0.9, seq.acordes[k].dur * 0.6)) { at.pausar(); seq.acordes[k].esperou = true; s.retorno(`A música espera. Toque ${nomeAc(seq.acordes[k].id)}.`, 'dica'); } }
        if (seq.livre) { if (at.conta) cont.textContent = at.conta(); } else if (pos < 0) { const n = Math.floor(at.cont - an + pos) / (seq.pulso || 1); const k = Math.floor(n) % (seq.comp / (seq.pulso || 1)) + 1; cont.textContent = pos > -(at.cont - an) - 0.01 && falta > 0 ? String(Math.max(1, k)) : ''; } else if (cont.textContent) cont.textContent = '';
        let i = -1; const lista = mel ? itens : seq.acordes; lista.forEach((n, k) => { if (n.t <= pos + 0.04) i = k; }); const z = Math.max(0, i);
        if (z !== ult) { ult = z; if (mel) { const nx = lista[z]; mostrarMao(s, nx); } else { const id = lista[z].id; if (id !== ultAc) { ultAc = id; s.braco.acorde(id); } const px = lista[z + 1]; if (s.prox) s.prox.textContent = px ? nomeAc(px.id) : 'fim'; } }
        if (mel && lista[z + 1] && lista[z + 1].t - pos < 0.35 && i >= 0) { const nx = lista[z + 1]; if (s._pv !== nx) { s._pv = nx; mostrarMao(s, nx); } }
        if (!mel) { const px = lista[z + 1]; s.braco.proximo(px && px.t - pos < 2 ? px.id : null); }
        s.pauta.desenhar(pos, { atual: mel ? i : bat.findIndex((b) => Math.abs(b.t - pos) < 0.12) });
        if (pos > seq.total + 0.5 || parou) { t(); ok(); }
      });
    }));
    at.parar(); s.limpar(); if (parou === true) return null;
    const cN = itens.filter((n) => n.est === 'certa').length, cB = bat.filter((b) => b.est === 'certa').length;
    const pi = itens.length ? cN / itens.length : 1, pb = bat.length ? cB / bat.length : 1, simples = !c.ritmo || c.ritmo === 'r1';
    return { devagar: parou === 'devagar', pct: mel || simples ? pi : itens.length ? 0.65 * pi + 0.35 * pb : pb, certas: mel || itens.length ? cN : cB, total: mel || itens.length ? itens.length : bat.length, batidas: bat.length && !simples ? [cB, bat.length] : null, confia };
  }

  function placar(r, oque) { const p = Math.round(r.pct * 100); return el('div', { class: 'au-placar' }, r.confia ? [el('div', { class: 'au-anel', style: { '--p': p } }, el('b', null, r.certas), el('span', null, 'de ' + r.total)), el('p', null, oque)] : [el('div', { class: 'au-anel livre', style: { '--p': 100 } }, icone('musica')), el('p', null, 'O som da banda estava mais forte que o seu violão, então não dei nota. Chegue o celular mais perto de você, ou use fone.')]); }

  // com a banda, do devagar ao normal; o app decide quando acelerar
  async function rampa(s, seq, m, c) {
    const alvo = m.bpm * (c.vel || 1); let v = c.inicio || 0.65, tent = 0, ultimo = null;
    for (let volta = 0; volta < 7; volta++) {
      s.cena({ titulo: v < 0.99 ? 'Com a banda, devagar' : 'No tempo da música', texto: `${m.titulo} · ${Math.round(v * 100)}% da velocidade`, pauta: true, braco: true });
      if (c.modo === 'acordes') { s.prox = el('b'); s.sub.append(' · depois: ', s.prox); }
      s.pauta.definir(Object.assign({ tipo: c.modo }, seq)); s.pauta.desenhar(-3, {});
      const r = await comBanda(s, seq, { bpm: alvo * v, modo: c.modo, ritmo: c.ritmo, guia: c.modo === 'melodia' && v < 0.8 ? 0.25 : 0, outros: c.outros, maisDevagar: v > 0.5 });
      if (r === null) { const e = await s.escolher([{ texto: 'Pular', v: 'pular' }, { texto: 'Recomeçar', forte: true, v: 'de novo' }]); if (e === 'pular') return ultimo; continue; }
      if (r.devagar) { v = Math.max(0.5, v - 0.12); continue; }
      ultimo = r; const passou = !r.confia || r.pct >= 0.72, fim = v >= 0.99; tent = passou ? 0 : tent + 1;
      const oque = c.modo === 'melodia' ? 'notas no lugar' : 'acordes certos' + (r.batidas ? ` · ${r.batidas[0]} de ${r.batidas[1]} batidas` : '');
      s.cena({ titulo: passou ? (fim ? 'Você tocou no tempo!' : 'Boa! Um pouco mais rápido') : r.pct > 0.45 ? 'Quase' : 'Vamos com calma', texto: passou ? '' : 'A velocidade certa é a que você consegue tocar.', meio: placar(r, oque) });
      if (passou && fim) { await s.escolher([{ texto: 'De novo', icone: 'repetir', v: 0 }, { texto: 'Continuar', forte: true, v: 1 }], 5).then((x) => { if (!x) volta--, tent = -1; else tent = 99; }); if (tent === 99) return r; continue; }
      const e = await s.escolher(passou ? [{ texto: 'Repetir', icone: 'repetir', v: 'rep' }, { texto: 'Continuar', forte: true, v: 'ir' }] : [{ texto: 'Seguir assim mesmo', v: 'fim' }, { texto: 'De novo', icone: 'repetir', forte: true, v: 'rep' }], 5);
      if (e === 'fim') return r; if (e === 'ir') v = v < 0.8 ? 0.82 : 1; else if (!passou && r.pct < 0.45) v = Math.max(0.5, v - 0.1);
      if (tent >= 3) return r;
    }
    return ultimo;
  }

  const passoJunto = (s, p) => rampa(s, seqMelodia(p), M.MUSICAS[p.musica], { modo: 'melodia', vel: p.vel });
  function seqAcordes(p) { const q = M.acompanhar(p.musica, p.partes, p.trocar); q.batidas = batidasDe(q, p.ritmo); return q; }
  async function passoAcordes(s, p) {
    const m = M.MUSICAS[p.musica], seq = seqAcordes(p);
    if (!s.jaOuviu || s.jaOuviu !== p.musica + p.ritmo) {
      s.jaOuviu = p.musica + p.ritmo; s.cena({ titulo: 'Escute como fica', texto: `${m.titulo} · ${A.RITMOS[p.ritmo].nome}`, pauta: true, braco: true }); s.pauta.definir(Object.assign({ tipo: 'acordes' }, seq));
      const lim = Math.min(seq.total, (seq.anacruse || 0) + seq.comp * 8); const ac = (t) => (seq.acordes.find((a) => t >= a.t - 0.01 && t < a.t + a.dur - 0.01) || {}).id;
      const at = S.tocar({ bpm: m.bpm * 0.9, comp: seq.comp, pulso: seq.pulso, total: lim, anacruse: seq.anacruse, acordes: seq.acordes.filter((a) => a.t < lim), solo: seq.solo.filter((n) => n.t < lim), batidas: seq.batidas.filter((b) => !b.vazia && b.t < lim).map((b) => ({ t: b.t, dir: b.dir, id: ac(b.t) })), baixo: 0.6, perc: 0.7, contagem: false });
      let u = null, sair; s.botoes([{ texto: 'Já ouvi, minha vez', icone: 'seta', forte: true, acao: () => sair() }]);
      await s.seguir(new Promise((ok) => { sair = ok; s.quadro(() => { const pos = at.pos(), id = ac(Math.max(seq.acordes[0].t, pos)); if (id && id !== u) { u = id; s.braco.acorde(id); } s.pauta.desenhar(pos, { atual: seq.batidas.filter((b) => !b.vazia).findIndex((b) => Math.abs(b.t - pos) < 0.12) }); if (pos > lim + 0.3) ok(); }); })); at.parar();
    }
    return rampa(s, seq, m, { modo: 'acordes', ritmo: p.ritmo, vel: p.vel, outros: s.conhecidos, inicio: p.ritmo === 'r1' ? 0.8 : 0.65 });
  }

  // monta o acorde: corda por corda (o app ouve cada uma) e depois todas juntas
  async function passoAcorde(s, p) {
    const ac = T.ACORDES[p.id], cs = ac.casas.map((c, i) => ({ corda: 6 - i, casa: c, midi: T.CORDAS_SOLTAS[i] + c, dedo: ac.dedos[i] })).filter((x) => x.casa >= 0); let pular = false;
    const bts = (extra) => s.botoes([{ texto: 'Ouvir', icone: 'som', acao: () => S.acorde(p.id, S.agora() + 0.02, 0.5, S.mestre) }, extra, { texto: 'Pular', icone: 'seta', acao: () => { pular = true; if (s.aceitar) { const a = s.aceitar; s.aceitar = null; a(); } } }]);
    s.cena({ titulo: 'Acorde ' + ac.nome, texto: ac.dica, braco: true, meio: el('div', { class: 'au-grande acorde' }, ac.nome) }); s.braco.acorde(p.id); S.acorde(p.id, S.agora() + 0.3, 0.55, S.mestre);
    await s.escolher([{ texto: 'Ouvir de novo', icone: 'som', v: 0 }, { texto: 'Montei', forte: true, v: 1 }]).then(async (v) => { while (!v) { S.acorde(p.id, S.agora() + 0.02, 0.55, S.mestre); v = await s.escolher([{ texto: 'Ouvir de novo', icone: 'som', v: 0 }, { texto: 'Montei', forte: true, v: 1 }]); } });
    s.dizer('Corda por corda', 'Segure o acorde e toque só a corda acesa. Assim descobrimos se alguma está abafada.'); bts(btToquei(s)); let desde = S.agora() + 0.1;
    for (const n of cs) {
      if (pular) return; s.braco.acorde(p.id, n.corda); cs.forEach((x) => { if (x.ok) s.braco.estadoCorda(x.corda, 'boa'); }); s.retorno(`${n.corda}ª corda`, '');
      // ataque sem altura definida = corda abafada
      let pico = 0, tA = -9, base = 0, rA = 0; const tira = s.ouvir((q) => { if (q.firme) { tA = q.firme.t; pico = q.rms; base = rA; } rA = Math.min(q.rms, rA * 1.2 + 1e-7); const id = q.t - tA; if (id < 0.1) pico = Math.max(pico, q.rms); else if (id > 0.26 && tA > 0) { const morreu = q.rms < pico * 0.16 && q.conf < 0.6 && pico > base * 4; tA = -9; if (morreu) s.retorno(`A ${n.corda}ª está abafada. ${n.casa ? 'Aperte mais perto do traste.' : 'Algum dedo está encostando nela: curve mais os dedos.'}`, 'nao'); } });
      const r = await esperarNota(s, n, { desde }); tira(); if (pular) return; desde = r.t; n.ok = true; s.braco.estadoCorda(n.corda, 'boa'); s.braco.vibrar(n.corda);
    }
    s.dizer('Agora todas juntas', 'Uma batida para baixo, de leve, deixando soar.'); s.braco.acorde(p.id); s.retorno('Limpo!', 'sim');
    for (let k = 0; k < 3; k++) { const r = await esperarAcorde(s, p.id, s.conhecidos.concat(p.id), () => pular, bts); if (pular || !r) return; s.braco.certo(); if (k < 2) { s.dizer(k ? 'Só mais uma' : 'De novo, do zero', 'Tire a mão, balance e monte outra vez.'); s.retorno('Isso!', 'sim'); } }
    s.retorno('Acorde pronto!', 'sim'); await s.seguir(espera(1000));
  }
  function esperarAcorde(s, id, outros, saiu, bts) {
    return s.seguir(new Promise((ok) => {
      const t0 = S.agora(); let n = 0, som = 0; s.ja.reiniciar(id, outros, 0, t0 + 0.15);
      const fim = (r) => { tirar(); clearInterval(rel); s.aceitar = null; ok(r); }; s.aceitar = () => { if (!saiu()) discordar(nomeAc(id)); fim({ seg: S.agora() - t0, t: S.agora() }); }; if (bts) bts(btToquei(s));
      const tirar = s.ouvir((q) => { if (q.temSom) som++; const v = s.ja.ouvir(q); if (!v) return; if (v.ok) { s.subiuNivel(q); fim({ seg: v.t - t0, t: q.t }); } else { n++; s.retorno(v.ouvido && v.ouvido !== id ? `Soou mais como ${nomeAc(v.ouvido)}. Confira os dedos.` : 'Não ficou claro. Toque todas as cordas marcadas e deixe soar.', 'nao'); } });
      const rel = setInterval(() => { if (S.agora() - t0 > 8 && som < 6) s.retorno('Não estou ouvindo o violão. Chegue o celular mais perto.', 'dica'); else if (n >= 3) s.retorno('Se soou certo para você, toque em "Toquei certo" e seguimos.', 'dica'); }, 1000); s.limpezas.push(() => clearInterval(rel));
    }));
  }

  // vai e volta entre dois acordes, medindo o tempo de cada troca
  async function passoTroca(s, p) {
    const total = 10, tempos = []; let pular = false; const graf = el('div', { class: 'au-graf' }), par = el('div', { class: 'au-par' });
    s.cena({ titulo: 'Vai e volta', texto: A.dica(p.a, p.b), braco: true, meio: el('div', null, par, graf) });
    const bts = (x) => s.botoes([x, { texto: 'Pular', icone: 'seta', acao: () => { pular = true; if (s.aceitar) { const a = s.aceitar; s.aceitar = null; a(); } } }]);
    const mostra = (id) => { par.replaceChildren(...[p.a, p.b].map((k) => el('b', { class: k === id ? 'on' : '' }, nomeAc(k)))); s.braco.acorde(id); };
    // mostra o caminho dos dedos algumas vezes
    s.dizer('Olhe o caminho dos dedos'); for (let k = 0; k < 4; k++) { mostra(k % 2 ? p.b : p.a); S.acorde(k % 2 ? p.b : p.a, S.agora() + 0.05, 0.4, S.mestre, { dur: 1 }); await s.seguir(espera(k ? 1150 : 1300)); }
    s.dizer('Sua vez, sem relógio'); s.retorno('Uma batida em cada acorde. Certo vale mais que rápido.', '');
    for (let k = 0; k <= total && !pular; k++) {
      const id = k % 2 ? p.b : p.a; mostra(id); const r = await esperarAcorde(s, id, [p.a, p.b], () => pular, bts); if (pular) return; s.braco.certo();
      if (k) { tempos.push(r.seg); E.registrarTroca(p.a, p.b, r.seg); const mx = Math.max(3, ...tempos); graf.replaceChildren(...tempos.map((t) => el('i', { style: { height: Math.max(8, 100 * t / mx) + '%' }, class: t <= Math.min(...tempos) + 1e-9 ? 'melhor' : '' }))); s.retorno(`Troca ${k} de ${total}: ${r.seg.toFixed(1).replace('.', ',')} s`, 'sim'); }
    }
    const a = tempos.slice(0, 3).reduce((x, y) => x + y, 0) / 3, b = tempos.slice(-3).reduce((x, y) => x + y, 0) / 3, f = (x) => x.toFixed(1).replace('.', ',');
    s.dizer(b < a - 0.15 ? 'Olha a diferença' : 'Troca treinada', b < a - 0.15 ? `Você começou em ${f(a)} segundos por troca e terminou em ${f(b)}.` : `Média de ${f(b)} segundos por troca. Ela cai sozinha com os dias.`); await s.escolher([{ texto: 'Continuar', forte: true, v: 1 }], 5);
  }

  // só a mão direita, com as cordas abafadas
  async function passoRitmo(s, p) {
    const comp = 4, seq = { comp, total: comp * 4, anacruse: 0, acordes: [], pulso: 1 }; seq.batidas = batidasDe(seq, p.ritmo); const r0 = A.RITMOS[p.ritmo];
    s.cena({ titulo: 'Escute a batida', texto: r0.nome, pauta: true, meio: el('p', { class: 'au-lembre' }, 'Deite a mão esquerda sobre as cordas, sem apertar. O som sai seco, sem nota.') }); s.pauta.definir(Object.assign({ tipo: 'acordes' }, seq, { total: comp * 2 }));
    const at = S.tocar({ bpm: p.bpm, comp, total: comp * 2, acordes: [], batidas: seq.batidas.filter((b) => !b.vazia && b.t < comp * 2), tique: true, contagem: false }); let sair; s.botoes([{ texto: 'Já ouvi, minha vez', icone: 'seta', forte: true, acao: () => sair() }]);
    await s.seguir(new Promise((ok) => { sair = ok; s.quadro(() => { const pos = at.pos(); s.pauta.desenhar(pos, { atual: seq.batidas.filter((b) => !b.vazia).findIndex((b) => Math.abs(b.t - pos) < 0.12) }); if (pos > comp * 2 + 0.2) ok(); }); })); at.parar();
    let bpm = p.bpm;
    for (let k = 0; k < 4; k++) {
      s.cena({ titulo: 'Agora você', texto: `${r0.nome} · ${Math.round(bpm)} batidas por minuto`, pauta: true, meio: el('p', { class: 'au-lembre' }, 'Cordas abafadas. A mão nunca para de balançar.') }); s.braco = { acorde() {}, proximo() {}, vibrar() {}, nota() {} }; s.pauta.definir(Object.assign({ tipo: 'acordes' }, seq));
      const semAc = Object.assign({}, seq, { acordes: [] }); const r = await soRitmo(s, semAc, bpm); if (!r) { const e = await s.escolher([{ texto: 'Pular', v: 1 }, { texto: 'Recomeçar', forte: true, v: 0 }]); if (e) return; k--; continue; }
      const ok = r.pct >= 0.7; const adi = r.media < -0.045 ? 'Você está chegando um pouco antes. Respire com o tique.' : r.media > 0.045 ? 'Você está chegando um pouco depois. Deixe a mão cair junto com o tique.' : '';
      s.cena({ titulo: ok ? 'No tempo!' : 'Mais uma', texto: adi || (ok ? '' : 'Vou diminuir um pouco. Conte em voz alta: 1 e 2 e 3 e 4 e.'), meio: placar({ pct: r.pct, certas: r.certas, total: r.total, confia: true }, 'batidas no tempo') });
      const e = await s.escolher(ok ? [{ texto: 'Repetir', icone: 'repetir', v: 'rep' }, { texto: 'Continuar', forte: true, v: 'ir' }] : [{ texto: 'Seguir assim mesmo', v: 'ir' }, { texto: 'De novo', icone: 'repetir', forte: true, v: 'rep' }], 5); if (e === 'ir') return; if (!ok) bpm = Math.max(42, bpm - 6);
    }
  }
  async function soRitmo(s, seq, bpm) {
    const bat = seq.batidas.filter((b) => !b.vazia); bat.forEach((b) => { b.est = null; }); const at = S.tocar({ bpm, comp: seq.comp, total: seq.total, acordes: [], tique: true }); const lat = S.latencia(); let parou = false; const difs = [];
    const cont = el('div', { class: 'au-cont' }); s.pauta.el.parentNode.append(cont); s.botoes([{ texto: 'Parar', icone: 'parar', acao: () => { parou = true; } }]);
    s.ouvir((q) => { const pos = (q.t - lat - at.t0) / at.bt; if (q.ataque) { const pa = (q.ataque.t - lat - at.t0) / at.bt; let m = null, d = 0.19 / at.bt; bat.forEach((b) => { if (!b.est && Math.abs(b.t - pa) < d) { d = Math.abs(b.t - pa); m = b; } }); if (m) { m.est = 'certa'; difs.push((pa - m.t) * at.bt); s.pauta.brilhar(s.pauta.xT(), s.pauta.H * 0.46, s.pauta.c.ok); } } bat.forEach((b) => { if (!b.est && pos > b.t + 0.32 / at.bt) b.est = 'perdida'; }); });
    await s.seguir(new Promise((ok) => { const t = s.quadro(() => { const pos = at.pos(); cont.textContent = pos < 0 && pos > -at.cont ? String(Math.floor(at.cont + pos) % seq.comp + 1) : ''; s.pauta.desenhar(pos, { atual: bat.findIndex((b) => Math.abs(b.t - pos) < 0.12) }); if (pos > seq.total + 0.4 || parou) { t(); ok(); } }); }));
    at.parar(); cont.remove(); s.limpar(); if (parou) return null; const c = bat.filter((b) => b.est === 'certa').length; difs.sort((a, b) => a - b); return { pct: c / bat.length, certas: c, total: bat.length, media: difs.length ? difs[difs.length >> 1] : 0 };
  }

  // apresentação: do começo ao fim, gravada
  async function passoShow(s, p) {
    const m = M.MUSICAS[p.musica], comAc = !!p.ritmo; const seq = comAc ? seqAcordes(p) : seqMelodia(p);
    s.cena({ titulo: m.titulo, texto: 'Do começo ao fim, com a banda. Eu gravo para você ouvir depois e mostrar para alguém.', meio: el('div', { class: 'au-capa' }, el('b', null, m.titulo), el('span', null, m.autor), comAc ? el('span', null, 'Você: ' + [...new Set(seq.acordes.map((a) => nomeAc(a.id)))].join(', ')) : null) });
    const e = await s.escolher([{ texto: 'Agora não', v: 0 }, { texto: 'Começar', icone: 'play', forte: true, v: 1 }]); if (!e) return { estrelas: 1 };
    for (;;) {
      s.cena({ titulo: 'Sua apresentação', texto: m.titulo, pauta: true, braco: true }); if (comAc) { s.prox = el('b'); s.sub.append(' · depois: ', s.prox); } s.pauta.definir(Object.assign({ tipo: comAc ? 'acordes' : 'melodia' }, seq));
      const g = gravador(); const r = await comBanda(s, seq, { bpm: m.bpm * (p.vel || 1), modo: comAc ? 'acordes' : 'melodia', ritmo: p.ritmo, outros: s.conhecidos, maisDevagar: false }); const blob = await s.seguir(g.parar());
      if (!r) { const v = await s.escolher([{ texto: 'Encerrar', v: 0 }, { texto: 'Recomeçar', forte: true, v: 1 }]); if (!v) return { estrelas: 1 }; continue; }
      const f = await final(s, m.titulo, r, blob, comAc ? 'acordes' : 'notas'); if (f) return f;
    }
  }
  // resultado da apresentação; devolve null para tocar de novo
  async function final(s, titulo, r, blob, oque) {
    const n = !r.confia ? 2 : r.pct >= 0.85 ? 3 : r.pct >= 0.62 ? 2 : 1; S.aplauso(); window.Confete(n);
    let url = null; if (blob) { url = URL.createObjectURL(blob); }
    s.cena({ titulo: n === 3 ? 'Que apresentação!' : n === 2 ? 'Você tocou ' + titulo : 'Você foi até o fim', texto: r.confia ? `${r.certas} de ${r.total} ${oque} (${Math.round(r.pct * 100)}%)` : 'Tocou do começo ao fim.', meio: el('div', { class: 'au-final' }, estrelas(n), url ? el('div', { class: 'au-gravacao' }, el('span', null, 'Sua gravação'), el('audio', { controls: true, src: url })) : null) });
    if (url) s.limpezas.push(() => URL.revokeObjectURL(url));
    for (let pode = blob && navigator.canShare; ; pode = false) {
      const v = await s.escolher([pode ? { texto: 'Mostrar para alguém', icone: 'enviar', v: 'env' } : null, { texto: 'Tocar de novo', icone: 'repetir', v: 'rep' }, { texto: 'Concluir', forte: true, v: 'ok' }].filter(Boolean));
      if (v === 'ok') return { estrelas: n }; if (v === 'rep') return null;
      try { await navigator.share({ files: [new File([blob], titulo.replace(/[^\wÀ-ú]+/g, '-') + (blob.type.includes('mp4') ? '.m4a' : '.webm'), { type: blob.type })], title: titulo }); } catch (x) { if (x.name !== 'AbortError') aviso('Este navegador não deixou compartilhar o áudio.'); }
    }
  }
  function gravador() { let mr = null; const ps = []; try { if (S.stream && window.MediaRecorder) { mr = new MediaRecorder(S.stream); mr.ondataavailable = (e) => { if (e.data.size) ps.push(e.data); }; mr.start(); } } catch (e) { mr = null; } return { parar: () => new Promise((ok) => { if (!mr || mr.state === 'inactive') { ok(null); return; } mr.onstop = () => ok(ps.length ? new Blob(ps, { type: mr.mimeType || ps[0].type }) : null); mr.stop(); setTimeout(() => ok(ps.length ? new Blob(ps, { type: ps[0].type }) : null), 1500); }) }; }

  // ---------- afinador ----------
  async function passoAfinar(s, livre) {
    const ok = Array(6).fill(false), chips = el('div', { class: 'af-chips' }), agulha = el('i'), nm = el('div', { class: 'au-grande' }, '–');
    const pintar = (at) => chips.replaceChildren(...[6, 5, 4, 3, 2, 1].map((c) => el('span', { class: (ok[6 - c] ? 'ok ' : '') + (at === 6 - c ? 'at' : '') }, el('b', null, c + 'ª'), M.solfejoMidi(T.CORDAS_SOLTAS[6 - c]))));
    s.cena({ titulo: 'Afinar', texto: 'Toque uma corda por vez, da mais grossa para a mais fina, e deixe soar.', meio: el('div', { class: 'af' }, nm, el('div', { class: 'af-escala' }, agulha), chips) }); pintar(-1);
    let hist = [], fixo = 0, corda = -1, quieto = S.agora(), feito; const fim = new Promise((r) => { feito = r; });
    s.botoes([{ texto: livre ? 'Fechar' : 'Já está afinado', acao: () => feito(false), forte: livre }]);
    s.ouvir((q) => {
      if (!q.temSom || q.conf < 0.8) { if (S.agora() - quieto > 8 && !ok.some(Boolean)) s.retorno(S.stream && S.stream.getAudioTracks()[0] && /bluetooth|airpods|headset|buds/i.test(S.stream.getAudioTracks()[0].label) ? 'O iPhone está usando o microfone do fone sem fio, longe do violão. Desligue o Bluetooth.' : 'Não estou ouvindo. Chegue o celular a uns 40 cm do violão.', 'dica'); return; }
      quieto = S.agora(); if (q.ataque) hist = []; const m = T.midiDeFreq(q.f0); hist.push(m); if (hist.length > 9) hist.shift(); const v = [...hist].sort((a, b) => a - b)[hist.length >> 1];
      let i = 0; T.CORDAS_SOLTAS.forEach((x, k) => { if (Math.abs(x - v) < Math.abs(T.CORDAS_SOLTAS[i] - v)) i = k; }); const c = (v - T.CORDAS_SOLTAS[i]) * 100; if (Math.abs(c) > 260) return;
      if (i !== corda) { corda = i; fixo = 0; } nm.textContent = `${6 - i}ª corda`; agulha.style.transform = `translateX(${Math.max(-50, Math.min(50, c)) * 2.4}px)`; agulha.className = Math.abs(c) < 9 ? 'ok' : '';
      if (Math.abs(c) < 9) { s.retorno('Afinada', 'sim'); if (++fixo > 14 && !ok[i]) { ok[i] = true; s.subiuNivel(q); if (ok.every(Boolean)) { E.d.afinadoEm = Date.now(); E.salvar(); setTimeout(() => feito(true), 700); } } } else { fixo = 0; s.retorno(c < 0 ? 'Grave demais: aperte a tarraxa' : 'Aguda demais: afrouxe a tarraxa', 'nao'); } pintar(i);
    });
    const r = await s.seguir(fim); if (r) { s.dizer('Afinado', 'As seis cordas estão no lugar.'); await s.seguir(espera(900)); } else { E.d.afinadoEm = Date.now(); E.salvar(); }
  }

  // ---------- conduzir ----------
  const PASSOS = { fala: passoFala, notas: passoNotas, frase: passoFrase, junto: passoJunto, acorde: passoAcorde, troca: passoTroca, ritmo: passoRitmo, acordes: passoAcordes, show: passoShow };

  async function abrir(titulo, fn) {
    const s = new Sessao(titulo); s.cena({ titulo: 'Preparando o som...', texto: 'Se o iPhone pedir, permita o microfone.' });
    try { await S.abrirMic(); } catch (e) {
      s.cena({ titulo: 'Preciso do microfone', texto: e.message, meio: el('div', { class: 'au-ajuda' }, el('p', null, 'No iPhone: toque em "aA" ou no ícone ao lado do endereço, escolha Ajustes do Site e deixe o Microfone em Permitir. Depois abra a aula de novo.')) });
      s.botoes([{ texto: 'Voltar', forte: true, acao: () => s.sair() }]); return;
    }
    if (!S._can || S._can.ganhoDb < 8) { S.abertura(); s.cena({ titulo, texto: 'Aprendendo o som da sua sala...' }); s.corpo.classList.add('entrada'); try { await s.seguir(espera(2500)); } catch (e) { return; } s.corpo.classList.remove('entrada'); }
    try { await fn(s); } catch (e) { if (e !== FIM) { console.error(e); aviso('Algo deu errado nesta aula: ' + (e.message || e)); } } if (s.vivo) s.sair();
  }

  function fazerAula(id) {
    const minha = window.Minhas && window.Minhas.aula(id), aula = minha || A.AULAS.find((a) => a.id === id); return abrir(aula.titulo, async (s) => {
      s.conhecidos = minha ? minha.acordes : E.acordesAte(id); const ps = aula.passos, n0 = Math.min(E.aula(id).passo || 0, ps.length - 1); let estr = 1;
      if (Date.now() - E.d.afinadoEm > 3 * 36e5) { s.progresso(0, ps.length); await passoAfinar(s); }
      const rev = n0 === 0 && !minha ? E.paraRevisar(id) : null;
      if (rev) { const u = rev.passos[rev.passos.length - 1], m = M.MUSICAS[u.musica]; s.progresso(-1, ps.length); s.cena({ titulo: 'Aquecimento', texto: `Uma vez ${m.titulo}, que você já sabe. Relembrar ajuda a fixar.`, meio: el('div', { class: 'au-capa' }, el('b', null, m.titulo), el('span', null, m.autor)) }); if (await s.escolher([{ texto: 'Pular', v: 0 }, { texto: 'Aquecer', icone: 'play', forte: true, v: 1 }])) { const ac = !!u.ritmo, q = ac ? seqAcordes(u) : seqMelodia(u); s.cena({ titulo: 'Aquecimento', texto: m.titulo, pauta: true, braco: true }); if (ac) { s.prox = el('b'); s.sub.append(' · depois: ', s.prox); } s.pauta.definir(Object.assign({ tipo: ac ? 'acordes' : 'melodia' }, q)); await comBanda(s, q, { bpm: m.bpm * 0.85, modo: ac ? 'acordes' : 'melodia', ritmo: u.ritmo, outros: s.conhecidos }); } }
      for (let i = n0; i < ps.length; i++) { s.progresso(i, ps.length); E.guardarPasso(id, i); s._pv = null; const r = await PASSOS[ps[i].t](s, ps[i]); if (r && r.estrelas) estr = r.estrelas; }
      E.concluir(id, estr); s.progresso(ps.length, ps.length); const prox = minha ? window.Minhas.proxima(id) : E.proxima();
      s.cena({ titulo: 'Aula concluída', texto: aula.titulo, meio: el('div', { class: 'au-final' }, estrelas(estr), prox ? el('div', { class: 'au-capa' }, el('span', null, 'Próxima aula'), el('b', null, prox.titulo), el('span', null, prox.resumo)) : el('div', { class: 'au-capa' }, el('b', null, 'Você terminou o caminho!'), el('span', null, 'Agora é com as suas músicas.'))) });
      const v = await s.escolher([{ texto: 'Por hoje chega', v: 0 }, prox ? { texto: 'Próxima aula', forte: true, v: 1 } : null].filter(Boolean)); s.sair(); if (v) fazerAula(prox.id);
    });
  }
  const afinar = () => abrir('Afinador', (s) => passoAfinar(s, true));
  // tocar uma música do curso quando quiser
  const tocarMusica = (id, modo) => abrir(M.MUSICAS[id].titulo, async (s) => {
    s.conhecidos = ['G', 'D', 'C', 'Em', 'Am', 'E', 'A', 'Dm', 'Fmaj7']; let u = null; for (const a of A.AULAS) for (const p of a.passos) if (p.t === 'show' && p.musica === id && !!p.ritmo === (modo === 'acordes')) u = p; if (modo === 'acordes') await passoAcordes(s, u); await passoShow(s, u);
  });
  const treinarTroca = (a, b) => abrir('Troca', (s) => { s.conhecidos = [a, b]; return passoTroca(s, { a, b }); });

  window.Aula = { PASSOS, FIM, final, rampa, placar, gravador, esperarAcorde, esperarNota, btToquei, fazerAula, afinar, tocarMusica, treinarTroca, abrir, dedilhar, batidasDe, comBanda, semPressa, Sessao, placar, nomeAc, _int: { explicar, trechoDificil } };
})();
