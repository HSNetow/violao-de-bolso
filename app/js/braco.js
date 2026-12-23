/* O braço do violão, deitado como na tablatura: 1ª corda (fina) em cima,
 * pestana à esquerda. Os dedos deslizam de um acorde para o outro.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', T = window.Teoria;
  const s = (n, a, txt) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (txt !== undefined) e.textContent = txt; return e; };
  const X0 = 50, X1 = 354, Y0 = 20, PASSO = 25, CASAS = 5;
  const bruto = [0]; for (let i = 1; i <= CASAS; i++) bruto.push(1 - Math.pow(2, -i / 9));
  const traste = bruto.map((v) => X0 + (X1 - X0) * v / bruto[CASAS]);
  const Y = (corda) => Y0 + (corda - 1) * PASSO; // corda 1..6
  const X = (casa) => (casa === 0 ? X0 - 17 : traste[casa - 1] + (traste[casa] - traste[casa - 1]) * 0.6);

  class Braco {
    constructor() {
      const v = this.el = s('svg', { viewBox: '0 0 360 174', class: 'braco', role: 'img', 'aria-label': 'Braço do violão' });
      v.append(s('rect', { x: X0, y: Y0 - 11, width: X1 - X0, height: PASSO * 5 + 22, rx: 4, class: 'br-madeira' }));
      [3, 5].forEach((c) => v.append(s('circle', { cx: traste[c - 1] + (traste[c] - traste[c - 1]) / 2, cy: Y0 + PASSO * 2.5, r: 5, class: 'br-marca' })));
      for (let i = 1; i <= CASAS; i++) { v.append(s('line', { x1: traste[i], x2: traste[i], y1: Y0 - 11, y2: Y0 + PASSO * 5 + 11, class: 'br-traste' })); v.append(s('text', { x: X(i), y: 170, class: 'br-num' }, i)); }
      v.append(s('rect', { x: X0 - 4, y: Y0 - 12, width: 6, height: PASSO * 5 + 24, rx: 2, class: 'br-pestana' }));
      this.cordas = []; this.marcas = [];
      for (let c = 1; c <= 6; c++) {
        const g = s('g', { class: 'br-corda' }); g.append(s('line', { x1: X0, x2: X1 + 6, y1: Y(c), y2: Y(c), 'stroke-width': 1 + (c - 1) * 0.42 })); v.append(g); this.cordas[c] = g;
        v.append(s('text', { x: 9, y: Y(c) + 4, class: 'br-id' }, c));
        const m = s('text', { x: X0 - 17, y: Y(c) + 5, class: 'br-ox' }); v.append(m); this.marcas[c] = m;
      }
      this.fant = s('g', { class: 'br-fantasma' }); v.append(this.fant);
      this.alvo = s('g', { class: 'br-alvo' }); this.alvo.append(s('circle', { r: 17 })); v.append(this.alvo);
      this.erro = s('g', { class: 'br-erro' }); this.erro.append(s('circle', { r: 10 })); v.append(this.erro);
      this.dedos = [];
      for (let d = 1; d <= 4; d++) { const g = s('g', { class: 'br-dedo d' + d }); g.append(s('circle', { r: 12 }), s('text', { y: 5 }, d)); v.append(g); this.dedos[d] = g; }
      this.solta = s('g', { class: 'br-solta' }); this.solta.append(s('circle', { r: 10 })); v.append(this.solta);
      this.limpar();
    }
    por(g, corda, casa) { g.style.transform = `translate(${X(casa)}px, ${Y(corda)}px)`; }
    limpar() { this.dedos.forEach((g) => g.classList.remove('on')); this.alvo.classList.remove('on'); this.erro.classList.remove('on'); this.solta.classList.remove('on'); this.fant.replaceChildren(); this.marcas.forEach((m) => { m.textContent = ''; m.setAttribute('class', 'br-ox'); }); this.cordas.forEach((c) => c.setAttribute('class', 'br-corda')); }
    // uma nota só
    nota(n) {
      this.limpar(); if (!n || !n.corda) return;
      this.cordas[n.corda].classList.add('ativa'); this.por(this.alvo, n.corda, n.casa); this.alvo.classList.add('on');
      if (n.casa === 0) { this.por(this.solta, n.corda, 0); this.solta.classList.add('on'); } else { const g = this.dedos[n.dedo || 1]; this.por(g, n.corda, n.casa); g.classList.add('on'); }
    }
    varias(ns) { this.limpar(); ns.forEach((n) => { const c = s('g', { class: 'br-ponto d' + (n.dedo || 0) }); c.append(s('circle', { cx: X(n.casa), cy: Y(n.corda), r: n.casa ? 11 : 8 })); if (n.casa) c.append(s('text', { x: X(n.casa), y: Y(n.corda) + 5 }, n.dedo)); this.fant.append(c); }); }
    // um acorde inteiro; os dedos deslizam a partir de onde estavam
    acorde(id, corda) {
      const ac = T.ACORDES[id]; this.fant.replaceChildren(); this.alvo.classList.remove('on'); this.erro.classList.remove('on'); this.solta.classList.remove('on');
      const usados = new Set();
      ac.casas.forEach((c, i) => {
        const k = 6 - i, m = this.marcas[k]; m.textContent = c < 0 ? '×' : c === 0 ? '○' : ''; m.setAttribute('class', 'br-ox' + (c < 0 ? ' x' : '')); this.cordas[k].setAttribute('class', 'br-corda' + (c < 0 ? ' muda' : ' soa'));
        if (c > 0) { const d = ac.dedos[i]; const g = this.dedos[d]; if (!usados.has(d)) { usados.add(d); this.por(g, k, c); g.classList.add('on'); } }
      });
      this.dedos.forEach((g, d) => { if (!usados.has(d)) g.classList.remove('on'); });
      if (corda) { const i = 6 - corda; this.cordas[corda].classList.add('ativa'); this.por(this.alvo, corda, Math.max(0, ac.casas[i])); this.alvo.classList.add('on'); }
    }
    // contorno do próximo acorde
    proximo(id) { this.fant.replaceChildren(); if (!id) return; const ac = T.ACORDES[id]; ac.casas.forEach((c, i) => { if (c > 0) this.fant.append(s('circle', { cx: X(c), cy: Y(6 - i), r: 12, class: 'd' + ac.dedos[i] })); }); }
    // dedos que não saem do lugar entre dois acordes
    ficam(ds) { this.dedos.forEach((g, d) => g.classList.toggle('fica', ds.includes(d))); }
    estadoCorda(corda, estado) { this.cordas[corda].classList.remove('boa', 'ruim'); if (estado) this.cordas[corda].classList.add(estado); }
    ondeErrou(corda, casa) { if (!corda || casa > CASAS) return; this.por(this.erro, corda, casa); this.erro.classList.add('on'); clearTimeout(this.te); this.te = setTimeout(() => this.erro.classList.remove('on'), 1600); }
    vibrar(corda) { const g = this.cordas[corda]; if (!g) return; g.classList.remove('vibra'); void g.getBoundingClientRect(); g.classList.add('vibra'); }
    certo() { this.el.classList.remove('certo'); void this.el.getBoundingClientRect(); this.el.classList.add('certo'); }
  }
  window.Braco = Braco;
})();
