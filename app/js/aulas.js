/* O caminho das aulas. Cada aula ensina uma coisa pequena e termina em música.
 *
 * Tipos de passo:
 *   fala     uma ideia por tela, com figura
 *   notas    aprende notas novas: o app espera cada uma
 *   frase    toca um pedaço da melodia sem pressa: o app espera
 *   junto    toca com a banda, do devagar ao normal
 *   acorde   monta o acorde e confere corda por corda
 *   troca    vai e volta entre dois acordes, sem relógio
 *   ritmo    a mão direita: em pedaços, sem relógio e depois com o pulso (batida.js)
 *   acordes  acompanha a música com acordes enquanto o app faz a melodia
 *   show     apresentação final, gravada para você ouvir e mostrar
 */
(function (raiz) {
  'use strict';
  const RITMOS = {
    r1: { nome: 'uma batida por compasso', slots: { 4: 'B.......', 3: 'B.....', 6: 'B.....' } },
    r4: { nome: 'para baixo em cada tempo', slots: { 4: 'B.B.B.B.', 3: 'B.B.B.' } },
    uma: { nome: 'baixo, baixo, baixo, baixo-cima', slots: { 4: 'B.B.B.BC' } },
    duas: { nome: 'baixo, baixo, cima, cima', slots: { 4: 'B.BC.C..' } },
    sobe: { nome: 'baixo e cima sem parar', slots: { 4: 'BCBCBCBC', 3: 'BCBCBC' } },
    dbc: { nome: 'baixo, baixo-cima', slots: { 4: 'B.BCB.BC', 3: 'B.BCBC' } },
    pop: { nome: 'baixo, baixo-cima, cima-baixo-cima', slots: { 4: 'B.BC.CBC', 3: 'B.BCBC' } }
  };

  const FASES = [
    { id: 'f1', nome: 'Primeiras melodias', texto: 'Uma nota de cada vez. É o caminho mais curto até algo que todo mundo reconhece.' },
    { id: 'f2', nome: 'Acordes que viram música', texto: 'Você faz os acordes, o app faz a melodia. Muito tempo para trocar.' },
    { id: 'f3', nome: 'A mão do ritmo', texto: 'Para baixo e para cima, montado peça por peça.' },
    { id: 'f4', nome: 'Som de violeiro', texto: 'Dedilhado, acordes menores e a sua música com a gravação original.' }
  ];

  const AULAS = [
    {
      id: 'a1', fase: 'f1', titulo: 'A primeira levada', musica: 'levada', resumo: 'Três cordas soltas e uma banda atrás de você',
      passos: [
        { t: 'fala', titulo: 'Só três cordas', texto: 'A 1ª corda é a mais fina, perto do chão. Hoje você usa a 1ª, a 2ª e a 3ª, sem apertar nada com a mão esquerda.', fig: 'cordas' },
        { t: 'fala', titulo: 'A palheta', texto: 'Segure entre o polegar e o lado do indicador, com só a pontinha para fora. Toque para baixo, de leve, uma corda por vez.', fig: 'palheta' },
        { t: 'notas', notas: ['E4', 'B3', 'G3'] },
        { t: 'frase', musica: 'levada', partes: [0] },
        { t: 'frase', musica: 'levada', partes: [1] },
        { t: 'junto', musica: 'levada', partes: [0, 1] },
        { t: 'show', musica: 'levada', partes: [0, 1, 0, 1] }]
    },
    {
      id: 'a2', fase: 'f1', titulo: 'Mi, Fá e Sol', musica: 'misol', resumo: 'Os dedos 1 e 3 entram em cena',
      passos: [
        { t: 'fala', titulo: 'Perto do traste', texto: 'Aperte com a ponta do dedo, encostado no traste, sem ficar em cima dele. É a posição que pede menos força.', fig: 'aperto' },
        { t: 'notas', notas: ['F4', 'G4'], junto: ['E4'] },
        { t: 'frase', musica: 'misol', partes: [0] },
        { t: 'frase', musica: 'misol', partes: [1] },
        { t: 'junto', musica: 'misol', partes: [0, 1] },
        { t: 'show', musica: 'misol', partes: [0, 1] }]
    },
    {
      id: 'a3', fase: 'f1', titulo: 'Ode à Alegria', musica: 'ode', resumo: 'Sua primeira melodia de verdade',
      passos: [
        { t: 'notas', notas: ['C4', 'D4'], junto: ['E4', 'F4', 'G4'] },
        { t: 'frase', musica: 'ode', partes: [0] },
        { t: 'frase', musica: 'ode', partes: [1], texto: 'Quase igual à primeira. Só o final muda.' },
        { t: 'junto', musica: 'ode', partes: [0, 1] },
        { t: 'show', musica: 'ode', partes: [0, 1] }]
    },
    {
      id: 'a4', fase: 'f1', titulo: 'Jingle Bells', musica: 'jingle', resumo: 'As mesmas cinco notas, outra música',
      passos: [
        { t: 'fala', titulo: 'Nenhuma nota nova', texto: 'Você já sabe tudo o que esta música pede. Repare como as mesmas cinco notas viram outra coisa.', fig: 'braco', notas: ['C4', 'D4', 'E4', 'F4', 'G4'] },
        { t: 'frase', musica: 'jingle', partes: [0] },
        { t: 'frase', musica: 'jingle', partes: [1] },
        { t: 'frase', musica: 'jingle', partes: [3], texto: 'A frase 3 é igual à primeira. Falta só o final.' },
        { t: 'junto', musica: 'jingle', partes: [0, 1, 2, 3] },
        { t: 'show', musica: 'jingle', partes: [0, 1, 2, 3] }]
    },
    {
      id: 'a5', fase: 'f1', titulo: 'Parabéns pra Você', musica: 'parabens', resumo: 'Para nunca mais faltar violão no aniversário',
      passos: [
        { t: 'notas', notas: ['A3'], junto: ['G3', 'B3', 'C4'] },
        { t: 'frase', musica: 'parabens', partes: [0] },
        { t: 'frase', musica: 'parabens', partes: [1] },
        { t: 'frase', musica: 'parabens', partes: [2] },
        { t: 'frase', musica: 'parabens', partes: [3] },
        { t: 'junto', musica: 'parabens', partes: [0, 1, 2, 3] },
        { t: 'show', musica: 'parabens', partes: [0, 1, 2, 3] }]
    },
    {
      id: 'a6', fase: 'f1', titulo: 'O Rei da Montanha', musica: 'montanha', resumo: 'As cordas graves e um riff que acelera',
      passos: [
        { t: 'fala', titulo: 'Do outro lado', texto: 'Agora as cordas grossas. Cada dedo cuida de uma casa: dedo 1 na casa 1, dedo 2 na casa 2, dedo 3 na casa 3.', fig: 'braco', notas: ['E2', 'F#2', 'G2', 'A2', 'B2'] },
        { t: 'notas', notas: ['E2', 'F#2', 'G2', 'A2', 'B2'] },
        { t: 'frase', musica: 'montanha', partes: [0] },
        { t: 'frase', musica: 'montanha', partes: [1] },
        { t: 'frase', musica: 'montanha', partes: [2] },
        { t: 'junto', musica: 'montanha', partes: [0, 1, 2] },
        { t: 'show', musica: 'montanha', partes: [0, 1, 0, 2], vel: 1.15 }]
    },
    {
      id: 'a7', fase: 'f2', titulo: 'Dois acordes, uma música', musica: 'ode', resumo: 'Sol com um dedo, Ré com três',
      passos: [
        { t: 'fala', titulo: 'Agora você é a banda', texto: 'Um acorde são várias cordas ao mesmo tempo. O app toca a melodia que você já conhece e você faz o fundo.', fig: 'acorde', acorde: 'G1' },
        { t: 'acorde', id: 'G1' },
        { t: 'acorde', id: 'D' },
        { t: 'troca', a: 'G1', b: 'D' },
        { t: 'acordes', musica: 'ode', ritmo: 'r1', trocar: { G: 'G1' } },
        { t: 'show', musica: 'ode', ritmo: 'r1', trocar: { G: 'G1' } }]
    },
    {
      id: 'a8', fase: 'f2', titulo: 'O Sol completo', musica: 'ode', resumo: 'O acorde mais usado do violão',
      passos: [
        { t: 'acorde', id: 'G' },
        { t: 'troca', a: 'G', b: 'D' },
        { t: 'acordes', musica: 'ode', ritmo: 'r1' },
        { t: 'show', musica: 'ode', ritmo: 'r1' }]
    },
    {
      id: 'a9', fase: 'f2', titulo: 'Noite Feliz', musica: 'noite', resumo: 'Três acordes e dois compassos inteiros para trocar',
      passos: [
        { t: 'acorde', id: 'C' },
        { t: 'troca', a: 'G', b: 'C' },
        { t: 'acordes', musica: 'noite', partes: [0, 1], ritmo: 'r1' },
        { t: 'acordes', musica: 'noite', ritmo: 'r1' },
        { t: 'show', musica: 'noite', ritmo: 'r1' }]
    },
    {
      id: 'a10', fase: 'f2', titulo: 'Parabéns com acordes', musica: 'parabens', resumo: 'Os mesmos três acordes, trocando mais rápido',
      passos: [
        { t: 'troca', a: 'C', b: 'G' },
        { t: 'troca', a: 'D', b: 'G' },
        { t: 'acordes', musica: 'parabens', ritmo: 'r1' },
        { t: 'show', musica: 'parabens', ritmo: 'r1' }]
    },
    {
      id: 'a11', fase: 'f3', titulo: 'Batida em cada tempo', musica: 'jingle', resumo: 'A mão direita vira um relógio',
      passos: [
        { t: 'fala', titulo: 'O braço balança', texto: 'O movimento vem do pulso solto, como quem sacode água da mão. Desce tocando, sobe sem encostar, e nunca para.', fig: 'mao', ritmo: 'r4' },
        { t: 'ritmo', ritmo: 'r4', alvo: 72 },
        { t: 'ritmo', ritmo: 'r4', alvo: 76, acordes: ['G', 'D'] },
        { t: 'acordes', musica: 'ode', ritmo: 'r4', vel: 0.8 },
        { t: 'acordes', musica: 'jingle', ritmo: 'r4', vel: 0.85 },
        { t: 'show', musica: 'jingle', ritmo: 'r4', vel: 0.85 }]
    },
    {
      id: 'a12', fase: 'f3', titulo: 'Entra a batida para cima', musica: 'saints', resumo: 'A mão sobe tocando no meio do tempo',
      passos: [
        { t: 'fala', titulo: 'A mão já está subindo', texto: 'Para dar a próxima batida, a mão precisa subir. A batida para cima só aproveita esse caminho. Pegue só as cordas finas, de leve.', fig: 'mao', ritmo: 'sobe' },
        { t: 'ritmo', ritmo: 'sobe', alvo: 64 },
        { t: 'ritmo', ritmo: 'dbc', alvo: 68 },
        { t: 'ritmo', ritmo: 'dbc', alvo: 72, acordes: ['G', 'D'] },
        { t: 'acordes', musica: 'saints', ritmo: 'dbc', vel: 0.75 },
        { t: 'show', musica: 'saints', ritmo: 'dbc', vel: 0.75 }]
    },
    {
      id: 'a13', fase: 'f3', titulo: 'O ritmo de mil músicas', musica: 'saints', resumo: 'Baixo, baixo-cima, cima-baixo-cima',
      passos: [
        { t: 'fala', titulo: 'Uma batida no ar', texto: 'É o ritmo anterior com um truque: no tempo 3 a mão desce sem encostar nas cordas. Ela nunca para.', fig: 'mao', ritmo: 'pop' },
        { t: 'ritmo', ritmo: 'pop', alvo: 68 },
        { t: 'ritmo', ritmo: 'pop', alvo: 72, acordes: ['G'] },
        { t: 'ritmo', ritmo: 'pop', alvo: 72, acordes: ['G', 'D'] },
        { t: 'acordes', musica: 'saints', ritmo: 'pop', vel: 0.7 },
        { t: 'acordes', musica: 'jingle', ritmo: 'pop', vel: 0.75 },
        { t: 'show', musica: 'jingle', ritmo: 'pop', vel: 0.75 }]
    },
    {
      id: 'a14', fase: 'f3', titulo: 'Amazing Grace', musica: 'grace', resumo: 'Chega o Mi menor',
      passos: [
        { t: 'acorde', id: 'Em' },
        { t: 'troca', a: 'G', b: 'Em' },
        { t: 'troca', a: 'Em', b: 'D' },
        { t: 'acordes', musica: 'grace', ritmo: 'r1' },
        { t: 'acordes', musica: 'grace', ritmo: 'dbc' },
        { t: 'show', musica: 'grace', ritmo: 'dbc' }]
    },
    {
      id: 'a15', fase: 'f4', titulo: 'House of the Rising Sun', musica: 'casa', resumo: 'O dedilhado mais famoso do violão',
      passos: [
        { t: 'fala', titulo: 'Baixo, sobe, desce', texto: 'Segure o acorde e toque uma corda por vez: a mais grossa do acorde, depois a 3ª, a 2ª, a 1ª, e volta pela 2ª e pela 3ª.', fig: 'acorde', acorde: 'Am' },
        { t: 'acorde', id: 'Am' },
        { t: 'acorde', id: 'E' },
        { t: 'acorde', id: 'Fmaj7' },
        { t: 'troca', a: 'Am', b: 'C' },
        { t: 'troca', a: 'D', b: 'Fmaj7' },
        { t: 'frase', musica: 'casa', partes: [0], dedilhado: true },
        { t: 'frase', musica: 'casa', partes: [1], dedilhado: true },
        { t: 'junto', musica: 'casa', partes: [0, 1], dedilhado: true },
        { t: 'show', musica: 'casa', partes: [0, 1], dedilhado: true }]
    },
    {
      id: 'a16', fase: 'f4', titulo: 'Für Elise', musica: 'elise', resumo: 'O tema que todo mundo conhece',
      passos: [
        { t: 'notas', notas: ['D#4', 'G#3', 'E3', 'C3'], junto: ['E4', 'B3', 'D4', 'C4', 'A3'] },
        { t: 'frase', musica: 'elise', partes: [0] },
        { t: 'frase', musica: 'elise', partes: [1] },
        { t: 'frase', musica: 'elise', partes: [2] },
        { t: 'frase', musica: 'elise', partes: [3] },
        { t: 'junto', musica: 'elise', partes: [0, 1, 2, 3] },
        { t: 'show', musica: 'elise', partes: [0, 1, 2, 3] }]
    }
  ];

  // Dedos que ajudam em cada troca (chaves em ordem alfabética)
  const DICAS = {
    'D-G1': 'O dedo 3 anda uma corda: da 1ª para a 2ª, sempre na casa 3. Ele chega primeiro e os outros dois pousam em volta.',
    'D-G': 'O dedo 3 fica sempre na casa 3: só muda da 1ª para a 2ª corda. Deixe ele guiar.',
    'C-G': 'Os dedos 1 e 2 andam juntos. Pense no desenho inteiro, não dedo por dedo.',
    'Em-G': 'Se montar o Em com os dedos 1 e 2, o dedo 1 nem sai do lugar.',
    'D-Em': 'Solte tudo de uma vez e pouse os dois dedos do Em juntos, lado a lado.',
    'Am-C': 'Os dedos 1 e 2 ficam parados. Só o dedo 3 se mexe.',
    'D-Fmaj7': 'Nenhum dedo em comum: levante os três juntos e pouse já no desenho novo.',
    'Am-E': 'É o mesmo desenho, uma corda ao lado.',
    'Am-Em': 'Os dedos 2 e 3 andam juntos para a corda vizinha.',
    'Am-Fmaj7': 'O dedo 1 fica parado na 2ª corda.'
  };
  const dica = (a, b) => DICAS[[a, b].sort().join('-')] || 'Levante os dedos juntos e pouse já no desenho do próximo acorde.';

  const Aulas = { FASES, AULAS, RITMOS, dica };
  raiz.Aulas = Aulas;
  if (typeof module !== 'undefined' && module.exports) module.exports = Aulas;
})(typeof window !== 'undefined' ? window : globalThis);
