/* Peças de interface: criação de elementos, ícones, avisos. */
(function () {
  'use strict';
  function el(tag, attrs, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style') Object.entries(v).forEach(([p, x]) => (p.startsWith('--') ? e.style.setProperty(p, x) : (e.style[p] = x))); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat(3)) if (f !== null && f !== undefined && f !== false) e.appendChild(f instanceof Node ? f : document.createTextNode(String(f)));
    return e;
  }
  const T = (d, x) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${x || ''}/>`;
  const ICONES = {
    aulas: T('M4 6.5C6.5 5 9.5 5 12 6.5 14.500 5 17.500 5 20 6.500V19C17.500 17.500 14.500 17.500 12 19 9.500 17.500 6.500 17.500 4 19ZM12 6.500V19'),
    musica: T('M9 18V6l10-2v12') + '<circle cx="6.500" cy="18" r="2.600" fill="currentColor"/><circle cx="16.500" cy="16" r="2.600" fill="currentColor"/>',
    ajustes: T('M4 7h9M17 7h3M4 17h3M11 17h9') + '<circle cx="15" cy="7" r="2.200" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="17" r="2.200" fill="none" stroke="currentColor" stroke-width="2"/>',
    batida: T('M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4'), troca: T('M4 9h15l-4-4M20 15H5l4 4'), hoje: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>',
    fechar: T('M6 6l12 12M18 6L6 18'), check: T('M5 12.500l4.500 4.500L19 7.500'), play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', parar: '<rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor"/>',
    som: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' + T('M16.500 8.500a5 5 0 0 1 0 7'), mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/>' + T('M6 11a6 6 0 0 0 12 0M12 17v4'),
    seta: T('M9 5l7 7-7 7'), repetir: T('M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5'), afinar: T('M8 3v8a4 4 0 0 0 8 0V3M12 15v6'),
    estrela: '<path d="M12 2.800l2.800 5.800 6.300.900-4.600 4.400 1.100 6.300L12 17.200l-5.600 3 1.100-6.300L2.900 9.500l6.300-.900z" fill="currentColor"/>', enviar: T('M12 15V4M8 8l4-4 4 4M5 14v5h14v-5'), lento: T('M12 7v5l3 2') + '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>'
  };
  function icone(n) { const d = document.createElement('div'); d.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ''}</svg>`; return d.firstChild; }
  const estrelas = (n) => el('span', { class: 'estrelas', 'aria-label': n + ' de 3 estrelas' }, [0, 1, 2].map((i) => { const s = icone('estrela'); s.classList.add(i < n ? 'cheia' : 'vazia'); return s; }));
  let caixa = null;
  function aviso(txt) {
    if (!caixa) { caixa = el('div', { class: 'avisos', role: 'status' }); document.body.appendChild(caixa); }
    const a = el('div', { class: 'aviso' }, txt); caixa.appendChild(a); setTimeout(() => a.remove(), 4200);
  }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  window.UI = { el, icone, estrelas, aviso, espera, calmo: () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) };
})();
