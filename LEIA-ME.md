# Violão de Bolso

App pessoal para treinar violão no celular: batida da mão direita e troca de acordes. O microfone ouve o que você toca.
Funciona no navegador; não precisa de loja de aplicativos.

## Por onde começar

1. Abra o app e toque em **Treino de hoje**. São uns 10 minutos: uma batida, duas trocas de acordes e uma sequência
   com as duas coisas juntas.
2. O app escolhe pelo que você já fez: avança quando você chega ao alvo e volta ao que ainda está fraco.
3. Para treinar uma coisa só, use as telas **Batidas**, **Trocas** e **Músicas**. Nada é trancado.

Se o app não reconhecer algo que você tocou certo, use **Toquei certo**. O treino continua e o som fica
guardado no aparelho (em Mais), para a escuta poder ser corrigida depois.

## Como abrir

### No computador

Dê dois cliques em `iniciar.bat`. O navegador abre em `http://localhost:8080`. Permita o microfone.
Precisa do [Node.js](https://nodejs.org), já instalado nesta máquina.

### No iPhone

O Safari só libera o microfone em páginas seguras (`https`).

- **Pela rede de casa:** deixe o `iniciar.bat` aberto no computador, com o celular no mesmo Wi-Fi, e abra no
  Safari o endereço `https://...:8443` que aparece na janela preta. O aviso de certificado é esperado, porque ele
  foi criado no seu computador: toque em **Mostrar Detalhes** e depois em **visitar este site**.
- **Pela internet:** a pasta `app/` pode ser hospedada em qualquer serviço com https. A automação em
  `.github/workflows/publicar.yml` publica no GitHub Pages a cada envio para a branch `main`. Esse endereço é
  público para quem o tiver.

No menu de compartilhar do Safari, **Adicionar à Tela de Início** cria o ícone do app.

### Para o microfone ouvir bem

- Celular apoiado a uns 50 cm do violão, com a tela virada para você.
- **Pode usar sem fone.** O app conhece o som que ele mesmo toca e o retira do microfone.
- Evite fone Bluetooth: ele troca o microfone do celular pelo do fone, que é pior para violão.
- Violão afinado. O app compara a altura do que você toca com a nota pedida.

## A aula "A batida, comigo"

É uma aula de uns 5 minutos, em teste, com uma batida só: ↓ ↓↑. A bateria não para do começo ao fim.

1. Você escuta a música com a batida, e depois só balança a mão.
2. O app toca junto com você e vai baixando o próprio som, até você ficar sozinho.
3. Se algo falhar, ele volta a tocar com você e mostra o que mudar: a subida, a descida, a pressa ou a mão que
   encosta quando devia passar no ar.
4. Entra o acorde E, do mesmo jeito.
5. No fim é música: *When the Saints Go Marching In*, você nas partes em E e o app nas outras.

O app só avalia quando está calado. Enquanto os dois tocam juntos não há nota.

## O treino

### Batidas

Seis, da mais simples à mais usada: ↓ ↓ ↓ ↓, depois ↓ ↓ ↓ ↓↑, ↓ ↓↑ ↓ ↓↑, ↓ ↓↑ ↑, ↓ ↓↑ ↑↓↑ e ↓↑ sem parar.
O app toca duas voltas, depois é você, com as cordas abafadas. Três voltas certas aceleram; duas ruins freiam.
Os botões − e + mudam a velocidade na hora.

### Trocas

Um minuto indo e voltando entre dois acordes. O relógio só anda depois do primeiro acorde, e só conta quando o
acorde novo soa. No fim aparecem a sua marca, as anteriores e qual lado da troca demora mais.

São 20 trocas, na ordem do quanto os dedos andam:

| Grupo | Exemplos |
|---|---|
| Quase nada se mexe | E e Em, Am e C, C e F |
| O mesmo desenho muda de corda | Em e Am, E e Am |
| Um dedo mostra o caminho | A e D, E e A, E e D, Em e G, G e D, A e C |
| Todos os dedos saltam | G e A, G e C, C e D |

O alvo é 30 por minuto (um acorde a cada 2 segundos) e depois 60 (um por segundo). O F é a versão sem pestana.

### Sequências

Batida e troca juntas, com baixo e bumbo, na batida que você escolher. Toda troca que aparece aqui existe na lista de
trocas. Entre elas estão os acordes de Wonderwall em versão simples, o refrão e o verso de Hurt, E D G A e o caminho
G D A C F. A velocidade só sobe quando a batida e o acorde estão certos.

### Aulas de melodia

O curso anterior, com 16 aulas nota por nota, continua em **Mais**. As melodias escritas no app são de domínio
público. O app não tem letras.

## As suas músicas

Em **Músicas** estão Hurt, Knockin' on Heaven's Door, A Horse With No Name, Wonderwall, Tempo Perdido,
Pais e Filhos, Stand By Me e Let It Be, e dá para adicionar outras informando os acordes.

Escolha o seu arquivo de áudio na página da música. O app acha o andamento e cada troca de acorde, e monta um curso
curto para tocar **com a gravação original**: a gravação espera você trocar de acorde, depois segue devagar e
depois na velocidade normal.

- O arquivo fica só no aparelho. No computador, também vale colocá-lo em `musicas-originais/`, que nunca vai para o GitHub.
- Se a música pede capotraste e você não tem um, o app desce o tom da gravação.
- Em gravações com muitos instrumentos a análise pode errar trechos, e o app avisa quando desconfia do resultado.

## Limites conhecidos

- O microfone não distingue palhetada para baixo de palhetada para cima. O app confere o tempo; as setas guiam a direção.
- A mesma nota uma oitava acima ou abaixo costuma ser aceita.
- No F sem pestana, se o dedo 3 abafar a corda, o som vira Am e o app não aceita.
- O app não vê a sua mão. Postura e posição do pulso ficam de fora.
- A escuta foi medida com gravações de violão de verdade, mas não com o seu violão e o seu iPhone.

## Como o app escuta

1. **Tira o próprio som.** Um filtro adaptativo aprende como o alto-falante chega ao microfone e subtrai a música
   do app. O que escapa do filtro é tratado como ruído, faixa por faixa, para a banda não passar por aluno.
   O mesmo cálculo mede o atraso do aparelho, então não há tela de sincronização.
2. **Nota.** Duas testemunhas: a altura do som (YIN) e o que nasceu no espectro depois da palhetada, para funcionar
   com outras cordas ainda soando.
3. **Acorde.** Um classificador treinado com 2.451 acordes gravados por 6 violonistas.
4. **Volume.** Todos os limites são relativos ao volume do momento. A versão antiga usava limites fixos e ficava
   surda no volume real de um celular.

Tudo roda no aparelho. Nenhum áudio é enviado.

### Testes

```bash
node testes/teste-escuta.js    # notas e acordes em volume de celular, com e sem música no alto-falante
node testes/teste-eco.js       # aluno mudo com a banda tocando: nada pode contar como dele
node testes/teste-batida.js    # as decisões do treino da batida: acelerar, frear, separar o pedaço
node testes/teste-treino.js    # o que a tela diz dos dedos contra o desenho real dos acordes
node testes/teste-trocas.js    # as 20 trocas: conta quem troca e não conta quem fica no mesmo acorde
node testes/teste-musicas.js   # melodias, acordes e aulas coerentes entre si
node testes/teste-analise.js   # análise de gravação contra a linha do tempo de Hurt revisada à mão
```

`testes/aluno-virtual.js` é um aluno robô que faz as aulas inteiras no navegador, com o som do alto-falante vazando
no microfone. Os resultados medidos estão no fim do [PESQUISA.md](PESQUISA.md).

## Arquivos

```
app/js/teoria.js, dsp.js        notas, acordes e espectro
app/js/cancelador.js            tira do microfone a música do alto-falante
app/js/escuta.js                julga notas e acordes
app/js/captura.js, som.js       microfone, violão gravado, banda
app/js/musicas.js, aulas.js     melodias e o caminho das 16 aulas
app/js/aula.js                  o motor de cada passo da aula
app/js/treino.js                batidas, trocas e sequências: conteúdo e exercícios
app/js/batida.js                a mão animada e o motor da batida
app/js/minhas.js, analise.js    músicas do usuário e análise da gravação
app/js/braco.js, pauta.js, figuras.js   desenhos
app/js/app.js, ui.js, estado.js telas e progresso
app/sons/violao.mp3             notas de violão (GuitarSet, CC BY 4.0)
servidor.js, iniciar.bat        servidor local
```

Para mudar batidas, trocas ou sequências, edite as listas no começo de `app/js/treino.js`.
Para criar uma aula, copie um bloco em `app/js/aulas.js`. Para uma melodia, `app/js/musicas.js`.
Ao mudar o app, suba a versão do cache em `app/sw.js` e o `VERSAO` em `app/js/app.js`.

## Créditos

Sons de violão e dados de treino: **GuitarSet** (Xi, Bittner, Pauwels, Ye, Bello, ISMIR 2018), licença CC BY 4.0,
https://zenodo.org/records/3371780. As notas foram recortadas, niveladas e comprimidas.
