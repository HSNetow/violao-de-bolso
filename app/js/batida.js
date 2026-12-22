/* A mão direita: ensina a batida em pedaços, com a mão na tela, sem relógio primeiro.
 *
 * 1. olhar        a mão balança e conta "1 e 2 e"
 * 2. no seu tempo o app espera cada batida e descobre a sua velocidade
 * 3. com o pulso  um laço que acelera quando você acerta e freia quando você erra
 * 4. o pedaço     se a mesma batida falha, só aquela metade volta, devagar
 */
(function (raiz) {
  'use strict';
  const nomeSlot = (k) => (k % 2 ? `a subida depois do ${(k >> 1) + 1}` : `a descida no ${(k >> 1) + 1}`);
  const mediana = (l) => { const o = [...l].sort((a, b) => a - b); return o.length ? o[o.length >> 1] : 0; };

  /* Decide o que fazer depois de cada volta. Não toca em tela nem em som, para poder ser testado sozinho. */
  class Ritmista {
    constructor(o) {
      this.de = o.de || 0; this.ate = o.ate || o.slots.length; this.alvo = o.alvo; this.piso = 40; this.bpm = Math.max(this.piso, Math.min(o.bpm, o.alvo));
      this.pedir = o.pedir || 3; this.max = o.max || 36; this.isolar = !!o.isolar; this.doApp = o.doApp || []; this.toques = []; for (let k = this.de; k < this.ate; k++) if (o.slots[k] !== '.') this.toques.push(k);
      this.n = 0; this.seq = 0; this.ruins = 0; this.mudas = 0; this.hist = []; this.provado = 0;
    }
    // uma perda solta num ritmo cheio pode ser falha da escuta, não do aluno
    get tolera() { return this.toques.length >= 5 ? 1 : 0; }
    // v: {erros: {slot: atraso em segundos}, ar: batidas onde a mão devia passar sem encostar}
    volta(v) {
      this.n++; this.hist.push(v); if (this.hist.length > 5) this.hist.shift();
      const faltou = this.toques.filter((k) => v.erros[k] === undefined), h4 = this.hist.slice(-4), base = { faltou, boa: false, acao: 'segue', frase: '' };
      // onde o app toca o baixo, um som sozinho não prova que o aluno tocou
      if (!v.ac && this.toques.every((k) => faltou.includes(k) || this.doApp.includes(k))) { this.seq = 0; if (++this.mudas >= 3) return Object.assign(base, { acao: 'surdo' }); return Object.assign(base, { frase: 'Não ouvi. Toque um pouco mais forte.' }); }
      this.mudas = 0;
      const falhas = (k) => h4.filter((x) => x.erros[k] === undefined).length, cronica = h4.length >= 3 ? this.toques.filter((k) => falhas(k) >= 3).sort((a, b) => falhas(b) - falhas(a))[0] : undefined;
      const boa = base.boa = faltou.length <= this.tolera && cronica === undefined;
      if (cronica !== undefined && this.isolar && falhas(cronica) === 4) return Object.assign(base, { acao: 'isolar', slot: cronica });
      if (boa) { this.seq++; this.ruins = 0; } else { this.seq = Math.max(0, this.seq - 1); this.ruins++; }
      if (this.seq >= this.pedir) {
        this.provado = Math.max(this.provado, this.bpm); if (this.bpm >= this.alvo - 0.5) return Object.assign(base, { acao: 'pronto' });
        this.bpm = Math.min(this.alvo, this.bpm + Math.max(4, Math.round(this.bpm * 0.1))); this.seq = 0; return Object.assign(base, { acao: 'acelera', frase: 'Muito bem. Acelerei um pouquinho.' });
      }
      if (this.n >= this.max) return Object.assign(base, { acao: 'cansou' });
      if (this.ruins >= 2 && this.bpm > this.piso) { this.bpm = Math.max(this.piso, this.bpm * 0.9); this.ruins = 0; this.seq = 0; return Object.assign(base, { acao: 'freia', frase: 'Diminuí um pouco. Siga a mão da tela.' }); }
      const at = h4.flatMap((x) => Object.values(x.erros)), m = at.length >= 6 ? mediana(at) : 0;
      if (cronica !== undefined) base.frase = `Não estou ouvindo ${nomeSlot(cronica)}. Toque essa um pouco mais forte.`;
      else if (h4.length >= 3 && h4.filter((x) => x.ar > 0).length >= 3) base.frase = 'Na seta tracejada a mão passa sem encostar nas cordas.';
      else if (!boa) base.frase = `Faltou ${nomeSlot(faltou[0])}.`;
      else if (m < -0.065) base.frase = 'Você está chegando um pouco antes. Espere o tique.'; else if (m > 0.065) base.frase = 'Você está chegando um pouco depois. Deixe a mão cair com o tique.';
      else base.frase = this.seq === 1 ? 'Isso!' : 'De novo, igualzinho.';
      return base;
    }
  }
  // velocidade em que o aluno tocou sem relógio. ts: [{k: posição em meios tempos, t: segundos}]
  function tempoProprio(ts) {
    const v = []; for (let i = 1; i < ts.length; i++) { const d = ts[i].k - ts[i - 1].k, s = ts[i].t - ts[i - 1].t; if (d > 0 && s < 2.6) v.push({ d, s }); }
    if (v.length < 3) return { bpm: 0, corrido: false }; const l = v.filter((x) => x.d === 2).map((x) => x.s), c = v.filter((x) => x.d === 1).map((x) => x.s);
    return { bpm: 30 / mediana(v.map((x) => x.s / x.d)), corrido: l.length > 1 && c.length > 1 && mediana(l) < mediana(c) * 1.35 };
  }
  // a qual batida pertence um toque. g: posição em meios tempos; meio: duração de meio tempo em segundos
  function casar(g, meio, slots, de, len, jaTem) {
    const jan = Math.min(0.17, meio * 0.42), k0 = Math.round(g), s = (k) => slots[de + ((k % len) + len) % len]; let m = null;
    for (let k = k0 - 1; k <= k0 + 1; k++) { const d = (g - k) * meio; if (k >= 0 && s(k) !== '.' && Math.abs(d) < jan && !jaTem(k) && (!m || Math.abs(d) < Math.abs(m.d))) m = { k, d }; }
    return m || (k0 >= 0 && s(k0) === '.' && k0 % 2 === 0 && Math.abs(g - k0) * meio < jan ? { k: k0, ar: true } : null);
  }
  const PARTES = { r4: [], sobe: [], dbc: [[0, 4]], pop: [[0, 4], [4, 8]] };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { Ritmista, tempoProprio, casar, PARTES, nomeSlot }; return; }

  // ==================== tela ====================
  const { el, icone, espera } = raiz.UI, S = raiz.Som, E = raiz.Estado, A = raiz.Aulas, L = raiz.Aula, T = raiz.Teoria;
  const NS = 'http://www.w3.org/2000/svg', Y0 = 50, DY = 20, MEIO = Y0 + DY * 2.5, AMP = 74;

  /* A mão, vista por quem toca: cordas grossas em cima, perto do rosto; finas embaixo, perto do chão. */
  class Mao {
    constructor() {
      const d = document.createElement('div'), dedo = (c, w, k) => `<path d="${c}" stroke-width="${w + 5}" class="m-borda"/><path d="${c}" stroke-width="${w}" class="${k || 'm-pele'}"/>`;
      d.innerHTML = `<svg viewBox="0 0 340 200" class="bat-mao" role="img" aria-label="A mão desce e sobe pelas cordas"><circle cx="150" cy="${MEIO}" r="88" class="m-aro"/><circle cx="150" cy="${MEIO}" r="78" class="m-furo"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="-400" x2="740" y1="${Y0 + i * DY}" y2="${Y0 + i * DY}" stroke-width="${(4.4 - i * 0.55).toFixed(2)}" class="m-corda"/>`).join('')}
        <text x="8" y="32" class="f-p">grossas</text><text x="8" y="178" class="f-p">finas, perto do chão</text>
        <g class="m-braco"><path d="M104 -8 L660 -303" stroke-width="53" class="m-borda"/><path d="M104 -8 L660 -303" stroke-width="47" class="m-pele"/>
          <g class="m-punho">${dedo('M96 34 Q84 51 72 49', 14)}${dedo('M94 22 Q76 40 60 36', 16)}${dedo('M90 8 Q68 26 47 21', 17)}<ellipse cx="98" cy="3" rx="33" ry="35" class="m-borda"/><ellipse cx="98" cy="3" rx="30.500" ry="32.500" class="m-pele"/>
          <path d="M-4 2 C4 -14 20 -23 36 -18 C42 -4 34 13 20 17 C10 17 1 10 -4 2Z" class="m-palheta"/>${dedo('M86 -6 Q58 10 32 5', 18)}${dedo('M94 -24 Q62 -28 33 -9', 19)}</g></g></svg>`;
      this.el = d.firstChild; this.cordas = [...this.el.querySelectorAll('.m-corda')]; this.g = this.el.querySelector('.m-braco'); this.punho = this.el.querySelector('.m-punho'); this.luz = Array(6).fill(0); this.cor = 'var(--acento)'; this.y = null; this.cont = 0;
    }
    // fase: 0 = descendo pelo meio das cordas, 0,5 = subindo; toca: encosta ou passa no ar
    por(fase, toca) {
      const y = Math.sin(fase * 2 * Math.PI) * AMP, ant = this.y === null ? y : this.y; this.y = y; this.cont += ((toca ? 1 : 0) - this.cont) * 0.35;
      this.g.setAttribute('transform', `translate(${(150 + y * y * 0.0022 + (1 - this.cont) * 22).toFixed(1)} ${(MEIO + y).toFixed(1)})`); this.punho.setAttribute('transform', `rotate(${(-Math.cos(fase * 2 * Math.PI) * 9).toFixed(1)} 100 0)`); this.g.style.opacity = (0.5 + 0.5 * this.cont).toFixed(2);
      const sobe = y < ant; this.cordas.forEach((c, i) => {
        const yc = Y0 + i * DY - MEIO; if (toca && Math.abs(y - ant) < 90 && (yc - y) * (yc - ant) <= 0 && y !== ant && (!sobe || i > 1)) { this.luz[i] = 1; if (this.verde < performance.now()) this.cor = 'var(--acento)'; }
        if (this.luz[i] > 0.02) { this.luz[i] *= 0.9; c.style.stroke = this.luz[i] > 0.12 ? this.cor : ''; c.style.transform = `translateY(${(Math.sin(performance.now() / 9 + i) * 2.2 * this.luz[i]).toFixed(2)}px)`; } else if (c.style.stroke) { c.style.stroke = ''; c.style.transform = ''; }
      });
    }
    ouviu(cima) { this.verde = performance.now() + 260; this.cor = 'var(--ok)'; for (let i = cima ? 2 : 0; i < 6; i++) this.luz[i] = 1; }
  }
  Mao.prototype.verde = 0;

  const SETA = { B: '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 3V30M4 21l8 9 8-9"/></svg>', C: '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 31V6M4 14l8-9 8 9"/></svg>' };
  /* As oito casas do compasso: 1 e 2 e 3 e 4 e */
  class Grade {
    constructor(sl, de, ate) {
      this.cs = [...sl].map((x, k) => { const ar = x === '.', sobe = sl.includes('C'), c = el('div', { class: `bt-casa ${k % 2 ? 'cima' : 'baixo'}${ar ? ' ar' : ''}${k < de || k >= ate ? ' fora' : ''}` }, el('i', { html: ar ? (sobe && k % 2 === 0 ? SETA.B : '') : SETA[x] }), el('b', null, k % 2 ? 'e' : (k >> 1) + 1)); return c; });
      this.el = el('div', { class: 'bt-grade', style: { '--n': sl.length }, 'aria-hidden': 'true' }, this.cs); this.at = -1;
    }
    aqui(k) { if (k === this.at) return; if (this.cs[this.at]) this.cs[this.at].classList.remove('at'); this.at = k; if (this.cs[k]) this.cs[k].classList.add('at'); }
    marca(k, e) { const c = this.cs[k]; if (c) { c.classList.remove('ok', 'nao'); if (e) c.classList.add(e); } }
    limpar() { this.cs.forEach((c) => c.classList.remove('ok', 'nao')); }
  }
  function montar(s, o) {
    const sl = A.RITMOS[o.ritmo].slots[4], mao = new Mao(), grade = new Grade(sl, o.de, o.ate), info = el('div', { class: 'bt-info' }), cont = el('div', { class: 'bt-conta' });
    s.cena({ titulo: o.titulo, texto: o.texto, braco: !!o.acordes, meio: el('div', { class: 'bat' + (o.acordes ? ' com-braco' : '') }, el('div', { class: 'bat-palco' }, mao.el, cont), el('div', { class: 'bat-pe' }, grade.el, info)) });
    const len = o.ate - o.de, letra = (fase) => sl[o.de + ((Math.round(fase * 2) % len) + len) % len]; return { sl, mao, grade, info, cont, len, toca: (fase) => letra(fase) !== '.' };
  }
  const pontos = (n, tot) => el('div', { class: 'au-pontos' }, Array.from({ length: tot }, (_, i) => el('i', { class: i < n ? 'on' : '' })));
  const PULOU = 'pulou';

  // 1. a mão mostra
  async function olhar(s, p) {
    const sl = A.RITMOS[p.ritmo].slots[4], o = montar(s, { ritmo: p.ritmo, de: 0, ate: 8, titulo: 'Olhe a mão', texto: sl.includes('C') ? 'Ela nunca para. Conte junto, em voz alta: 1 e 2 e 3 e 4 e.' : 'Ela desce em cada número e sobe sem tocar. Conte junto, em voz alta.' });
    let sair; s.botoes([{ texto: 'Já vi, minha vez', icone: 'seta', forte: true, acao: () => sair() }]);
    const at = S.laco({ bpm: Math.min(60, p.alvo * 0.85), tempos: 4, volta: (i) => (i > 2 ? null : { bpm: Math.min(60, p.alvo * 0.85), sons: sons(sl, 0, 8, (t, k, g) => S.escova(t, 0.07, k % 2 ? 0.25 : 0.45, k % 2 ? 2200 : 1100, g)) }) });
    await s.seguir(new Promise((ok) => { sair = ok; s.quadro(() => { const f = at.pos(); if (f < 12) { o.mao.por(f, f > -0.3 && o.toca(f)); o.grade.aqui(f < -0.25 ? -1 : Math.floor(f * 2 + 0.5) % 8); } else ok(); }); })); at.parar();
  }
  // tique no número, tique fraco no "e"; bater(t, slot, destino) soa nas batidas do ritmo
  function sons(sl, de, ate, bater) { const r = []; for (let k = de; k < ate; k++) { const b = (k - de) / 2; r.push([b, (t, bt, g) => S.tique(t, k === 0, g, k % 2 ? 0.1 : 0)]); if (bater && sl[k] !== '.') r.push([b, (t, bt, g) => bater(t, k, g)]); } return r; }

  // 2. sem relógio: a mão para antes de cada batida e espera
  async function noSeuTempo(s, p) {
    const o = montar(s, Object.assign({ titulo: 'No seu tempo' }, p)), toques = []; for (let k = p.de; k < p.ate; k++) if (o.sl[k] !== '.') toques.push(k);
    const G = (v, i) => v * o.len + toques[i] - p.de, ts = []; let v = 0, i = 0, fase = -0.45, ult = S.agora() + 0.35, acabou, avisou = 0, quando = performance.now(), desdeT = S.agora();
    o.cont.className = 'bt-conta palavra'; const vez = () => { const k = toques[i], cima = k % 2 === 1; o.grade.aqui(k); o.cont.textContent = cima ? 'cima' : 'baixo'; o.cont.classList.toggle('cima', cima); Batida.esperando(k, G(v, i)); };
    const conta = () => o.info.replaceChildren(pontos(v, p.voltas));
    const bateu = (t) => {
      const k = toques[i]; o.grade.marca(k, 'ok'); o.mao.ouviu(k % 2 === 1); ts.push({ k: G(v, i), t }); ult = t; desdeT = S.agora(); if (avisou) { avisou = 0; s.retorno(''); }
      if (++i === toques.length) { i = 0; v++; conta(); if (v >= p.voltas) { o.cont.textContent = ''; o.grade.aqui(-1); acabou(1); return; } setTimeout(() => o.grade.limpar(), 180); s.retorno(v === p.voltas - 1 ? 'Mais uma vez.' : 'Isso! De novo.', 'sim'); } vez();
    };
    conta(); const fim = new Promise((r) => { acabou = r; });
    s.botoes([{ texto: 'Toquei certo', icone: 'check', acao: () => { if (v < p.voltas) bateu(S.agora()); } }, { texto: 'Pular', icone: 'seta', acao: () => acabou(PULOU) }]);
    s.quadro(() => { const ag = performance.now(), dt = Math.min(0.1, (ag - quando) / 1000), alvo = (v < p.voltas ? G(v, i) / 2 - 0.2 : G(v - 1, toques.length - 1) / 2 + 0.3), d = alvo - fase; quando = ag; if (d > 0) fase += Math.min(d, dt * (3 + d * 5)); o.mao.por(fase + (d < 0.02 ? Math.sin(ag / 260) * 0.018 : 0), o.toca(fase + 0.12)); });
    s.ouvir((q) => { // um rasgueado lento de iniciante pode soar como dois toques: por isso o intervalo mínimo
      if (q.ataque && q.ataque.t - ult > 0.2 && v < p.voltas) bateu(q.ataque.t); const d = S.agora() - desdeT;
      if (d > 7 && !avisou) { avisou = 1; s.retorno('Não ouvi a batida. Toque perto da boca do violão, um pouco mais forte.', 'dica'); }
    });
    vez(); const r = await s.seguir(fim); await s.seguir(espera(r === PULOU ? 0 : 450)); return Object.assign(tempoProprio(ts), { pulou: r === PULOU });
  }

  // 3. com o pulso: o laço não para; a velocidade é que se ajusta
  async function comPulso(s, p) {
    const o = montar(s, p), r = new Ritmista(Object.assign({ slots: o.sl, doApp: p.acordes ? [0, 4] : [] }, p)), tempos = o.len / 2, ini = r.bpm; let cont = Math.max(2, tempos); while (cont * 60 / r.bpm < 2.1) cont += Math.max(2, tempos);
    const acs = p.acordes, por = p.porAcorde || 2, acDe = (i) => acs[Math.floor(i / por) % acs.length], raizDe = (id) => { const n = T.NOMES_NOTAS.indexOf(/^([A-G]#?)/.exec(T.ACORDES[id].nome)[1]); return 36 + n > 45 ? 24 + n : 36 + n; };
    const voltas = [], V = (i) => voltas[i] || (voltas[i] = { erros: {}, ar: 0, ac: false }); let fechada = 0, limpo = -1, visto = 0, acAt = null, resolve, prox = null, bpmTela = 0, semAc = 0;
    if (acs) { s.sub.textContent = ''; const b = el('b'); prox = b; s.sub.append(acs.length > 1 ? 'Trocou tarde? A mão continua. Depois: ' : 'Segure o acorde e deixe a mão balançar.', acs.length > 1 ? b : ''); }
    const num = el('b'), barra = el('i'), dots = el('div'); o.info.replaceChildren(el('div', { class: 'bt-vel' }, num, el('span', { class: 'medida' }, barra), el('small', null, Math.round(p.alvo))), dots);
    const painel = () => { if (bpmTela !== r.bpm) { bpmTela = r.bpm; num.textContent = Math.round(r.bpm); barra.style.width = Math.max(6, Math.min(100, 100 * (r.bpm - 36) / (p.alvo - 36))) + '%'; } dots.replaceChildren(pontos(r.seq, r.pedir)); }; painel();
    const at = S.laco({ bpm: r.bpm, tempos, contagem: cont, aluno: { sl: o.sl, de: p.de, ate: p.ate, acorde: acs ? acDe : null }, volta: (i) => {
      const x = sons(o.sl, p.de, p.ate); if (acs) { const m = raizDe(acDe(i)); x.push([0, (t, bt, g) => { S.baixo(m, t, bt * 1.6, 0.5, g); S.bumbo(t, 0.35, g); }]); if (tempos > 2) x.push([2, (t, bt, g) => { S.baixo(m + 7 > 47 ? m - 5 : m + 7, t, bt * 1.6, 0.42, g); S.bumbo(t, 0.26, g); }]); }
      return { bpm: r.bpm, sons: x };
    } });
    const lat = S.latencia(), medida = S._lat !== undefined, difs = []; let desvio = 0;
    // cada casa se apaga quando a mão está chegando nela
    const chegou = (k) => { while (limpo < k) { limpo++; if (limpo >= 0) o.grade.marca(p.de + limpo % o.len, ''); } };
    s.botoes([{ texto: 'Parar', icone: 'parar', acao: () => resolve({ motivo: 'parou' }) }, { texto: 'Mais devagar', icone: 'lento', acao: () => { r.bpm = Math.max(r.piso, r.bpm * 0.88); r.seq = 0; painel(); s.retorno('Mais devagar a partir da próxima volta.'); } }]);
    const pr = new Promise((ok) => { resolve = ok; });
    s.ouvir((q) => {
      const e = at.em(q.t - lat), g = (e.i * tempos + e.b) * 2, meio = e.bt / 2;
      if (acs && e.b >= -0.3) { const i = e.b > tempos - 0.3 ? e.i + 1 : e.i; if (i !== acAt) { acAt = i; s.ja.reiniciar(acDe(i), acs.length > 1 ? acs : s.conhecidos, 0, q.t - 0.12); } const v = s.ja.ouvir(q); if (v && v.ok) V(i).ac = true; }
      if (q.ataque) {
        const ea = at.em(q.ataque.t - lat - desvio), m = casar((ea.i * tempos + ea.b) * 2, ea.bt / 2, o.sl, p.de, o.len, (k) => V(Math.floor(k / o.len)).erros[p.de + k % o.len] !== undefined);
        if (m) { const vt = V(Math.floor(m.k / o.len)), k = p.de + m.k % o.len; if (m.ar) { if (!r.doApp.includes(k)) vt.ar++; } else { /* no 3 vazio pode ser só o baixo do app */ chegou(m.k); vt.erros[k] = medida ? m.d + desvio : 0; o.grade.marca(k, 'ok'); o.mao.ouviu(k % 2 === 1); difs.push(m.d + desvio); if (difs.length > 12) difs.shift(); if (difs.length >= 6) desvio = Math.max(-0.09, Math.min(0.09, mediana(difs))); } }
      }
      const jan = Math.min(0.17, meio * 0.42) + 0.08;
      while ((g - visto) * meio > jan + Math.abs(desvio)) { const k = p.de + visto % o.len; if (visto >= 0 && o.sl[k] !== '.' && V(Math.floor(visto / o.len)).erros[k] === undefined && limpo - visto < o.len) o.grade.marca(k, 'nao'); visto++; }
      if (visto >= (fechada + 1) * o.len) {
        const vt = V(fechada), x = r.volta(vt); fechada++; painel(); Batida.aoFechar(x, r);
        if (acs) { semAc = vt.ac ? 0 : semAc + 1; if (semAc >= 2 && x.boa) { x.frase = `A batida está boa. O ${T.ACORDES[acDe(fechada - 1)].nome} não soou inteiro: confira os dedos.`; semAc = 0; } }
        if (x.acao === 'pronto' || x.acao === 'isolar' || x.acao === 'cansou' || x.acao === 'surdo') { resolve({ motivo: x.acao, slot: x.slot }); return; } s.retorno(x.frase, x.boa ? 'sim' : x.acao === 'freia' ? 'dica' : 'nao');
      }
    });
    let acTela = null; s.quadro(() => {
      const f = at.pos(); o.mao.por(f, f > -0.3 && o.toca(f)); if (f < 0) { const c = Math.floor(cont + f); o.cont.textContent = f > -cont ? c % Math.max(2, tempos) + 1 : ''; o.grade.aqui(-1); } else { if (o.cont.textContent) o.cont.textContent = ''; const k = Math.floor(f * 2 + 0.5); chegou(k); o.grade.aqui(p.de + k % o.len); }
      if (acs) { const i = Math.max(0, Math.floor(f / tempos + 0.02)), id = acDe(i); if (id !== acTela) { acTela = id; s.braco.acorde(id); } const px = acDe(i + 1); if (acs.length > 1) { const troca = acDe(i - i % por + por); prox.textContent = T.ACORDES[troca].nome; s.braco.proximo(px !== id && f / tempos - i > 0.45 ? px : null); } }
    });
    const res = await s.seguir(pr); at.parar(); s.limpar(); res.bpm = r.bpm; res.provado = r.provado; res.ini = ini; return res;
  }

  const guardar = (chave, bpm) => { if (bpm > (E.d.batida[chave] || 0)) { E.d.batida[chave] = Math.round(bpm); E.salvar(); } };
  const chaveDe = (p) => p.chave || p.ritmo + (p.acordes ? (p.acordes.length > 1 ? '2' : '1') : '');

  /* O passo "ritmo" das aulas. p: {ritmo, alvo, acordes, porAcorde, chave} */
  async function passo(s, p0) {
    const p = Object.assign({}, p0, { alvo: Math.round(p0.alvo || p0.bpm || 68) }), chave = chaveDe(p), antes = E.d.batida[chave] || 0, nomeR = A.RITMOS[p.ritmo].nome, partes = PARTES[p.ritmo] || [];
    let bpm = antes ? antes * 0.85 : 0; const isolados = {};
    if (!p.acordes) {
      await olhar(s, p); const sabe = antes >= p.alvo * 0.85, abafe = 'Deite a mão esquerda nas cordas, sem apertar. Eu espero cada batida.'; let corrido = false;
      if (!sabe) for (let i = 0; i < partes.length; i++) {
        const [de, ate] = partes[i], t = await noSeuTempo(s, { ritmo: p.ritmo, de, ate, voltas: 3, titulo: i ? 'A outra metade' : 'Só o começo', texto: i ? 'No 3 a mão desce sem encostar. Depois: cima, baixo, cima.' : abafe }); if (t.bpm) bpm = t.bpm; corrido = t.corrido;
        if (!t.pulou) await comPulso(s, { ritmo: p.ritmo, de, ate, bpm: Math.min(bpm || 50, p.alvo * 0.8), alvo: Math.round(p.alvo * 0.8), pedir: 3, max: 16, titulo: 'Agora com o tique', texto: corrido ? 'Você correu depois da primeira. A mão ainda precisa subir antes da próxima.' : 'O mesmo pedaço, sem parar. O app acompanha você.' });
      }
      if (!sabe) { const t = await noSeuTempo(s, { ritmo: p.ritmo, de: 0, ate: 8, voltas: 2, titulo: partes.length ? 'As duas metades juntas' : 'No seu tempo', texto: partes.length ? nomeR[0].toUpperCase() + nomeR.slice(1) + '. Eu espero.' : abafe }); if (t.bpm) bpm = t.bpm; }
    }
    if (!bpm) bpm = p.alvo * 0.75; bpm = Math.max(42, Math.min(bpm, p.alvo * 0.9));
    for (;;) {
      const r = await comPulso(s, { ritmo: p.ritmo, de: 0, ate: 8, bpm, alvo: p.alvo, acordes: p.acordes, porAcorde: p.porAcorde, isolar: p.ritmo !== 'r4', max: p.max, pedir: p.pedir, titulo: p.titulo || (p.acordes ? 'O ritmo com acorde' : 'O ritmo inteiro'), texto: 'Acertou, eu acelero. Errou, eu espero você.' }); guardar(chave, r.provado);
      if (r.motivo === 'pronto') {
        if (p.curto) return; S.aplauso(); s.cena({ titulo: 'A mão pegou o ritmo!', texto: antes && antes < p.alvo ? `Da última vez você chegou a ${antes}.` : '', meio: el('div', { class: 'au-placar' }, el('div', { class: 'au-anel', style: { '--p': 100 } }, el('b', null, p.alvo), el('span', null, 'por minuto')), el('p', null, nomeR[0].toUpperCase() + nomeR.slice(1))) });
        if (await s.escolher([{ texto: 'Repetir', icone: 'repetir', v: 0 }, { texto: 'Continuar', forte: true, v: 1 }], 5)) return; bpm = p.alvo * 0.9; continue;
      }
      bpm = Math.max(42, r.bpm * 0.92);
      if (r.motivo === 'isolar') {
        if (isolados[r.slot]) { // já treinou este pedaço: o problema pode ser a escuta, não a mão
          s.cena({ titulo: 'Vamos seguir', texto: `Ainda não ouço bem ${nomeSlot(r.slot)}. Pode ser o microfone: essa batida costuma sair fraca. Se você está sentindo o ritmo, siga em frente.` }); if (await s.escolher([{ texto: 'De novo', icone: 'repetir', v: 0 }, { texto: 'Seguir', forte: true, v: 1 }])) return; delete isolados[r.slot]; continue;
        }
        isolados[r.slot] = 1; const de = r.slot < 4 ? 0 : 4, q = { ritmo: p.ritmo, de, ate: de + 4 }, n = nomeSlot(r.slot);
        const t = await noSeuTempo(s, Object.assign({ voltas: 2, titulo: 'Só este pedaço', texto: `Faltou ${n}. Mão esquerda abafando, sem pressa.` }, q)); if (!t.pulou) await comPulso(s, Object.assign({ bpm: bpm * 0.9, alvo: Math.round(bpm), pedir: 3, max: 12, titulo: 'Só este pedaço', texto: `Olho na mão quando chegar ${n}.` }, q)); continue;
      }
      const T1 = { parou: ['Pausa', 'Balance o pulso, solte o ombro e recomece quando quiser.'], surdo: ['Não estou ouvindo', 'Toque perto da boca do violão, com o celular a uns 50 cm.'], cansou: ['Descanse a mão', `Você chegou a ${Math.round(r.provado || r.bpm)} por minuto. Amanhã costuma sair melhor.`] }[r.motivo];
      s.cena({ titulo: T1[0], texto: T1[1] }); if (await s.escolher([{ texto: 'Seguir em frente', v: 1 }, { texto: 'Continuar treinando', icone: 'repetir', forte: true, v: 0 }])) return;
    }
  }

  // ==================== treino diário, aberto desde o primeiro dia ====================
  const NIVEIS = [
    { ritmo: 'r4', alvo: 72, titulo: 'Para baixo, no pulso', resumo: 'A mão vira um relógio' },
    { ritmo: 'sobe', alvo: 64, titulo: 'Desce e sobe', resumo: 'A subida aproveita o caminho de volta' },
    { ritmo: 'dbc', alvo: 68, titulo: 'Baixo, baixo-cima', resumo: 'A primeira metade do ritmo famoso' },
    { ritmo: 'pop', alvo: 68, titulo: 'Baixo, baixo-cima, cima-baixo-cima', resumo: 'O ritmo de mil músicas, em duas metades' },
    { ritmo: 'pop', alvo: 72, acordes: ['Em'], titulo: 'O ritmo com um acorde', resumo: 'Só o Em, para a mão direita não se distrair' },
    { ritmo: 'pop', alvo: 72, acordes: ['Em', 'G'], titulo: 'O ritmo trocando de acorde', resumo: 'Em e G, dois compassos cada' },
    { ritmo: 'pop', alvo: 87, acordes: ['Em7', 'Gww', 'Dsus4', 'A7sus4'], porAcorde: 1, chave: 'popw', titulo: 'Na velocidade de Wonderwall', resumo: 'Os quatro acordes do começo, a 87 por minuto' }
  ];
  const melhor = (n) => E.d.batida[chaveDe(n)] || 0, feito = (n) => melhor(n) >= n.alvo, atual = () => { const i = NIVEIS.findIndex((n) => !feito(n)); return i < 0 ? NIVEIS.length - 1 : i; };
  const treinar = (qual) => L.abrir('Treino da batida', async (s) => {
    let i = qual === undefined ? atual() : qual; const t0 = Date.now(); s.conhecidos = ['Em', 'G', 'D', 'C'];
    for (;;) {
      const n = NIVEIS[i], a = NIVEIS[i - 1], tinha = melhor(n); s.progresso(i, NIVEIS.length);
      if (a && melhor(a) && Date.now() - t0 < 5000) { const k = Math.min(melhor(a), a.alvo) * 0.85; await comPulso(s, Object.assign({ de: 0, ate: 8, titulo: 'Aquecimento', texto: 'O ritmo de antes, só para soltar a mão.', pedir: 2, max: 6 }, a, { bpm: k, alvo: k })); }
      await passo(s, n); const m = melhor(n), prox = NIVEIS[i + 1]; s.progresso(i + (feito(n) ? 1 : 0), NIVEIS.length);
      s.cena({ titulo: feito(n) ? 'Passo concluído' : 'Bom treino', texto: feito(n) ? n.titulo : m > tinha && m ? `Você chegou a ${m} por minuto. O alvo é ${n.alvo}.` : 'Repetir um pouco por dia vale mais que muito de uma vez.', meio: el('div', { class: 'au-final' }, el('div', { class: 'au-capa' }, el('span', null, feito(n) && prox ? 'Próximo passo' : 'Este passo'), el('b', null, (feito(n) && prox ? prox : n).titulo), el('span', null, (feito(n) && prox ? prox : n).resumo))) });
      const v = await s.escolher([{ texto: 'Por hoje chega', v: 0 }, { texto: feito(n) && prox ? 'Próximo passo' : 'Mais uma vez', forte: true, v: 1 }]); if (!v) return; if (feito(n) && prox) i++;
    }
  });
  const setas = (ritmo) => el('span', { class: 'bt-mini', 'aria-hidden': 'true' }, [...A.RITMOS[ritmo].slots[4]].map((x, k) => el('i', { class: x === '.' ? 'ar' : k % 2 ? 'cima' : '', html: x === '.' ? '' : SETA[x] })));

  // figura viva para as explicações
  raiz.Figuras.mao = (p) => { const sl = A.RITMOS[p.ritmo || 'sobe'].slots[4], m = new Mao(), g = new Grade(sl, 0, 8), cx = el('div', { class: 'bat' }, el('div', { class: 'bat-palco' }, m.el), g.el), t0 = performance.now(); let visto = false; const q = () => { if (cx.isConnected) visto = true; else if (visto) return; const f = (performance.now() - t0) / 1150; m.por(f, sl[Math.round(f * 2) % 8] !== '.'); g.aqui(Math.floor(f * 2 + 0.5) % 8); requestAnimationFrame(q); }; requestAnimationFrame(q); return cx; };

  const Batida = raiz.Batida = { passo, treinar, NIVEIS, atual, melhor, feito, setas, esperando() {}, aoFechar() {}, Ritmista, comPulso, noSeuTempo, Mao };
  L.PASSOS.ritmo = passo;
})(typeof window !== 'undefined' ? window : globalThis);
