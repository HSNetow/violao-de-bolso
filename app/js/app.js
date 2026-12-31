/* As telas: Hoje, Batidas, Trocas, Músicas e Mais. */
(function () {
  'use strict';
  const { el, icone, estrelas, aviso } = window.UI;
  const E = window.Estado, A = window.Aulas, M = window.Musicas, T = window.Teoria, L = window.Aula, S = window.Som, W = window.Minhas, B = window.Batida, R = window.Treino;
  const VERSAO = '2026.12.31';
  const main = document.getElementById('conteudo'), abas = document.getElementById('abas');
  let aba = 'hoje', sub = null;
  const nomeAc = (id) => T.ACORDES[id].nome;

  const ABAS = [['hoje', 'Hoje', 'hoje'], ['batidas', 'Batidas', 'batida'], ['trocas', 'Trocas', 'troca'], ['musicas', 'Músicas', 'musica'], ['mais', 'Mais', 'ajustes']];
  function ir(a, s) { aba = a; sub = s || null; desenhar(); scrollTo(0, 0); }
  function desenhar() {
    abas.replaceChildren(...ABAS.map(([id, nome, ic]) => el('button', { class: id === aba ? 'on' : '', 'aria-current': id === aba ? 'page' : null, onclick: () => ir(id) }, icone(ic), nome)));
    main.replaceChildren(...[].concat(!E.d.boasVindas ? boasVindas() : sub ? sub() : TELAS[aba]()).filter(Boolean)); abas.hidden = !E.d.boasVindas;
  }

  function boasVindas() {
    return [el('section', { class: 'boas' }, el('h1', null, 'Violão de Bolso'), el('p', { class: 'guia' }, 'Treino de batida e de troca de acordes. Você toca, o app escuta e conta.'),
      el('div', { class: 'boas-fig' }, window.Figuras.posicao()),
      el('p', null, 'Não precisa de fone. O app desconta o som dele mesmo e escuta só o violão.'),
      el('button', { class: 'bt', onclick: () => { E.d.boasVindas = true; E.salvar(); desenhar(); } }, 'Começar'))];
  }

  const par = (t) => el('span', { class: 'it-par' }, el('i', null, nomeAc(t.a)), icone('troca'), el('i', null, nomeAc(t.b)));
  const marca = (n, alvo, oque) => el('span', { class: 'it-n' + (n >= alvo ? ' ok' : '') }, n || '–', el('small', null, oque));
  const linhaSeq = (q, prox) => { const m = R.recSeq(q); return el('li', null, el('button', { class: 'item' + (q === prox ? ' atual' : ''), onclick: () => R.seq(q) }, el('span', { class: 'it-t' }, el('b', { class: 'it-seq' }, R.semRepetir(q.ac).map((a) => el('i', null, nomeAc(a)))), el('small', null, q.sobre)), marca(m, q.alvo, `de ${q.alvo}`))); };
  const TELAS = {
    hoje() {
      const d = R.dia(), dias = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], linha = (ic, t, desc, f) => el('li', null, el('button', { class: 'item', onclick: f }, el('span', { class: 'it-ic' }, icone(ic)), el('span', { class: 'it-t' }, el('b', null, t), desc), icone('seta')));
      return [
        el('div', { class: 'semana' }, el('div', { class: 'dias' }, E.semana().map((x, i) => el('span', { class: (x.feito ? 'feito ' : '') + (x.hoje ? 'hoje' : '') }, dias[i]))), el('span', { class: 'miudo' }, E.minutosHoje() ? `${E.minutosHoje()} min hoje` : 'Dez minutos já contam')),
        el('button', { class: 'destaque', onclick: () => window.Piloto.abrir() }, el('span', { class: 'olho' }, E.d.piloto.vezes ? `Aula nova · feita ${E.d.piloto.vezes} ${E.d.piloto.vezes > 1 ? 'vezes' : 'vez'}` : 'Aula nova · uns 5 minutos'), el('b', null, 'A batida, comigo'), el('span', null, 'Toco junto, vou sumindo, e no fim vira música.'), el('span', { class: 'play' }, icone('play'))),
        el('button', { class: 'destaque fim treino', onclick: () => R.hoje() }, el('span', { class: 'olho' }, 'Uns 10 minutos'), el('b', null, 'Treino de hoje'), el('span', null, 'Primeiro a batida, depois as trocas, depois os dois juntos.'), el('span', { class: 'play' }, icone('play'))),
        el('section', { class: 'fase' }, el('h2', null, 'O que tem nele'), el('p', { class: 'guia' }, 'Ou toque em um só para treinar separado.'), el('ol', { class: 'lista' },
          linha('batida', 'Batida', B.setas(d.batida.id), () => R.batida(d.batida)),
          d.trocas.map((t) => linha('troca', R.titulo(t), el('small', null, R.recTroca(t) ? `Sua marca: ${R.recTroca(t)} por minuto` : t.como), () => R.troca(t))),
          linha('musica', R.semRepetir(d.seq.ac).map(nomeAc).join(' '), el('small', null, d.seq.sobre), () => R.seq(d.seq)))),
        el('button', { class: 'bt leve largo', onclick: () => L.afinar() }, icone('afinar'), 'Afinar o violão')];
    },
    batidas() {
      const d = R.dia();
      return [el('div', { class: 'cab' }, el('h1', null, 'Batidas'), el('p', { class: 'guia' }, 'A mão direita desce nos números e sobe no "e". O app toca duas vezes, depois é você. O número é a velocidade que você já segurou.')),
        el('ol', { class: 'lista' }, R.BATIDAS.map((b) => el('li', null, el('button', { class: 'item' + (b === d.batida ? ' atual' : ''), onclick: () => R.batida(b) }, el('span', { class: 'it-t' }, el('b', null, b.nome), B.setas(b.id)), marca(R.recBatida(b), b.alvo, `de ${b.alvo}`)))))];
    },
    trocas() {
      const prox = R.dia().trocas[0];
      return [el('div', { class: 'cab' }, el('h1', null, 'Trocas'), el('p', { class: 'guia' }, 'Um minuto indo e voltando entre dois acordes, das trocas mais fáceis para as mais difíceis. O número é a sua melhor marca.')),
        ...R.GRUPOS.map((g, i) => el('section', { class: 'fase' }, el('h2', null, g.nome), el('p', { class: 'guia' }, g.texto), el('ol', { class: 'lista' }, R.TROCAS.filter((t) => t.g === i).map((t) => el('li', null, el('button', { class: 'item' + (t === prox ? ' atual' : ''), onclick: () => R.troca(t) }, par(t), el('span', { class: 'it-t' }, el('small', null, t.como)), marca(R.recTroca(t), R.META[0], 'por min')))))))];
    },
    aulas() {
      const p = E.proxima();
      return [voltar('Mais'), el('div', { class: 'cab' }, el('h1', null, 'Aulas de melodia'), el('p', { class: 'guia' }, 'Músicas conhecidas, uma nota de cada vez, até chegar nos acordes.')), ...A.FASES.map((f) => el('section', { class: 'fase' }, el('h2', null, f.nome), el('p', { class: 'guia' }, f.texto), el('ol', { class: 'lista' }, A.AULAS.filter((a) => a.fase === f.id).map((a) => { const e = E.aula(a.id), n = A.AULAS.indexOf(a) + 1; return linhaAula(n, a, e, a === p); }))))];
    },
    musicas() {
      const curso = Object.entries(M.MUSICAS).filter(([id]) => A.AULAS.some((a) => a.passos.some((p) => p.t === 'show' && p.musica === id) && E.aula(a.id).feita));
      const prox = R.dia().seq;
      return [
        el('section', { class: 'fase' }, el('h1', null, 'Sequências'), el('p', { class: 'guia' }, 'Batida e troca juntas, com baixo e bumbo. Você escolhe a batida.'), el('ol', { class: 'lista' }, R.SEQS.map((q) => linhaSeq(q, prox)))),
        el('section', { class: 'fase' }, el('h2', null, 'Com a gravação original'), el('p', { class: 'guia' }, 'O app acha onde cada acorde troca e você toca junto.'),
          el('ol', { class: 'lista' }, W.todas().map((m) => { const as = W.aulas(m.id), f = as.filter((a) => E.aula(a.id).feita).length; return el('li', null, el('button', { class: 'item', onclick: () => ir('musicas', () => paginaMusica(m.id)) }, el('span', { class: 'it-ac' }, m.acordes.slice(0, 3).map((a) => el('i', null, nomeAc(a)))), el('span', { class: 'it-t' }, el('b', null, m.titulo), el('small', null, m.autor + (f ? ` · ${f} de ${as.length} aulas` : ''))), icone('seta'))); })),
          el('button', { class: 'bt leve largo', onclick: () => ir('musicas', novaMusica) }, 'Adicionar outra música')),
        curso.length ? el('section', { class: 'fase' }, el('h2', null, 'Das aulas de melodia'), el('ol', { class: 'lista' }, curso.map(([id, m]) => { const mod = (x) => A.AULAS.some((a) => E.aula(a.id).feita && a.passos.some((p) => p.t === 'show' && p.musica === id && !!p.ritmo === (x === 'acordes'))); return el('li', { class: 'duplo' }, el('span', { class: 'it-t' }, el('b', null, m.titulo), el('small', null, m.autor)), mod('melodia') ? el('button', { class: 'bt mini leve', onclick: () => L.tocarMusica(id, 'melodia') }, m.dedilha ? 'Dedilhado' : 'Melodia') : null, mod('acordes') ? el('button', { class: 'bt mini leve', onclick: () => L.tocarMusica(id, 'acordes') }, 'Acordes') : null); }))) : null];
    },
    mais() {
      const item = (ic, t, d, f) => el('li', null, el('button', { class: 'item', onclick: f }, el('span', { class: 'it-ic' }, icone(ic)), el('span', { class: 'it-t' }, el('b', null, t), el('small', null, d)), icone('seta')));
      return [
        el('section', { class: 'fase' }, el('h1', null, 'Mais'), el('ol', { class: 'lista' }, item('afinar', 'Afinador', 'Afine antes de tocar', () => L.afinar()), item('musica', 'Acordes', 'Desenho e som de cada um', () => ir('mais', dicionario)), item('mic', 'O que o app está ouvindo', 'Toque uma nota e veja a resposta', () => testar()), item('aulas', 'Aulas de melodia', 'Músicas conhecidas, nota por nota', () => ir('mais', TELAS.aulas)))),
        ajustes()];
    }
  };
  function linhaAula(n, a, e, atual) { return el('li', null, el('button', { class: 'item' + (atual ? ' atual' : ''), onclick: () => L.fazerAula(a.id) }, el('span', { class: 'it-num' + (e.feita ? ' ok' : '') }, e.feita ? icone('check') : n), el('span', { class: 'it-t' }, el('b', null, a.titulo), el('small', null, a.resumo)), e.feita ? estrelas(e.estrelas) : icone('seta'))); }
  const voltar = (t) => el('button', { class: 'voltar', onclick: () => ir(aba) }, icone('seta'), t);

  // ---------- uma música do aluno ----------
  function paginaMusica(id) {
    const m = W.achar(id), g = W.linha(m), as = W.aulas(id), pr = as.find((a) => !E.aula(a.id).feita), est = el('p', { class: 'miudo' }, 'Procurando a gravação neste aparelho...');
    const arq = el('input', { type: 'file', accept: 'audio/*,.mp3,.m4a', hidden: true, 'aria-label': 'Arquivo de áudio' }), bt = el('button', { class: 'bt leve largo', onclick: () => arq.click() }, 'Escolher a gravação'), cx = el('div', { class: 'cartao' }, el('b', null, 'Gravação original'), est, bt, arq); let tem = false;
    const lista = el('ol', { class: 'lista' }); const pintar = () => lista.replaceChildren(...as.map((a, i) => { const e = E.aula(a.id); return el('li', null, el('button', { class: 'item' + (a === pr ? ' atual' : ''), onclick: () => { if (a.grav && !(tem && W.linha(m))) { aviso('Esta aula precisa da gravação. Escolha o arquivo acima.'); cx.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } L.fazerAula(a.id); } }, el('span', { class: 'it-num' + (e.feita ? ' ok' : '') }, e.feita ? icone('check') : i + 1), el('span', { class: 'it-t' }, el('b', null, a.titulo), el('small', null, a.resumo)), e.feita ? estrelas(e.estrelas) : icone('seta'))); }));
    const pronto = async (b, novo) => {
      if (!W.linha(m) || (novo && !m.linha)) { est.textContent = 'Ouvindo a música para achar cada troca de acorde...'; bt.hidden = true; try { const r = await W.analisar(id, b, (p) => { est.textContent = `Ouvindo a música... ${Math.round(p * 100)}%`; }); if (r && r.confianca < 0.62) aviso('A música tem trechos que não combinam com estes acordes. Alguns pontos podem sair errados.'); } catch (e) { est.textContent = 'Não consegui ler este arquivo. Tente MP3 ou M4A.'; bt.hidden = false; return; } ir('musicas', () => paginaMusica(id)); return; }
      tem = true; est.textContent = 'Pronta neste aparelho. Ela não é enviada para lugar nenhum.'; bt.textContent = 'Trocar o arquivo'; bt.hidden = false; pintar();
    };
    arq.addEventListener('change', async () => { const f = arq.files[0]; if (!f) return; try { await W.Arquivos.gravar(id, f); } catch (e) { aviso('Sem espaço para guardar o arquivo. Ele vale só para agora.'); } pronto(f, true); });
    W.Arquivos.obter(id).then((b) => { if (b) pronto(b); else est.textContent = 'Escolha o arquivo de áudio desta música (MP3 ou M4A). Ele fica só neste aparelho.'; }); pintar();
    const capo = g && g.capo ? el('label', { class: 'chave' }, el('input', { type: 'checkbox', checked: !!E.d.config.capo, onchange: (e) => { E.d.config.capo = e.target.checked; E.salvar(); ir('musicas', () => paginaMusica(id)); } }), el('span', null, el('b', null, 'Tenho capotraste'), el('small', null, E.d.config.capo ? `Use na casa ${g.capo}.` : `A gravação pede capotraste na casa ${g.capo}. Sem ele, eu desço o tom da música, que fica um pouco mais lenta.`))) : null;
    return [voltar('Músicas'), el('div', { class: 'cab' }, el('h1', null, m.titulo), el('p', { class: 'guia' }, m.autor), el('div', { class: 'chips' }, m.acordes.map((a) => el('span', null, nomeAc(a))))), cx, capo, lista,
      m.propria ? el('button', { class: 'bt leve largo', onclick: async () => { delete E.d.outras[id]; delete E.d.analises[id]; E.salvar(); W.Arquivos.gravar(id, null).catch(() => {}); ir('musicas'); } }, 'Remover esta música') : null];
  }
  function novaMusica() {
    const tit = el('input', { type: 'text', id: 'nm-t', autocomplete: 'off', maxlength: 60 }), aut = el('input', { type: 'text', id: 'nm-a', autocomplete: 'off', maxlength: 60 }), sel = new Set(), arq = el('input', { type: 'file', id: 'nm-f', accept: 'audio/*,.mp3,.m4a' });
    const ids = ['C', 'D', 'E', 'Em', 'Fmaj7', 'G', 'A', 'Am', 'Am7', 'Bm7', 'Dm', 'Dsus2', 'Cadd9'], chips = el('div', { class: 'chips toque' }, ids.map((a) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: (e) => { const on = !sel.delete(a); if (on) sel.add(a); e.currentTarget.setAttribute('aria-pressed', on); } }, nomeAc(a))));
    const est = el('p', { class: 'miudo', role: 'status' }), bt = el('button', { class: 'bt largo', onclick: async () => {
      if (!tit.value.trim() || sel.size < 2 || !arq.files[0]) { est.textContent = 'Preciso do nome, de pelo menos dois acordes e do arquivo.'; return; } bt.disabled = true;
      const id = 'm' + Date.now().toString(36), m = { id, titulo: tit.value.trim(), autor: aut.value.trim() || 'sua música', acordes: ids.filter((a) => sel.has(a)), propria: true };
      try { const r = await window.Analise.analisarBlob(arq.files[0], m, (p) => { est.textContent = `Ouvindo a música... ${Math.round(p * 100)}%`; }); m.bpm = Math.round(60 / r.batida); m.ritmo = 'dbc'; m.volta = r.acordes.filter((a) => a[1]).slice(0, 6).map((a) => a[1]).join(' '); m.acordes = m.acordes.filter((a) => r.acordes.some((x) => x[1] === a)); if (m.acordes.length < 2) throw new Error('poucos'); (E.d.outras = E.d.outras || {})[id] = m; E.d.analises[id] = r; E.salvar(); await W.Arquivos.gravar(id, arq.files[0]); ir('musicas', () => paginaMusica(id)); } catch (e) { est.textContent = e.message === 'poucos' ? 'Não encontrei esses acordes na gravação. Confira a cifra.' : 'Não consegui ler este arquivo. Tente MP3 ou M4A.'; bt.disabled = false; }
    } }, 'Montar as aulas');
    const campo = (r, c) => el('div', { class: 'campo' }, el('label', { for: c.id }, r), c);
    return [voltar('Músicas'), el('div', { class: 'cab' }, el('h1', null, 'Outra música'), el('p', { class: 'guia' }, 'Procure a cifra na internet e marque os acordes. Com o arquivo de áudio, o app acha sozinho onde cada um entra.')), campo('Nome da música', tit), campo('Artista', aut), el('div', { class: 'campo' }, el('span', null, 'Acordes da cifra'), chips), campo('Arquivo de áudio', arq), bt, est];
  }

  // ---------- ferramentas ----------
  function dicionario() {
    const b = new window.Braco(), dica = el('p', { class: 'guia' }), nm = el('h1'), ids = ['E', 'Em', 'Am', 'A', 'D', 'G', 'C', 'Fmaj7', 'Dm', 'Am7', 'Bm7', 'Dsus2', 'D69', 'G1', 'Em7', 'Gww', 'Dsus4', 'A7sus4', 'Cadd9']; let at = 'Em';
    const chips = el('div', { class: 'chips toque' }), ver = (id) => { at = id; b.acorde(id); nm.textContent = nomeAc(id); dica.textContent = T.ACORDES[id].extenso + '. ' + T.ACORDES[id].dica; [...chips.children].forEach((c, i) => c.setAttribute('aria-pressed', ids[i] === id)); };
    chips.append(...ids.map((id) => el('button', { onclick: () => ver(id) }, id === 'G1' ? 'G fácil' : id === 'Gww' ? 'G âncora' : nomeAc(id)))); ver(at);
    return [voltar('Mais'), el('div', { class: 'cab' }, nm), el('div', { class: 'cartao' }, b.el), dica, el('button', { class: 'bt largo', onclick: async () => { try { await S.preparar(); S.acorde(at, S.agora() + 0.03, 0.6, S.mestre); } catch (e) { aviso(e.message); } } }, icone('som'), 'Ouvir'), chips];
  }
  const testar = () => L.abrir('O que o app está ouvindo', async (s) => {
    const nota = el('div', { class: 'au-grande' }, '–'), nv = el('i'), hist = el('p', { class: 'au-lembre' }, ''); s.cena({ titulo: 'Toque uma corda', texto: 'Mostro a nota que entendi e a força do som que chega.', braco: true, meio: el('div', { class: 'au-nota' }, nota, el('div', { class: 'nivel' }, nv), hist) }); let v = [], n = 0;
    s.ouvir((q) => { nv.style.width = Math.max(0, Math.min(100, q.somDb * 2.4)) + '%'; if (q.ataque) { v = []; n++; hist.textContent = `${n} ${n > 1 ? 'batidas ouvidas' : 'batida ouvida'}`; } if (q.conf > 0.85 && q.temSom) { v.push(Math.round(T.midiDeFreq(q.f0))); if (v.length === 5) { const m = [...v].sort((a, b) => a - b)[2], l = Object.keys(M.LUGAR).find((k) => M.midiDe(k) === m); nota.textContent = M.solfejoMidi(m); if (l) { const [corda, casa, dedo] = M.LUGAR[l]; s.braco.nota({ corda, casa, dedo }); s.braco.vibrar(corda); } } } });
    await s.escolher([{ texto: 'Fechar', forte: true, v: 1 }]);
  });
  function ajustes() {
    const cx = el('section', { class: 'fase' }, el('h2', null, 'Seu progresso')), arq = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'Arquivo de progresso' });
    const baixar = (blob, nome) => { const a = el('a', { href: URL.createObjectURL(blob), download: nome }); document.body.append(a); a.click(); a.remove(); };
    arq.addEventListener('change', async () => { try { E.importar(await arq.files[0].text()); aviso('Progresso carregado.'); ir('hoje'); } catch (e) { aviso('Este arquivo não é um progresso do app.'); } }); const sons = el('div');
    window.Diario.listar().then((l) => { if (!l.length) return; sons.append(el('div', { class: 'cartao' }, el('b', null, `${l.length} ${l.length > 1 ? 'sons que eu não entendi' : 'som que eu não entendi'}`), el('p', { class: 'miudo' }, 'Guardados quando você tocou em "Toquei certo". Com eles dá para corrigir a escuta para o seu violão.'), el('div', { class: 'linha-bt' }, el('button', { class: 'bt mini', onclick: async () => { const fs = window.Diario.arquivos(l); try { if (navigator.canShare && navigator.canShare({ files: fs })) await navigator.share({ files: fs }); else fs.forEach((f) => baixar(f, f.name)); } catch (e) { if (e.name !== 'AbortError') aviso('Não consegui compartilhar.'); } } }, 'Enviar'), el('button', { class: 'bt mini leve', onclick: async () => { await window.Diario.limpar(); desenhar(); } }, 'Apagar')))); });
    let certeza = false; const zerar = el('button', { class: 'bt mini leve', onclick: () => { if (!certeza) { certeza = true; zerar.textContent = 'Apagar mesmo?'; setTimeout(() => { certeza = false; zerar.textContent = 'Recomeçar do zero'; }, 4000); return; } E.zerar(); ir('hoje'); } }, 'Recomeçar do zero');
    cx.append(sons, el('div', { class: 'linha-bt' }, el('button', { class: 'bt mini leve', onclick: () => baixar(new Blob([E.exportar()], { type: 'application/json' }), 'violao-progresso.json') }, 'Salvar cópia'), el('button', { class: 'bt mini leve', onclick: () => arq.click() }, 'Carregar cópia'), zerar, arq),
      el('p', { class: 'miudo' }, `Versão ${VERSAO}. Sons de violão: GuitarSet (Xi, Bittner, Pauwels, Ye e Bello, 2018), licença CC BY 4.0, recortados.`), el('button', { class: 'bt mini leve', onclick: atualizar }, 'Atualizar o app')); return cx;
  }
  async function atualizar() { try { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch (e) { /* recarrega assim mesmo */ } location.reload(); }

  window.App = { desenhar, ir, VERSAO };
  desenhar();

  if ('serviceWorker' in navigator && window.isSecureContext && !window.__micFalso) {
    const tinha = !!navigator.serviceWorker.controller; let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha || recarregou || document.querySelector('.aula')) return; recarregou = true; location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  }
})();
