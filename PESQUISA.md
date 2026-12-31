# Pesquisa: como funcionam os apps pagos de violão (novembro de 2026)

Preços em dólar, das lojas dos EUA. No Brasil os valores mudam e as promoções são frequentes;
confira dentro do app antes de assinar.

## Os principais apps

### Simply Guitar (JoyTunes / Simply) — o que você já assinou

- **Como ensina:** começa por um questionário (já toca? o que quer aprender?) e monta um
  "caminho de cursos". O primeiro curso, *Guitar Basics 1*, é o único grátis e precisa ser
  concluído antes do resto. A ordem é: notas soltas e casas → acordes abertos →
  *Strumming Basics* (palhetada para baixo e para cima, padrões, trocar acorde enquanto toca)
  → músicas.
- **Microfone:** escuta pelo microfone do celular e diz se o acorde ou a nota estão certos e se
  você está no tempo. Funciona com violão e guitarra; ambiente silencioso ajuda.
- **Músicas:** trechos curtos no começo (uns 20 segundos), músicas conhecidas de pop e rock.
- **Gamificação:** estrelas, músicas desbloqueadas, sequência de dias, medalhas e lembretes.
  A comparação mais comum nas análises é com o Duolingo.
- **Preço:** a loja da Apple lista compras de US$ 19,99 a US$ 199,99. Análises citam cerca de
  US$ 120 a 150 por ano, 3 meses por US$ 59,99 e vitalício por US$ 299,99. Teste grátis de 7 dias.
- **Críticas:** a detecção às vezes julga errado o acorde; pouco conteúdo depois do básico.

### Yousician

- **Como ensina:** estilo videogame, parecido com Guitar Hero: as notas e acordes vêm numa pista
  rolante e você toca quando passam pela linha. Também faz questionário inicial.
- **Microfone:** usa o microfone do aparelho por padrão, ou uma interface de áudio ligada na
  guitarra. Dá nota para acerto e para tempo, em tempo real.
- **Preço:** US$ 19,99 por mês ou US$ 119,99 por ano; Premium+ a US$ 29,99 por mês.
  Teste de 7 dias.
- **Críticas:** reclamações sobre o julgamento do tempo; adultos e quem já toca acham o formato
  de jogo cansativo; teoria rasa.

### Fender Play

- **Como ensina:** aulas em vídeo com professor, num caminho estruturado por estilo
  (rock, pop, folk...). O foco é o vídeo, não a correção pelo microfone.
- **Preço:** cerca de US$ 9,99 por mês ou US$ 89,99 por ano, teste de 30 dias (fontes mais antigas).
- **Para quem:** iniciante total que prefere ver alguém tocando.

### JustinGuitar

- **Como ensina:** curso para iniciantes em "estágios", com poucos acordes por vez, muito
  respeitado. O site é gratuito.
- **Troca de 1 minuto:** o exercício mais famoso dele. Escolha dois acordes, cronometre 1 minuto
  e conte quantas trocas limpas você faz. Meta do estágio 1: 40 trocas (pares A e D);
  objetivo final: 60 por minuto, uma por segundo.

### Apps que reconhecem acordes, mas não dão aula

- **Chord ai** (US$ 69,99/ano), **Moises** (US$ 39,99/ano), **Strum** (US$ 49,99/ano):
  tiram os acordes de uma gravação ou vídeo. Não corrigem o que você toca.

## O que eles têm em comum

1. **Onboarding com nível:** perguntam se você já toca e adaptam o caminho.
2. **Trilha bloqueada:** você só avança depois de completar a lição anterior.
3. **Microfone dando nota:** acorde certo/errado e batida no tempo/fora do tempo.
4. **Pista rolante** (Yousician, Simply): o que tocar vem chegando numa linha do tempo.
5. **Músicas em pedaços:** treinar a parte e depois a música inteira, com velocidade reduzida.
6. **Gamificação:** estrelas por lição, XP, dias seguidos, meta diária, medalhas.
7. **Ferramentas:** afinador, metrônomo, biblioteca de acordes.

## Como o reconhecimento por microfone funciona

Os apps comerciais não divulgam o algoritmo. A técnica pública clássica, usada em pesquisa
e em projetos abertos, é:

1. Transformar o som em espectro (FFT).
2. Somar a energia de cada nota em 12 classes (Dó, Dó#, ..., Si), o **cromagrama**.
3. Comparar com **moldes** de acordes e escolher o mais parecido.

O detalhe que faz diferença num app de aula: o app **já sabe qual acorde você deveria tocar**.
Então ele não precisa adivinhar entre centenas de acordes; só precisa confirmar se é o esperado,
entre os poucos que aparecem na lição. Isso é bem mais confiável que reconhecer qualquer acorde.

Para o ritmo, usa-se **detecção de ataques** (onset detection): um salto de energia no espectro
marca o instante da palhetada, comparado com o tempo do metrônomo. O atraso do celular
(som saindo e entrando) precisa ser calibrado.

## Segunda rodada: por que o Simply Guitar "parece música" e o nosso não parecia

Depois de testar a primeira versão, a sensação foi de curso de exercícios, não de música.
A pesquisa mostrou de onde vem a diferença:

- **Faixa de acompanhamento.** No Simply, cada lição termina com o que você praticou tocado por
  cima de uma banda. Reviewers descrevem como "tocar com músicos em vez de fazer exercício".
- **A sua parte é mínima.** Nas primeiras lições é uma nota ou uma batida por compasso sobre a
  faixa cheia. A banda faz soar como música; o aluno precisa acertar pouco.
- **Música primeiro.** Professores de adultos recomendam que as primeiras sessões já soem como
  uma música de verdade, ainda que simplificada. É o que mais segura a motivação.
- **Modo "espere por mim"** e velocidades de 60/80/100% (Simply Piano).

O que mudou no Violão de Bolso por causa disso:

- **Banda de acompanhamento** (bateria e baixo sintetizados) nas músicas e nos desafios.
  Não usamos a gravação original nem a melodia cantada, por direitos autorais.
- **"Ouvir como fica"**: a banda toca o refrão com um violão guia.
- **"Sua música"** no topo da tela inicial: a música escolhida, os acordes que faltam e um botão
  para o próximo passo. As músicas não ficam mais trancadas atrás de desafios.
- As lições de acorde ficam sempre abertas, e as unidades do curso aparecem recolhidas.

Fontes desta rodada:
- https://guitar.com/reviews/accessories/simply-guitar-review/
- https://www.riffhard.com/how-to-use-simply-guitar/
- https://stringshock.com/simply-guitar-app-review/
- https://www.musicradar.com/reviews/simply-piano-review
- https://tonypolecastro.com/learn/why-adults-quit-guitar/
- https://www.picktoplayguitar.com/learn-guitar-blog/learn-guitar-adult-beginners-sw-london-emne5

## O que o Violão de Bolso pegou de cada um

| Ideia | De onde | Como ficou |
|---|---|---|
| Questionário inicial e teste de nivelamento | Simply, Yousician | Boas-vindas + teste com 12 acordes |
| Trilha bloqueada com estrelas | Simply, Duolingo | 8 unidades, 41 lições, 1 a 3 estrelas |
| Microfone confere acorde | Simply, Yousician | Cromagrama + moldes feitos a partir da posição dos dedos |
| Pista rolante | Yousician | Blocos de acorde + setas ↓ ↑ passando pela linha |
| Palhetada para baixo → para cima → padrões | Simply (Strumming Basics) | Unidades 1 e 6, ritmo universal ↓ ↓↑ ↑↓↑ |
| Troca de 1 minuto | JustinGuitar | Lições de troca com metas de 10/20/30 e recorde |
| Música por partes e velocidade reduzida | Simply, Yousician | Seções + velocidade 50–100% + 3 níveis de ritmo |
| Sequência de dias, meta diária, medalhas | Simply, Duolingo | Dias seguidos, minutos tocados por dia, 19 conquistas |
| Afinador, metrônomo, dicionário | todos | Aba Treino |
| Indicar corda abafada | — | Bolinhas verde/vermelho embaixo do diagrama |

O que ficou de fora de propósito: vídeo-aulas (Fender Play), backing tracks com a gravação
original (direitos autorais) e letras das músicas (só a sequência de acordes).

## Fontes

- Simply Guitar na App Store: https://apps.apple.com/us/app/id1476695335
- Análise detalhada do Simply Guitar (Screenwise): https://screenwiseapp.com/guides/simply-guitar-app-deep-dive-is-it-the-best-way-to-learn-guitar
- Análise do Simply Guitar (Guitar Chalk): https://www.guitarchalk.com/simply-guitar-review/
- Comparação de 9 apps com "IA": https://aitoolsbakery.com/?p=18814
- Análise do Yousician (Guitar Chalk): https://www.guitarchalk.com/yousician-review/
- Análise do Yousician (Beginner Guitar HQ): https://beginnerguitarhq.com/yousician-guitar-review
- Fender Play x JustinGuitar: https://www.guitarchalk.com/fender-play-vs-justinguitar/
- Troca de 1 minuto (JustinGuitar): https://justinguitar.com/guitar-lessons/one-minute-changes-exercise-b1-110
- Rotina do estágio 1 (JustinGuitar): https://justinguitar.com/guitar-lessons/stage-1-practice-schedule-bc-119
- Reconhecimento de acordes por moldes (FMP, AudioLabs Erlangen): https://audiolabs-erlangen.de/resources/MIR/FMP/C5/C5S2_ChordRec_Templates.html
- Detector de acordes em navegador com cromagrama: https://samyooole.github.io/blog/jekyll/2024/07/18/swatch.html
- Acordes de referência (só a sequência, sem letra):
  - Wonderwall: https://pg.zachmanson.com/tab/oasis/wonderwall-chords-165916
  - Hurt (Johnny Cash): https://www.jonmaclennan.com/blog/hurt-johnny-cash-guitar-lesson
  - Tempo Perdido: https://acordesweb.com/cancion/legiao-urbana/tempo-perdido
  - Pais e Filhos: https://www.vagalume.com.br/legiao-urbana/pais-e-filhos-cifrada.html
  - A Horse With No Name: https://www.guitartabsexplorer.com/america/a-horse-with-no-name-chords

## Terceira rodada: o que os reviews em vídeo mostraram

Dois reviews transcritos pelo usuário trouxeram o que faltava:

- **Nota por nota desde o primeiro dia.** No Simply, o iniciante toca o riff ou a melodia de uma
  música conhecida, uma corda de cada vez. Por isso soa como a música na hora. Acorde com batida só
  vira "a música" quando alguém canta por cima.
- **O app espera por você.** O aluno repete os mesmos compassos quantas vezes precisar; nada avança
  até ele acertar.
- **Progresso visível no primeiro dia:** toca, a tela diz "sim", segue.
- Pontos fracos citados: sem metrônomo nem ensino de ritmo, e detecção de acordes cheios menos
  confiável que a de notas soltas.

O que mudou no Violão de Bolso:

- **Dedilhado** como primeira etapa de cada música com gravação: uma corda por tempo, do baixo para
  as finas, segurando os acordes. Em Hurt é o que o Johnny Cash faz na gravação (versão de aula).
- **Modo "o app espera você"** para aprender o dedilhado sem pressa, nota por nota.
- A escada completa: dedilhado → uma batida por acorde → para baixo em cada tempo → entra a batida
  para cima → o ritmo da música. Tudo tocado junto com a gravação original.

## Quarta rodada: sensação de jogo (game feel)

Princípios usados na pista nova, tirados de material sobre jogos de ritmo:

- Toda ação recebe resposta imediata, visual e sonora (o clássico "Perfeito / Bom").
- A estrada de notas existe para mostrar **quando** agir, não só para enfeitar.
- Camadas de resposta (luz, partículas, vibração) funcionam juntas, sem exagero e sem repetir
  o aviso de erro a toda hora.

Fontes:
- https://project-archives.etc.cmu.edu/2019/fall/jam-session/index.php/2019/12/06/music-and-sound-considerations-for-rhythm-games
- https://project-archives.etc.cmu.edu/2019/fall/jam-session/index.php/2019/12/06/innovative-and-engaging-rhythm-games
- https://eastondev.com/blog/en/posts/dev/20260521-game-feedback-feel/
- https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game

## Quinta rodada: por que não ensinava, e o que mudou

### O defeito que estragava tudo

Os limites da escuta tinham sido ajustados com violão sintetizado em volume alto. No volume em que um celular
apoiado a meio metro recebe o violão, o app ficava praticamente surdo e recusava o que estava certo. Nenhuma
didática funciona assim. A escuta foi refeita e medida com **gravações de violão de verdade** (GuitarSet: 6
violonistas, 360 gravações), rebaixadas para o volume de um celular e com ruído de sala.

| Medida em gravações reais, volume de celular | Resultado |
|---|---|
| Nota certa aceita (solos rápidos de violonistas, 1.661 notas) | 93% |
| Nota errada a meio tom / um tom, aceita | 5 a 7% / 3% |
| Acorde certo aceito | 88 a 93% |
| Acorde errado aceito | cerca de 2% |
| Batidas da mão direita ouvidas | 90% (toques inventados: 12%) |

Aluno iniciante toca mais devagar e mais separado que esses violonistas, o que é mais fácil de ouvir. Com notas
reais tocadas no ritmo das aulas (`testes/teste-escuta.js`), o acerto fica entre 97 e 100%.

Um segundo defeito da mesma família apareceu nos testes: tocando o ritmo sem parar, o app tomava o próprio violão
por ruído da sala e perdia 30 a 40% das batidas. Corrigido, e agora há um teste de um minuto de batida contínua.

### O que a pesquisa disse

- **Simply Guitar (central de ajuda):** começa por três cursos básicos comuns e só depois divide em melodia (Lead)
  e acordes (Chords). Riffs e melodias de um lado; acordes, trocas e batida do outro; no fim os dois se juntam.
  A afinação roda sozinha na primeira vez, porque afinar bem ajuda o app a ouvir.
- **Relato de quem fez 61 horas do Simply Guitar (LowEndBox):** cada lição ensina uma coisa e logo a usa numa música
  simplificada; acordes difíceis entram em versão fácil; a banda faz o aluno soar melhor do que é. Críticas: vai bem
  em notas soltas e sofre em acordes, dá para passar sem tocar a sequência pedida, e a banda esconde os erros, por
  isso vale ouvir a si mesmo.
- **Prática em música (Carter e Grahn, 2016):** com dez clarinetistas avançados, alternar os trechos reteve mais que
  repetir um só em bloco, embora pareça pior durante o treino. O estudo é pequeno e não é com iniciantes. A evidência
  sobre espaçar o estudo em música é escassa e inconclusiva.

Não consegui abrir para leitura o curso do JustinGuitar, a análise do guitar.com nem dois artigos sobre aprendizagem
motora. O que não foi lido não entrou como fundamento.

### Como isso virou o app

| Ideia | No app |
|---|---|
| Melodia antes de acorde | Fase 1 inteira é nota por nota, e já na 3ª aula sai a Ode à Alegria |
| Uma coisa nova por vez, usada logo numa música | Cada aula apresenta no máximo uma novidade e termina tocando |
| O acorde sozinho não soa como música | O aluno faz os acordes e o app faz a melodia por cima |
| Esperar o aluno | Sem relógio primeiro; na gravação original, a música pausa até o acorde certo soar |
| Repetir só o que falhou | O app acha o pedaço em que você hesitou e repete só ele, duas vezes |
| Alternar em vez de repetir em bloco | O aquecimento traz de volta trocas e músicas de aulas anteriores |
| A banda esconde erros | A apresentação final é gravada para você se ouvir |
| Ritmo montado aos poucos | Mão que não para, cordas abafadas, depois acordes: ↓, ↓↑, ↓ ↓↑, ↓ ↓↑ ↑↓↑ |
| Nunca prender o aluno | "Toquei certo" e "Pular" em todo passo |

### Fontes desta rodada

- Simply Guitar, caminho dos cursos: https://guitar-help.hellosimply.com/en/articles/5834463-choose-your-course-path
- Simply Guitar, afinação: https://guitar-help.hellosimply.com/en/articles/5834455-tune-your-guitar-in-simply-guitar
- Relato do Simply Guitar: https://lowendbox.com/blog/how-i-became-jimi-hendrix-in-two-months-the-simply-guitar-app/
- Carter e Grahn, 2016 (lido em resumo): https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.01251/full
- GuitarSet (Xi, Bittner, Pauwels, Ye, Bello, 2018), CC BY 4.0: https://zenodo.org/records/3371780

## Sexta rodada: a mão direita

O aluno disse que a batida era o que ele menos conseguia melhorar, e que no Simply Guitar isso era excelente. O treino
antigo mostrava setas passando, com o ritmo inteiro de uma vez e o metrônomo já correndo.

### O que se aproveitou da pesquisa

- **A mão não para e a contagem é em voz alta** ("1 e 2 e"): JustinGuitar, aula de contar os "e", e Guitar Pro
  Academy. Lidos pelo resumo da busca, não pela página inteira.
- **Não achei descrição detalhada da aula de batida do Simply Guitar.** O treino daqui não é uma cópia dela.

### Como virou o app

| Dificuldade | No app |
|---|---|
| Não ver a mão | Mão desenhada que desce e sobe sem parar; no tempo vazio ela passa sem encostar |
| Ritmo inteiro de uma vez | Duas metades, cada uma sem relógio e depois com o tique; só então juntas |
| Velocidade imposta | O app mede a velocidade do aluno e parte dela |
| "Errou" sem dizer onde | A batida que faltou fica vermelha, é dita pelo nome e, se insistir, vira um treino só dela |
| Vir tarde no curso | Treino próprio na tela Aulas, disponível no primeiro dia |

### Um defeito encontrado no caminho

Com o aluno **em silêncio**, a banda do próprio app contava como acorde certo. O filtro que tira a música do microfone
começava com confiança grande demais e levava uns 20 segundos para se acertar. Agora ele mede o volume do alto-falante
na abertura, e o que ainda escapa é tratado como ruído.

| Banda real do app em alto-falante e sala simulados (40 compassos com acorde) | Antes | Depois |
|---|---|---|
| Aluno mudo: acordes aceitos | 85% | 0% |
| Aluno certo: acordes aceitos | 98% | 98% |
| Aluno no acorde errado: aceitos | 35% | 15% |
| Aluno certo: notas aceitas | 83% | 100% |

Com o app três vezes mais alto e o som distorcido, o aluno mudo ainda leva 18% dos acordes. Nada disso foi medido
ainda no iPhone do aluno nem com o violão dele.

### Fontes desta rodada

- Contar os "e" (lido em resumo): https://justinguitar.com/guitar-lessons/counting-ands-b1-305
- Batida (lido em resumo): https://www.guitar-pro.com/academy/l/49330-strumming
- Ritmo (lido em resumo): https://rhythmguitar.org/learn-rhythm-guitar

## Sétima rodada: menos curso, mais treino

O aluno tocou 15 minutos e não gostou da reformulação: para o nível dele, melodias e etapas explicadas não valiam o
tempo. O pedido foi direto: primeiro os ritmos da mão direita, depois a troca entre acordes fáceis de montar um depois
do outro, em sequências que soem como música.

### O que a pesquisa disse

- **Trocas de um minuto**: dois acordes, um minuto, contar só as trocas limpas e anotar a marca (FaChords, página
  lida). O JustinGuitar usa o mesmo exercício e mira 60 por minuto (lido só no resumo da busca: o site recusou a leitura).
- **Dedo âncora e desenho em bloco**: um dedo que fica, ou o desenho inteiro que muda de corda, tornam a troca mais
  fácil (MusicRadar, página lida). Am e C, Em e G aparecem como pares fáceis (Cursa, página lida).
- **A mão direita não para na troca**: mesmo que o acorde novo atrase, o ritmo segue (Fundamental Changes e FaChords,
  páginas lidas).
- **Ordem dos acordes**: E, depois A, D e E pelo dedo âncora, depois os menores, C e G (JustinGuitar, só resumo).

### A ordem das trocas é um cálculo daqui

Nenhuma fonte lista as trocas da mais fácil para a mais difícil. A ordem do app vem do desenho dos acordes: quantos
dedos ficam, escorregam, andam juntos ou saltam, e quanto cada um anda. É um critério de movimento, não uma medição
com alunos. O alvo de 30 por minuto também é daqui: equivale a um acorde a cada 2 segundos.

O dedilhado do A mudou para 2-1-3, porque assim o dedo 1 já fica no lugar do D e escorrega a partir do E.

### A escuta das trocas

Pares parecidos dividem duas das três notas (E e Em, Am e C). Com a regra antiga, 23% das batidas de quem
não trocava entre E e Em contavam como troca. No treino de troca o acorde pedido agora precisa ganhar do outro com margem.

| As 20 trocas, 1.200 batidas de cada tipo | Contadas como troca |
|---|---|
| Aluno troca certo | 100% |
| Aluno fica no mesmo acorde | menos de 1% |
| Aluno troca, com uma corda abafada em cada batida | 95% |

A queda com corda abafada vem quase toda do F: sem a nota Fá (dedo 3) ele soa como Am, e o app pede de novo.

Medido com notas de violão reais montadas em acordes, em volume de celular. Ainda não foi medido com o violão e o iPhone do aluno.

### Fontes desta rodada

- https://www.fachords.com/chord-transition-tips/
- https://www.fundamental-changes.com/changing-chords-while-strumming/
- https://www.musicradar.com/how-to/guitar-basics-speed-up-your-chord-changes-with-this-easy-lesson
- https://cursa.app/pt/artigo/acordes-no-violao-como-memorizar-trocar-mais-rapido-e-soar-limpo-desde-o-comeco
- https://justinguitar.com/guitar-lessons/one-minute-changes-exercise-b1-110 (só o resumo da busca)

## Oitava rodada: treina, mas não ensina (2026-12-31)

O aluno disse que o app treina e não ensina: não ensina o ritmo da mão direita e não flui como o Simply Guitar. No
código, o motivo era claro. O treino mostrava a batida duas vezes, se calava e começava a medir. Faltava o meio do
caminho: tocar junto e ir saindo aos poucos.

### O que a pesquisa disse

- **Liberação gradual** (eu faço, nós fazemos, você faz): é a parte do "nós" que faltava aqui.
- **O Simply Guitar não ganha pela escuta.** Pelo review do guitar.com, ele nem julga o padrão da batida. O que ele tem
  é um ciclo: vídeo, treino no seu ritmo, bateria simples e música, com volta atrás se errar muito.
- **Mão constante e contagem em voz alta** antes do acorde (guitar-pro.com, guitarlessons.com).
- **Ouvir e mexer o corpo antes do símbolo** (método Kodály).

### A aula piloto

Uma aula só, para ele testar antes de mudar o resto. Três decisões são daqui, não de uma fonte:

- **A melodia anda no dobro da mão.** Com a mão a 54 por minuto, *When the Saints* soa a 108. A mão fica devagar e a
  música soa na velocidade dela.
- **Dueto num acorde só.** O aluno toca as partes em E; A e B7 são do app. Assim a batida não disputa com a troca.
- **Sem nota enquanto o app toca junto.** Sem fone, o microfone ouve o app também.

### O que foi testado

| Aluno simulado | O que a aula fez |
|---|---|
| Toca certo | Nenhuma ajuda; 31 de 31 batidas na música |
| Esquece as subidas | "Na subida, pegue só as cordas finas."; depois 30 de 31 |
| Bate quando a mão devia passar no ar | "Depois da primeira, a mão sobe sem encostar." |
| Não toca nada | Avisa que não ouviu e não dá nota no fim |

São sons montados no computador. Ainda não foi testada com o violão e o iPhone do aluno, e só ele pode dizer se ensina.

### Fontes desta rodada

- https://guitar.com/reviews/accessories/simply-guitar-review/
- https://education.nsw.gov.au/teaching-and-learning/curriculum/explicit-teaching/explicit-teaching-strategies/gradual-release-of-responsibility
- https://guitarlessons.com/guitar-lessons/guitar-lessons-for-beginners/the-constant-strumming-technique/
- https://www.guitar-pro.com/academy/l/49330-strumming
- https://en.wikipedia.org/wiki/Kod%C3%A1ly_method
