/* O que o app lembra: aulas feitas, dias, tempos de troca, músicas analisadas. */
(function () {
  'use strict';
  const CHAVE = 'violao-v2';
  const base = () => ({ v: 2, aulas: {}, dias: [], minutos: {}, afinadoEm: 0, trocas: {}, analises: {}, apresentacoes: {}, batida: {}, minuto: {}, ritmos: {}, piloto: {}, inicio: null, config: { volume: 0.9 }, boasVindas: false });
  let d = base();
  try {
    const t = localStorage.getItem(CHAVE);
    if (t) { const l = JSON.parse(t); d = Object.assign(base(), l); d.config = Object.assign(base().config, l.config); } else {
      // aproveita o que servir da versão antiga
      const v = JSON.parse(localStorage.getItem('violao-progresso-v1') || 'null'); if (v) { d.analises = v.analises || {}; d.dias = v.dias || []; }
    }
  } catch (e) { /* segue em memória */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) { /* ok */ } };
  const dia = (x) => { const t = x || new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const A = () => window.Aulas.AULAS;
  window.Estado = {
    get d() { return d; }, salvar, dia,
    praticou(seg) { const h = dia(); if (!d.dias.includes(h)) d.dias.push(h); d.minutos[h] = (d.minutos[h] || 0) + seg; salvar(); },
    minutosHoje: () => Math.round((d.minutos[dia()] || 0) / 60),
    // dias tocados nesta semana (segunda a domingo)
    semana() { const n = new Date(), s = (n.getDay() + 6) % 7; return Array.from({ length: 7 }, (_, i) => { const x = new Date(n); x.setDate(n.getDate() - s + i); return { feito: d.dias.includes(dia(x)), hoje: i === s }; }); },
    aula: (id) => d.aulas[id] || { passo: 0, estrelas: 0 },
    guardarPasso(id, passo) { d.aulas[id] = Object.assign({ estrelas: 0 }, d.aulas[id], { passo }); salvar(); },
    concluir(id, estrelas) { const a = d.aulas[id] || {}; d.aulas[id] = { passo: 0, feita: true, estrelas: Math.max(a.estrelas || 0, estrelas), vezes: (a.vezes || 0) + 1, data: Date.now() }; salvar(); },
    proxima() { const l = A(), i = Math.max(0, l.findIndex((a) => a.id === d.inicio)), f = (a) => !(d.aulas[a.id] || {}).feita; return l.slice(i).find(f) || l.slice(0, i).find(f) || null; },
    // acordes que já apareceram até esta aula (para saber com o que o aluno pode confundir)
    acordesAte(id) { const s = new Set(); for (const a of A()) { a.passos.forEach((p) => { if (p.t === 'acorde') s.add(p.id); }); if (a.id === id) break; } return [...s]; },
    paraRevisar(id) { // a aula de melodia ou acorde feita há mais tempo, dando peso às que saíram pior
      const i = A().findIndex((a) => a.id === id);
      return A().slice(0, Math.max(0, i)).filter((a) => (d.aulas[a.id] || {}).feita && a.id !== 'a1').map((a) => ({ a, n: (Date.now() - d.aulas[a.id].data) / 864e5 + (3 - d.aulas[a.id].estrelas) * 1.5 + Math.random() * 0.5 })).sort((x, y) => y.n - x.n).map((x) => x.a)[0] || null;
    },
    registrarTroca(a, b, seg) { const k = [a, b].sort().join('-'); (d.trocas[k] = d.trocas[k] || []).push(Math.round(seg * 100) / 100); d.trocas[k] = d.trocas[k].slice(-12); salvar(); },
    exportar: () => JSON.stringify(d), importar(t) { const l = JSON.parse(t); if (!l || l.v !== 2) throw new Error('Este arquivo não é um progresso do app.'); d = Object.assign(base(), l); salvar(); }, zerar() { d = Object.assign(base(), { boasVindas: true, analises: d.analises }); salvar(); }
  };
})();
