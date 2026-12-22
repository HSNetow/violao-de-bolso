/* Músicas do curso. São melodias em domínio público, escolhidas porque
 * qualquer pessoa reconhece na hora.
 *
 * Notação: NOTA:duração em tempos (sem duração = 1). "r" é pausa, "|" separa compassos.
 * Cifra: um grupo por compasso; "D G" divide o compasso ao meio; "C:2 G:1" dá as durações.
 */
(function (raiz) {
  'use strict';
  const T = raiz.Teoria || (typeof require !== 'undefined' ? require('./teoria.js') : null);

  // onde cada nota fica no braço (primeira posição): [corda 1-6, casa, dedo]
  const LUGAR = {
    'E2': [6, 0, 0], 'F2': [6, 1, 1], 'F#2': [6, 2, 2], 'G2': [6, 3, 3], 'A2': [5, 0, 0], 'A#2': [5, 1, 1], 'B2': [5, 2, 2], 'C3': [5, 3, 3],
    'D3': [4, 0, 0], 'E3': [4, 2, 2], 'F3': [4, 3, 3], 'F#3': [4, 4, 4], 'G3': [3, 0, 0], 'G#3': [3, 1, 1], 'A3': [3, 2, 2], 'B3': [2, 0, 0],
    'C4': [2, 1, 1], 'D4': [2, 3, 3], 'D#4': [2, 4, 4], 'E4': [1, 0, 0], 'F4': [1, 1, 1], 'F#4': [1, 2, 2], 'G4': [1, 3, 3], 'A4': [1, 5, 4]
  };
  const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const SOLFEJO = { C: 'Dó', 'C#': 'Dó#', D: 'Ré', 'D#': 'Ré#', E: 'Mi', F: 'Fá', 'F#': 'Fá#', G: 'Sol', 'G#': 'Sol#', A: 'Lá', 'A#': 'Lá#', B: 'Si' };
  const midiDe = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return SEMI[m[1]] + 12 * (Number(m[2]) + 1); };
  const solfejo = (n) => SOLFEJO[/^([A-G]#?)/.exec(n)[1]];
  const solfejoMidi = (m) => T.NOMES_SOLFEJO[((Math.round(m) % 12) + 12) % 12];

  // "E4 E4:.5 r:2 | ..." -> [{nome, midi, t, dur, corda, casa, dedo}]
  function lerMelodia(txt) {
    const notas = []; let t = 0;
    txt.replace(/\|/g, ' ').trim().split(/\s+/).forEach((tk) => {
      const [n, d] = tk.split(':'), dur = d ? Number(d) : 1;
      if (n !== 'r') { const l = LUGAR[n]; notas.push({ nome: n, midi: midiDe(n), t, dur, corda: l && l[0], casa: l && l[1], dedo: l && l[2] }); }
      t += dur;
    });
    return { notas, total: t };
  }
  // "G | D G | C:2 G:1" -> [{id, t, dur}]
  function lerCifra(txt, comp) {
    const out = []; let t = 0;
    txt.split('|').forEach((c) => { const ks = c.trim().split(/\s+/); ks.forEach((k) => { const [id, d] = k.split(':'), dur = d ? Number(d) : comp / ks.length; out.push({ id, t, dur }); t += dur; }); });
    return out;
  }
  const juntar = (cs) => cs.reduce((a, c) => { const u = a[a.length - 1]; if (u && u.id === c.id) u.dur += c.dur; else a.push(Object.assign({}, c)); return a; }, []);

  /* Cada música: comp = tempos por compasso; anacruse = tempos antes do 1º compasso;
   * partes: {mel, cifra}. "emSol": a mesma música no tom dos acordes G, C e D (o app sola). */
  const MUSICAS = {
    levada: {
      titulo: 'Primeira levada', autor: 'para cordas soltas', comp: 4, bpm: 84,
      partes: [
        { nome: 'Parte 1', mel: 'E4 E4 B3 B3 | G3 G3 B3:2 | E4 B3 G3 B3 | E4:4', cifra: 'Em | G | C | Em' },
        { nome: 'Parte 2', mel: 'E4 B3 E4 B3 | G3 B3 G3:2 | E4 E4 B3 G3 | E4:4', cifra: 'Em | G | C | Em' }]
    },
    misol: {
      titulo: 'Mi, Fá, Sol', autor: 'aquecimento', comp: 4, bpm: 84,
      partes: [
        { nome: 'Subindo', mel: 'E4 F4 G4:2 | G4 F4 E4:2 | E4 E4 F4 G4 | G4 F4 E4:2', cifra: 'C | C | C | C' },
        { nome: 'Descendo', mel: 'G4 G4 F4 F4 | E4 F4 G4:2 | G4 F4 E4 F4 | E4:4', cifra: 'C | C | G | C' }]
    },
    ode: {
      titulo: 'Ode à Alegria', autor: 'Beethoven', comp: 4, bpm: 96,
      partes: [
        { nome: 'Frase 1', mel: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2', cifra: 'C | G | C | C G' },
        { nome: 'Frase 2', mel: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2', cifra: 'C | G | C | G C' }],
      extra: [
        { nome: 'Meio', mel: 'D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2', cifra: 'G | C | G | G' }],
      emSol: {
        desloca: 7, partes: [
          { nome: 'Primeira volta', de: [0, 1], cifra: 'G | G | G | D | G | G | G | D G' }]
      }
    },
    jingle: {
      titulo: 'Jingle Bells', autor: 'J. Pierpont', comp: 4, bpm: 104,
      partes: [
        { nome: 'Frase 1', mel: 'E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4', cifra: 'C | C | C | C' },
        { nome: 'Frase 2', mel: 'F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2', cifra: 'F | C | G | G' },
        { nome: 'Frase 3', mel: 'E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4', cifra: 'C | C | C | C' },
        { nome: 'Final', mel: 'F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4', cifra: 'F | C | G | C' }],
      emSol: { desloca: 7, partes: [{ nome: 'Refrão', de: [0, 1, 2, 3], cifra: 'G | G | G | G | C | G | D | D | G | G | G | G | C | G | D | G' }] }
    },
    parabens: {
      titulo: 'Parabéns pra Você', autor: 'Hill e Hill', comp: 3, bpm: 92, anacruse: 1,
      partes: [
        { nome: 'Frase 1', mel: 'G3:.75 G3:.25 | A3 G3 C4 | B3:2', cifra: 'C | G:2' },
        { nome: 'Frase 2', mel: 'G3:.75 G3:.25 | A3 G3 D4 | C4:2', cifra: 'G | C:2' },
        { nome: 'Frase 3', mel: 'G3:.75 G3:.25 | G4 E4 C4 | B3 A3', cifra: 'C | F:2' },
        { nome: 'Final', mel: 'F4:.75 F4:.25 | E4 C4 D4 | C4:2', cifra: 'C:2 G:1 | C:2' }],
      emSol: { desloca: 7, partes: [{ nome: 'Inteira', de: [0, 1, 2, 3], cifra: 'G | D | D | G | G | C | G:2 D:1 | G' }] }
    },
    montanha: {
      titulo: 'O Rei da Montanha', autor: 'Edvard Grieg', comp: 4, bpm: 88, semAcorde: true,
      partes: [
        { nome: 'Passos', mel: 'E2:.5 F#2:.5 G2:.5 A2:.5 B2:.5 G2:.5 B2', cifra: 'Em' },
        { nome: 'Esconde-esconde', mel: 'A#2:.5 F#2:.5 A#2 A2:.5 F2:.5 A2', cifra: 'Em' },
        { nome: 'A subida', mel: 'E2:.5 F#2:.5 G2:.5 A2:.5 B2:.5 G2:.5 B2:.5 E3:.5 | D3:.5 B2:.5 G2:.5 B2:.5 D3:2', cifra: 'Em | Em' }]
    },
    noite: {
      titulo: 'Noite Feliz', autor: 'Franz Gruber', comp: 3, bpm: 92,
      emSol: {
        desloca: 0, mel: 'D4:1.5 E4:.5 D4 | B3:3 | D4:1.5 E4:.5 D4 | B3:3 | A4:2 A4 | F#4:3 | G4:2 G4 | D4:3 | E4:2 E4 | G4:1.5 F#4:.5 E4 | D4:1.5 E4:.5 D4 | B3:3 | E4:2 E4 | G4:1.5 F#4:.5 E4 | D4:1.5 E4:.5 D4 | B3:3 | A4:2 A4 | C5:1.5 A4:.5 F#4 | G4:3 | B4:3 | G4 D4 B3 | D4:1.5 C4:.5 A3 | G3:3 | r:3',
        partes: [
          { nome: 'Começo', compassos: [0, 8], cifra: 'G | G | G | G | D | D | G | G' },
          { nome: 'Meio', compassos: [8, 16], cifra: 'C | C | G | G | C | C | G | G' },
          { nome: 'Final', compassos: [16, 24], cifra: 'D | D | G | G | G | D | G | G' }]
      }
    },
    saints: {
      titulo: 'When the Saints', autor: 'tradicional', comp: 4, bpm: 108, anacruse: 3,
      emSol: {
        desloca: 0, mel: 'G4 B4 C5 | D5:4 | r G4 B4 C5 | D5:4 | r G4 B4 C5 | D5:2 B4:2 | G4:2 B4:2 | A4:4 | r B4 B4 A4 | G4:3 G4 | B4:2 D5:2 | D5 C5:3 | r:2 B4 C5 | D5:2 B4:2 | G4:2 A4:2 | G4:4 | r:4',
        partes: [{ nome: 'Inteira', cifra: 'G | G | G | G | G | G | D | D | G | G | C | C | G | D | G | G' }]
      }
    },
    grace: {
      titulo: 'Amazing Grace', autor: 'tradicional', comp: 3, bpm: 88, anacruse: 1,
      emSol: {
        desloca: 0, mel: 'D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | D5:3 | D5:2 B4 | D5:2 B4:.5 G4:.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:3 | G4:3',
        partes: [{ nome: 'Inteira', cifra: 'G | G | C | G | G | Em | D | D | G | G | C | G | Em | D | G | G' }]
      }
    },
    casa: {
      titulo: 'House of the Rising Sun', autor: 'tradicional', comp: 6, bpm: 138, pulso: 3,
      dedilha: true, partes: [
        { nome: 'Primeira volta', cifra: 'Am | C | D | Fmaj7 | Am | C | E | E' },
        { nome: 'Segunda volta', cifra: 'Am | C | D | Fmaj7 | Am | E | Am | Am' }]
    },
    elise: {
      titulo: 'Für Elise', autor: 'Beethoven', comp: 3, bpm: 104, anacruse: 1, pulso: 3,
      partes: [
        { nome: 'O tema', mel: 'E4:.5 D#4:.5 | E4:.5 D#4:.5 E4:.5 B3:.5 D4:.5 C4:.5 | A3', cifra: 'Am | Am:1' },
        { nome: 'A resposta', mel: 'r:.5 C3:.5 E3:.5 A3:.5 | B3 r:.5 E3:.5 G#3:.5 B3:.5 | C4', cifra: 'E | Am:1', anacruse: 2 },
        { nome: 'De novo o tema', mel: 'r:.5 E3:.5 E4:.5 D#4:.5 | E4:.5 D#4:.5 E4:.5 B3:.5 D4:.5 C4:.5 | A3', cifra: 'Am | Am:1', anacruse: 2 },
        { nome: 'O fim', mel: 'r:.5 C3:.5 E3:.5 A3:.5 | B3 r:.5 E3:.5 C4:.5 B3:.5 | A3:3', cifra: 'E | Am', anacruse: 2 }]
    }
  };

  // Junta partes numa sequência única: {comp, bpm, notas, acordes, total, anacruse}
  function montar(id, quais) {
    const m = MUSICAS[id], ps = (quais || m.partes.map((_, i) => i)).map((i) => (typeof i === 'string' ? m.extra[0] : m.partes[i]));
    const notas = [], acordes = []; let t = 0;
    const an0 = ps[0].anacruse !== undefined ? ps[0].anacruse : (m.anacruse || 0);
    ps.forEach((p) => {
      const an = p.anacruse !== undefined ? p.anacruse : (m.anacruse || 0);
      const mel = p.mel ? lerMelodia(p.mel) : { notas: [], total: 0 };
      mel.notas.forEach((n) => notas.push(Object.assign({}, n, { t: n.t + t })));
      if (an && acordes.length) acordes[acordes.length - 1].dur += an; // a anacruse soa no acorde anterior
      const cs = lerCifra(p.cifra, m.comp); cs.forEach((c) => acordes.push({ id: c.id, t: c.t + t + an, dur: c.dur }));
      const u = cs[cs.length - 1];
      t += Math.max(mel.total, u.t + u.dur + an);
    });
    return { id, titulo: m.titulo, comp: m.comp, pulso: m.pulso || 1, bpm: m.bpm, anacruse: an0, notas, acordes: juntar(acordes), total: t, semAcorde: m.semAcorde };
  }
  // Versão em que o aluno acompanha com acordes e o app faz a melodia
  function acompanhar(id, quais, trocaIds) {
    const m = MUSICAS[id], s = m.emSol || m, an = m.anacruse || 0;
    let sel = s.partes; if (quais) sel = quais.map((i) => s.partes[i]);
    let mel;
    if (s.mel) {
      mel = lerMelodia(s.mel);
      if (sel[0] && sel[0].compassos) { const a = sel[0].compassos[0] * m.comp, b = sel[sel.length - 1].compassos[1] * m.comp; mel = { notas: mel.notas.filter((n) => n.t >= a - 1e-6 && n.t < b - 1e-6).map((n) => Object.assign({}, n, { t: n.t - a })), total: b - a }; }
    } else if (m.partes && m.partes[0].mel) {
      const j = montar(id, sel[0].de); mel = { notas: j.notas, total: j.total };
    } else mel = { notas: [], total: 0 };
    const acordes = []; let t = an;
    sel.forEach((p) => { const cs = lerCifra(p.cifra, m.comp); cs.forEach((c) => acordes.push({ id: (trocaIds && trocaIds[c.id]) || c.id, t: c.t + t, dur: c.dur })); const u = cs[cs.length - 1]; t += u.t + u.dur; });
    return {
      id, titulo: m.titulo, comp: m.comp, pulso: m.pulso || 1, bpm: m.bpm, anacruse: an, acordes: juntar(acordes), total: Math.max(t, mel.total), dedilha: m.dedilha,
      solo: mel.notas.map((n) => ({ midi: n.midi + (s.desloca || 0), t: n.t, dur: n.dur }))
    };
  }

  const Musicas = { MUSICAS, LUGAR, midiDe, solfejo, solfejoMidi, lerMelodia, lerCifra, montar, acompanhar, juntar };
  raiz.Musicas = Musicas;
  if (typeof module !== 'undefined' && module.exports) module.exports = Musicas;
})(typeof window !== 'undefined' ? window : globalThis);
