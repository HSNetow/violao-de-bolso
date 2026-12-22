/* Desenhos das explicações, confete e o diário de sons que o app não entendeu. */
(function () {
  'use strict';
  const { el, calmo } = window.UI;
  const svg = (vb, dentro, rot) => { const d = document.createElement('div'); d.innerHTML = `<svg viewBox="${vb}" role="img" aria-label="${rot}">${dentro}</svg>`; return d.firstChild; };
  const seis = (x1, x2, y0, p, ativas) => [1, 2, 3, 4, 5, 6].map((c) => `<line x1="${x1}" x2="${x2}" y1="${y0 + (c - 1) * p}" y2="${y0 + (c - 1) * p}" stroke-width="${1.2 + c * 0.55}" class="${ativas.includes(c) ? 'f-on' : 'f-off'}"/>`).join('');

  const Figuras = {
    cordas: () => svg('0 0 320 200', `${seis(64, 316, 26, 28, [1, 2, 3])}${[1, 2, 3, 4, 5, 6].map((c) => `<text x="40" y="${31 + (c - 1) * 28}" class="f-t ${[1, 2, 3].includes(c) ? 'on' : ''}">${c}ª</text>`).join('')}<text x="312" y="16" class="f-p" text-anchor="end">fina, perto do chão</text><text x="312" y="188" class="f-p" text-anchor="end">grossa, perto do seu rosto</text>`, 'As seis cordas, com a 1ª, a 2ª e a 3ª em destaque'),
    palheta: () => svg('0 0 320 200', `${seis(10, 310, 62, 22, [3])}<g class="f-pal"><path d="M128 28 Q160 14 192 28 Q196 62 160 108 Q124 62 128 28Z"/></g><path d="M226 74 V128 M214 116 L226 130 L238 116" class="f-seta"/><text x="246" y="106" class="f-p">leve</text>`, 'A ponta da palheta tocando uma corda para baixo'),
    aperto: () => {
      const q = (x, cx, ok) => `<g transform="translate(${x} 0)"><rect x="0" y="96" width="140" height="22" rx="3" class="f-mad"/><rect x="26" y="86" width="6" height="12" rx="2" class="f-tr"/><rect x="108" y="86" width="6" height="12" rx="2" class="f-tr"/><path d="M0 ${ok ? 82 : 82} L${cx} ${ok ? 92 : 90} L111 85 L140 84" class="f-on" fill="none" stroke-width="2.5"/><path d="M${cx - 15} 30 Q${cx - 17} 82 ${cx} 90 Q${cx + 17} 82 ${cx + 15} 30Z" class="${ok ? 'f-bom' : 'f-ruim'}"/><text x="70" y="150" text-anchor="middle" class="f-p ${ok ? 'bom' : 'ruim'}">${ok ? 'encostado no traste' : 'longe do traste'}</text><text x="70" y="168" text-anchor="middle" class="f-p">${ok ? 'pouca força' : 'zumbe'}</text></g>`;
      return svg('0 0 320 180', q(10, 90, true) + q(172, 52, false), 'Dedo encostado no traste soa limpo; longe do traste, zumbe');
    },
    pendulo: (p) => {
      const pop = p && p.ritmo === 'pop', b = pop ? [['1', 1, 0], ['2', 1, 1], ['3', 0, 1], ['4', 1, 1]] : [['1', 1, 1], ['2', 1, 1], ['3', 1, 1], ['4', 1, 1]];
      const s = b.map(([n, d, u], i) => { const x = 40 + i * 70; return `<path d="M${x} 50 V120 M${x - 10} 108 L${x} 122 L${x + 10} 108" class="${d ? 'f-seta' : 'f-ar'}"/><path d="M${x + 35} 122 V58 M${x + 26} 69 L${x + 35} 56 L${x + 44} 69" class="${u ? 'f-seta cima' : 'f-ar'}"/><text x="${x}" y="152" text-anchor="middle" class="f-t on">${n}</text><text x="${x + 35}" y="152" text-anchor="middle" class="f-t">e</text>`; }).join('');
      return svg('0 0 320 170', s + `<text x="160" y="28" text-anchor="middle" class="f-p">${pop ? 'tracejado: a mão passa sem tocar' : 'desce no número, sobe no "e"'}</text>`, 'A mão desce no tempo e sobe no meio do tempo');
    },
    braco: (p) => { const b = new window.Braco(); b.varias(p.notas.map((n) => { const l = window.Musicas.LUGAR[n]; return { corda: l[0], casa: l[1], dedo: l[2] }; })); return b.el; },
    acorde: (p) => { const b = new window.Braco(); b.acorde(p.acorde); return b.el; },
    posicao: () => svg('0 0 320 190', `<path d="M14 150 H306" class="f-off" stroke-width="2"/><g transform="translate(222 82)"><rect x="0" y="0" width="38" height="68" rx="7" class="f-cel"/><rect x="4" y="6" width="30" height="50" rx="3" class="f-tela"/><path d="M12 62 H26" class="f-seta" stroke-width="3"/></g><g transform="translate(92 88) rotate(-14)"><path d="M0 0 C-26 -34 -62 -30 -64 0 C-62 30 -26 34 0 0Z" class="f-mad"/><path d="M-4 0 C10 -26 34 -26 36 0 C34 26 10 26 -4 0Z" class="f-mad"/><circle cx="2" cy="0" r="9" class="f-furo"/><rect x="34" y="-5" width="74" height="10" rx="3" class="f-br"/></g><path d="M130 118 Q168 134 212 124" class="f-ar"/><text x="168" y="172" text-anchor="middle" class="f-p">a base do celular virada para o violão</text>`, 'Celular apoiado em pé, a menos de meio metro do violão')
  };

  function Confete(n) {
    if (calmo() || n < 2) return;
    const cx = el('div', { class: 'confete', 'aria-hidden': 'true' }), cs = ['--d1', '--d2', '--d3', '--d4', '--ok'];
    for (let i = 0; i < 16 * n; i++) cx.append(el('i', { style: { left: Math.random() * 100 + '%', background: `var(${cs[i % 5]})`, animationDelay: Math.random() * 0.5 + 's', animationDuration: 1.7 + Math.random() * 1.3 + 's', '--x': (Math.random() * 160 - 80) + 'px', '--r': (Math.random() * 900 - 450) + 'deg' } }));
    document.body.append(cx); setTimeout(() => cx.remove(), 3800);
  }

  // ---------- diário: sons que o aluno disse que estavam certos ----------
  const abrir = () => new Promise((ok, x) => { const r = indexedDB.open('violao-diario', 1); r.onupgradeneeded = () => r.result.createObjectStore('sons', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => x(r.error); });
  function wav(x, sr) {
    const f = Math.max(1, Math.floor(sr / 22050)), n = Math.floor(x.length / f), b = new DataView(new ArrayBuffer(44 + n * 2)), tx = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    tx(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); tx(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr / f, true); b.setUint32(28, sr / f * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); tx(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < f; k++) s += x[i * f + k]; b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / f)) * 32767, true); }
    return new Blob([b], { type: 'audio/wav' });
  }
  const Diario = {
    async guardar(esperado, x, sr) {
      const db = await abrir(), st = db.transaction('sons', 'readwrite').objectStore('sons'); st.add({ esperado, data: Date.now(), som: wav(x, sr) });
      const ks = st.getAllKeys(); ks.onsuccess = () => ks.result.slice(0, Math.max(0, ks.result.length - 25)).forEach((k) => st.delete(k));
    },
    async listar() { try { const db = await abrir(); return await new Promise((ok) => { const r = db.transaction('sons').objectStore('sons').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); }); } catch (e) { return []; } },
    async limpar() { const db = await abrir(); db.transaction('sons', 'readwrite').objectStore('sons').clear(); },
    arquivos: (l) => l.map((s, i) => new File([s.som], `violao-${String(i + 1).padStart(2, '0')}-${s.esperado.replace('#', 's')}.wav`, { type: 'audio/wav' }))
  };
  window.Figuras = Figuras; window.Confete = Confete; window.Diario = Diario;
})();
